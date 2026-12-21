// Measure evaluated joint centres in metres. Never derive bind distances
// from a posed frame, skin vertices, garment seams or tool targets.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const length=v=>Math.hypot(...v);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const degrees=(u,v)=>Math.atan2(length(cross(u,v)),u[0]*v[0]+u[1]*v[1]+u[2]*v[2])*180/Math.PI;
// One nanometre is a numerical guard for coordinate transforms. No pose
// scaling, reference-relative tolerance or per-character override.
export const boneTolerance=1e-9;
export function auditSkeleton({name,rest,edges,frames,fps}){
 const fail=message=>{throw Error((name||'Skeleton')+' · '+message)};
 if(!name||!rest||!Number.isFinite(fps)||fps<=0||!Array.isArray(frames)||!frames.length||
  !Array.isArray(edges)||!edges.length)fail('expected actor, rest joints, edges, frames and fps');
 const seen=new Set(),names=new Set();
 function point(joints,key,label){
  const p=joints?.[key];
  if(p?.length!==3||![p[0],p[1],p[2]].every(Number.isFinite))fail(label+' missing or invalid joint '+key);
  return p;
 }
 const segments=edges.map(edge=>{
  if(!Array.isArray(edge)||edge.length!==2||!edge.every(k=>typeof k==='string'&&k.length))fail('invalid edge');
  const [a,b]=edge,key=JSON.stringify([a,b].sort());
  if(seen.has(key))fail('duplicate bone '+a+' to '+b);
  seen.add(key);names.add(a);names.add(b);
  const bind=length(sub(point(rest,a,'rest'),point(rest,b,'rest')));
  if(!Number.isFinite(bind)||bind<=boneTolerance)fail('degenerate bone '+a+' to '+b);
  return {a,b,bind,maxError:0,maxSpeed:0,maxAcceleration:0};
 });
 const paths=[];
 for(const early of segments)for(const late of segments)if(early.b===late.a){
  paths.push({a:early.a,b:early.b,c:late.b,minBend:180,maxBend:0});
 }
 const previous=new Map();
 let maxError=0,last;
 for(const record of frames){
  const {frame,joints}=record;
  if(!Number.isInteger(frame)||frame<0||last!==undefined&&frame!==last+1)fail('missing or unordered frame after '+last);
  if(joints===rest)fail('rest object reused as a frame');
  for(const key of names)point(joints,key,'frame '+frame);
  for(const segment of segments){
   const {a,b,bind}=segment;
   const v=sub(joints[b],joints[a]),actual=length(v),error=Math.abs(actual-bind);
   if(!Number.isFinite(error)||error>boneTolerance)
    fail('frame '+frame+' · '+a+' to '+b+' · rest '+bind+' m, measured '+actual+' m');
   maxError=Math.max(maxError,error);
   segment.maxError=Math.max(segment.maxError,error);
   // Absolute direction change in degrees per second, independent of
   // translation. Report peaks for inspection, including reverse motion.
   const old=previous.get(segment);
   const speed=old?degrees(old.v,v)*fps:undefined;
   if(speed>segment.maxSpeed){segment.maxSpeed=speed;segment.fastestFrame=frame}
   let velocity;
   if(old){
    const axis=cross(old.v,v),norm=length(axis);
    velocity=axis.map(x=>norm?x*speed/norm:0);
   }
   if(old?.velocity){
    const acceleration=length(sub(velocity,old.velocity))*fps;
    if(acceleration>segment.maxAcceleration){segment.maxAcceleration=acceleration;segment.accelerationFrame=frame}
   }
   previous.set(segment,{v,velocity});
  }
  for(const path of paths){
   const {a,b,c}=path,bend=degrees(sub(joints[b],joints[a]),sub(joints[c],joints[b]));
   if(bend>path.maxBend){path.maxBend=bend;path.maxFrame=frame}
   if(bend<path.minBend){path.minBend=bend;path.minFrame=frame}
  }
  last=frame;
 }
 return {name,fps,frameCount:frames.length,firstFrame:frames[0].frame,lastFrame:last,maxError,segments,paths};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(!process.argv[2])throw Error('Supply a joint trace JSON file');
 for(const file of process.argv.slice(2)){
  const report=auditSkeleton(JSON.parse(readFileSync(file,'utf8')));
  console.log(JSON.stringify(report,null,2));
 }
}
