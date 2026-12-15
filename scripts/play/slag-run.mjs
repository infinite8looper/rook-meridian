// Use the entry save made by two-whites.mjs. Steer every gate, request
// docking, file the first win and enter the long event on the same pilot.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [entry,folder]=process.argv.slice(2);
if(!folder)throw Error('Supply the Founders entry.json and a fresh output directory.');
mkdirSync(folder,{recursive:true});
const {run}=game(),tick=s=>run(s,120000);
function take(name){
 tick('save()');
 const pilot=JSON.parse(tick("localStorage.getItem(slotKey(p.slot))"));
 writeFileSync(join(folder,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}),{flag:'wx'});
}
const {pilot}=JSON.parse(readFileSync(entry,'utf8'));
tick("mountViewer=()=>{};renderPortVista=()=>{};localStorage.setItem(slotKey('free'),"+JSON.stringify(JSON.stringify(pilot))+");startPilot('free');");
tick(`
const heat=()=>p.mission.trial,gate=i=>wagerGate(i);
function flyLeg(){
 const race=heat(),index=race.passed;
 let j=0;
 while(mode==='flight'&&race.phase==='lap'&&race.passed===index&&j++<1900){
  const f=flight,g=gate(index),b=V.basis(f.yaw,f.pitch,f.roll-(f.controlBank||0));
  const lead=index<21&&dist(f.pos,g.pos)<f.speed*.55;
  const aim=lead?gate(index+1):g;
  const d=V.sub(aim.pos,f.pos),lag=Math.min(.56,V.len(d)/Math.max(1,f.speed)*.68);
  const x=V.dot(d,b[0]),y=V.dot(d,b[1]),z=Math.max(35,V.dot(d,b[2]));
  const gain=f.cruise?4.9:2.5;
  stick.active=true;stick.x=clamp(gain*Math.atan2(x-lag*V.dot(f.vel,b[0]),z),-1,1);
  stick.y=clamp(-gain*Math.atan2(y-lag*V.dot(f.vel,b[1]),z)/.85,-1,1);
  stick.throttle=1;stick.boost=!f.cruise;
  if(!f.cruise&&!f.charge&&!p.cruiseDisabled)toggleCruise();
  gameClock+=1/60;updateFlight(1/60);
  if(race.missed===index)break;
 }
 return JSON.stringify([mode,race.phase,race.passed,race.rivalPassed,race.elapsed.toFixed(2),race.reason,race.missed,Math.round(flight.speed),Math.round(dist(flight.pos,gate(index).pos)),race.whiteTrace]);
}
`);
function lap(prefix){
 for(let i=0;i<22;i++){
  const read=JSON.parse(tick('flyLeg()'));
  console.log(prefix,JSON.stringify(read));
  assert.equal(read[2],i+1);
  if(i===15||i===20)take(prefix+(i===15?'-bank':'-flag'));
 }
 assert.equal(tick('heat().phase'),'finished');
 tick(`stick.active=stick.boost=false;stick.x=stick.y=stick.throttle=0;
  if(flight.cruise||flight.charge)toggleCruise();
  maneuver('dock',laneRoutePort('Battleship Wager'));`);
 for(let i=0;i<18&&tick("mode==='flight'");i++){
  console.log(tick(`for(let j=0;j<600&&mode==='flight';j++){gameClock+=1/60;updateFlight(1/60)}
   JSON.stringify([mode,flight.autoMode,Math.round(dist(flight.pos,laneRoutePort('Battleship Wager').pos)),flight.speed])`));
 }
 tick("if(mode==='approach')finishApproach()");
 assert.ok(tick("mode==='station'&&trialDeskReady()"));
 take(prefix+'-card');
 tick("doAction('trialreceipt')");
 assert.ok(tick('!p.mission&&slagRunQualified()'));
}
function start(prefix,action){
 tick("doAction('"+action+"');finishApproach();maneuver('goto',trialMark(heat()))");
 for(let i=0;i<18&&tick("heat().phase!=='lap'");i++){
  tick("for(let j=0;j<300&&heat().phase!=='lap';j++){gameClock+=1/60;updateFlight(1/60)}");
  if(i===0){
   take(prefix+'-approach');
   tick("startPilot('free')");
  }
 }
 assert.ok(tick("heat().phase==='lap'&&!flight.auto&&V.dot(flight.direction[2],V.unit(V.sub(gate(0).pos,flight.pos)))>.9999"));
 take(prefix);
 lap(prefix);
}
tick("doAction('quay:fit')");
start('founders','hollisheat');
tick("doAction('log');doAction('quay:keep');doAction('back');save();startPilot('free');stationPage('concourse')");
assert.ok(tick("p.quayPair.lamps.vote==='keep'&&ui.innerHTML.includes('hollisheat:long')"));
take('entry');
start('long','hollisheat:long');
assert.equal(tick('Object.keys(p.trialRecords).length'),2);
console.log(tick('JSON.stringify(p.trialRecords)'));
take('both');
