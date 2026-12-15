import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function start(){
 const {run}=game();
 run(`arrive('Kepler');spawnClock=1e6;p.asterTraffic={heartbeat:3,next:25};
 const gate=system=>laneRoutePort('gate:'+system);
 const group=()=>world.filter(e=>e.asterGroup===24&&!e.dead);
 const lead=()=>group().find(e=>e.asterSlot===0),reload=()=>{save();startPilot('free')};
 const stepThrough=()=>updateTransit(transit.duration-transit.age);
 const travelGate=system=>{transitStart(gate(system));stepThrough();reload();stepThrough();reload();stepThrough();reload()};
 function assemble(system){
  flight.pos=V.add(gate(system).pos,[260,0,-440]);flight.vel=[0,0,0];flight.speed=0;
  for(const e of group()){
   e.pos=V.add(gate(system).pos,[215,0,-400-e.asterSlot*140]);e.formedUp=true;
  }
  scanShip(lead());
 }
 for(const [slot,role] of ['transport','transport','escort'].entries()){
  const e=createAsterTrader(3,role,slot,24,true,true,gate('Colorado').pos.slice());
  e.asterLeg='gate';
 }
 const birth=lead().hullBirth;
 const cross=(system,follow)=>{
  assemble(system);
  if(follow)maneuver('formation',lead());else manualFlight();
  for(const e of group().reverse())departAsterFreight(e,gate(system));
  reload();
  if(!follow)ageAsterDispatches(7);
  travelGate(system);
 };
 const unload=port=>{
  for(const e of group()){
   unloadAsterDelivery(e,port.name);loadAsterReturn(e,port);e.routeDestination=asterTradeGate(e).id;
  }
  reload();
 };`);
 return run;
}
for(const follow of [true,false])test('the exchange calls at Verdant twice without duplicating a hull, '+(follow?'in formation':'on independent clearance'),()=>{
 const run=start();
 for(const [destination,port,next,good] of [
  ['Colorado','Pueblo Station','New York','Super Alloy'],
  ['New York','Fort Bush','Colorado','Construction Machinery'],
  ['Colorado','Pueblo Station','Kepler',null]
 ]){
  run(`cross('${destination}',${follow})`,30000);
  assert.equal(run('p.system'),destination);
  assert.equal(run("group().length"),3);
  assert.ok(run("lead().hullBirth===birth&&new Set(group().map(e=>e.asterSlot)).size===3&&!p.asterDispatches"));
  assert.equal(run('getE(flight.auto)===lead()'),follow);
  assert.ok(run(`group().every(e=>e.deliveryPort==='${port}'&&(e.exchangeGate||'Kepler')==='${next}'&&!e.backhaul)`));
  assert.ok(run(`lead().scanReport.destination==='${port}'`));
  run(`unload(laneRoutePort('${port}'))`);
  assert.ok(run(`group().every(e=>!e.scanReport&&e.backhaul&&asterTradeGate(e)===gate('${next}'))`));
  if(good)assert.ok(run(`group().every(e=>e.asterTrade==='transport'?e.cargo['${good}']>0:!Object.keys(e.cargo).length)`));
 }
 assert.ok(run(`cross('Kepler',${follow});p.system==='Kepler'&&lead().hullBirth===birth&&lead().asterReceiptDue&&!p.asterCrossing`,30000));
 assert.ok(run(`signAsterWaybill(lead(),'Ames Research Station');reload();
  const pages=p.notebook[p.asterWaybills[0].registration].waybills;
  pages.length===4&&pages.every((b,i)=>b.hullBirth===birth&&b.port===p.asterWaybills[i].port)&&
  pages.map(b=>b.port).join('/')==='Ames Research Station/Pueblo Station/Fort Bush/Pueblo Station'`));
});

test('a public timetable reveals no quantities and applies only to the southbound union carrier',()=>{
 const run=start();
 assert.ok(run("!lead().scanReport&&exchangeNotice(lead()).includes('Juniper')&&!exchangeNotice(lead()).includes('×')"));
 assert.ok(run("lead().asterOutbound=false;!exchangeNotice(lead())"));
 assert.ok(run("lead().asterOutbound=true;lead().faction='Kishiro Technologies';!exchangeNotice(lead())"));
 assert.ok(run("lead().faction='Universal Shipping';lead().chairRun=true;!exchangeNotice(lead())"));
});
