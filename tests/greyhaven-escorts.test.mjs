import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function arrival(bell){
 const {run}=game({startFree:false});
 run(`Math.random=seeded('Approach clearance');
  mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
  const bell=${bell},index=bell?5:4;
  p=newPilot('classic');Object.assign(p,{chapter:index,system:'Leeds',port:null,greyhavenSurvey:1,
   mission:{source:'story',index,step:ClassicStory[index].steps.findIndex(s=>bell?s.bellFlight==='inbound':s.expedition==='homeward'),
   n:0,wagerRevision:4,bellTether:true,system:'Leeds',lostWatch:[1],quillRevision:1,wickPassage:true}});
  spawnLocal();enterFlight();
  const relay=()=>greyhavenEscortRing(bell),lead=()=>bell?bellShip('quill'):expeditionShip('senet');
  if(bell)bellState().laneOrdered=true;else Object.assign(expeditionState().homeFlight,{marked:true,open:true});
  function resumeLog(){doAction('log');save();doAction('slot:classic')}`);
 return run;
}

for(const bell of [true,false]){
 const who=bell?'Quill':'Senet';
 test(who+' keeps the assigned physical relay across a log save and respects manual cancellation',()=>{
  const run=arrival(bell);
  run(`flight.pos=V.add(relay().pos,[2100,400,0]);maneuver('dock',relay());
   flight.vel=[-143,12,24];flight.throttle=.78;resumeLog()`);
  assert.ok(run("getE(flight.auto)===relay()&&currentManeuver()==='dock'&&flight.vel[0]===-143&&flight.throttle===.78"));
  run('manualFlight();resumeLog()');
  assert.ok(run("!flight.auto&&!transit&&currentManeuver()==='manual'"));
 });

 test(who+' formation keeps its leader when ship identifiers change on Continue',()=>{
  const run=arrival(bell);
  run("flight.pos=V.add(lead().pos,[180,0,90]);maneuver('formation',lead());resumeLog()");
  assert.ok(run("flight.autoMode==='formation'&&getE(flight.auto)===lead()"));
 });
}

test('Greyhaven relay damage and remaining repair time stay on their own physical line through Continue',()=>{
 const run=arrival(true);
 run(`const other=()=>greyhavenEscortRing(false);
  damageLane(other(),37);damageLane(relay(),180);simTime+=11.5;resumeLog()`);
 assert.ok(run("other().laneHull===143&&!laneOffline(other())&&laneOffline(relay())"));
 assert.ok(run("Math.abs(laneRepairUntil(relay())-simTime-18.5)<.001"));
 run("simTime+=18.51;updateLaneRepairs();resumeLog()");
 assert.ok(run("!laneOffline(relay())&&other().laneHull===143&&p.greyhavenRings.length===1"));
 run("arrive('Cambridge');save()");
 assert.ok(run('!p.greyhavenRings'));
});

for(const bell of [true,false]){
 const who=bell?'Quill':'Senet';
 function interrupt(remaining){
  const run=arrival(bell);
  run(`const original=relay(),terminal=getE(bell?original.gridRings.at(-1):original.gridRings[0]);
   const axis=V.unit(V.sub(terminal.pos,original.pos));
   flight.pos=original.pos.slice();transitStart(original);
   flight.pos=V.sub(terminal.pos,V.mul(axis,${remaining}));
   damageLane(original,180);releaseDisruptedLane();`);
  return run;
 }
 test(who+' selects a physical relay ahead after a disruption and points it toward the planet',()=>{
  const run=interrupt(bell?21200:10500);
  assert.ok(run("relay()!==original&&obj()===relay()&&laneOffline(relay())&&!flight.auto"));
  assert.match(run("greyhavenRecoveryOrders(bell).join(' ')"),/Go To.*30 s/);
  run("const chosen=relay().gridIndex;resumeLog()");
  assert.ok(run("obj()===relay()&&chosen===relay().gridIndex&&!transit"));
  assert.ok(run("V.dot(V.sub(relay().pos,flight.pos),axis)>0&&dist(flight.pos,relay().pos)<7500"));
  run("simTime+=30.1;updateLaneRepairs()");
  assert.match(run("greyhavenRecoveryOrders(bell)[0]"),/^Dock/);
  assert.ok(run("coupledExit(relay(),V.mul(axis,-1)).gridIndex===terminal.gridIndex"));
 });
 test(who+' can finish the last span on ship power but cannot abandon the transport or ride back out',()=>{
  const run=interrupt(3700);
  assert.ok(run("relay()===terminal&&greyhavenCoastTarget(terminal)"));
  run("simTime+=31;updateLaneRepairs();maneuver('dock',terminal);resumeLog()");
  assert.ok(run("!transit&&getE(flight.auto)===relay()&&flight.autoMode==='goto'"));
  run("flight.pos=V.add(relay().pos,[0,180,0]);lead().pos=V.add(flight.pos,[1600,0,0])");
  assert.equal(run("finishGreyhavenCoast(bell)"),false);
  run("lead().pos=V.add(flight.pos,[0,0,240]);if(!bell)expeditionShip('kade').pos=V.add(flight.pos,[0,80,0])");
  assert.equal(run("finishGreyhavenCoast(bell)"),true);
  assert.ok(run("!transit&&!flight.auto&&(bell?bellLandingFlight():expeditionState().phase==='orbit')"));
  assert.equal(run("finishGreyhavenCoast(bell)"),false);
 });
}
