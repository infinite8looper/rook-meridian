import {fatherFinish,fatherHelpers} from './father-portrait.mjs';
import {fatherShirtFinish,fatherShirtHelpers} from './father-shirt-pigment.mjs';
import {fatherDenimFinish,fatherDenimHelpers} from './father-denim-pigment.mjs';
import {fatherBootFinish,fatherBootHelpers} from './father-boot-pigment.mjs';
import {fatherHandFinish,fatherHandHelpers} from './father-hand-pigment.mjs';
import {fatherHandsFinish} from './father-hands-render.mjs';

// Retain the immutable lower garment groups, even though the viewer
// lets the reviewer turn the boots and the jeans on and off separately.
export function fatherDisplay(model){
 const groups=model.map(m=>{
  const key=m.layer==='lower'?(m.kind.startsWith('shoe')?'boots':'trousers'):m.control||m.layer;
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const p of m.vertices)for(let k=0;k<3;k++){
   if(p[k]<lo[k])lo[k]=p[k];
   if(p[k]>hi[k])hi[k]=p[k];
  }
  const box=Array.from({length:8},(_,n)=>lo.map((v,k)=>n&(1<<k)?hi[k]:v));
  return {key,m,box};
 });
 return (enabled,show,w,h,drag=false)=>{
  const draw=[];
  for(const [i,{key,m,box}] of groups.entries()){
   if(!enabled(key)||drag&&m.fibre&&i%5)continue;
   const corners=box.map(show);
   if(corners.every(p=>p[0]<0)||corners.every(p=>p[0]>w)||
      corners.every(p=>p[1]<0)||corners.every(p=>p[1]>h))continue;
   draw.push(m);
  }
  return draw;
 };
}

export function finishFatherStanding(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C,ppm,body,stats){
 sheets.fatherFingers=body.fingers;
 fatherHandsFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C);
 if(stats)for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]];
  if(m.kind==='blue')stats.blue++;
  if(m.kind==='hand')stats.hand++;
  if(m.kind==='neck')stats.throat++;
  if(m.kind==='nail')stats.nails.add(m.bed.key);
 }
}

export const standingHelpers=[...new Set([...fatherHelpers,fatherFinish,...fatherShirtHelpers,fatherShirtFinish,
 ...fatherDenimHelpers,fatherDenimFinish,...fatherBootHelpers,fatherBootFinish,...fatherHandHelpers,
 fatherHandFinish,fatherHandsFinish,fatherDisplay])];
