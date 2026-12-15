import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function pilot(){
 const {run}=game();
 run(`arrive('Omega-7');mountViewer=()=>{};renderer.card=()=>{};
 const rig=()=>world.find(e=>e.walkerRig===0);
 const fit=size=>p.ship=U.ships.findIndex(h=>h.mooring===size);
 const finish=()=>{for(let i=0;i<900&&mode==='approach';i++)approachFrame(.05)};
 const seq=()=>JSON.stringify([flight.sequence.kind,flight.sequence.t,flight.sequence.port.name,flight.pos,flight.vel]);
 const reopen=()=>{save();startPilot('free')};`);
 return run;
}
test('four working hulls place both freight seats on their exact local axes, including both outer controls',()=>{
 const run=pilot();
 assert.ok(run(`world.filter(guildMoor).every(e=>['medium','large'].every(size=>{
  fit(size);const f=berthFrame(e),axes=V.basis(e.yaw),q=size==='medium'?[.154328,.578537,115.852715,416.887482,469.377960]:[.154333,130.884949,115.852715,419.527496,472.296906];
  return dist(f.mouth,mountToWorld(q.slice(0,3),e.pos,axes,1))<.000001&&
   dist(f.entry,mountToWorld([q[0],q[1],q[3]],e.pos,axes,1))<.000001&&dist(f.exit,mountToWorld([q[0],q[1],q[4]],e.pos,axes,1))<.000001;
 }))&&world.filter(e=>e.saffronStacked).length===4&&world.filter(e=>e.walkerRig>=4).every(e=>!guildMoor(e))`));
 assert.ok(run(`const legacy=Landmarks.walkerMiner(0),stacked=Landmarks.walkerMiner(0,true);
  legacy!==stacked&&meshContact(legacy,[20,-3,70],[0,0,-1],3)&&!meshContact(stacked,[20,-3,70],[0,0,-1],3)`));
});
test('a freighter cold-continues approach and launch and trades silver on each collar generation',()=>{
 for(const vintage of [0,1]){
  const run=pilot();
  run(`p.saffronMiningSurvey=${vintage};spawnLocal(true);fit('large');
   flight.pos=berthFrame(rig()).exit.slice();focusId=rig().id;keyFlight('F3',{});approachFrame(.4);`);
  const before=run('seq()');run('reopen()');assert.equal(run('seq()'),before);
  assert.ok(run(`finish();const start=p.credits,idx=U.goods.findIndex(g=>g.name==='Silver'),ask=quoteAt(U.goods[idx]).buy;
   doAction('pickware:'+idx);doAction('transact');reopen();p.cargo.Silver===1&&p.credits===start-ask&&
   dockedWalkerRig()===rig()&&!!rig().saffronStacked===Boolean(${vintage})`));
  run("doAction('launch');approachFrame(.55)");const lifting=run('seq()');run('reopen()');assert.equal(run('seq()'),lifting);
  assert.ok(run("finish();mode==='flight'&&p.cargo.Silver===1&&dist(flight.pos,berthFrame(rig()).exit)<.00001"));
 }
});
test('pre-survey Continue retains both an occupied side collar and the cargo aboard its NPC, then changes geometry on re-entry',()=>{
 const run=pilot();
 run(`p.saffronMiningSurvey=0;spawnLocal(true);fit('large');p.port=rig().name;stationPage('market');
  p.claimTraffic={next:1,wait:{}};const train=createClaimTrain(0,0,0,rig().pos.slice(),true);
  const frame=claimFreightFrame(rig(),0,train);train.pos=frame.exit.slice();beginClaimTransfer(train,rig(),0);
  for(let i=0;i<200&&train.claimVisit.phase!=='load';i++)advanceClaimTransfer(train,rig(),.1);
  advanceClaimTransfer(train,rig(),3);
  const previous=JSON.stringify([train.pos,train.vel,train.cargo,train.claimVisit,berthFrame(rig()).mouth]);
  save();const old=readStore(slotKey('free'));delete old.saffronMiningSurvey;localStorage.setItem(slotKey('free'),JSON.stringify(old));startPilot('free');`);
 assert.ok(run(`const restored=world.find(e=>e.claimTrain);!rig().saffronStacked&&mode==='station'&&
  previous===JSON.stringify([restored.pos,restored.vel,restored.cargo,restored.claimVisit,berthFrame(rig()).mouth])`));
 assert.ok(run(`advanceClaimTransfer(restored,rig(),.1);dist(restored.pos,claimFreightFrame(rig(),0,restored).inside)<.001&&
  !portCorridorBusy(rig())&&(fit('medium'),portCorridorBusy(rig()))`));
 assert.ok(run(`p.port=null;arrive('Stuttgart');arrive('Omega-7');rig().saffronStacked&&!world.some(e=>e.haulSlot===0&&e.claimVisit)`));
});

test('a bond carrier owns its exit through release and cannot retake an inbound pilot’s rail',()=>{
 const run=pilot();
 run(`arrive('Omega-11');
  const port=laneRoutePort('Solarius Station'),slot=saffronBaySlot(port);
  const frame=saffronBayFrame(port,slot),carrier={id:123456,claimArmored:true,pos:frame.exit.slice()};
  world=[port,carrier];
  const hold=d=>finalBerthTraffic(port,frame.exit,d);
  const visit=carrier.claimVisit={port:port.name,slot,phase:'unload'};`);
 assert.ok(run('!hold(361)&&!flight.portRequest'));
 assert.ok(run('hold(360)===carrier&&flight.portRequest.kind==="inbound"'));
 assert.ok(run('const t=flight.portRequest.ticket;visit.phase="release";hold(280)===carrier&&flight.portRequest.ticket===t'));
 assert.ok(run('visit.slot=1-slot;!hold(280)'));
 assert.ok(run('carrier.claimVisit=null;!hold(280)&&freeClaimMoor(port,carrier)===1-slot'));
 assert.ok(run('clearPortRequest();freeClaimMoor(port,carrier)===slot'));
 assert.ok(run('!hold(350)&&flight.portRequest.ticket>t&&freeClaimMoor(port,carrier)===1-slot'));
});

test('a tilted freight rail releases stern first, turns in full and eases into thrust',()=>{
 const run=pilot();
 run(`const port=laneRoutePort('Freistadt Base');
  port.pitch=.32;port.roll=.29;
  const car=createClaimTrain(0,0,0,port.pos.slice(),false);
  const b=claimFreightFrame(port,0,car);
  const duration=freightLatchTime+9;
  car.claimVisit={phase:'release',slot:0,duration,age:0};
  const progress=q=>{
   const age=freightLatchTime+9*q;
   advanceClaimTransfer(car,port,age-car.claimVisit.age);
   return npcDrivePower(car);
  };
  const along=()=>V.dot(b.axis,V.basis(car.yaw,car.pitch)[2]);`);
 assert.ok(run('progress(.3)===0&&along()<-.999&&V.dot(car.vel,b.axis)>0'));
 assert.ok(run('progress(.7)===0&&Math.abs(along())<.05'));
 assert.ok(run('progress(.95)===0&&along()>.99999'));
 assert.ok(run('const warming=progress(.975);warming>0&&progress(1)>warming&&!car.claimVisit&&along()>.99999'));
});
