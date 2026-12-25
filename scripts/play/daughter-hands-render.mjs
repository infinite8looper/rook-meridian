import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {lowerStage} from './daughter-lower-render.mjs';
import {daughterHandDye} from './daughter-hands-pigment.mjs';
import {png} from './cast-png.mjs';

export const handCards=[
 ['body-1','right',139,361],['body-1','left',299,361],
 ['body-2','right',516,361],['body-2','left',638,361],
 ['body-3','right',893,361],['body-5','left',1509,361],
 ['body-4','right',1264,361],['body-4','left',1134,361],
 ['body-6','right',1787,361],['body-6','left',1946,361],
 ['rear-1','right',338,686],['rear-2','left',588,686],
 ['rear-1','left',82,686],['rear-2','right',868,686]
].map(([view,side,x,y])=>({view,side,id:view+'-'+side,x,y}));
export function detailCards(){
 const out=[];
 for(const [s,side] of [[1,'right'],[-1,'left']]){
  for(const yaw of [0,35,85,130,160,180,192]){
   out.push({id:side+'-'+yaw,yaw:s*yaw,side});
  }
  out.push({id:side+'-nails',yaw:s*26,side,tip:true});
 }
 return out;
}
function compact(m){
 const ids=new Map(),vertices=[],triangles=[];
 for(const t of m.triangles){
  if(!t.some(i=>m.vertices[i][1]>548&&m.vertices[i][1]<958))continue;
  triangles.push(t.map(i=>{
   if(!ids.has(i))ids.set(i,vertices.push(m.vertices[i])-1);
   return ids.get(i);
  }));
 }
 return {...m,vertices,triangles};
}

export function handStage(study){
 const {all,palette,denim,coat}=lowerStage(study);
 const clothes=all.map(compact).filter(m=>m.triangles.length);
 const parts=[...clothes,...study.nails];
 const hand=daughterHandDye(study.pigment,study.skin,study.field);
 return {parts,palette:{...palette,body:'#a0a0a0',nail:'#a0a0a0'},denim,coat,hand,views:study.views};
}

export function handRender({parts,palette,denim,coat,hand,views},card){
 const {side,view,tip}=card,v=views[view],sign=side==='right'?1:-1;
 const yaw=v?v.camera[0]:card.yaw;
 const a=Math.PI*yaw/180,s=Math.sin(a),c=Math.cos(a);
 const samples=2,native=v?.height===1448?2:1;
 const w=v?456:tip?620:448,h=v?612:tip?420:570;
 function show(p){
  const [x,y,z]=p;
  if(v){
   const [u,t]=project(v,p),k=6*samples/native;
   return [(u+v.cell[0]-card.x)*k,(t+v.cell[1]-card.y)*k,x*s+z*c];
  }
  // The tight distal view follows the backs of the curled fingers.
  // Retain both sleeves, jeans, coat and wrists in the depth test.
  const X=x-sign*(tip?193:202),Y=y-(tip?703:748),Z=z-(tip?86:78)+(sign<0?15:0);
  const k=tip?4.76:2.91,q=tip?-.49:Math.abs(yaw)===192?-.18:0,t=Math.cos(q),r=Math.sin(q),d=X*s+Z*c;
  return [samples*(w/2+k*(Z*s-X*c)),samples*(h/2+k*(-Y*t+d*r)),d*t+Y*r];
 }
 const pixels={blue:0,hand:0,nails:{},sleeve:0,contact:0};
 let flat;
 const img=shadeConstruction(parts,show,palette,w*samples,h*samples,s,c,(ms,rgb,ids,xyz,depth)=>{
  flat=new Uint8ClampedArray(rgb);
  for(let p=0;p<depth.length;p++){
   if(!depth[p])continue;
   const k=ids[p],m=ms[k],i=4*p,x=xyz[3*p],y=xyz[3*p+1],z=xyz[3*p+2],light=rgb[i]/160;
   if(!k){
    rgb.set([55,154,220],i);pixels.blue++;
   }else if(k===1||m.kind==='nail'){
    if(m.kind==='nail')pixels.nails[m.name]=(pixels.nails[m.name]||0)+1;
    if((x>0)===(sign>0))pixels.hand++;
    hand(m,x,y,z,light,rgb,i);
    hand(m,x,y,z,light,flat,i,false);
    if((x>0)===(sign>0)&&flat[i]-rgb[i]>14)pixels.contact++;
    continue;
   }else if(m.kind==='lining')rgb.set([24,34,57],i);
   else if(m.layer==='jeans')denim(m,x,y,z,light,rgb,i);
   else{coat(m,x,y,z,light,rgb,i);pixels.sleeve++}
   for(let j=0;j<3;j++)flat[i+j]=rgb[i+j];
  }
 });
 const frame=resolveCoverage(img,w,h,samples);
 const unlit=resolveCoverage(flat,w,h,samples);
 return {w,h,pixels,image:png(frame,w,h),plain:png(unlit,w,h)};
}
