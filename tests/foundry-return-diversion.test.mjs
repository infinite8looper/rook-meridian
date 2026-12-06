import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function returnFlight(grid=false){
 const {run}=game();
 run(`p=newPilot('classic');${grid?'p.foundryReturnSurvey=1;':''}spawnLocal();enterFlight();
  p.mission={source:'story',index:0,step:12,n:0,system:p.system,advancePaid:1500,foundryRevision:5};buildStage(false);
  const s=p.mission.assault,r=s.rally;
  Object.assign(s,{approach:'base',engaged:true,inbound:true,destroyed:true,down:[0,1,2,3,4]});
  Object.assign(r,{age:100,heard:3,impactAt:30,blastAt:43,voiceUntil:0,runJoined:true});r.wings.released=true;
  restoreDepotFlights(s);updateDepotAssault(.05);
  let state=p.mission.patrol,ward=patrolActor('ward');
  ward.pos=state.wreckWatch.slice();flight.pos=ward.pos.slice();
  function reload(){
   save();startPilot('classic');state=p.mission.patrol;ward=patrolActor('ward');
  }
  function flyUntil(condition,limit=6000){
   for(let n=0;n<limit;n++){
    if(condition())return true;
    tickReturnFlight(.05);
    if(!updateNpcPort(ward,.05)&&!updateNpcLane(ward,.05))movePatrolActor(ward,.05);
   }
   return condition();
  }`);
 return run;
}

test('the pilot must cross the 24 km debrief radius while the wreck patrols keep their own clocks',()=>{
 const run=returnFlight();
 run(`const home=laneRoutePort('Pittsburgh'),funds=p.credits;
  ward.pos=V.add(home.pos,[5000,0,0]);flight.pos=V.add(home.pos,[24001,0,0]);tickReturnFlight(120);reload();`);
 assert.ok(run('!state.homeHeard&&state.wreckPatrol.kiln.order===3&&!state.wardDiverted'));
 run(`flight.pos=V.add(home.pos,[24000,0,0]);tickReturnFlight(.05);reload();
  flight.pos=V.add(home.pos,[30000,0,0]);tickReturnFlight(10.9);`);
 assert.equal(run('state.homeHeard'),1);
 run(`tickReturnFlight(.11);tickReturnFlight(10);maneuver('formation',ward);focusId=ward.id;
  tickReturnFlight(8);const released=flight.auto===obj().id&&focusId===obj().id;
  tickReturnFlight(10);reload();tickReturnFlight(60);`);
 assert.ok(run('released&&state.wardDiverted&&p.credits===funds+3000&&p.mission.balancePaid===3000'));
});

for(const [grid,layout] of [[false,'chapter-one two-leg corridor'],[true,'seven-ring surveyed corridor']]){
 test('Ward rides the '+layout+', berths at Fort Bush and delivers the recorder to Newark',()=>{
  const run=returnFlight(grid);
  assert.ok(run('flyUntil(()=>!!ward.npcLane)'));
  assert.ok(run("getE(ward.npcLane.entry).name.startsWith('Pittsburgh → Fort Bush')"));
  if(grid)assert.equal(run('getE(ward.npcLane.entry).gridRings.length'),7);
  run(`updateNpcLane(ward,2);let age=ward.npcLane.age,mid=ward.pos.slice(),exit=getE(ward.npcLane.exit).pos.slice();reload();`);
  assert.ok(run('ward.npcLane.age===age&&dist(ward.pos,mid)<.001&&dist(getE(ward.npcLane.exit).pos,exit)<.001'));
  if(!grid){
   run(`damageLane(getE(ward.npcLane.entry),180);updateNpcLane(ward,.05);
    const interrupted=!ward.npcLane&&dist(ward.pos,exit)>1000;
    const recoupled=flyUntil(()=>!!ward.npcLane&&state.wardReturn.leg===0);`);
   assert.ok(run('interrupted&&recoupled'));
  }
  assert.ok(run("flyUntil(()=>ward.npcPort?.phase==='docked')&&getE(ward.npcPort.port).name==='Fort Bush'"));
  run('age=ward.npcPort.age;reload()');
  assert.ok(run("ward.docked&&ward.npcPort.phase==='docked'&&ward.npcPort.age===age"));
  assert.ok(run("flyUntil(()=>state.wardReturn.arriving)&&getE(ward.npcPort.port).name==='Newark Station'"));
  run("updateNpcPort(ward,.2);age=ward.npcPort.age;reload()");
  assert.ok(run("ward.npcPort.age===age&&getE(ward.npcPort.port).name==='Newark Station'&&!state.wardArrived"));
  assert.ok(run("flyUntil(()=>state.wardArrived)&&ward.docked&&ward.npcPort.phase==='docked'"));
  run('reload()');
  assert.ok(run('!ward&&state.wardArrived'));
 });
}
