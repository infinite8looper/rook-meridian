import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';

import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {doctorShirtFinish} from './doctor-shirt-pigment.mjs';

// Absolute crops on the two doctor-01 sheets. Every dye has a separate
// padded island, including the tongue, pressed eyelets and waxed thread.
export const lowerSwatches={
 twill:['body',111,485,35,80],rearTwill:['rear',179,1033,48,121],
 cargo:['rear',377,808,18,68],flap07:['rear',382,755,28,21],
 seam:['rear',369,812,4,60],facing07:['body',116,579,32,6],
 hide:['body',704,796,33,16],rubber:['rear',166,1366,49,11],
 welt:['body',698,851,24,4],cap:['rear',176,1320,34,31],
 wax:['rear',211,1314,3,10],tongue:['body',104,817,6,6],
 cord:['body',108,807,6,3],stud07:['body',118,795,3,3]
};

export function lowerMaps(sheets){
 return Object.fromEntries(Object.entries(lowerSwatches).map(([name,[sheet,x,y,w,h]])=>{
  const island=pigmentIsland(sheets[sheet],[x,y,w,h],[[[0,0],[w,0],[w,h],[0,h]]]);
  const base=[0,0,0];
  for(let i=0;i<island.rgb.length;i++)base[i%3]+=island.rgb[i]/island.count;
  return [name,{...island,base}];
 }));
}

// Resample on two skewed, irregular grids in garment coordinates.
// Continuous drift avoids repeating checkerboards at the fold scale.
function variation(x,y){
 const a=Math.floor(x),b=Math.floor(y);
 const hash=(i,j)=>{
  let s=Math.imul(i,532027)^Math.imul(j,971847);
  s=Math.imul(s^(s>>>13),163859);
  return ((s^(s>>>16))>>>0)/2147483648-1;
 };
 const f=x-a,g=y-b;
 const u=f*f*(3-2*f),v=g*g*(3-2*g);
 return (1-v)*(hash(a,b)*(1-u)+hash(a+1,b)*u)+v*(hash(a,b+1)*(1-u)+hash(a+1,b+1)*u);
}
const tint={twill:1.08,rearTwill:1.015,cargo:1.05,flap07:1.14,facing07:.94,seam:1.96,
 hide:1.15,rubber:.88,welt:1.12,cap:1.04,wax:1.54,cord:.81,stud07:1.62,tongue:.99};
const relief={twill:0,cargo:4,flap07:7,facing07:2,seam:3,hide:0,rubber:1,
 welt:3,cap:2,wax:3,cord:6,stud07:5,tongue:1};
const loop=(x,m)=>(m-1)*Math.abs(2*(x/(m-1)-Math.floor(x/(m-1)))-1);

export function lowerFinish({jacketMaps,maps},start,scale,plain=false,capture){
 const jacket=doctorShirtFinish(jacketMaps,scale,plain);
 return (meshes,pixels,ids,xyz,depth,w,h)=>{
  capture?.(meshes,ids,xyz,depth,w,h);
  // Retain 06 shading for the hem and sleeves exactly where they win.
  const upper=depth.slice();
  for(let p=0;p<ids.length;p++)if(ids[p]>=start)upper[p]=0;
  jacket(meshes,pixels,ids,xyz,upper,w,h);
  const a=[0,0,0],sideSample=[0,0,0],b=[0,0,0],step=Math.max(1,Math.round(scale*2.4));
  for(let i=0;i<depth.length;i++){
   const id=ids[i];
   if(id<start)continue;
   const x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2];
   const u=.7*x+.39*z,v=.9*y-.16*z,r=.83*z-.22*x;
   const k=i*4,{kind}=meshes[id],boot=y<162;
   const key=kind;
   const rear=kind==='twill'?Math.min(1,Math.max(0,-z/89)):0;
   const map=maps[key];
   const wear=variation(.043*u+.035*r,v*.058+.025*x);
   const scuff=variation(.146*r-.081*u,.125*v+.27*wear);
   const thread=kind==='wax'||kind==='seam';
   const grain=thread?.97+.39*Math.sin(1.38*(x+y+z)):1+.058*wear+.075*scuff+.102*Math.sin(u*6.2+v+r)*Math.cos(v*5.3+r);
   pigmentAt(map,loop(u+9*wear,map.w),loop(v+.1*x+2.6*scuff,map.h),a);
   pigmentAt(map,loop(r-.34*v-6*wear,map.w),loop(.81*v+.15*x+4*scuff,map.h),b);
   if(rear){
    const back=maps.rearTwill;
    pigmentAt(back,loop(r-.34*v-6*wear,back.w),loop(.81*v+.15*x+4*scuff,back.h),sideSample);
    for(let j=0;j<3;j++)b[j]+=rear*(sideSample[j]-b[j]);
   }
   const shade=pixels[k]/176;
   const light=boot?.2+.68*shade+.28*shade**4:.18+.89*shade;
   const abrasion=1+.17*variation(x*.79+r*.3,v*1.24+.29*r);
   let shadow=0;
   for(const q of [i-step,i+step,i-w*step,i+w*step]){
    const other=ids[q];
    if(other!==id&&depth[q]>depth[i]&&other&&(other<start||relief[meshes[other].kind]>relief[kind]))shadow+=.083;
   }
   for(let c=0;c<3;c++){
    const dye=(.65*map.base[c]+.185*a[c]+.165*b[c])*tint[key]*grain*abrasion;
    pixels[k+c]=(plain?[151,168,178][c]:dye)*light*(1-shadow);
   }
  }
 };
}

// Draw the reverse of open trim and hanging cloth as separate pieces.
// Adding opposing faces to the same vertex normals would flatten relief.
// Closed soles, covered shafts and closed laces need no second surface.
export function lined(parts){
 return parts.concat(parts.filter(m=>!['sole','boot','laces','hardware'].includes(m.layer)).map(m=>({
  ...m,triangles:m.triangles.filter(t=>m.vertices[t[0]][1]<(m.layer==='pants'?211:1050))
   .map(([a,b,c])=>[a,c,b])
 })).filter(m=>m.triangles.length));
}

export function lowerRender(model,v,[left,top,width,height],zoom,mode='finished',capture){
 const {body,shirt,lower}=model;
 const upper=lined(shirt);
 const meshes=[body,...upper,...lined(lower.filter(m=>mode==='base'?['pants','boot','sole'].includes(m.layer):
  mode==='unlaced'?m.layer!=='laces'&&m.kind!=='stud07':true))];
 const show=p=>{
  const [u,t]=project(v,p);
  return [(u-left)*zoom*2,(t-top)*zoom*2,p[0]*v.sin+p[2]*v.cos];
 };
 const w=width*zoom,h=height*zoom;
 const colors=Object.fromEntries(meshes.map(m=>[m.kind,'#b0b0b0']));
 const finish=lowerFinish(model,upper.length+1,v.scale*zoom*2,mode==='plain',capture);
 const rgba=shadeConstruction(meshes,show,colors,w*2,h*2,v.sin,v.cos,finish);
 return {pixels:resolveCoverage(rgba,w,h,2),w,h};
}

export function turnView(yaw){
 const a=yaw*Math.PI/180;
 return {width:560,height:1040,center:280,level:498,scale:1,sin:Math.sin(a),cos:Math.cos(a),rollSin:0,rollCos:1};
}
