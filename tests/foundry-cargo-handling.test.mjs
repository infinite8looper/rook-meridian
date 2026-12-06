import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function arriving(){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.foundryReturnSurvey=1;
  p.mission={source:'story',index:0,step:4,n:0,system:p.system,foundryRevision:6};spawnLocal();enterFlight();
  const handling=()=>p.mission.pittsburghCargo,actor=i=>world.find(e=>e.pittsburghSlot===i&&!e.dead);
  const lead=()=>world.find(e=>e.convoy&&!e.dead),state=()=>p.mission.convoy;
  const prep=slateSurveyPoint(49662,-200,-75732),stand=slateSurveyPoint(50285,-200,-76300),yard=slateSurveyPoint(50017,-900,-79016);
  function reload(){save();startPilot('classic')}
  function fly(until){for(let i=0;i<22000&&!until();i++)advancePittsburghCargo(.1);return !!until()}
  function leaveLane(){
   const entry=lead().rings[1];state().phase='couple';state().pos=lead().pos=entry.pos.slice();
   advanceFoundryConvoy(lead(),.05);advanceFoundryConvoy(lead(),80);
  }`);
 return run;
}

test('Pittsburgh sends one waiting lifter and reforms the surviving freight after the eight- and three-second orders',()=>{
 const run=arriving();
 assert.ok(run('world.filter(e=>e.pittsburghSlot!=null).length===1&&dist(actor(3).pos,slateSurveyPoint(50153,-300,-77896))<.01'));
 run(`advancePittsburghCargo(60);const home=actor(3).pos.slice();leaveLane();
  advancePittsburghCargo(1.99);const waiting=dist(actor(3).pos,home)<.01;advancePittsburghCargo(.02);
  const dispatched=dist(actor(3).pos,home)>.01;
  const reached=fly(()=>handling().prepAt!=null),armedAt=handling().prepAt;
  fly(()=>handling().age-armedAt>=8);const stop=actor(0).pos.slice();advancePittsburghCargo(2.8);
  const holding=dist(actor(0).pos,stop)<.01;reload();
  advancePittsburghCargo(.4);const second=dist(actor(0).pos,stop)>.01;`);
 assert.ok(run('waiting&&dispatched&&reached&&holding&&second'));
 assert.ok(run('dist(actor(0).pos,stand)<dist(stop,stand)&&actor(1).freightPods===2'));
});

test('the lifter approaches Alder, stays for ninety seconds and returns to its published fix after the pilot receives clearance',()=>{
 const run=arriving();
 run(`leaveLane();flight.pos=lead().pos.slice();advanceFoundryConvoy(lead(),.05);
  for(let i=0;i<211;i++){advancePittsburghCargo(.1);if(step().kind==='escape')advanceFoundryConvoy(lead(),.1)}
  const cleared=step().kind==='dock'&&obj().name==='Pittsburgh';
  const damaged=actor(0);damaged.health=380;damaged.fittingHealth={t0:14};reload();
  const retained=actor(0).health===380&&actor(0).fittingHealth.t0===14;
  const joined=fly(()=>handling().meeting),met=dist(actor(3).pos,actor(0).pos);
  const served=fly(()=>handling().serviceAt!=null),close=dist(actor(3).pos,actor(0).pos);
  const at=handling().serviceAt,before=actor(3).pos.slice();
  advancePittsburghCargo(40);reload();advancePittsburghCargo(49.9);const held=dist(actor(3).pos,before)<.01;
  const returned=fly(()=>dist(actor(3).pos,yard)<=500.01);`);
 assert.ok(run('cleared&&retained&&joined&&met<=1000.1&&served&&close<=300.01&&held&&returned'),run('JSON.stringify({cleared,retained,joined,met,served,close,held,returned,at})'));
 assert.ok(run('dist(actor(0).pos,stand)<=500.01&&handling().serviceAt===at'));
 assert.ok(run('dist(actor(1).pos,mountToWorld([0,-50,-300],actor(0).pos,V.basis(actor(0).yaw,actor(0).pitch),1))<.1'));
 run("dockAt(obj())");
 assert.ok(run('!p.mission.pittsburghCargo&&world.every(e=>e.pittsburghSlot==null)'));
});

test('a lost trailer and a destroyed service lifter stay absent across the independent landing clearance',()=>{
 const run=arriving();
 run(`const trailer=lead().freighters[2];igniteFoundryTransport(trailer);advanceFoundryBreakup(trailer,2.5);
  hurt(actor(3),1e6,1e6,'explosive',true);reload();leaveLane();
  flight.pos=lead().pos.slice();advanceFoundryConvoy(lead(),.05);advanceFoundryConvoy(lead(),21);reload();`);
 assert.ok(run("step().kind==='dock'&&actor(0)&&actor(1)&&!actor(2)&&!actor(3)"));
 assert.equal(run('p.mission.foundryMissing[0]'),'USV Larch');
});
