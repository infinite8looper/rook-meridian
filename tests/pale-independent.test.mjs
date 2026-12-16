import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function relief(){
 const {run,context,updateFlightHud}=game({startFree:false});
 context.refreshOrders=updateFlightHud;
 run(`mountViewer=()=>{};renderPortVista=()=>{};updateFlightConsole=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:3,rank:6,system:'California',port:null,borderSurvey:1,copperSurvey:1,
  paleWatch:{hulls:{guard:82,cruiser0:98},balance:3000,deduction:0}});
 beginStoryInterval();spawnLocal();enterFlight();
 const reload=()=>{save();startPilot('classic')};
 const port=()=>defenseStation();
 const setDown=()=>{p.port=port().name;spawnLocal();stationPage('dispatch')};
 const helm=()=>{refreshOrders();const b=$('#pump-helm');return b.hidden?null:b};
 const press=()=>doAction(helm().dataset.action),label=()=>helm()?.textContent;
 flight.pos=V.add(port().pos,[0,2100,0]);focusId=null;`);
 return run;
}

test('the independent rescue lead leaves chosen courses alone and opens the live contract brief',()=>{
 const run=relief();
 assert.equal(run('label()'),'Dock for rescue work');
 assert.ok(run("!obj()&&!target()&&!p.mission"));
 assert.ok(run("const old=helm().dataset.action;routeEnd='New York';doAction(old);!helm()&&!flight.localCourse&&!flight.auto"));
 assert.ok(run("routeEnd=null;flight.pos=V.add(port().pos,[0,17000,0]);doAction(old);!helm()&&!flight.auto"));
 assert.ok(run("flight.pos=V.add(port().pos,[0,2100,0]);press();!helm()&&flight.auto===port().id&&flight.autoMode==='dock'"));
 assert.ok(run("pilotCommand('manual');setDown();const rescue=jobs().findIndex(j=>j.paleSearch);rescue>=0"));
 assert.ok(run("ui.innerHTML.indexOf('commission:'+rescue)>=0&&ui.innerHTML.indexOf('commission:'+rescue)<ui.innerHTML.indexOf('commission-heading')"));
 assert.ok(run("doAction('commission:'+rescue);!p.mission&&ui.innerHTML.includes('A borrowed suit')&&ui.innerHTML.includes('job:'+rescue)"));
 assert.ok(run("doAction('job:'+rescue);finishApproach();doAction(old);!!p.mission.def.paleSearch&&label().includes('listening post')"));
});

test('Pale Reach admission without a willing employer leaves the independent pilot free to trade',()=>{
 const run=relief();
 run("p.rep['Liberty Navy']=p.rep['Bounty Hunters Guild']=-21");
 assert.ok(run("dockingAllowed(port())&&!helm()&&!departureIntervalOrders()[1].includes('suit')"));
 assert.ok(run("setDown();!jobs().length&&!departureIntervalOrders()[1].includes('suit')"));
 assert.ok(run("p.rep['Liberty Navy']=-19;jobs().some(j=>j.paleSearch)&&departureIntervalOrders()[1].includes('suit')"));
});

test('a supported ferry call can be opened, plotted and scanned from Orders once in range',()=>{
 const run=relief();
 run(`p.paleWatch.rescue='the lab';setDown();let ix=-1;
 for(let visit=0;visit<100&&ix<0;visit++){
  p.dispatchVisit=visit;ix=terminalJobs().findIndex(j=>j.patrolCall?.ward&&j.patrolCrew);
 }
 stationPage('dispatch');`);
 assert.ok(run("ix>=0&&ui.innerHTML.includes('reviewferry:'+ix)"));
 assert.ok(run("doAction('reviewferry:'+ix);inspectedPosting===ix&&!p.mission&&ui.innerHTML.includes('takeposting:'+ix)"));
 assert.equal(run("doAction('takeposting:'+ix);finishApproach();label()"),'Plot intercept');
 assert.ok(run("const old=helm().dataset.action;focusId=port().id;pilotCommand('goto');doAction(old);!helm()&&flight.auto===port().id&&!flight.localCourse"));
 assert.ok(run("pilotCommand('manual');press();doAction(old);!helm()&&flight.localCourse.destination===obj().id"));
 assert.equal(run(`flight.pos=obj().pos.slice();updateBounty(.05);
 const first=target();flight.pos=V.add(first.pos,[0,0,500]);label()`),'Scan for Morning Rounds');
 assert.ok(run("const scan=helm().dataset.action;focusId=null;doAction(scan);!p.mission.bounty.warned"));
 assert.equal(run("label()"),'Select ship to scan');
 assert.ok(run("press();press();doAction(scan);reload();p.mission.bounty.warned&&!helm()&&assignmentText().includes('warned')"));
});

test('Kade’s route control waits for her invitation and respects a different navigation target',()=>{
 const run=relief();
 assert.ok(run("const old=helm().dataset.action;p.credits+=7000;pilotRank();doAction(old);!flight.auto&&!helm()"));
 run("radio=null;updateDepartureInvitation(7);updateRadio(40);updateDepartureInvitation(.1)");
 assert.match(run("label()"),/Route and dock.*Meridian/);
 assert.ok(run("const route=helm().dataset.action;routeEnd='Texas';doAction(route);!helm()&&!flight.auto&&$('#objectivebox').innerHTML.includes('Navigate to')"));
 assert.ok(run("routeEnd='New York';delete p.storyWork;reload();label()?.includes('Meridian')"));
 assert.ok(run("press();doAction(route);!helm()&&flight.localCourse.requestDock&&flight.localCourse.destination===obj().id"));
 assert.equal(run("pilotCommand('manual');p.system='New York';routeEnd=null;spawnLocal();enterFlight();label()"),'Route and dock · Hearth');
});
