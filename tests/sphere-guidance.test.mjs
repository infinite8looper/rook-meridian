import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function sphereVisit(inside=false){
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
   source:'story',index:12,step:${inside?7:6},n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,
   insideWall:${inside},sphereWing:{orrel:{},kade:{},ward:{},otto:{}}}});
   spawnLocal();enterFlight();updateSphereFlight(.02);
   const current=()=>expeditionState(),tick=dt=>updateSphereFlight(dt),lead=()=>expeditionShip('kade');`);
 return run;
}
test('Join Kade through interference, break before the generator run and request the airlock as the shield drains',()=>{
 const run=sphereVisit();
 assert.match(run('brief()'),/Go To offline/);
 run('const stale=helmButton().dataset.action;tapHelm();doAction(stale)');
 assert.ok(run("flight.auto===lead().id&&flight.autoMode==='formation'&&helmButton().hidden"));
 assert.match(run("brief()"),/In formation with Kade/);
 run("expeditionShip('otto').pos=outerMoonFix.slice();tick(.02);lead().pos=[0,3499,0];tick(.02);tapHelm();doAction(stale)");
 assert.ok(run("!flight.auto&&current().outerFlight.centre"));
 run("current().outerFlight.heard.push('outerAssign');tick(.03);resume();focusId=null;tapHelm()");
 assert.ok(run("target()?.feedIndex!=null&&helmButton().hidden"));
 assert.match(run('brief()'),/0 \/ 4 generators/);
 run("for(let i=0;i<4;i++)hurt(expeditionShip('feed'+i),1e5);tick(.1);focusId=null;tapHelm();tapHelm()");
 assert.match(run('brief()'),/clearance received/);
 assert.ok(run("current().outerFlight.dockRequested&&helmButton().hidden"));
 run("tick(5.1)");
 assert.ok(run("flight.autoMode==='goto'&&outerLockTarget(getE(flight.auto))"));
});
test('The city briefing follows the spoken bearing on restore',()=>{
 const run=sphereVisit(true);
 assert.match(run('brief()'),/receiving lock/);
 run("current().innerFlight.heard.push('innerBearing');tick(.1);resume();focusId=null;tapHelm()");
 assert.match(run('brief()'),/Ward’s coordinates/);
 assert.ok(run("target()?.spherePart==='sphereCity'&&!helmButton().hidden"));
 run("tapHelm()");
 assert.ok(run("flight.auto===obj().id&&flight.autoMode==='goto'&&helmButton().hidden"));
 run("flight.pos=V.add(innerCity,[0,8600,0]);tick(.02);tapHelm()");
 assert.ok(run("!flight.auto&&helmButton().hidden"));
 assert.match(run('brief()'),/Change height/);
});

test('the manual run respects a different marked generator, including roll and reload behind plating',()=>{
 const run=sphereVisit();
 run(`current().outerFlight.feedsMarked=true;expeditionPhase('feeds');
  const fourth=()=>expeditionShip('feed3');
  flight.pos=[-767,-406,976];objectiveId=expeditionShip('feed1').id;
  focusId=fourth().id;flight.direction=V.basis(0,0,0);`);
 assert.ok(run("maskedByPlate(fourth())&&helmButton().hidden"));
 assert.match(run('brief()'),/Generator 4.*plating.*Lift \[I\]/);
 run("flight.direction=V.basis(0,Math.PI/2,0)");
 assert.match(run("brief()"),/Level out/);
 run("flight.direction=V.basis(0,0,Math.PI)");
 assert.match(run("brief()"),/Descend \[K\]/);
 run("resume()");
 assert.ok(run("target()===fourth()&&helmButton().hidden"));
 run("flight.pos=[-1000,250,-1000];hurt(fourth(),3750);setWeaponBank(true)");
 assert.match(run('brief()'),/Generator 4.*[0-9] m.*50%/);
 run("setWeaponBank(false)");
 assert.match(run('brief()'),/Arm a forward gun/);
 run("setWeaponBank(true);flight.pos=[-1000,2100,-1000]");
 assert.match(run("brief()"),/Fly within/);
 run("focusId=lead().id");
 assert.match(run("brief()"),/\[N\] to select/);
 assert.match(run('helmButton().dataset.action'),/KeyN/);
});

test('a pilot can work on either of the five marked crystals without losing the current selection',()=>{
 const run=sphereVisit(true);
 run(`current().innerFlight.marked=true;expeditionPhase('feeds');
  const choice=()=>expeditionShip('crystal4');focusId=choice().id;objectiveId=expeditionShip('crystal0').id;
  flight.pos=V.add(choice().pos,[0,300,0]);hurt(choice(),choice().maxHealth*.25);`);
 assert.ok(run("helmButton().hidden"));
 assert.match(run("brief()"),/Crystal 5.*300 m.*75%/);
 run("resume()");
 assert.ok(run("target()===choice()"));
 assert.match(run("brief()"),/Crystal 5.*75%/);
});

test('a city course survives Continue even when the pilot is looking at Ward, then brakes at the perimeter',()=>{
 const run=sphereVisit(true);
 run(`current().innerFlight.heard.push('innerBearing');tick(.01);
  const city=()=>world.find(e=>e.spherePart==='sphereCity');
  focusId=city().id;tapHelm();focusId=expeditionShip('ward').id;
  flight.cruise=true;flight.vel=[0,0,510];flight.throttle=1;resume()`);
 assert.ok(run("getE(flight.auto)===city()&&flight.autoMode==='goto'&&target()===expeditionShip('ward')&&flight.cruise"));
 run("flight.pos=V.add(innerCity,[0,0,-8999]);tick(.1)");
 assert.ok(run("getE(flight.auto)===city()&&!flight.cruise&&!flight.charge&&target()===expeditionShip('ward')"));
 assert.match(run('brief()'),/Circling/);
 run("flight.pos=V.add(innerCity,[0,0,-16000]);flight.cruise=true;resume()");
 assert.ok(run("flight.cruise&&!cityHoldingCourse(city())"));
 run("flight.pos=V.add(innerCity,[0,0,-9400]);updateFlight(.1)");
 assert.ok(run("cityHoldingCourse(city())&&!flight.cruise"));
 run("tapHelm();adjustPilotThrottle(0)");
 run("resume()");
 assert.ok(run("!flight.auto&&!flight.cruise&&!flight.throttle"));
 // The same range threshold must not cut the pilot's own cruise.
 run("flight.cruise=true;flight.throttle=1;tick(.1);resume()");
 assert.ok(run("flight.cruise&&!flight.auto&&flight.throttle===1"));
});

test('a legacy perimeter save with only the city focus and Go To cancels unattended cruise',()=>{
 const run=sphereVisit(true);
 run(`const city=world.find(e=>e.spherePart==='sphereCity');
  current().innerFlight.heard.push('innerBearing');tick(.1);
  flight.pos=V.add(innerCity,[0,0,-8650]);tick(.1);
  focusId=city.id;flight.auto=city.id;flight.autoMode='goto';flight.cruise=true;flight.throttle=1;save();
  const old=JSON.parse(localStorage.getItem(slotKey('classic')));
  delete old.mission.expeditionState.innerFlight.helm.city;
  localStorage.setItem(slotKey('classic'),JSON.stringify(old));startPilot('classic')`);
 assert.ok(run("getE(flight.auto)?.spherePart==='sphereCity'&&!flight.cruise&&target()?.spherePart==='sphereCity'"));
});

test('city holding legs stay outside the dome from both poles and from the equator',()=>{
 const run=sphereVisit(true);
 assert.ok(run(`[[0,8500,0],[0,-8500,0],[-8400,0,0],[5200,0,100],[0,5300,0]].every(offset=>{
  const origin=V.add(innerCity,offset),way=cityHoldingPoint(origin);
  return segmentGap(origin,way,innerCity)>5000&&dist(way,origin)>600;
 })`));
});

test('the city field screens far-side shots until the pilot opens a clear line',()=>{
 const run=sphereVisit(true);
 run(`current().innerFlight.marked=true;expeditionPhase('feeds');
  const far=expeditionShip('crystal0');
  flight.pos=V.add(innerCity,[-7900,1200,0]);focusId=far.id;`);
 assert.ok(run("maskedByCityField(far)&&!maskedByCityField(innerObjective(current()))"));
 assert.match(run('brief()'),/Crystal 1.*Shield in the way/);
 assert.match(run('sensorReadout()'),/Behind city shield/);
 run("flight.pos=V.add(far.pos,[0,420,0])");
 assert.ok(run("!maskedByCityField(far)"));
 assert.doesNotMatch(run("sensorReadout()"),/Behind city shield/);
});

test('Continue gives the current outside and inside orders without a second radio call',()=>{
 for(const inside of [false,true]){
  const run=sphereVisit(inside);
  run('const notices=[];notify=text=>notices.push(text);resume()');
  assert.equal(run('notices.at(-1)'),run("'Flight log restored · '+sphereOrders()[0]"));
  assert.ok(run("!radio?.line?.startsWith('Flight log restored')"));
 }
});
