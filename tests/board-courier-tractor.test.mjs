import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function dispatch(variant){
 const {run}=game();
 run(`mountViewer=()=>{};const home=world.find(e=>e.kind==='station');p.port=home.name;mode='station';
  let job;for(boardSeed=0;!job&&boardSeed<800;boardSeed++)job=jobs().find(j=>j.kind==='Courier'&&j.steps[0].variant===${variant});
  startMission('job',0,job);finishApproach();const state=()=>p.mission?.courier,caseInSpace=()=>world.find(e=>e.courierPacket&&!e.dead);
  const mover=e=>{flight.pos=V.add(e.pos,[0,0,-40]);flight.vel=[0,0,0];flight.throttle=flight.speed=0;focusId=e.id};
  const lighter=()=>world.find(e=>e.courierRole==='loader'),open=()=>{mover(lighter());keyFlight('KeyP',{})};
  const pull=(target=true)=>{focusId=caseInSpace().id;keyFlight('KeyB',{shiftKey:target})};
  const reopen=()=>{save();startPilot('free');flight.throttle=flight.speed=0};
  const snapshot=()=>JSON.stringify([caseInSpace().pos,caseInSpace().vel,caseInSpace().yaw,caseInSpace().pitch,caseInSpace().roll,
   caseInSpace().health,caseInSpace().tractor,state().releaseAge]);`);
 return run;
}
for(const [v,item] of ['Signed weighbill','Theatre roster','Sealed deposition'].entries()){
 test(item+' stays outside the hold through clamp release, beam travel and the saved physical haul',()=>{
  const run=dispatch(v);
  run(`mover(caseInSpace());pull();const latched=caseInSpace().stowed&&!caseInSpace().tractor;
   open();updateCourier(.69);pull();const opening=!caseInSpace().tractor;
   updateCourier(.02);flight.pos=V.add(caseInSpace().pos,[0,0,-905]);pull(${v!==1});updateSalvageTractor(.2);
   damageCourierPacket(caseInSpace(),5);const reach=snapshot(),reachOnly=caseInSpace().tractor?.reach===400&&caseInSpace().tractor.haul===null;
   reopen();const first=reach===snapshot()&&caseInSpace().health===31;
   const start=caseInSpace().pos.slice();updateCourier(.57);updateSalvageTractor(.57);
   const mid=snapshot(),hauling=caseInSpace().towedCase&&caseInSpace().tractor?.haul>0&&caseInSpace().tractor.haul<1&&dist(start,caseInSpace().pos)>100;
   const waiting=load()===0&&!state().aboard&&step().kind==='courierLoad';reopen();`);
  assert.ok(run("latched&&opening&&reachOnly&&first&&hauling&&waiting&&mid===snapshot()&&flight.tractorTargets.size===1"));
  assert.ok(run(`updateSalvageTractor(1.01);reopen();state().aboard&&courierLoad()===1&&load()===1&&p.mission.step===1&&
   !caseInSpace()&&p.log.filter(line=>line.includes('${item} · seal')&&line.endsWith(' loaded')).length===1`));
 });
}
test('a snapped courier packet retains the tow offset and remaining ejection drift across sector visits',()=>{
 const run=dispatch(0);
 run(`open();updateCourier(1);flight.pos=V.add(caseInSpace().pos,[0,0,-850]);
  pull();updateSalvageTractor(.78);const towed=caseInSpace().pos.slice();
  flight.pos=V.add(towed,[0,0,-1600]);updateSalvageTractor(.03);const snapped=!caseInSpace().tractor&&!state().aboard;
  const oldAge=state().releaseAge;updateCourier(.4);const expected=V.add(towed,V.mul(state().ejectAxis,courierDrift(oldAge+.4)-courierDrift(oldAge)));
  const actual=caseInSpace().pos.slice();const origin=p.system;arrive(job.system);arrive(origin);reopen();`);
 assert.ok(run("snapped&&dist(actual,expected)<1e-8&&dist(caseInSpace().pos,expected)<1e-8&&!caseInSpace().tractor&&!load()"));
 run("mover(caseInSpace());pull();updateSalvageTractor(1.3)");
 assert.ok(run("!caseInSpace()&&p.mission.step===1&&courierLoad()===1"));
});
test('leaving the loading sector during a haul disconnects the beam and preserves the case for a return flight',()=>{
 const run=dispatch(1);
 run(`open();updateCourier(1);flight.pos=V.add(caseInSpace().pos,[0,0,-800]);pull();updateSalvageTractor(.74);
  const pos=caseInSpace().pos.slice(),origin=p.system;arrive(job.system);reopen();arrive(origin);reopen();`);
 assert.ok(run("dist(caseInSpace().pos,pos)<1e-8&&caseInSpace().towedCase&&!caseInSpace().tractor&&!state().aboard&&p.mission.step===0"));
 assert.equal(run("world.filter(e=>!e.dead&&e.courierPacket).length"),1);
});
test('a full hold or destruction of the towed case prevents dispatch pickup',()=>{
 const run=dispatch(2);
 run(`open();updateCourier(.9);mover(caseInSpace());p.cargo.Water=holdSize();pull();const full=!caseInSpace().tractor;
  delete p.cargo.Water;pull();updateSalvageTractor(.3);p.cargo.Water=holdSize();updateSalvageTractor(2);
  const bounced=!caseInSpace().tractor&&!state().aboard&&p.mission.step===0;
  delete p.cargo.Water;pull();updateSalvageTractor(.21);damageCourierPacket(caseInSpace(),36);updateSalvageTractor(.05);save();startPilot('free');`);
 assert.ok(run("full&&bounced&&!p.mission&&!caseInSpace()&&!courierLoad()&&!p.contracts"));
});
