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
  gate.pos=builtGateDockMount.map((v,i)=>(i===0?131072:0)-v);gate.yaw=gate.pitch=gate.roll=0;
  const offset=pilotHoleDockPoint([0,0,0]),pilotAt=r=>V.sub([131072,0,-r],offset);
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
  const sign=start[2]>0?-1:1;
  run(`const sign=${sign};place(${JSON.stringify(start)});maneuver('dock',port());
   const impact=resolveHullImpact;let hits=0;
   resolveHullImpact=(...args)=>{hits++;return impact(...args)};
   let outerMiss=Infinity,innerMiss=Infinity;
   for(let n=0;n<1800&&!transit;n++){
    updateFlight(.05);
    outerMiss=Math.min(outerMiss,dist(flight.pos,builtGatePoint(port(),builtGateFacePoint(builtGateDockPoint2,sign))));
    innerMiss=Math.min(innerMiss,dist(flight.pos,builtGatePoint(port(),builtGateFacePoint(builtGateDockPoint1,sign))));
   }
   const admitted=transit?.e===port()&&insideBuiltGateDock(port(),flight.pos);
   const throughFace=localWeaponAxis(V.sub(flight.pos,port().pos),V.basis(port().yaw,port().pitch,port().roll))[2]*sign<-400;`);
  assert.ok(run('admitted&&throughFace'));
  assert.ok(run('outerMiss<10&&innerMiss<10'));
  assert.equal(run('hits'),0);
 });
}

test('the selected face and pending gate admission survive reopening and yield to manual flight',()=>{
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

for(const side of [-1,1]){
 test('the Alaska gate crosses perpendicular from local Z sign '+side+' and resumes mid-launch',()=>{
  const {run}=game();
  run(`p=newPilot('free');p.system='New York';p.port=null;p.concordClearance=true;p.hearthSurvey=1;
   spawnLocal();enterFlight();
   const mouth=()=>laneRoutePort('gate:Alaska'),b=V.basis(mouth().yaw,mouth().pitch,mouth().roll),side=${side};
   flight.pos=builtGatePoint(mouth(),[15,12,side*350]);
   const forward=V.unit(V.add(V.mul(b[2],-side),V.mul(b[0],.445)));
   flight.yaw=Math.atan2(forward[0],forward[2]);flight.pitch=Math.asin(forward[1]);flight.direction=V.basis(flight.yaw,flight.pitch);
   flight.vel=[0,0,0];flight.throttle=flight.speed=0;focusId=mouth().id;
   const clearance=concordGateRestriction(mouth());keyFlight('F3',{});const signed=transit?.travelSign;
   const tick=n=>{for(let i=0;i<n;i++)updateFlight(1/120)};
   tick(72);const before=[flight.pos,flight.vel,...flight.direction],age=transit.age;
   save();startPilot('free');const restored=age===transit.age&&[flight.pos,flight.vel,...flight.direction].every((v,i)=>dist(v,before[i])<1e-10);
   let z=side,angle,velocity,pass;
   while(transit?.passagePhase==='launch'){
    tick(1);const local=localWeaponAxis(V.sub(flight.pos,mouth().pos),b);
    if(z*side>0&&local[2]*side<=0){
     angle=V.dot(flight.direction[2],V.mul(b[2],-side));velocity=V.dot(V.unit(flight.vel),V.mul(b[2],-side));pass=local;
    }
    z=local[2];
   }`);
  assert.ok(run('!clearance&&signed===-side&&restored'));
  assert.ok(run('angle>1-1e-10&&velocity>1-1e-10&&Math.hypot(pass[0]-gateJumpExit[0],pass[1]-gateJumpExit[1])<1e-8'));
 });
}

test('an obstructed or off-axis mount cannot initiate a forced flight through the casing',()=>{
 const {run}=game();run(scene);
 run(`const gate=port();place([160,0,350]);const offAxis=insideBuiltGateDock(gate,flight.pos)&&!builtGatePassageClear(gate,flight.pos);
 place([0,0,350]);const inBore=builtGatePassageClear(gate,flight.pos);
 const obstruction=add('rock','Loose slab',builtGatePoint(gate,[0,0,130]),{r:18});
 focusId=gate.id;keyFlight('F3',{});const waited=!transit&&flight.auto===gate.id;
 obstruction.dead=true;
 updateFlight(.02);`);
 assert.ok(run('offAxis&&inBore&&waited&&transit?.travelSign===-1'));
});

test('F3 checks crossing ships at the accelerating pilot’s arrival time on both faces',()=>{
 for(const side of [-1,1])for(const lead of [0,.375]){
  const {run}=game();run(scene);
  run(`const face=${side},lead=${lead},gate=port(),b=V.basis(gate.yaw,gate.pitch,gate.roll);
   place([gateJumpExit[0],gateJumpExit[1],face*420]);
   const exit=builtGatePoint(gate,builtGateFacePoint(gateJumpExit,-face)),cross=V.mix(flight.pos,exit,.25);
   const velocity=V.mul(b[0],face*200);
   const cutter=add('traffic','Crossing cutter',V.sub(cross,V.mul(velocity,.75-lead)),{r:7,scale:2,model:1,vel:velocity});
   focusId=gate.id;keyFlight('F3',{});`);
  assert.equal(run('transit?.passagePhase===\'launch\''),lead>0);
  if(!lead){assert.ok(run('flight.auto===gate.id'));run('cutter.dead=true;updateFlight(.01)');assert.ok(run("transit?.passagePhase==='launch'"))}
 }
});

test('both gateside launch curves check the fitted ship against rocks and loading-arm plates',()=>{
 for(const face of [-1,1])for(const kind of ['rock','arm']){
  const {run}=game();run(scene);
  run(`const face=${face},gate=port(),rig='${kind}';place([55,0,85*face]);
   const basis=V.basis(gate.yaw,gate.pitch,gate.roll),axis=V.mul(basis[2],-face);
   const end=builtGatePoint(gate,builtGateFacePoint(gateJumpExit,-face)),start=flight.pos;
   const delta=V.sub(end,start),depth=V.dot(delta,axis),along=V.mul(axis,depth),across=V.sub(delta,along);
   const ease=.45**2,u=ease/(.85*85/depth),curve=V.add(start,V.add(V.mul(along,ease),V.mul(across,u*(2-u))));
   const offset=[-2.15*12,-.39*12,0];
   const fixed=rig==='arm'?add('wreck','Loading arm',V.sub(curve,offset),{r:40,scale:12,supplyArm:true}):
    add('rock','Debris',curve,{r:4,scale:2.5});
   focusId=gate.id;keyFlight('F3',{});const blocked=!transit&&flight.auto===gate.id;
   fixed.pos=rig==='arm'?V.add(fixed.pos,[0,26,0]):V.mix(start,end,ease);
   updateFlight(.01);`);
  assert.ok(run('blocked'),kind+' strike on '+face);
  assert.ok(run("transit?.passagePhase==='launch'"),kind+' clearance on '+face);
 }
});
