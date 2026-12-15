// Leave a real in-progress delivery, take the gate back to Aster, then
// return to meet the same carrier. Do not set elapsed time or move a hull.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [input,folder]=process.argv.slice(2);
assert.ok(input&&folder,'Supply an independent in.json and a fresh output directory');
const {pilot}=JSON.parse(readFileSync(input,'utf8'));
mkdirSync(folder,{recursive:true});
const {run}=game(),tick=code=>run(code,120000);
tick("mountViewer=()=>{};renderPortVista=()=>{};localStorage.setItem(slotKey('free'),"+JSON.stringify(JSON.stringify(pilot))+");startPilot('free')");
tick(`const system=p.system,port=p.asterCrossing.port;
 const first=world.find(e=>e.deliveryPort&&e.scanReport),mark=first.hullBirth;
 const carrier=()=>world.find(e=>e.hullBirth===mark&&!e.dead);
 const signed=()=>p.asterWaybills?.filter(w=>w.port===port&&w.carrier===first.name)||[];
 const stepFlight=()=>{for(let i=0;i<10&&mode==='flight';i++){
  if(!transit&&p.bats&&p.shield<maxShield()*.35&&!shieldCaseOffline())useSupply('bat');
  if(!transit&&p.bots&&p.hull<maxHull()*.65)useSupply('bot');
  gameClock+=.05;updateFlight(.05);
 }};
 const status=()=>JSON.stringify([mode,p.system,carrier()?.pos,carrier()?.npcLane?.age,carrier()?.npcPort?.phase,
  p.asterCalls?.map(c=>[c.age,c.ships.map(s=>s.hullBirth)]),signed(),p.asterReceipt?.lots]);`);

function record(stage,time){
 const before=tick('status()');
 const saved=JSON.parse(tick("save();localStorage.getItem(slotKey('free'))"));
 writeFileSync(join(folder,stage+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:saved}),{flag:'wx'});
 tick("startPilot('free')");
 assert.equal(tick('status()'),before,stage);
 console.log(time,stage,tick("DisplayNames.text(p.system)+' · '+(carrier()?.name||'')+' · '+signed().length"));
}
record('first',0);
assert.ok(tick("transit?.passagePhase==='in'"));
tick('manualFlight()');
let outbound=false,left=false,returned=false,delivered=false;
for(let i=1;i<=900;i++){
 tick('stepFlight()');
 assert.equal(tick('mode'),'flight',i/2+' '+tick('status()'));
 if(tick('!!transit'))continue;
 if(!outbound){
  assert.ok(tick("plotLocalCourse(laneRoutePort('gate:Kepler'),true)"));
  outbound=true;
 }else if(!left&&tick("p.system==='Kepler'")){
  assert.ok(tick(`!carrier()&&p.asterCalls?.some(c=>c.ships.some(s=>s.hullBirth===mark))&&
   asterFreightLog().includes('Last seen')&&!signed().length`),tick('status()'));
  record('away',i/2);left=true;
  assert.ok(tick("plotLocalCourse(laneRoutePort('gate:'+system),true)"));
 }else if(left&&!returned&&tick('p.system===system')){
  assert.ok(tick("!p.asterCalls&&(!carrier()||carrier().health===first.health)&&(!!carrier()||signed().length)"));
  record('returned',i/2);returned=true;
  assert.ok(tick("plotLocalCourse(laneRoutePort(port),false)"));
 }
 if(returned&&tick('signed().length')){
  assert.ok(tick(`signed().length===1&&signed()[0].lines[0].received===79&&
   p.asterReceipt.lots['Construction Machinery'].count===79`));
  record('signed',i/2);delivered=true;break;
 }
}
assert.ok(delivered,tick('status()'));
