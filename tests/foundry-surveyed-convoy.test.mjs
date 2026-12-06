import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function convoy(){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.port='Manhattan';spawnLocal();p.recruitment={};startMission('story',0);
  enterFlight();p.mission.step=2;buildStage(false);
  const route='Fort Bush → Pittsburgh',ring=i=>gridRing([route,i]);
  const lead=()=>world.find(e=>e.convoy&&!e.dead),state=()=>p.mission.convoy;
  function reload(){save();startPilot('classic')}
  function fly(until,frames=3000){
   for(let i=0;i<frames&&!until();i++)updateFlight(.05);
   return !!until();
  }`);
 return run;
}

test('a newly accepted classic convoy flies the seven surveyed relays, jams ring 34 and rejoins for ring 36',()=>{
 const run=convoy();
 const fixes=[[8145,-53071],[14655,-56794],[21165,-60518],[27676,-64242],[34186,-67965],[40696,-71689],[47207,-75413]];
 assert.ok(run(`p.mission.foundryRevision===6&&${JSON.stringify(fixes)}.every(([x,z],i)=>dist(ring(i).pos,slateSurveyPoint(x,0,z))<.001)`));
 run(`let rowan=lead().freighters[1];flight.pos=V.add(rowan.pos,[0,31,-50]);maneuver('formation',rowan);
  updateFlight(.05);const coupled=transit?.follow===rowan.id;
  for(let n=0;n<10;n++)updateFlight(.05);const age=state().ride.age,before=lead().pos.slice();reload();`);
 assert.ok(run('coupled&&transit?.follow===lead().freighters[1].id&&dist(lead().pos,before)<.001&&state().ride.age===age&&!laneOffline(ring(4))'));
 run(`for(let n=0;n<9;n++)updateFlight(.05);const pending=!laneOffline(ring(4));updateFlight(.05);`);
 assert.ok(run('pending&&laneOffline(ring(4))&&!laneOffline(ring(0))&&!laneOffline(ring(5))'));
 assert.ok(run("fly(()=>step().kind==='kill')&&!transit&&world.filter(e=>e.ambushSlot!=null&&!e.dead).length===6"));
 assert.ok(run('Math.abs(dist(lead().pos,ring(4).pos)-foundryAmbushRange)<130'));
  run(`reload();const offline=laneOffline(ring(4));advanceFoundryConvoy(lead(),180);
  for(const rogue of world.filter(e=>e.ambushSlot!=null&&!e.dead))hurt(rogue,1e6,1e6,'explosive',true);
  flight.pos=V.add(lead().pos,[0,40,-50]);maneuver('formation',lead());
  for(let i=0;i<500&&step().kind==='escape'&&!state().ride;i++){
   updateFlight(.2);for(const e of world.filter(q=>q.pursuer!=null&&!q.dead))hurt(e,1e6,1e6,'explosive',true);
  }`);
 assert.ok(run("offline&&!laneOffline(ring(4))&&state().ride?.entry===ring(4).id&&state().ride?.exit===ring(6).id"));
 run('updateFlight(.05);reload()');
 assert.ok(run("fly(()=>step().kind==='dock')&&obj().name==='Pittsburgh'"));
});

test('an independent pilot can enter ring 30 and is released upstream of the jam while Alder follows',()=>{
 const run=convoy();
 run(`flight.pos=V.add(ring(0).pos,[0,0,-60]);transitStart(ring(0));
  for(let i=0;i<12;i++)updateFlight(.05);const age=transit.age,pose=flight.pos.slice();reload();`);
 assert.ok(run('transit?.e===ring(0)&&transit.age===age&&!transit.formation&&dist(flight.pos,pose)<.001'));
 assert.ok(run("fly(()=>!transit,800)&&state().relayDisabled&&dist(flight.pos,ring(4).pos)>8000&&dist(flight.pos,ring(4).pos)<9000"));
 assert.ok(run("fly(()=>step().kind==='kill',200)&&dist(lead().pos,ring(4).pos)<8800"));
 run(`flight.pos=ring(6).pos.slice();transitStart(ring(6));`);
 assert.ok(run('fly(()=>!transit,350)&&dist(flight.pos,ring(5).pos)<150'));
 run(`for(const rogue of world.filter(e=>e.ambushSlot!=null&&!e.dead))hurt(rogue,1e6,1e6,'explosive',true);
  advanceFoundryConvoy(lead(),160);flight.pos=V.add(ring(4).pos,[0,0,60]);transitStart(ring(4));
  updateFlight(.1);const resumeAge=transit.age;reload();`);
 assert.ok(run('transit?.e===ring(4)&&transit.age===resumeAge&&state().pilotCleared&&dist(transit.to,ring(6).pos)<.001'));
});

test('when the flagship enters the lane before the pilot, the jammer waits for ring 31 and then one second',()=>{
 const run=convoy();
 run(`beginFoundryRide(lead(),state(),ring(0));const along=()=>V.dot(V.sub(lead().pos,ring(1).pos),state().ride.axis);
  while(along()<0)advanceFoundryConvoy(lead(),.02);
  const passed=!laneOffline(ring(4));advanceFoundryConvoy(lead(),.99);const warning=!laneOffline(ring(4));
  advanceFoundryConvoy(lead(),.02);`);
 assert.ok(run('passed&&warning&&laneOffline(ring(4))'));
});

test('an already accepted opening convoy retains its two local links and current formation on reload',()=>{
 const {run}=game();
 run(`p=newPilot('classic');p.mission={source:'story',index:0,step:2,n:0,system:p.system,foundryRevision:5};spawnLocal();enterFlight();
  let alder=obj();flight.pos=V.add(alder.pos,[0,40,-30]);maneuver('formation',alder);updateFlight(.05);
  updateFlight(.4);let before=alder.pos.slice();save();startPilot('classic');alder=obj();`);
 assert.ok(run('!p.foundryReturnSurvey&&p.mission.foundryRevision===5&&alder.rings.length===2&&alder.rings.every(e=>!e.gridRings)&&transit?.formation===alder.id&&dist(before,alder.pos)<.001'));
});
