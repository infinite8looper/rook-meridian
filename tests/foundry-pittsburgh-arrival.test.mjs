import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function escape(revision){
 const {run}=game();
 run(`p=newPilot('classic');p.foundryReturnSurvey=1;
  p.mission={source:'story',index:0,step:3,n:0,system:p.system,foundryRevision:${revision}};spawnLocal();enterFlight();
  const leader=()=>world.find(e=>e.convoy&&!e.dead),state=()=>p.mission.convoy;
  let port=laneRoutePort('Pittsburgh'),axis=V.unit(V.sub(port.pos,port.landingRing));
  const position=metres=>V.add(port.landingRing,V.mul(axis,metres));
  function fly(dt){advanceFoundryConvoy(leader(),dt)}
  for(const e of world.filter(e=>e.ambushSlot!=null&&!e.dead))hurt(e,1e6,1e6,'explosive',true);
  flight.pos=position(3801);fly(180);`);
 return run;
}

test('an independent pilot can fly directly to Pittsburgh while Alder takes the restored lane without them',()=>{
 const run=escape(6);
 assert.ok(run("state().phase==='couple'&&!state().pilotCleared&&dist(flight.pos,leader().pos)>10000"));
 run("fly(.05);fly(.05)");
 assert.ok(run("state().phase==='ride'&&dist(flight.pos,port.pos)<3800&&!state().pittsburghArrival.atDockRing"));
 run(`flight.pos=position(3800);fly(.05);save();startPilot('classic');port=laneRoutePort('Pittsburgh');
  const kept=state().pittsburghArrival.atDockRing;flight.pos=position(7000);fly(100);fly(.05);`);
 assert.ok(run("kept&&dist(flight.pos,leader().pos)>480&&state().phase==='report'"));
 run('fly(7);fly(7);fly(7)');
 assert.ok(run("step().kind==='dock'&&obj().name==='Pittsburgh'"));
});

test('older homebound transport orders still wait for the pilot at the restored lane',()=>{
 const run=escape(5);
 run('fly(10);save();startPilot(\'classic\');fly(10)');
 assert.ok(run("state().phase==='couple'&&!state().ride&&!state().pittsburghArrival"));
});
