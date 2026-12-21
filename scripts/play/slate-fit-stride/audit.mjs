import {readFileSync,writeFileSync} from 'node:fs';
import {deserialize} from 'node:v8';
import {join} from 'node:path';
import {assembly,contact} from '../slate-fit-marks.mjs';
import {roles} from '../slate-fit-pose.mjs';
import {hz,count,clock,slateStride} from './scene.mjs';
import {deckY,wheelVertex} from './ground.mjs';

const [dir,out]=process.argv.slice(2);
if(!out)throw Error('Pass the cast cache and review folder');
const sides=['left','right'];
const soles={};
for(const role of roles){
 const {xyz,layers}=deserialize(readFileSync(join(dir,role.replace(' ','-')+'.bin')));
 for(const [i,name]of sides.entries()){
  const surface=[];
  for(let j=0;j<layers.length;j++)if(layers[j]===4&&xyz[j*3+1]<=.126&&Number(xyz[j*3]>0)===i)
   surface.push(xyz[j*3+1],xyz[j*3+2]);
  if(!surface.length)throw Error('Missing rigid boot');
  soles[role+' '+name]=surface;
 }
}
const mm=x=>x*1000;
const before={};
function sole(name,origin,bone){
 const surface=soles[name],T=bone.boot;
 let lowest=Infinity,winner=-1;
 for(let j=0;j<surface.length;j+=2){
  const y=T[4]*surface[j]+T[5]*surface[j+1]+T[10]+origin[1];
  if(y<lowest){lowest=y;winner=j}
 }
 const previous=before[name];
 const point=(t,z,i)=>z+t[7]*surface[i]+t[8]*surface[i+1]+t[11];
 // Compare the SAME sole vertex across the frame interval. Check both
 // endpoints and keep the larger excursion if one tread replaced another.
 let slip=null;
 if(bone.lift<1e-9&&previous?.lift<1e-9){
  slip=mm(Math.max(...[winner,previous.winner].map(i=>
   Math.abs(point(T,origin[2],i)-point(previous.T,previous.z,i)))));
 }
 before[name]={winner,T,z:origin[2],lift:bone.lift};
 return {surfaceZ:surface[winner+1],lowestMm:mm(lowest-deckY),liftMm:mm(bone.lift),
  yErrorMm:mm(Math.abs(lowest-deckY-bone.lift)),slipMm:slip,angle:Math.asin(T[7]),
  z:origin[2]+bone.ankle[2],support:bone.lift>1e-9?'swing':T[7]>.02?'toe':T[7]<-.02?'heel':'flat'};
}
function shadow(map,contact){
 const {x,z}=contact,{density:d,w,pixels,x0,z0}=map;
 const sample=(u,v)=>pixels[Math.floor((v-z0)*d)*w+Math.floor((u-x0)*d)];
 const intensity=sample(x,z);
 const edges=[-1,1].map(k=>sample(x+k*.225,z));
 // Find the darkest slice through the actual receiver at the wheel.
 // Resolve equal dark readings by using the centroid of the trough.
 let minimum=Infinity,center=0,n=0;
 const j0=Math.floor((z-z0)*d);
 for(let j=j0-7;j<=j0+7;j++){
  const slice=z0+(j+.5)/d,v=sample(x,slice);
  if(v<minimum){minimum=v;center=0;n=0}
  if(v===minimum){center+=slice;n++}
 }
 return {intensity,contrast:Math.min(...edges)-intensity,center:center/n,offsetMm:mm(center/n-z)};
}
const study=slateStride(dir,{draw:false,inspect:true}),rows=[],previous=[];
for(let i=0;i<count;i++){
 const scene=study.render(clock(i)),feet={},map=scene.meshes.find(m=>m.key==='custody-bay').rest[3];
 for(const [role,fit]of Object.entries(study.fits)){
  for(const [index,name]of sides.entries()){
   const key=role+' '+name;
   feet[key]=sole(key,fit.origin,fit.bones[index]);
  }
  if(fit.bones.every(b=>b.lift>1e-9))throw Error('Double flight at '+i);
 }
 const tires=scene.meshes.filter(m=>m.key==='custody-wheel').map((m,index)=>{
  const point=scene.contacts[index],prior=previous[index];
  const slipMm=prior?mm(wheelVertex(m,m.build().p,prior.index)[2]-prior.z):null;
  previous[index]=point;
  return {...point,slipMm,errorMm:mm(Math.abs(point.height-deckY)),shadow:shadow(map,point)};
 });
 if(tires.length!==4)throw Error('Missing caster');
 rows.push({at:scene.t,cart:scene.cart.z,tires,feet,
  hands:contact(study.fits.medic),hardware:assembly(scene,study.fits)});
}
const all=rows.flatMap(r=>Object.values(r.feet)),tires=rows.flatMap(r=>r.tires);
const max=(a,fn)=>Math.max(...a.map(fn)),min=(a,fn)=>Math.min(...a.map(fn));
const supports={};
for(const key of Object.keys(soles)){
 const poses=rows.map(r=>r.feet[key]);
 supports[key]=Object.fromEntries(['heel','toe','flat','swing'].map(k=>[k,poses.filter(p=>p.support===k).length]));
 if(Object.values(supports[key]).includes(0))throw Error('Incomplete stride '+key);
}
const travel=rows.at(-1).cart-rows[0].cart;
const summary={hz,count,travel,supports,soleErrorMm:max(all,f=>f.yErrorMm),
 stanceSlipMm:max(all,f=>f.slipMm??0),tireErrorMm:max(tires,t=>t.errorMm),
 tireSlipMm:max(tires,t=>Math.abs(t.slipMm??0)),shadowOffsetMm:max(tires,t=>Math.abs(t.shadow.offsetMm)),
 minCasterContrast:min(tires,t=>t.shadow.contrast),shadowTravel:rows[0].tires.map((t,i)=>rows.at(-1).tires[i].shadow.center-t.shadow.center),
 minGloveToValveMm:min(rows,r=>r.hardware.gloveVsValveMm),maxGripGapMm:max(rows,r=>max(r.hands,h=>Math.max(...h.digitMm)))};
console.log(summary);
writeFileSync(join(out,'stride.json'),JSON.stringify({summary,registration:study.registration,rows},null,2));
if(!(summary.soleErrorMm<.001&&summary.tireErrorMm<.001&&summary.stanceSlipMm<1&&summary.tireSlipMm<1&&
 summary.shadowOffsetMm<30&&summary.minCasterContrast>90&&summary.shadowTravel.every(z=>Math.abs(z-travel)<.04)&&
 summary.minGloveToValveMm>25&&summary.maxGripGapMm<.3))
 throw Error('Inspect feet, hardware and floor shadow in stride.json');
