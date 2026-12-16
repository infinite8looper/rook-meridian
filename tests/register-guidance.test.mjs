import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the Vale case explains the call after a skip and the advertised scan completes',()=>{
 const {run}=game({startFree:false});
 run("mountViewer=()=>{};renderPortVista=()=>{};showHome();doAction('campaigns')");
 assert.match(run("ui.innerHTML"),/As Rook/);
 run("doAction('slot:register');doAction('skip')");
 assert.equal(run("mode"),'flight');
 assert.equal(run("initialPortDisplay()"),'orders');
 assert.match(run("assignmentText()"),/Kojo Vale.*dead.*approach beacon.*Interact/);
 run("missionTarget();interact()");
 assert.match(run("registerHint(step())"),/Scan begins in range/);
 run("for(let i=0;i<600&&step().kind==='scan';i++)updateFlight(.05)");
 assert.equal(run("step().kind"),'kill');
 assert.match(run("registerHint(step())"),/0 \/ 1 cleared/);
 run("hurt(obj(),9999)");
 assert.equal(run("step().kind"),'dock');
 assert.match(run("DisplayNames.text(assignmentText())"),/recording to Vale on Hearth.*Dock/);
});

test('each Second Register delivery names its berth and all forty steps have flight instructions',()=>{
 const {run}=game();
 run("p=newPilot('register');p.mission={source:'story',index:0,n:0};const stages=Story.flatMap(d=>d.steps)");
 assert.equal(run('stages.length'),40);
 assert.equal(run("stages.filter(s=>s.kind==='dock').length"),8);
 assert.ok(run("stages.filter(s=>s.kind==='dock').every(s=>DisplayNames.text(s.text).includes(DisplayNames.text(s.targetName)))"));
 assert.ok(run("stages.every(s=>registerHint(s).length>0)"));
});

test('the Vale case keeps evidence after reload without revealing the next chapter or changing other pilots',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('register');p.chapter=1;p.port='Manhattan';
 spawnLocal();stationPage('concourse');save();startPilot('register');stationPage('concourse')`);
 assert.match(run('ui.innerHTML'),/twenty-seven.*Open Dispatch.*Second Shift/);
 run("openPage('log')");
 assert.match(run('ui.innerHTML'),/Rook’s notes.*A Minute Missing.*twenty-seven/);
 assert.doesNotMatch(run('ui.innerHTML'),/Nell|coffee stain|pencil|Baby/);
 assert.equal(run("valeNotes.length"),run("Story.length"));
 run("p.chapter=Story.length");
 assert.match(run("valeLog()"),/619 people.*Earlier evidence.*twenty-seven/);
 assert.equal(run("valeDispatch()"),undefined);
 run("p=newPilot('classic');p.chapter=4");
 assert.equal(run("valeLog()"),'');
 assert.equal(run("valeDispatch()"),undefined);
});

test('the helm follows the selected assignment and rejects a stale beacon command',()=>{
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};renderPortVista=()=>{};showHome();doAction('campaigns');doAction('slot:register');doAction('skip');
  const tap=()=>doAction(valeHelmControl().action);focusId=null;tap();const scan=valeHelmControl().action;tap()`);
 assert.ok(run("target()===obj()&&flight.autoMode==='use'&&!valeHelmControl()"));
 run("for(let i=0;i<600&&step().kind==='scan';i++)updateFlight(.05);focusId=null;doAction(scan)");
 assert.ok(run("!target()&&valeHelmControl().key==='KeyR'"));
 run("tap()");
 assert.equal(run("target()?.kind"),'enemy');
 run("hurt(obj(),9999);doAction(scan)");
 assert.ok(run("valeHelmControl()?.key==='route'&&!flight.auto&&canRouteToBerth(obj())"));
 run("keyFlight('F3',{})");
 assert.ok(run("flight.autoMode==='dock'&&!flight.localCourse&&!valeHelmControl()"));
});

test('each Vale chapter ending in space offers Dispatch or a radio briefing and respects manual routes',()=>{
 const {run}=game();
 const endings=[...run("Story.filter(d=>d.steps.at(-1).kind!=='dock').map(d=>d.number)")];
 assert.deepEqual(endings,[4,6,9,11,12]);
 for(const n of endings){
  run(`p=newPilot('register');p.chapter=${n};p.system=Story[p.chapter-1].system;p.port=null;p.visited.push(p.system);
    spawnLocal();enterFlight();routeEnd=null;focusId=null;`);
  if(n===12){
   assert.equal(run("valeBerth()"),undefined);
   assert.match(run("independentBrief()"),/Accept by radio.*In Good Order/);
   run("const radioOffer=valeHelmControl().action;routeEnd='New York';doAction(radioOffer)");
   assert.ok(run("!p.mission&&!valeHelmControl()"));
   run("routeEnd=null;doAction(radioOffer);doAction('skip');save();startPilot('register')");
   assert.ok(run("p.chapter===12&&p.mission.index===12&&obj()?.destination&&chartedPath(p.system,p.mission.system).length>1"));
   assert.equal(run("valeHelmControl().key"),'F3');
   continue;
  }
  assert.match(run("independentBrief()"),/Dock at a port and open Dispatch/);
  assert.equal(run("valeHelmControl()?.key"),'port','after chapter '+n);
  run("doAction(valeHelmControl().action)");
  assert.ok(run("dockingAllowed(target())&&valeHelmControl().key==='F3'"));
  run("routeEnd='New York'");
  assert.equal(run("valeHelmControl()"),undefined);
 }
});

test('a long Vale crossing resumes its requested gate and never redirects an unrelated trip',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('register');p.hoshinSurvey=1;p.chapter=8;arrive('New Tokyo');
  p.mission={source:'story',index:8,n:0,step:0,system:'New Berlin'};
  learnMissionRoutes();buildStage(false);
  const other=laneRoutePort('gate:Kyushu');flight.pos=V.add(other.pos,[240,0,0]);
  focusId=obj().id;const planned=valeHelmControl();`);
 assert.ok(run("planned.key==='route'&&obj().destination==='Honshu'&&canRouteToBerth(obj())&&!canRouteToBerth(other)"));
 run("doAction(planned.action);doAction(planned.action)");
 assert.ok(run("flight.localCourse?.requestDock&&flight.localCourse.itinerary.length===4&&!valeHelmControl()"));
 run("save();startPilot('register')");
 assert.ok(run("flight.localCourse?.requestDock&&flight.localCourse.destination===obj().id&&getE(flight.auto)?.kind==='lane'"));
 run("manualFlight();const dest=obj();p.mission.source='job';p.mission.def=Story[8]");
 assert.ok(run("!canRouteToBerth(dest)&&!valeHelmControl()"));
});
