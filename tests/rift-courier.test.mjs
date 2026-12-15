import assert from 'node:assert/strict';
import test from 'node:test';
import {courierFlight} from '../scripts/play/rift-courier.mjs';

test('freight keeps moving on the tick of a route turn and as it catches the fold',()=>{
 for(const hz of [30,60,120]){
  const run=courierFlight('rill');
  run(`const e=leader(),stepTime=1/${hz},bend=route.segments[0][1];
   e.packetLeg=0;e.pos=bend.slice();
   e.vel=V.mul(V.unit(V.sub(bend,route.segments[0][0])),90);
   flyWalkerPacket(e,stepTime);`);
  assert.ok(run("e.packetLeg===1&&dist(e.pos,bend)>70*stepTime"));
  run(`const start=V.sub(origin,V.mul(axis,19));
   e.packetLeg=route.segments.length;e.pos=start.slice();e.vel=V.mul(axis,28);
   flyWalkerPacket(e,stepTime);`);
  assert.ok(run("dist(e.pos,start)>23*stepTime&&V.dot(e.vel,axis)>21"));
  run(`flyWalkerPacket(e,.987-stepTime);reload();flyWalkerPacket(leader(),.03)`);
  assert.ok(run("Math.abs(leader().packetPassage.age-.017)<1e-7&&V.dot(leader().vel,axis)>0"));
 }
});

function enterFold(run){
 run(`for(let i=0;i<100&&leader();i++)flyWalkerPacket(leader(),dt);
  const mouth=laneRoutePort(route.fold);
  transitStart(mouth);`);
 assert.equal(run('transit.passagePhase'),'out');
}
function exitMouth(run){
 run(`while(transit&&transit.passagePhase!=='in')updateTransit(transit.duration-transit.age);
  updateTransit(1.65)`);
 assert.equal(run('transit.passagePhase'),'in');
}
const finish='updateTransit(transit.duration-transit.age)';

for(const side of ['rill','crowfoot']){
 test(side+' keeps its own hull, fittings and loaded goods across an interrupted crossing',()=>{
  const run=courierFlight(side);
  run('go(18);reload()');
  assert.ok(run('leader()?.packetPassage&&getE(flight.auto)===leader()'));
  run('for(let i=0;i<60&&!p.riftPackets;i++)go(1);reload()');
  assert.ok(run("flight.autoMode==='dock'&&p.riftPackets[0].follow&&!transit"));
  run('go(50)');
  assert.equal(run('transit?.passagePhase'),'out');
  run('reload()');
  assert.ok(run('pendingCourier()'));
  exitMouth(run);
  run('reload()');
  assert.match(run('arrivalWatchPanel()'),/leaves courier formation/i);
  run(finish);
  assert.ok(run("flight.autoMode==='formation'&&getE(flight.auto)===leader()&&target()===leader()"));
  assert.ok(run("!p.riftPackets&&registry===identity(leader())&&!hits"));
  run('scanShip(leader());reload()');
  assert.ok(run("getE(flight.auto)===leader()&&registry===identity(leader())&&bill()?.arrival===bill()?.departure"));
  assert.match(run('scannedFittings(p.notebook[bookKey])'),/Outbound scan.*Inbound scan.*Formation/);
  run('pilotCommand("manual");reload()');
  assert.ok(run('!flight.auto&&leader()'));
 });
}

test('the chart can order a physical return instead of following the courier',()=>{
 const run=courierFlight('rill');
 enterFold(run);exitMouth(run);
 run("doAction('map');queueArrivalOrder(transit.e,'contactdock');reload();const returnFold=transit.e;"+finish);
 assert.ok(run("!pendingCourier()&&flight.autoMode==='dock'&&getE(flight.auto)===returnFold&&leader()"));
});

test('taking the return course and then cancelling leaves manual flight after the tunnel',()=>{
 const run=courierFlight('rill');
 enterFold(run);exitMouth(run);
 run("doAction('map');queueArrivalOrder(transit.e,'contactdock')");
 assert.ok(run('transit.arrivalOrder&&!pendingCourier()'));
 run("pilotCommand('manual');reload();"+finish);
 assert.ok(run('!flight.auto&&leader()'));
});

for(const phase of ['out','in']){
 test('release the courier during '+phase+' transit and resume manually',()=>{
  const run=courierFlight('crowfoot');
  enterFold(run);
  if(phase==='in')exitMouth(run);
  assert.ok(run("pendingCourier()&&pilotControlState('manual',null,null).available"));
  run("pilotCommand('manual');reload()");
  assert.ok(run('!pendingCourier()'));
  if(phase==='out')exitMouth(run);
  run(finish);
  assert.ok(run('!flight.auto&&registry===identity(leader())'));
 });
}

test('an independent pilot can follow the same courier for 45 seconds without joining',()=>{
 const run=courierFlight('rill');
 run(`pilotCommand('manual');departRiftPacket(ship0,fold);ageRiftPackets(45);
  p.riftPackets.push(null,{age:0});transitStart(fold)`);
 exitMouth(run);run(finish);
 assert.ok(run('!flight.auto&&registry===identity(leader())&&!p.riftPackets'));
});

test('a pilot can cancel before the formation engages the hole and keep manual control',()=>{
 const run=courierFlight('rill');
 run("departRiftPacket(ship0,fold);pilotCommand('manual');reload();go(3)");
 assert.ok(run('!flight.auto&&!transit&&!p.riftPackets[0].follow'));
});

test('an expired, diverted, or mission flight never transfers a ship',()=>{
 for(const change of ['ageRiftPackets(45.01)','receiveRiftPackets(p.system,null)','p.mission={};ageRiftPackets(.1)']){
  const run=courierFlight('crowfoot');
  run("departRiftPacket(ship0,fold)");
  assert.ok(run('p.riftPackets?.[0].follow'));
  run(change);
  assert.ok(run('!p.riftPackets'));
 }
});

test('a scanned arrival is only confirmed at the right berth within sensor range',()=>{
 const run=courierFlight('rill');
 enterFold(run);exitMouth(run);run(finish);
 run(`const courier=leader(),pier=laneRoutePort(packetRoute(courier).hub);
  scanShip(courier);confirmCourierBerth(courier,fold);
  flight.pos=[0,75000,0];confirmCourierBerth(courier,pier);`);
 assert.ok(run('!bill().berthed'));
 run(`flight.pos=V.add(pier.pos,[50,0,0]);courier.pos=pier.pos.slice();confirmCourierBerth(courier,pier);
  courier.packetOutbound=true;courier.cargo={Water:5};scanShip(courier);reload();`);
 assert.ok(run("bill().departure.includes('Water')&&p.notebook[bookKey].courier[1].berthed"));
});
