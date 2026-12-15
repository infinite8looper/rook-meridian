// Launch and fly the normal courses. Supply a hit on each selected contact
// so the test is independent of pointer input, then pull the actual ore.
import assert from 'node:assert/strict';
import {game} from './seed-chapter.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';

const folder=process.argv[2];
if(folder)mkdirSync(folder,{recursive:true});
const {run}=game(),tick=code=>run(code,180000);
tick(`Math.random=seeded('The last whistle');
 mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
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
 const before=tick('load()');
 tick(`applyProjectileImpact({who:'player',damage:90,ttl:1,vel:[0,0,100]},{entity:target(),point:target().pos});
  keyFlight('KeyB',{});for(let k=0;k<9;k++)beat()`);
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
