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
  if(!bell){
   assert.equal(run("expeditionOrders().join(' ')"),'Hold for clearance. Wait for Senet and Kade.');
   assert.ok(run("!greyhavenEscortGuide()?.control"));
  }
  assert.equal(run("finishGreyhavenCoast(bell)"),false);
 });
}

for(const bell of [true,false]){
 const pilot=bell?'Quill':'Senet';
 test(pilot+' eases a centreline save into its wing once and keeps the relay clock',()=>{
  const run=arrival(bell);
  run(`const entry=relay(),exit=coupledExit(entry,[0,0,1]),q=lead();
   const axis=V.unit(V.sub(exit.pos,entry.pos)),end=V.add(exit.pos,V.mul(axis,70));
   const old=npcLaneFromEntry(q,entry,exit);
   old.gridRide=gridLaneRide(entry,q.pos,q.vel,end,axis,90);
   Object.assign(old,{age:2,duration:old.gridRide.duration,end,...escortLaneMarker(entry),exitIndex:exit.gridIndex});
   const before=npcLanePose(old,2),slot=greyhavenLaneSlot(q,entry,axis);
   restoreEscortLane(q,old);
   const after=npcLanePose(q.npcLane,2),during=npcLanePose(q.npcLane,2.4);
   const again=JSON.parse(JSON.stringify(q.npcLane));again.age=2.4;restoreEscortLane(q,again)`);
  assert.ok(run("dist(before.pos,after.pos)<1e-6&&dist(before.vel,after.vel)<1e-6"));
  assert.ok(run("dist(during.pos,npcLanePose(q.npcLane,2.4).pos)<1e-6&&q.npcLane.duration===old.duration"));
  assert.ok(run("dist(npcLanePose(q.npcLane,old.duration).pos,V.add(end,slot))<.01"));
 });
 test(pilot+' points at the far relay on coupling and Continue, then retargets a working approach after damage',()=>{
  const run=arrival(bell);
  run(`const entry=relay(),end=getE(bell?entry.gridRings.at(-1):entry.gridRings[0]);
   const guide=()=>greyhavenEscortGuide(),press=()=>doAction(guide().control.action);
   if(bell)selectBell();else selectExpedition();
   flight.pos=entry.pos.slice();focusId=null`);
  assert.match(run('guide().control.label'),/^Select relay/);
  run('press();const dockButton=guide().control.action;press()');
  assert.ok(run("transit.e===entry&&obj()===end&&target()===end&&!guide().control"));
  assert.match(run('pilotSightName(end)'),/^Greyhaven exit · Relay \d+$/);
  assert.ok(run("pilotSightName(entry)===entry.name"));
  run('doAction(dockButton);resumeLog()');
  assert.ok(run("target()===obj()&&obj().gridIndex===end.gridIndex&&transit.e===relay()"));
  assert.match(run('guide().title'),/^Greyhaven exit · \d+ s$/);
  run(`flight.pos=V.add(relay().pos,V.mul(transit.axis,850));
   damageLane(relay(),180);releaseDisruptedLane()`);
  assert.ok(run("target()===relay()&&obj()===relay()&&laneOffline(relay())"));
  assert.match(run('guide().title'),/30 s$/);
  assert.equal(run('guide().control.label'),'Go To relay');
  run("const approach=guide().control.action;doAction(dockButton);simTime+=31;updateLaneRepairs();doAction(approach)");
  assert.ok(run("!flight.auto&&!transit&&guide().control.label==='Dock with relay'"));
 });
}
