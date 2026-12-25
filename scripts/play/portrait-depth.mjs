import {locate} from './reference-tailor.mjs';

// Back-project each set of observations with the same calibrated cameras.
// Report disagreement between rays too. A reliable image landmark does
// not necessarily represent the same point on a turning silhouette.
export function portraitDepth(views,frames,{results,landmarks}){
 const keys=Object.keys(results);
 const mm=p=>p.map(x=>+x.toFixed(2));
 const pairs={};
 for(const [region,ids] of Object.entries(landmarks)){
  for(const [i,id] of ids.entries()){
   const observed={},rendered={};
   for(const key of keys){
    const mark=frames[key].source[id];
    const delta=results[key].renderMinusSourceXY[region][i];
    observed[key]=mark;
    rendered[key]=mark.map((x,j)=>x+delta[j]);
   }
   const ref=locate(views,region+' '+id,observed);
   const mesh=locate(views,region+' '+id,rendered);
   pairs[id]={
    region,renderedMM:mm(mesh.xyz),
    sourceMinusRenderMM:mm(ref.xyz.map((x,j)=>x-mesh.xyz[j])),
    referenceRmsPx:+ref.rms.toFixed(2),renderRmsPx:+mesh.rms.toFixed(2)
   };
  }
 }
 return {views:keys,pairs};
}
