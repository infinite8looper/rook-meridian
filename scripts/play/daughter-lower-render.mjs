import {resolveCoverage} from './hair-coverage.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {project} from './reference-tailor.mjs';
import {lowerDye} from './daughter-lower-pigment.mjs';
import {daughterDye} from './daughter-shirt-pigment.mjs';
import {grooves,treadRise} from './daughter-boots.mjs';
import {png} from './cast-png.mjs';

export function lowerStage({skin,upper,lower,maps,shirt}){
 const cut=m=>({...m,triangles:m.triangles.filter(t=>t.some(i=>m.vertices[i][1]<1060))});
 const hand=t=>t.every(i=>skin.areas[i].endsWith('arm')&&skin.vertices[i][1]<880);
 const form=[cut({...skin,triangles:skin.triangles.filter(t=>!hand(t))}),{...skin,triangles:skin.triangles.filter(hand)}];
 const top=upper.map(cut).filter(m=>m.triangles.length);
 const lowerParts=lower.flatMap(m=>m.soleFaces?[{...m,triangles:m.triangles.slice(m.soleFaces)},
  {...m,kind:'sole',triangles:m.triangles.slice(0,m.soleFaces)}]:[m]);
 const reverse=ms=>ms.map(m=>({...m,kind:'lining',triangles:m.triangles.map(([a,b,c])=>[b,a,c])}));
 const all=[...form,...top,...lowerParts,...reverse([top[0],top[1],lowerParts[0]])];
 const palette=Object.fromEntries(all.map(m=>[m.kind,m.kind==='body'?'#77bce9':'#a0a0a0']));
 return {all,palette,blue:form[0],denim:lowerDye(maps),coat:daughterDye(shirt)};
}
export function lowerCamera(yaw,level=480,scale=.78,width=470,height=820){
 const a=yaw*Math.PI/180;
 return {width,height,center:width/2,level,scale,rollCos:1,rollSin:0,sin:Math.sin(a),cos:Math.cos(a)};
}

export function lowerRender({all,palette,denim,coat},v,{samples=1,top=0,zoom=1,height=v.height,sole=false}={}){
 const w=v.width*zoom,h=height*zoom,k=zoom*samples;
 const show=p=>{
  if(sole)return [(v.width/2-p[0]*v.scale)*k,(v.height/2+(51-p[2])*v.scale)*k,-p[1]];
  const [x,y]=project(v,p);
  return [k*x,k*(y-top),p[0]*v.sin+p[2]*v.cos];
 };
 const counts={blue:0,lining:0,hand:0,cloth:0,leather:0};
 const visible=sole?all.filter(m=>m.kind==='sole'):all;
 const img=shadeConstruction(visible,show,palette,w*samples,h*samples,v.sin,v.cos,(ms,rgb,ids,xyz,depth)=>{
  for(let p=0;p<depth.length;p++){
   if(!depth[p])continue;
   const i=4*p,x=xyz[p*3],y=xyz[p*3+1],z=xyz[p*3+2],m=ms[ids[p]];
   if(sole){
    const x0=Math.abs(x),rise=treadRise(z);
    const d=grooves(x0,z),r=grooves(x0-1.1,z+1.5);
    const tone=1.04+.094*(r-d)-.118*d-.12*rise/12;
    denim(m,x,y,z,tone,rgb,i);
    counts.leather++;
   }else if(ids[p]===0){
    counts.blue++;
    rgb.set([55,154,220],i);
   }else if(ids[p]===1)counts.hand++;
   else if(m.kind==='lining'){
    counts.lining++;
    rgb.set([24,34,57],i);
   }else if(m.layer==='boot'||m.layer==='jeans'){
    counts[m.layer==='boot'?'leather':'cloth']++;
    denim(m,x,y,z,rgb[i]/160,rgb,i);
   }else coat(m,x,y,z,rgb[i]/160,rgb,i);
  }
 });
 const pixels=resolveCoverage(img,w,h,samples);
 return {pixels,w,h,counts,image:png(pixels,w,h)};
}
