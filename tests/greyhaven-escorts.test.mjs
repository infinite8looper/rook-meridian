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
