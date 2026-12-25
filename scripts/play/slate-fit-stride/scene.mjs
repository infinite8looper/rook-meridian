import {readFileSync} from 'node:fs';
import {bayLight} from '../slate-fit-radiance.mjs';
import {slateCast} from '../slate-fit-surface.mjs';
import {slateStage} from '../slate-fit-stage.mjs';
import {guide,landmarks,project,tune,revisedLens} from '../slate-fit-marks.mjs';
import {deckReceiver} from '../slate-fit-light.mjs';
import {groundWheel,deckY,ankleCorrection} from './ground.mjs';

export const passing=JSON.parse(readFileSync(new URL('../../../docs/reference/slate-custody/stride/passing.json',import.meta.url)));
export const hz=60,count=54,clock=i=>guide.at+i/hz;
const gear=['custody-cart','rescue-pod','custody-valve','custody-dial','custody-needle'];
const smooth=t=>t*t*(3-2*t);

// Interpolate the torso correction, not the stance-foot clock. A moving
// phase offset here would drag the sole around during single support.
export function weightAt(key,t){
 const u=(t-guide.at)/(passing.at-guide.at);
 if(u>1)return key.pass*(1-smooth(Math.min(1,(u-1)/1.35)));
 const w=smooth(Math.max(0,u));
 return key.start*(1-w)+key.pass*w;
}

function error(scene,fits,ref){
 const targets=landmarks(scene,fits),rows={};
 for(const [name,goal]of Object.entries(ref.marks)){
  if(!/^(medic|watch|guard)/.test(name))targets[name][1]+=deckY-scene.meshes.find(m=>m.key==='custody-cart').pos[1];
  const seen=project(scene.cam,targets[name]);
  rows[name]={goal,seen,error:Math.hypot(...seen.map((v,i)=>v-goal[i]))};
 }
 const rms=Math.sqrt(Object.values(rows).reduce((s,r)=>s+r.error**2,0)/Object.keys(rows).length);
 return {rows,rms};
}
const prefix=role=>role==='port watch'?'watch':role;
function score(observation,role){
 return Object.entries(observation.rows).filter(([name])=>name.startsWith(prefix(role)))
  .reduce((sum,[,r])=>sum+r.error**2,0);
}
const roles=['medic','port watch','guard'];
const fresh=()=>Object.fromEntries(roles.map(r=>[r,{phase:0,start:0,pass:0}]));
// Two independent measurements of lateral loading, one shared step
// phase per actor. All 3 people are evaluated in one projection per key.
function fitKeys(sample,keys){
 const references=[guide,passing];
 const photos=()=>references.map(ref=>sample(ref));
 const baseline=photos();
 const search=(name,steps,interval,prior,which)=>{
  const best=fresh();
  for(let k=-steps;k<=steps;k++){
   const value=k*interval;
   for(const role of roles)keys[role][name]=value;
   const fit=which.map(i=>sample(references[i]));
   for(const role of roles){
    const loss=fit.reduce((sum,item)=>sum+score(item,role),0)+(value/prior)**2;
    if(loss<(best[role].loss??Infinity))best[role]={value,loss};
   }
  }
  for(const role of roles)keys[role][name]=best[role].value;
 };
 search('phase',10,.005,.003,[0,1]);
 search('start',8,.002,.00155,[0]);
 search('pass',8,.002,.00155,[1]);
 return {baseline,keys,fitted:photos()};
}

export function slateStride(dir,{width=1280,height=720,draw=true,inspect=false,keys,angle}={}){
 let current;
 const cast=slateCast(dir,(role,t)=>current&&{phase:current[role].phase,sway:weightAt(current[role],t),roll:ankleCorrection});
 const calibration=slateStage({draw:false,modifier:cast}),first=calibration.render(guide.at);
 const lookAt=calibration.run('lookAt'),params=tune(first.cam,landmarks(first,cast.fits),lookAt);
 const camera=cam=>Object.assign(cam,revisedLens(cam,params,lookAt));
 const pose=(actor,...args)=>{
  cast.pose(actor,...args);
  cast.fits[actor.role].origin[1]=deckY;
 };
 current=keys??fresh();
 const align=slateStage({draw:false,modifier:{pose,camera}});
 const registration=keys?null:fitKeys(ref=>error(align.render(ref.at),cast.fits,ref),current);
 let eye,map,contacts,offset;
 const adjust=m=>{
  if(m.key==='custody-cart')offset=deckY-m.pos[1];
  if(gear.includes(m.key))m.pos=[m.pos[0],m.pos[1]+offset,m.pos[2]];
  if(m.key==='custody-wheel'){
   const contact=groundWheel(m);
   contacts.push(contact);
   if(map)shade(map,map.pixels,contact.x,contact.z,.104,.094,.74);
  }
  cast.adjust(m);
 };
 const stage=slateStage({width,height,draw,modifier:{pose,adjust,camera(cam){
  if(angle)Object.assign(cam,angle(lookAt));else camera(cam);
  eye=cam.eye;
 }}});
 const shade=stage.run('shadeDeckFootprint');
 if(draw||inspect)cast.lighting.receiver=base=>{
  const receiver=deckReceiver(base,eye,stage.run);
  map=receiver.map;
  return receiver;
 };
 return {fits:cast.fits,params,registration,render(t){
  contacts=[];map=null;
  const scene=stage.render(t);
  scene.contacts=contacts;
  return draw?bayLight(scene):scene;
 }};
}
