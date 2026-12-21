// Measure final posed vertices, including the offline fittings that run
// after joint skinning. All returned distances are in millimetres.
import {readFileSync} from 'node:fs';
import {shoulderContact} from './motor-guard-check.mjs';

function length(p,a,b){
 const x=p[a]-p[b],y=p[a+1]-p[b+1],z=p[a+2]-p[b+2];
 return 1000*Math.sqrt(x*x+y*y+z*z);
}

// Distances to four noncoplanar landmarks determine each point of the
// guard. Include the hardware, edge, ink and cushion in this same frame.
function guardGauge(ids,p){
 if(!ids.length)throw Error('Missing shoulder guard');
 const anchors=[];
 for(const [axis,sign] of [[0,1],[0,-1],[1,1],[2,1]]){
  anchors.push(ids.reduce((a,b)=>sign*(p[a+axis]-p[b+axis])>0?a:b));
 }
 const rest=anchors.map(a=>Float64Array.from(ids,b=>length(p,a,b)));
 return ()=>{
  let peak=0;
  for(let k=0;k<anchors.length;k++)for(let j=0;j<ids.length;j++){
   peak=Math.max(peak,Math.abs(rest[k][j]-length(p,anchors[k],ids[j])));
  }
  return peak;
 };
}

export function fitAudit(model,file){
 const {xyz,meta,mesh:{p}}=model,bytes=readFileSync(file),start=8+bytes.readUInt32LE(4);
 const shell=[[],[]],sleeve=[[],[]];
 const guard=[[],[]],equipment=[],rings=Array.from({length:10},()=>[]);
 for(let i=0;i<meta.vertices;i++){
  const j=3*i,label=meta.labels[bytes[start+10*i+9]];
  if(label==='pauldron')shell[+(xyz[j]>0)].push(j);
  if(label==='sleeve'&&xyz[j+1]>1.27)sleeve[+(xyz[j]>0)].push(j);
  if(label.startsWith('pauldron'))guard[+(xyz[j]>0)].push(j);
  if(label==='equipment'&&xyz[j+1]>1.15)equipment.push(j);
  if(label==='arm'&&xyz[j]>0){
   const row=Math.floor((xyz[j+1]-.9)/.02);
   rings[row]?.push(j);
  }
 }
 if(!equipment.length)throw Error('Missing upper harness');
 // Keep the same skin samples throughout, including at maximum bend.
 const spans=rings.flatMap(row=>[0,2].map(k=>{
  if(!row.length)throw Error('Missing forearm section');
  const a=row.reduce((u,v)=>xyz[u+k]<xyz[v+k]?u:v);
  const b=row.reduce((u,v)=>xyz[u+k]>xyz[v+k]?u:v);
  return [a,b,length(xyz,a,b)];
 }));
 const supports=[-1,1].map(side=>shoulderContact(model,file,side));
 const rest=xyz.slice(),plates=guard.map(ids=>guardGauge(ids,p));
 return ()=>{
  let harness=0,arm=0;
  const f=model.frames[65];
  for(const j of equipment){
   const x=rest[j],y=rest[j+1],z=rest[j+2];
   const dx=p[j]-(f[0]*x+f[1]*y+f[2]*z+f[3]);
   const dy=p[j+1]-(f[4]*x+f[5]*y+f[6]*z+f[7]);
   const dz=p[j+2]-(f[8]*x+f[9]*y+f[10]*z+f[11]);
   harness=Math.max(harness,1000*Math.sqrt(dx*dx+dy*dy+dz*dz));
  }
  for(const [a,b,width] of spans)arm=Math.max(arm,Math.abs(length(p,a,b)-width));
  // Compare crown heights along the chest's vertical axis. These are
  // surface extrema, not a thickness measurement through a common ray.
  const top=ids=>{
   let y=-Infinity;
   for(const j of ids)y=Math.max(y,f[1]*p[j]+f[5]*p[j+1]+f[9]*p[j+2]);
   return y;
  };
  const rise=shell.map((ids,i)=>1000*(top(ids)-top(sleeve[i])));
  return {harness,arm,rise,attached:supports.map(touch=>touch()),guards:plates.map(measure=>measure())};
 };
}
