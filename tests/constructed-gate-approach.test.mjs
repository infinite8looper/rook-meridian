import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

const scene=`
 p.slot='free';arrive('Hamburg');
 function port(){return world.find(e=>e.kind==='gate'&&e.destination==='New Berlin')}
 function place(local){
  const gate=port();flight.pos=builtGatePoint(gate,local);
  flight.yaw=gate.yaw;flight.pitch=gate.pitch||0;flight.roll=gate.roll||0;
  flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
  flight.vel=[0,0,0];flight.throttle=flight.speed=0;
 }
`;

test('the strict gate sphere compares the pilot mount to HpDockMountA, including manual requests',()=>{
 const {run}=game();run(scene);
 run(`const gate=port();flight.yaw=flight.pitch=flight.roll=0;flight.direction=V.basis();
  gate.pos=builtGateDockMount.map(v=>-v);gate.yaw=gate.pitch=gate.roll=0;
  const offset=pilotHoleDockPoint([0,0,0]),pilotAt=r=>V.sub([r,0,0],offset);
  const ranges=[224.999,225,225.001].map(r=>inInteractionRange(gate,pilotAt(r)));
  const centerOnly=dist(pilotAt(225),builtGatePoint(gate,builtGateDockMount));
  flight.pos=pilotAt(225.001);interact(gate);const outside=!transit&&flight.auto===gate.id;
  manualFlight();flight.pos=pilotAt(224.999);interact(gate);const inside=transit?.e===gate;`);
 assert.deepEqual(Array.from(run('ranges')),[true,false,false]);
 assert.notEqual(run('centerOnly'),225);
 assert.ok(run('outside&&inside'));
});

for(const [side,start] of [['entrance',[0,0,-1400]],['rear',[0,0,1500]]]){
 test('a gate approach from the '+side+' reaches both measured fixes and admits without a hull impact',()=>{
  const {run}=game();run(scene);
  run(`place(${JSON.stringify(start)});maneuver('dock',port());
   const impact=resolveHullImpact;let hits=0;
   resolveHullImpact=(...args)=>{hits++;return impact(...args)};
   let outerMiss=Infinity,innerMiss=Infinity;
   for(let n=0;n<1800&&!transit;n++){
    updateFlight(.05);
    outerMiss=Math.min(outerMiss,dist(flight.pos,builtGatePoint(port(),builtGateDockPoint2)));
    innerMiss=Math.min(innerMiss,dist(flight.pos,builtGatePoint(port(),builtGateDockPoint1)));
   }
   const admitted=transit?.e===port()&&insideBuiltGateDock(port(),flight.pos);
   const throughFront=localWeaponAxis(V.sub(flight.pos,port().pos),V.basis(port().yaw,port().pitch,port().roll))[2]<-400;`);
  assert.ok(run('admitted&&throughFront'));
  assert.ok(run('outerMiss<10&&innerMiss<10'));
  assert.equal(run('hits'),0);
 });
}

test('the flank and pending gate admission survive reopening and yield to manual flight',()=>{
 const {run}=game();run(scene);
 run(`place([0,0,1500]);maneuver('dock',port());
  for(let n=0;n<400&&(!flight.builtApproach||flight.builtApproach.at<1);n++)updateFlight(.05);
  const before=JSON.stringify([flight.builtApproach,flight.pos,flight.vel]);
  save();startPilot('free');const after=JSON.stringify([flight.builtApproach,flight.pos,flight.vel]);
  const restored=flight.auto===port().id&&flight.autoMode==='dock';
  manualFlight();save();startPilot('free');const cancelled=!flight.auto&&!p.loc.builtApproach;`);
 assert.equal(run('before'),run('after'));
 assert.ok(run('restored&&cancelled'));
});

test('Go To and manual flybys inside the docking sphere leave the terminal unreserved',()=>{
 const {run}=game();run(scene);
 run(`place([1.539,1.793,-414]);updateFlight(.05);
  const flyby=!transit&&!port().builtDoor;
  maneuver('goto',port());updateFlight(.05);save();
  const pass=!transit&&!port().builtDoor&&!p.loc.builtApproach;
  maneuver('dock',port());const entered=transit?.e===port();`);
 assert.ok(run('flyby&&pass&&entered'));
});
