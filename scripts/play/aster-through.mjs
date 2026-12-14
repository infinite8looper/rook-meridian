// Stage only the last kilometre of the Aster approach. After F4 the normal
// flight loop owns the crossing, lane selection, cruise and cargo handoff.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [direction,folder,group]=process.argv.slice(2);
assert.ok(['north','south'].includes(direction)&&folder,'Supply north or south and a fresh directory');
assert.ok(!group||group==='double','Optional third argument is double');
mkdirSync(folder,{recursive:true});
const {run}=game(),tick=s=>run(s,120000);
tick("mountViewer=()=>{};renderPortVista=()=>{};spawnClock=1e6");
tick(`arrive('Kepler');const outbound=${direction==='south'},double=${group==='double'};
 const gate=laneRoutePort(outbound?'gate:Colorado':'gate:Shikoku'),entry=asterLaneEnd(outbound,true);
 const dir=V.unit(V.sub(gate.pos,entry.pos)),frame=V.basis(Math.atan2(dir[0],dir[2]),Math.asin(dir[1]));
 const start=V.add(gate.pos,V.mul(dir,-1200));
 p.asterTraffic={heartbeat:3,next:32};
 const freighter=createAsterTrader(0,'transport',0,31,double,outbound,start);
 if(double)createAsterTrader(0,'transport',1,31,true,outbound,mountToWorld([0,-50,-300],start,frame,1));
 createAsterTrader(0,'escort',double?2:1,31,double,outbound,mountToWorld([72,12,-140],start,frame,1));
 const freight=()=>world.filter(e=>e.asterGroup===31&&!e.dead);
 for(const q of freight())Object.assign(q,{asterLeg:'gate',vel:V.mul(dir,85),yaw:Math.atan2(dir[0],dir[2]),pitch:Math.asin(dir[1]),roll:0});
 flight.pos=mountToWorld(asterPlayerSeat(freighter),start,frame,1);flight.vel=V.mul(dir,85);flight.speed=85;
 flight.direction=frame;flight.yaw=freighter.yaw;flight.pitch=freighter.pitch;flight.roll=flight.controlBank=0;
 freighter.health-=5;scanShip(freighter);
 const goods=JSON.stringify(freighter.cargo),birth=freighter.hullBirth;
 const carrier=()=>freight().find(e=>e.hullBirth===birth);
 const state=()=>JSON.stringify([mode,p.system,flight.auto!=null?flight.autoMode:null,transit?.passagePhase,!!transit?.formation,
  freight().map(e=>[e.asterSlot,e.hullBirth,e.health,e.pos,e.npcLane?.age,e.npcPort?.phase])]);
 const delivered=()=>p.log.filter(line=>line.includes('Cargo delivered')).length;
 const phase=()=>transit?.passagePhase||(transit?.formation?'lane':
  p.system==='Kepler'?(flight.autoMode==='dock'?'clearance':'approach'):
  delivered()===(double?2:1)?'unloaded':delivered()?'second':carrier()?.npcPort?'berth':flight.cruise?'cruise':'arrival');
 const fly=()=>{for(let i=0;i<10&&mode==='flight';i++){gameClock+=.05;updateFlight(.05)}};
 maneuver('formation',freighter)`);

const seen=new Set();
for(let half=0;half<720;half++){
 const stage=tick('phase()');
 assert.equal(tick('mode'),'flight',stage);
 if(!seen.has(stage)){
  seen.add(stage);
  console.log(half/2,stage,tick("DisplayNames.text(p.system+' · '+(p.asterCrossing?.port||gate.name))"));
  if(stage==='arrival'){
   assert.ok(tick("freight().length===(double?3:2)&&getE(flight.auto)===carrier()&&carrier().scanReport.destination===p.asterCrossing.port&&JSON.stringify(npcCargo(carrier()))===goods"));
  }
  const before=tick('state()');
  tick('save()');
  const pilot=JSON.parse(tick("localStorage.getItem(slotKey(p.slot))"));
  writeFileSync(join(folder,stage+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}),{flag:'wx'});
  tick("startPilot('free')");
  assert.deepEqual(JSON.parse(tick('state()')),JSON.parse(before),stage);
  if(stage==='unloaded')break;
 }
 tick('fly()');
}
for(const stage of ['clearance','launch','out','in','arrival',direction==='north'?'lane':'cruise','berth','unloaded'])assert.ok(seen.has(stage),stage);
assert.ok(tick("p.log.some(line=>line.includes('Cargo delivered'))&&flight.auto==null"));
