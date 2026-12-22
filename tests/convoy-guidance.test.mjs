import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';
import {rehearseEscort,rehearseTobin} from '../scripts/play/long-measure.mjs';

function atLoader(route='survey'){
 const run=wagerVisit();
 run(`reach('door');reply('watch');reach('offer');reply('sign');reach(null);
 p.port='Bellwether Mine';p.bellSurvey=true;p.oreApproach='${route}';p.quillAgreed=true;
 p.mission.step=ClassicStory[5].steps.findIndex(s=>s.bellFlight==='convoy');
 spawnLocal();stationPage('concourse');save();
 const embark=()=>{doAction('launch');for(let i=0;i<1200&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.1);finishApproach()};`);
 return run;
}

test('Orders carries the crew from the loader to the shop after losing Pike, then resumes the offer',async()=>{
 const run=atLoader();
 await rehearseEscort(run,id=>{
  switch(id){
   case 'leadquill':assert.match(run('brief()'),/Lead Quill.*Go To/);break;
   case 'quilldrive':assert.match(run('brief()'),/gunboat/);break;
   case 'pumprestart':
    assert.ok(run('p.mission.lostWatch.includes(0)&&!bellShip("pike0")&&!bellShip("quill").driveOut'));
    assert.match(run('brief()'),/remaining interceptors/);break;
   case 'takepoint':assert.equal(run('legNow().completedCall'),'aloneLead');break;
   case 'threecontacts':assert.ok(run('bellFoes().length>0'));break;
   case 'passageopen':
    assert.equal(run('helmButton().textContent'),'Dock at jump hole');
    assert.match(run('helmButton().dataset.action'),/^convoyhelm:F3/);break;
   case 'quillqueue':assert.match(run('brief()'),/Jump queued/);break;
   case 'planetlane':assert.match(run('brief()'),/Relay 7/);break;
   case 'quillhome':assert.match(run('brief()'),/Concourse.*equipment shop/);break;
  }
 });
 const money=run('p.credits');
 run('resume()');assert.equal(run('p.credits'),money);
 await rehearseTobin(run,id=>{
  switch(id){
   case 'pikesletter':assert.match(run('brief()'),/Orla Pike/);break;
   case 'examinerdoor':assert.match(run('brief()'),/behind the counter/);break;
   case 'krellchoice':assert.match(run('brief()'),/holding your place.*Speak to Tobin/);break;
   case 'tobinkey':assert.match(run('brief()'),/close up.*tug crews/);break;
   case 'twoescorts':assert.match(run('brief()'),/Krell.*Launch.*Kade/);break;
  }
 });
 assert.equal(run('p.tobinPromise'),'call');
});

test('recalling Rook changes the objective, then restores the survey fix without stealing a manual lock',()=>{
 const run=atLoader();
 run(`embark();setBellPhase('run');
 const transportShip=bellShip('quill'),stage=bellState(),course=obj(),placeAt=d=>{flight.pos=V.add(transportShip.pos,[d,0,0]);updateBellSeparation(stage)};
 const beforeRecall=helmButton().dataset.action;placeAt(5100)`);
 assert.match(run('brief()'),/Return to the Long Measure/);
 assert.ok(run('target()===transportShip&&obj()===transportShip'));
 run("doAction(beforeRecall)");
 assert.ok(run("!flight.auto"));
 run('tapHelm()');assert.ok(run('flight.auto===transportShip.id'));
 run("focusId=bellShip('pike1').id;placeAt(4990)");
 assert.ok(run("obj()===course&&target()===bellShip('pike1')"));
 assert.match(run('brief()'),/Lead Quill/);
});

test('the attack board counts live contacts and offers a lock without changing the mission target',()=>{
 const run=atLoader('outer');
 run(`embark();setBellPhase('screen');
 const marked=obj(),transport=bellShip('quill'),attacker=bellShip('screen-2');
 focusId=transport.id;const protect=helmButton().dataset.action`);
 assert.match(run('brief()'),/3 interceptors.*Long Measure.*interceptor 3/);
 assert.equal(run('helmButton().textContent'),'Target interceptor 3');
 assert.ok(run('target()===transport'));
 run('tapHelm()');
 assert.ok(run('target()===attacker&&obj()===marked&&helmButton().hidden'));
 run("hurt(attacker,1e6);focusId=transport.id;doAction(protect)");
 assert.ok(run('target()===transport'));
 assert.match(run('brief()'),/2 interceptors/);
 run("hurt(bellShip('screen-1'),1e6);resume()");
 assert.match(run('brief()'),/1 interceptor on scope/);
 assert.doesNotMatch(run('__spoken.at(-1).line'),/Flight log restored/);
 run('clearFlightTarget();tapHelm()');
 assert.equal(run('target()?.bellRole'),'screen-0');
});

test('Orders names a wing pilot under attack and drops the suggestion when the attacker breaks off',()=>{
 const run=atLoader('outer');
 run(`embark();setBellPhase('screen');
 const pike=bellShip('pike0'),guard=bellShip('screen-1'),quill=bellShip('quill');
 pike.pos=V.add(quill.pos,[2100,0,0]);pike.health=pike.maxHealth*.25;
 guard.pos=V.add(pike.pos,[120,0,0]);focusId=quill.id;
 const oldLock=helmButton().dataset.action`);
 assert.match(run('brief()'),/Cover Orla Pike.*25% hull.*interceptor 2/);
 run("guard.pos=V.add(pike.pos,[950,0,0]);doAction(oldLock)");
 assert.ok(run('target()===quill'));
 assert.equal(run('helmButton().textContent'),'Target interceptor 3');
});

test('the ambush guide waits for the disruptor to uncloak and counts only the visible wave',()=>{
 const run=atLoader();
 run("embark();setBellPhase('ambush');clearFlightTarget()");
 assert.ok(run('helmButton().hidden'));
 assert.doesNotMatch(run('brief()'),/gunboat|interceptor/);
 run("advanceUntil(()=>bellState().time>=2,3);clearFlightTarget()");
 assert.equal(run('helmButton().textContent'),'Target gunboat');
 run("tapHelm()");
 assert.ok(run("target()===bellShip('ambush-gun')"));
 run("hurt(target(),1e6);updateBell(.1)");
 assert.match(run('brief()'),/remaining interceptors · 3/);
 run("advanceUntil(()=>bellState().time>=7,6)");
 assert.match(run('brief()'),/remaining interceptors · 5/);
});

test('an active outer passage continues across a cold reload without a second docking command',()=>{
 const run=atLoader('outer');
 run(`embark();setBellPhase('hole');
 const portal=bellHole();flight.pos=V.add(portal.pos,[0,0,75]);bellShip('quill').pos=V.add(portal.pos,[0,0,150]);
 transitStart(portal);advanceUntil(()=>false,.5);
 const ageBefore=transit.age;resume()`);
 assert.ok(run('transit?.e===bellHole()&&transit.age===ageBefore&&ageBefore>0'));
 assert.match(run('brief()'),/Crossing to Greyhaven/);
 run("advanceUntil(()=>p.system==='Leeds',30)");
 assert.equal(run('p.system'),'Leeds');
 assert.equal(run('bellLeg()'),'inbound');
});

test('the window clock pauses near the hole and disappears when Quill joins both drives',()=>{
 const run=atLoader();
 run(`embark();setBellPhase('hole');
 const trace=bellState(),toRange=m=>{flight.pos=V.add(bellHole().pos,[0,m,0])};
 trace.windowEntry={};trace.windowOrdered=true;trace.windowTime=19;toRange(3500)`);
 assert.match(run('brief()'),/26 s/);
 run('updateBellWindow(trace,1);toRange(2200);updateBellWindow(trace,24)');
 assert.ok(run('trace.warnedWindow&&trace.windowTime===0'));
 assert.doesNotMatch(run('brief()'),/\d+ s\b/);
 run('toRange(3200);updateBellWindow(trace,14)');
 assert.match(run('brief()'),/11 s/);
 run('toRange(990);updateBellWindow(trace,.1)');
 assert.match(run('brief()'),/Dock \(F3\)/);
 assert.doesNotMatch(run('brief()'),/Close to/);
});

test('an intact escort gets a reunion, a choice about Tobin and a fresh departure instruction after signing',()=>{
 const run=atLoader();
 run(`p.system=p.mission.system='Leeds';p.port='Leeds';p.mission.step=ClassicStory[5].steps.findIndex(s=>s.bellRoom==='home');
 spawnLocal();stationPage('concourse');doAction('dock:bell');
 const homeKey=()=>bellLines('home')[p.mission.bellLine||0];
 for(let i=0;i<3;i++)doAction('bell:next')`);
 assert.equal(run('homeKey()'),'anger');
 assert.match(run('brief()'),/never sent word/);
 run("for(let i=0;i<24&&homeKey()!=='knock';i++)doAction('bell:next');resume()");
 assert.match(run('brief()'),/equipment shop/);
 run("doAction('dock:bell')");
 assert.match(run('brief()'),/behind the counter/);
 run("for(let i=0;i<24&&bellRoom();i++)doAction('bell:next')");
 assert.match(run('ui.innerHTML'),/where Krell offered to hide/);
 for(let i=0;i<3;i++){
  assert.equal(run('storyBackdrop'),'quill-reunion');
  assert.match(run('ui.className'),/story-illustration/);
  if(i<2)run("doAction('krell:next')");
 }
 run("doAction('krell:sign')");
 assert.equal(run('storyBackdrop'),'tobin-workshop');
 run("doAction('krell:next');resume()");
 assert.match(run('brief()'),/agreed to fly.*Speak to Tobin/);
 run("doAction('dock:krell');doAction('krell:lock')");
 assert.match(run('brief()'),/asked Tobin to close/);
 run("for(let i=0;i<4&&krellRoom();i++)doAction('krell:next');resume()");
 assert.equal(run('p.tobinPromise'),'lock');
 assert.match(run('brief()'),/Launch.*Kade/);
 run("embark();advanceUntil(()=>flight.autoMode==='formation',4)");
 assert.equal(run('getE(flight.auto)?.expeditionRole'),'kade');
 assert.match(run('brief()'),/Kade’s wing/);
});

test('a saved recall keeps Quill selected and the surveyed convoy keeps its jump trajectory',()=>{
 const run=atLoader();
 run(`embark();setBellPhase('run');
 flight.pos=V.add(bellShip('quill').pos,[5200,0,0]);updateBellSeparation(bellState());resume()`);
 assert.ok(run("bellState().separated&&obj()===bellShip('quill')"));
 assert.match(run('brief()'),/Return to the Long Measure/);
 run(`flight.pos=V.add(bellShip('quill').pos,[400,0,0]);updateBellSeparation(bellState());
 setBellPhase('hole');const hole=bellHole();flight.pos=V.add(hole.pos,[0,0,60]);bellShip('quill').pos=V.add(hole.pos,[0,0,130]);
 transitStart(hole);advanceUntil(()=>false,.5);
 const convoyTransitShape=()=>JSON.stringify([transit.age,transit.align,transit.duration,transit.axis,transit.from,transit.to,transit.pre]);
 const beforeConvoyReload=convoyTransitShape();resume()`);
 assert.ok(run("transit?.hole&&transit.e===bellHole()&&convoyTransitShape()===beforeConvoyReload"));
 run("advanceUntil(()=>p.system==='Leeds',40)");
 assert.equal(run('p.system'),'Leeds');
});
