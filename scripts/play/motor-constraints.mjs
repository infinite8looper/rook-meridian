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

function spanGauge(rings,xyz,p){
 // Keep the same skin samples throughout, including at maximum bend.
 const spans=rings.flatMap(row=>[0,2].map(k=>{
  if(!row.length)throw Error('Missing forearm section');
  const a=row.reduce((u,v)=>xyz[u+k]<xyz[v+k]?u:v);
  const b=row.reduce((u,v)=>xyz[u+k]>xyz[v+k]?u:v);
  return [a,b,length(xyz,a,b)];
 }));
 return ()=>{
  let arm=0;
  for(const [a,b,width] of spans)arm=Math.max(arm,Math.abs(length(p,a,b)-width));
  return arm;
 };
}

function rigidError(ids,rest,p,f){
 let error=0;
 for(const j of ids){
  const x=rest[j],y=rest[j+1],z=rest[j+2];
  const dx=p[j]-(f[0]*x+f[1]*y+f[2]*z+f[3]);
  const dy=p[j+1]-(f[4]*x+f[5]*y+f[6]*z+f[7]);
  const dz=p[j+2]-(f[8]*x+f[9]*y+f[10]*z+f[11]);
  error=Math.max(error,1000*Math.sqrt(dx*dx+dy*dy+dz*dz));
 }
 return error;
}

// Compare Rook against the *straight fitted* body. A comparison with
// frame zero alone cannot detect a crushed elbow in a held pose.
export function listenerAudit(model,file){
 const {xyz,meta,mesh:{p}}=model;
 const bytes=readFileSync(file),start=8+bytes.readUInt32LE(4);
 const band=[],skin=new Map(),pairs=[];
 const rings=[-1,1].map(()=>Array.from({length:19},()=>[]));
 for(let i=0;i<meta.vertices;i++){
  const j=3*i,label=meta.labels[bytes[start+10*i+9]];
  if(label==='band')band.push(j);
  if(label==='arm'){
   const row=Math.floor((xyz[j+1]-.86)/.02);
   rings[+(xyz[j]>0)][row]?.push(j);
  }
  if((label==='arm'||label==='hand')&&xyz[j+1]<.9){
   const key=xyz[j]+','+xyz[j+1]+','+xyz[j+2],other=skin.get(key);
   if(!other)skin.set(key,{label,j});
   else if(other.label!==label)pairs.push([other.j,j]);
  }
 }
 if(!band.length||!pairs.length)throw Error('Missing wristband or split wrist seam');
 const rest=xyz.slice(),measure=rings.map(rows=>spanGauge(rows,rest,p));
 return ()=>{
  const wrist=Math.max(...pairs.map(([a,b])=>length(p,a,b)));
  return {wrist,band:rigidError(band,rest,p,model.frames[133]),arms:measure.map(read=>read())};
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
 // The ceramic can stay perfectly rigid while sliding away from
 // its support. Track the shell centre relative to the ball joint
 // in actor space, so chest and sleeve rotation are included.
 const reaching=shell[1],socket=model.bones[1].s;
 const offset=()=>{
  const f=model.frames[8];
  return [0,1,2].map(k=>{
   const u=4*k;
   const centre=reaching.reduce((v,j)=>v+p[j+k],0)/reaching.length;
   return 1000*(centre-f[u]*socket[0]-f[u+1]*socket[1]-f[u+2]*socket[2]-f[u+3]);
  });
 };
 const opening=offset();
 const armGauge=spanGauge(rings,xyz,p);
 const supports=[-1,1].map(side=>shoulderContact(model,file,side));
 const rest=xyz.slice(),plates=guard.map(ids=>guardGauge(ids,p));
 return ()=>{
  const f=model.frames[65];
  const harness=rigidError(equipment,rest,p,f),arm=armGauge();
  // Compare crown heights along the chest's vertical axis. These are
  // surface extrema, not a thickness measurement through a common ray.
  const top=ids=>{
   let y=-Infinity;
   for(const j of ids)y=Math.max(y,f[1]*p[j]+f[5]*p[j+1]+f[9]*p[j+2]);
   return y;
  };
  const rise=shell.map((ids,i)=>1000*(top(ids)-top(sleeve[i])));
  const drift=Math.hypot(...offset().map((v,k)=>v-opening[k]));
  return {harness,arm,rise,drift,attached:supports.map(touch=>touch()),guards:plates.map(measure=>measure())};
 };
}
