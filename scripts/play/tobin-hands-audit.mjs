import {residuals} from './cast-stance-audit.mjs';
import {nailMask} from './tobin-hands.mjs';
import {handPatches} from './tobin-hands-pigment.mjs';

const round=n=>+n.toFixed(3);
export function tobinPlates({frames,fit}){
 const {vertices,triangles}=fit.skin,owners=new Set(),out={};
 for(const f of Object.values(frames).flat()){
  const used=new Set();
  for(const [i,p] of vertices.entries())if(nailMask(f,...p)?.r<1){
   if(owners.has(i))throw Error('Shared Tobin nail vertex');
   owners.add(i);used.add(i);
  }
  const seen=new Set([f.id+10]);
  if(!used.has(f.id+10))throw Error('Missing nail centre '+f.key);
  const faces=triangles.filter(t=>t.some(i=>used.has(i)));
  for(let n=0;n<seen.size;){
   n=seen.size;
   for(const t of faces)if(t.some(i=>seen.has(i)))for(const i of t)if(used.has(i))seen.add(i);
  }
  if(seen.size!==used.size)throw Error('Disconnected plate '+f.key);
  out[f.key]={root:f.id,width:round(f.width),length:round(f.length),vertices:used.size};
 }
 return out;
}

export function tobinPigments(maps){
 const out={};
 for(const [key,{count,mean}] of Object.entries(maps)){
  const [cell,polygon]=handPatches[key];
  out[key]={cell,polygon,count,mean:mean.map(round)};
 }
 return out;
}

export function fingerMarks(fit,v,side){
 return residuals(v,fit.marks[v.name],fit.joints).filter(p=>p.name.startsWith(side+'-hand-'));
}
export function fingerOffset(marks){
 const fingers=marks.filter(p=>!p.name.endsWith('-0'));
 if(!fingers.length)return null;
 const mean=k=>round(fingers.reduce((s,p)=>s+p[k],0)/fingers.length);
 return {n:fingers.length,mean:mean('error'),dx:mean('dx'),dy:mean('dy')};
}

// Use source pixel centres in the same camera, with no wrist translation.
// Count only overlap with visible skin on this limb. A crop labelled
// Nail in the painting may land on ordinary skin in the model.
export function pigmentOverlap(maps,v,side,{frame,ss,raw,mask}){
 const results={};
 const {width,height,scale,left,top}=frame;
 for(const [key,[cell,bounds]] of Object.entries(handPatches)){
  if(cell!==v.name||!key.startsWith(side))continue;
  const {distance,w,rgb}=maps[key];
  const l=Math.min(...bounds.map(p=>p[0])),t=Math.min(...bounds.map(p=>p[1]));
  const source=[0,0,0],model=[0,0,0];
  let count=0,error=0;
  for(let i=0;i<distance.length;i++){
   if(distance[i])continue;
   const x=Math.floor((l+i%w+.5-left)*scale*ss);
   const y=Math.floor((t+Math.floor(i/w)+.5-top)*scale*ss);
   if(x<0||x>=width*ss||y<0||y>=height*ss)continue;
   const j=y*width*ss+x;
   if(!mask[j])continue;
   for(let k=0;k<3;k++){
    source[k]+=rgb[3*i+k];model[k]+=raw[4*j+k];
    error+=Math.abs(rgb[3*i+k]-raw[4*j+k]);
   }
   count++;
  }
  const mean=sum=>count?sum.map(c=>round(c/count)):null;
  results[key]={count,source:mean(source),model:mean(model),mae:count?round(error/(3*count)):null};
 }
 return results;
}
