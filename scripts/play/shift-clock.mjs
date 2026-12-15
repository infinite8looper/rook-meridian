// Fly the plotted legs, then steer with arrow keys and use the cockpit
// projection for pointer aim. All impacts and tractor pickups run in game.
import assert from 'node:assert/strict';
import {game} from './seed-chapter.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';

const folder=process.argv[2],control=process.argv[3]||'manual';
assert.ok(['manual','track'].includes(control));
if(folder)mkdirSync(folder,{recursive:true});
const {run}=game(),tick=code=>run(code,180000);
tick(`Math.random=seeded('The last whistle');
 updateFlightConsole=mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
 arrive('Leeds');dockAt(laneRoutePort('Stokes Mining Station'));
 const dt=.05,impact=resolveHullImpact,contacts=[];
 resolveHullImpact=(a,b,c)=>{contacts.push([gameClock,c.entity?.name]);return impact(a,b,c)};
 function beat(){
  gameClock+=dt;
  if(mode==='approach')approachFrame(dt);
  else if(mode==='flight')updateFlight(dt);
  else if(mode==='station')updatePortDeparture(dt);
  else throw Error(mode);
 }
 function takeShot(track){
  if(track){setConsolePage('Combat');consoleCommand('track')}
  if(track&&flight.autoMode!=='track')throw Error('Track unavailable');
  const q=target();
  let fired=0;
  function release(){
   for(const key of ['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyJ'])keys.delete(key);
   mouse.inside=false;
  }
  function draw(){
   const cam=renderer.cam=flightCamera(dt),v=Math.tan(cam.fov/2),h=Math.min(v*16/9,cam.maxHorizontalLens||Infinity);
   renderer.lens=[h,h*9/16];renderer.project=SpaceRenderer.prototype.project;
   return drawLead(1280,720);
  }
  for(let i=0;i<250&&!q.dead&&target()===q;i++){
   release();
   const f=flight,[yaw,pitch]=pilotAimError(V.basis(f.yaw,f.pitch,f.roll-(f.controlBank||0)),V.sub(q.pos,f.pos));
   const cursor=draw();
   if(track){
    if(cursor&&!consoleHeld('KeyJ'))beginConsoleHold(1,'KeyJ');
    if(consoleHeld('KeyJ'))fired++;
   }else if(Math.abs(yaw)>.12||Math.abs(pitch)>.1||!cursor){
    if(Math.abs(yaw)>.05)keys.add(yaw>0?'ArrowRight':'ArrowLeft');
    if(Math.abs(pitch)>.05)keys.add(pitch>0?'ArrowUp':'ArrowDown');
   }else if(!flight.cruise&&flight.charge<=0){
    mouse.inside=true;mouse.x=cursor.x/640-1;mouse.y=cursor.y/360-1;keys.add('KeyJ');fired++;
   }
   beat();
   if(world.some(e=>!e.dead&&e.assaySource===q.miningDrifter))break;
  }
  release();
  if(track)setConsolePage('close');
  const ok=world.some(e=>!e.dead&&e.assaySource===q.miningDrifter);
  console.log(q.miningDrifter,'trigger seconds',(fired*dt).toFixed(2),'sensor reach',environment.sensorRange);
  return ok&&fired>0;
 }
 function inspectShift(){
  return JSON.stringify([mode,p.port,p.shiftClock,p.cargo,p.credits,p.hull,
   [...(flight.tractorTargets||[])].filter(e=>e.assaySource).map(e=>[e.good,e.assaySource,e.tractor])]);
 }
 function fly(until){
  for(let i=0;i<7200&&!until();i++)beat();
  if(!until())throw Error(inspectShift());
 }`);
function click(action){
 assert.ok(tick('ui.innerHTML.includes('+JSON.stringify(action)+')'),action);
 tick('doAction('+JSON.stringify(action)+')');
}
function record(label){
 const snapshot=tick('inspectShift()'),data=tick('save();localStorage.getItem(slotKey(p.slot))');
 if(folder)writeFileSync(join(folder,label+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:JSON.parse(data)})+'\n',{flag:'wx'});
 console.log(label,tick('gameClock.toFixed(2)'),snapshot);
 tick("doAction('slot:'+p.slot)");
 assert.equal(tick('inspectShift()'),snapshot,label);
 return data;
}
record('desk');
click('clock:take');
tick("doAction('launch');for(let i=0;i<180;i++)beat()");
for(const [i,field] of ['Greywether Drift','Lampblack Bank','Washhouse Shelf'].entries()){
 tick("doAction('log')");click('clock:'+i);
 tick(`fly(()=>flight.miningDrift?.site.field==='${field}'&&clockRock('${field}'));
  keyFlight('KeyN',{});keyFlight('KeyO',{})`);
 assert.equal(tick('target()?.miningDrifter'),field);
 const scan=tick("JSON.stringify([target().pos,target().vel,target().ore,target().geologySeed])");
 record('sight-'+i);
 assert.equal(tick("JSON.stringify([target()?.pos,target()?.vel,target()?.ore,target()?.geologySeed])"),scan);
 const before=tick('load()');
 tick(`if(!takeShot(${control==='track'}))throw Error('missed');
  keyFlight('KeyB',{});for(let k=0;k<9;k++)beat()`);
 if(i===2)assert.equal(tick('environment.sensorRange'),1250);
 assert.ok(tick(`[...(flight.tractorTargets||[])].some(e=>e.assaySource==='${field}')`),field);
 record('pull-'+i);
 tick("for(let k=0;k<90;k++)beat()");
 assert.equal(tick('p.shiftClock.samples.length'),i+1);
 assert.equal(tick('p.shiftClock.samples.at(-1)'),field);
 assert.ok(tick('load()')>before);
}
tick("doAction('log')");click('clock:home');
tick("fly(()=>mode==='station')");
assert.equal(tick('p.port'),'Leeds');
assert.equal(tick('JSON.stringify(contacts)'),'[]');
const data=record('return'),credits=tick('p.credits');
for(const choice of ['crew','wall']){
 tick("localStorage.setItem(slotKey(p.slot),"+JSON.stringify(data)+");doAction('slot:'+p.slot)");
 click('clock:'+choice);
 record(choice);
 tick("doAction('clock:crew');doAction('clock:wall')");
 assert.equal(tick('p.credits'),credits+5200);
 assert.equal(tick('p.shiftClock.choice'),choice);
}
