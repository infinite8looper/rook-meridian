// Build an isolated rehearsal alongside the untouched game entry. No test
// hooks in shipped code. Inputs feed the real simulation and render loop.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export function newSortie(view){
 p=newPilot('free');
 spawnLocal();
 flight.view=view;
 flight.throttle=0;flight.engineKill=true;
 flight.vel=[0,0,0];flight.speed=0;
 enterFlight();
}

export function rehearse(action){
 if(mode!=='flight'||transit||warp)return;
 if(action==='view'){changeView();return}
 if(action==='retrieve'){
  const position=mountToWorld([175,55,1080],flight.pos,flight.direction,1);
  const parcel=add('salvage','Water',position,{r:3,good:'Water',amount:1});
  focusId=parcel.id;collect(true);return;
 }
 if(action==='dart'){
  if(flight.missileCD>0||!p.missiles)return;
  const mark=makeEnemy(mountToWorld([12,12,490],flight.pos,flight.direction,1),false,0);
  focusId=mark.id;secondary();return;
 }
 if(action==='volley'){firePrimary();return}
 if(action==='strafe'){
  // Release D on the first simulation step at or beyond 300 ms.
  if(keys.has('KeyD'))return;
  const step=updateFlight;
  let held=0;
  keys.add('KeyD');
  updateFlight=function(dt){
   step(dt);held+=dt;
   if(held>=.3-1e-8||mode!=='flight'||!keys.has('KeyD')){
    keys.delete('KeyD');updateFlight=step;
   }
  };
 }
}

// Start from an actual shield strike. Reuse this take in the software
// registration study and in the private browser player.
export function dartContact(){
 const random=Math.random;
 try{
  Math.random=seeded('Burst');
  world=[];eventsFX=[];bolts=[];debris=[];
  flight.pos=[0,0,0];flight.vel=[0,0,0];flight.speed=flight.throttle=0;
  flight.engineKill=true;flight.direction=V.basis();
  flight.yaw=flight.pitch=flight.roll=0;
  const mark=makeEnemy([0,0,510],false,0,{model:0});
  focusId=mark.id;secondary();
  const round=bolts.at(-1);
  if(!round?.missileModel)throw Error('Flight Dart did not leave the rack');
  for(let tick=1;tick<=850;tick++){
   simTime+=1/60;updateProjectile(round,1/60);
   const burst=eventsFX.find(e=>e.type==='detonation');
   if(!burst)continue;
   if(!eventsFX.some(f=>f.cap?.body===mark))throw Error('No shield contact');
   bolts=[];focusId=null;
   const aim=V.mix(burst.pos,mark.pos,.35);
   return {mark,round,burst,tick,camera(frame,reverse){
    for(const event of eventsFX)event.age=frame/60;
    worldClock=frame/60;
    return lookAt(V.add(aim,reverse?[-22,11,-25]:[30,13,-14]),aim,.86);
   }};
  }
  throw Error('No impact');
 }finally{Math.random=random}
}

// One second of real reeling after the field has reached the crate.
// Record both sides of the catch once, then scrub the same positions.
export function cargoContact(){
 world=[];eventsFX=[];bolts=[];debris=[];
 flight.pos=[0,0,0];flight.vel=[0,0,0];flight.speed=flight.throttle=0;
 flight.engineKill=true;flight.direction=V.basis();flight.tractorTargets=new Set();
 flight.yaw=flight.pitch=flight.roll=0;
 const origin=tractorOrigin(),start=V.add(origin,[0,0,500]);
 const cargo=add('salvage','Water',start,{r:3,scale:1,good:'Water',amount:1,caseFinish:3});
 startSalvageTractor(cargo);
 const samples=[];
 for(let frame=0;frame<=74;frame++){
  if(frame)updateSalvageTractor(1/60);
  if(!cargo.tractor)throw Error('Lost cargo before recovery');
  samples.push({pos:cargo.pos.slice(),tractor:{...cargo.tractor}});
 }
 return {cargo,samples,camera(frame,reverse){
  const sample=samples[frame];worldClock=frame/60;
  cargo.pos=sample.pos;cargo.tractor=sample.tractor;
  const aim=V.add(cargo.pos,[0,0,-.52]);
  return lookAt(V.add(aim,reverse?[-4.6,1.15,1.7]:[4.8,2.25,-2.55]),aim,.62);
 }};
}

// Run the pilot or missile exactly once. Scrubbing replays the state of
// the emitter and its previous half-second, including valve cutoffs.
export function driveTake(dart){
 world=[];eventsFX=[];bolts=[];debris=[];keys.clear();
 flight.pos=[0,0,0];flight.vel=[0,0,0];flight.speed=flight.throttle=0;
 flight.engineKill=true;flight.direction=V.basis();flight.yaw=flight.pitch=flight.roll=0;
 // Keep the pilot looking forward. A camera above or beside the ship
 // must never steer the gimbals of a previously recorded maneuver.
 renderer.cam=null;mouse.inside=false;focusId=null;
 const samples=[],hull=shipMesh(ship().model);
 let round;
 if(dart){
  const mark=makeEnemy([0,0,510],false,0);
  focusId=mark.id;secondary();round=bolts.at(-1);
  if(!round?.missileModel)throw Error('Flight Dart did not leave the rack');
 }
 for(let i=0;i<(dart?183:72);i++){
  worldClock=i/60;
  if(dart){
   if(i){simTime+=1/60;updateProjectile(round,1/60)}
  }else{
   if(i===6)keys.add('KeyD');
   if(i===24)keys.delete('KeyD');
   updateFlight(1/60);
  }
  const body=dart?round:flight;
  const pose={pos:body.pos.slice(),vel:body.vel.slice()};
  if(dart)Object.assign(pose,{age:round.age,speed:round.speed});
  else Object.assign(pose,{mountAim:{...flight.mountAim},direction:flight.direction.map(axis=>axis.slice()),sideThrust:flight.sideThrust,
   turnThrust:flight.turnThrust,engineKill:flight.engineKill,boost:flight.boost,throttle:flight.throttle,
   roll:flight.roll,yaw:flight.yaw,pitch:flight.pitch,speed:flight.speed});
  samples.push({pose,simTime,worldClock});
 }
 world=[];focusId=null;
 function apply(frame,reverse){
  const state=samples[frame];
  simTime=state.simTime;worldClock=state.worldClock;
  Object.assign(dart?round:flight,state.pose);
  const aim=dart?V.add(round.pos,[0,0,-.42]):flight.pos;
  const offset=dart?(reverse?[1.4,.7,-2.8]:[3.7,.94,-1.18]):(reverse?[6,4,-12]:[0,11,-7]);
  return lookAt(V.add(aim,offset),aim,dart?.38:.74);
 }
 let last=-1;
 return {round,samples,camera(frame,reverse){
  if(frame<last||frame>last+1){
   // Discontinuity. Restore the short history without drawing skipped
   // frames to the screen. Never use a future pose on a backward seek.
   const memory={gl:true,mesh(){},glow(){},jets:[],project:()=>({x:.5,y:.5,z:5})};
   for(let i=Math.max(0,frame-32);i<frame;i++){
    apply(i,reverse);
    if(dart)drawFlyingRound(memory,round);
    else drawManeuverJets(memory,flight,hull);
   }
   renderer.driveWakes=memory.driveWakes;
   renderer.maneuverBodies=memory.maneuverBodies;
  }
  last=frame;
  return apply(frame,reverse);
 }};
}

function shotPlayer(bar,shot){
 p.hullRegistry='flight-study';
 const take=shot==='tractor'?cargoContact():shot==='impact'?dartContact():driveTake(shot==='dart');
 const frames=take.samples?.length??77;
 const style=document.createElement('style');
 style.textContent='#game > :not(#space){display:none!important}';
 document.head.append(style);
 bar.style.cssText='position:fixed;z-index:9999;bottom:4%;left:50%;transform:translateX(-50%);max-width:95vw;display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;padding:8px 14px;border:1px solid #66869e;border-radius:8px;background:#07131fed;color:#ffd69b;font:13px system-ui;font-variant-numeric:tabular-nums';
 const frame=document.createElement('input'),label=document.createElement('output');
 frame.type='range';frame.min=0;frame.max=frames-1;frame.value=shot==='dart'||shot==='strafe'?12:18;
 frame.setAttribute('aria-label',shot+' frame');frame.style.width='min(28vw,320px)';
 let tick=+frame.value,speed=0,reverse=false;
 bar.append(frame,label);
 function seek(value){
  tick=value;frame.value=Math.floor(tick);label.textContent='Frame '+frame.value.padStart(2,'0');
 }
 frame.oninput=()=>{speed=0;seek(+frame.value)};
 seek(tick);
 for(const [text,action] of [['Play',()=>{speed=1}],['¼ speed',()=>{speed=.25}],
  ['Pause',()=>{speed=0}],['Reverse angle',b=>{reverse=!reverse;b.textContent=reverse?'Profile':'Reverse angle'}],
  ['Fly',()=>location.replace(location.pathname)]]){
  const b=document.createElement('button');b.textContent=text;
  b.style.cssText='padding:5px 8px;min-height:0;width:auto;font:13px system-ui';
  b.onclick=()=>{action(b);b.blur()};bar.append(b);
 }
 bar.onpointerdown=e=>e.stopPropagation();
 // Replace only the local pilot loop. Keep the actual renderWorld call,
 // including the selected backend, sky, ship equipment and surface lighting.
 updateFlight=()=>{};
 renderFlightFrame=dt=>{
  if(speed)seek((tick+60*speed*dt)%frames);
  renderWorld(take.camera(Math.floor(tick),reverse),true);
 };
 document.body.append(bar);
}

function controls(){
 if(!window.temporaryFlight)throw Error('Temporary storage unavailable');
 prefs.music=false;prefs.volume=0;prefs.voice=false;cfg();
 newSortie('chase');
 const bar=document.createElement('div');
 bar.style.cssText='position:fixed;z-index:9999;top:50%;right:6px;transform:translateY(-50%);max-height:44vh;overflow:auto;display:grid;justify-items:stretch;gap:3px;padding:3px;background:#07131fd9;color:#ffd69b;white-space:nowrap;font:12px system-ui';
 bar.textContent='Practice · '+(renderer.gl?'WebGL':'Canvas');
 if(['#impact','#tractor','#dart','#strafe'].includes(location.hash))return shotPlayer(bar,location.hash.slice(1));
 for(const [id,text] of Object.entries({strafe:'D · 0.3s',retrieve:'Tractor',volley:'Fire',dart:'Missile',view:'Camera',reset:'Reset',hide:'Hide'})){
  const b=document.createElement('button');
  b.textContent=text;b.style.cssText='padding:3px 6px;min-height:0;width:auto;font:13px system-ui';
  b.onpointerdown=e=>e.stopPropagation();
  b.onclick=()=>{
   if(id==='reset')location.reload();
   else if(id==='hide')bar.remove();
   else rehearse(id);
   b.blur();
  };
  bar.append(b);
 }
 document.body.append(bar);
}

export function labPage(html){
 if(!html.includes('<head>')||!html.includes('src/rook-meridian.js?'))throw Error('Use a compiled game');
 return html.replace('<head>',`<head><script>
 (()=>{
  if(!['127.0.0.1','localhost','[::1]'].includes(location.hostname))return;
  const store=new Map();
  Object.defineProperty(window,'localStorage',{value:{
   getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k),
   clear:()=>store.clear(),key:i=>[...store.keys()][i]??null,get length(){return store.size}
  }});
  window.temporaryFlight=true;
  ${newSortie}
  ${rehearse}
  ${dartContact}
  ${cargoContact}
  ${driveTake}
  ${shotPlayer}
  document.addEventListener('DOMContentLoaded',${controls});
 })();
 </script>`);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const dest=process.argv[2];
 if(!dest)throw Error('Supply a new private output directory');
 const out=resolve(dest);
 execFileSync(process.execPath,['scripts/build.mjs','--output',out],{stdio:'inherit'});
 writeFileSync(join(out,'practice.html'),labPage(readFileSync(join(out,'index.html'),'utf8')),{flag:'wx'});
}
