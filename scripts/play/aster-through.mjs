// Stage only the last kilometre of the Aster approach. After F4 the normal
// flight loop owns the crossing, lane selection, cruise and cargo handoff.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [direction,folder,group]=process.argv.slice(2);
assert.ok(['north','south'].includes(direction)&&folder,'Supply north or south and a fresh directory');
assert.ok(!group||['double','independent','exchange'].includes(group),'Optional third argument is double, independent or exchange');
if(group==='exchange')assert.equal(direction,'south','Meridian exchange ships fly south first');
const independent=group==='independent';
mkdirSync(folder,{recursive:true});
const {run}=game(),tick=s=>run(s,120000);
tick("mountViewer=()=>{};renderPortVista=()=>{};spawnClock=1e6");
tick(`arrive('Kepler');const outbound=${direction==='south'},double=${group==='double'};
 const gate=laneRoutePort(outbound?'gate:Colorado':'gate:Shikoku'),entry=asterLaneEnd(outbound,true);
 const dir=V.unit(V.sub(gate.pos,entry.pos)),frame=V.basis(Math.atan2(dir[0],dir[2]),Math.asin(dir[1]));
 const start=V.add(gate.pos,V.mul(dir,-1200));
 p.asterTraffic={heartbeat:3,next:32};
 const company=${group==='exchange'?"asterCarriers.indexOf('Universal Shipping')":0};
 const freighter=createAsterTrader(company,'transport',0,31,double,outbound,start);
 if(double)createAsterTrader(company,'transport',1,31,true,outbound,mountToWorld([0,-50,-300],start,frame,1));
 createAsterTrader(company,'escort',double?2:1,31,double,outbound,mountToWorld([72,12,-140],start,frame,1));
 const freight=()=>world.filter(e=>e.asterGroup===31&&!e.dead);
 for(const q of freight())Object.assign(q,{asterLeg:'gate',vel:V.mul(dir,85),yaw:Math.atan2(dir[0],dir[2]),pitch:Math.asin(dir[1]),roll:0});
 flight.pos=mountToWorld(asterPlayerSeat(freighter),start,frame,1);flight.vel=V.mul(dir,85);flight.speed=85;
 flight.direction=frame;flight.yaw=freighter.yaw;flight.pitch=freighter.pitch;flight.roll=flight.controlBank=0;
 freighter.health-=5;scanShip(freighter);
 if(double)scanShip(freight().find(e=>e.asterSlot===1));
 const registrations=freight().filter(e=>e.asterTrade==='transport').map(e=>({
  slot:e.asterSlot,key:JSON.stringify(['vessel',scannedVesselId(e)]),finish:String(npcHullFinish(e))
 }));
 const checkWear=()=>registrations.every(({slot,key,finish})=>{
  const hull=freight().find(e=>e.asterSlot===slot),record=p.notebook[key];
  return record&&String(record.hullFinish)===finish&&(!hull||String(npcHullFinish(hull))===finish);
 });
 const goods=JSON.stringify(freighter.cargo),birth=freighter.hullBirth;
 const carrier=()=>freight().find(e=>e.hullBirth===birth);
 const state=()=>JSON.stringify([mode,p.system,flight.auto!=null?flight.autoMode:null,transit?.passagePhase,!!transit?.formation,
  freight().map(e=>[e.asterSlot,e.hullBirth,e.health,e.pos,e.npcLane?.age,e.npcPort?.phase])]);
 const names=freight().filter(e=>e.asterTrade==='transport').map(e=>e.name);
 const delivered=()=>p.log.filter(line=>names.some(name=>line.startsWith(name+' · Cargo delivered'))).length;
 const solo=${independent};
 const phase=()=>transit?.passagePhase||(transit?.formation?'lane':
  p.system==='Kepler'?(flight.autoMode==='dock'?'clearance':solo&&!freight().length?'departed':'approach'):
  delivered()===(double?2:1)?'unloaded':delivered()?'second':carrier()?.npcPort?'berth':flight.cruise?'cruise':solo&&carrier()?.npcLane?'lane':solo&&carrier()?.cruise?'cruise':'arrival');
 const fly=()=>{for(let i=0;i<10&&mode==='flight';i++){gameClock+=.05;updateFlight(.05)}};
 if(solo){flight.vel=[0,0,0];flight.speed=flight.throttle=0}else maneuver('formation',freighter)`);

const seen=new Set();
for(let half=0;half<720;half++){
 const stage=tick('phase()');
 if(tick("mode!=='flight'"))console.log(half/2,tick("JSON.stringify([p.hull,p.log.slice(0,4),flight.pos,world.filter(q=>isHostile(q)&&dist(q.pos,flight.pos)<2000).map(q=>q.name)])"));
 assert.equal(tick('mode'),'flight',stage);
 if(!seen.has(stage)){
  seen.add(stage);
  console.log(half/2,stage,tick("DisplayNames.text(p.system+' · '+(p.asterCrossing?.port||gate.name))"));
  if(stage==='departed')assert.ok(tick("!flight.auto&&!p.asterCrossing&&p.asterDispatches.length===2"));
  if(stage==='in'&&independent){
   assert.ok(tick("!flight.auto&&!p.asterDispatches&&!p.asterReceipt&&freight().length===2&&carrier().scanReport.destination===p.asterCrossing.port&&JSON.stringify(npcCargo(carrier()))===goods"));
  }
  if(stage==='arrival'&&!independent){
   assert.ok(tick("freight().length===(double?3:2)&&getE(flight.auto)===carrier()&&carrier().scanReport.destination===p.asterCrossing.port&&JSON.stringify(npcCargo(carrier()))===goods"));
  }
  if(stage==='in'&&independent)tick("transit.arrivalOrder={target:chartHelmContact(laneRoutePort(p.asterCrossing.port)),kind:'localcourse'}");
  const before=tick('state()');
  tick('save()');
  const pilot=JSON.parse(tick("localStorage.getItem(slotKey(p.slot))"));
  writeFileSync(join(folder,stage+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}),{flag:'wx'});
  tick("startPilot('free')");
  assert.deepEqual(JSON.parse(tick('state()')),JSON.parse(before),stage);
  assert.ok(tick('checkWear()'),'Transport finish changed during '+stage);
  if(stage==='unloaded')break;
 }
 if(stage==='departed'&&tick("p.asterDispatches[0].age>=8"))tick("maneuver('dock',laneRoutePort('gate:'+gate.destination))");
 tick('fly()');
}
for(const stage of ['clearance','launch','out','in',independent?'departed':'arrival',direction==='north'?'lane':'cruise','berth','unloaded'])assert.ok(seen.has(stage),stage);
assert.ok(tick("delivered()===(double?2:1)&&(solo?flight.autoMode!=='formation':flight.auto==null)"));
assert.ok(tick("registrations.every(({key})=>p.notebook[key].waybills.length===1)"));
tick("openPage('log');doAction('freightbook:0')");
assert.ok(tick("page==='notebook'&&registrations.some(r=>r.key===notebookChoice)&&ui.innerHTML.includes('received')"));
