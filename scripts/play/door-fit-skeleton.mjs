// Standing-07 embeds its own millimetre landmarks in the rendered page.
// Never substitute the separate, differently sized joints.json export.
import {auditSkeleton,boneTolerance} from './skeleton-audit.mjs';
import {neckPoint} from './door-fit-pose.mjs';

const metres=p=>p.map(v=>v/1000);
const span=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const sides=['left','right'];
export function doorSkeleton(standing,fixedNeck){
 const rest={},edges=[],frames=[];
 const trace={name:'Senet at the service door',fps:60,rest,edges,frames};
 for(const side of sides){
  function chain(...names){
   const keys=names.map(name=>side+'-'+name);
   for(const [i,key]of keys.entries()){
    rest[key]=metres(standing[key].rest);
    if(i)edges.push([keys[i-1],key]);
   }
  }
  chain('shoulder','elbow','wrist','hand-0');
  chain('hip','knee','ankle');
  // Hand 0 is the palmar landmark, several millimetres from the arm's
  // wrist marker in the original mesh. Preserve that measured offset.
  for(const base of [1,5,9,13,17])chain('hand-0',...[0,1,2,3].map(j=>'hand-'+(base+j)));
 }
 const body=Object.keys(rest);
 if(fixedNeck)for(let j=0;j<=8;j++){
  rest['neck-'+j]=metres(neckPoint(j/8));
  if(j)edges.push(['neck-'+(j-1),'neck-'+j]);
 }
 let maxJoinGap=0,maxNeckDeviation=0;
 function sample(frame,rig,report){
  const joints={};
  function join(key,point){
   const gap=span(joints[key],metres(point));
   if(!(gap<=boneTolerance))throw Error('Senet frame '+frame+' '+key+' detached by '+gap+' m');
   maxJoinGap=Math.max(maxJoinGap,gap);
  }
  for(const name of body){
   const p=standing[name].rest;
   joints[name]=metres(rig.posed(p,rig.skin(p)));
   join(name,rig.posed(p,0));
  }
  const start=neckPoint(0),end=neckPoint(1);
  const root=rig.posed(start,0),skull=rig.posed(end,1);
  maxNeckDeviation=Math.max(maxNeckDeviation,Math.abs(span(start,end)-span(root,skull))/1000);
  if(fixedNeck)for(let j=0;j<=8;j++){
   const q=neckPoint(j/8),key='neck-'+j;
   joints[key]=metres(rig.posed(q,rig.skin(q)));
   join(key,root.map((v,i)=>v+(skull[i]-v)*j/8));
  }
  // During film assembly use measured arm projections to reject stale
  // or mixed full-quality samples even when the frame index agrees.
  if(report)for(const side of sides){
   for(const [j,key]of ['shoulder','elbow','wrist'].entries()){
    const p=standing[side+'-'+key].rest;
    const error=span(rig.project(p,0).slice(0,2),report.arms[side].projected[j]);
    if(!(error<=1e-6))throw Error('Senet frame '+frame+' changed '+side+' '+key+' projection');
   }
  }
  frames.push({frame,joints});
 }
 return {sample,trace,result:()=>({...auditSkeleton(trace),maxJoinGap,maxNeckDeviation,
  fixedNeck,articulatedLimbs:false,units:'m'})};
}
