import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function exchange(){
 const {run}=game();
 run(`Math.random=seeded('The last whistle');
 mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
 arrive('Leeds');dockAt(laneRoutePort('Glasgow Outpost'));
 doAction('pump:book');doAction('launch');
 if(mode==='approach')finishApproach();
 const cue=()=>pumpGuidance(),control=()=>pumpControl(cue()),press=()=>doAction(control().action);
 const clearRail=h=>{for(let i=0;i<800&&h.npcPort;i++)updateNpcPort(h,.05)};
 const lighter=shiftHull('rotor');
 clearRail(lighter);flight.pos=V.add(lighter.pos,[350,0,0]);focusId=null;`);
 return run;
}

test('Orders walks one delivery through separate selection, scan and formation presses',()=>{
 const run=exchange();
 assert.equal(run('control().label'),'Select Crosshead');
 run('press()');
 assert.ok(run("target()===lighter&&!lighter.scanReport&&control().label==='Scan Crosshead'"));
 run("const scanPress=control().action;focusId=null;doAction(scanPress)");
 assert.ok(run('!lighter.scanReport'));
 run('press();press()');
 assert.equal(run('lighter.scanReport.cargo["Engine Components"]'),8);
 assert.equal(run('control().label'),'Join Crosshead');
 run('const joinPress=control().action;press();doAction(joinPress)');
 assert.ok(run("flight.auto===lighter.id&&flight.autoMode==='formation'&&!control()"));
 run("manualFlight();environment.sensorRange=1;focusId=null;keyFlight('KeyN',{})");
 assert.ok(run("target()===laneRoutePort(shiftHub)&&!sensorVisible(lighter)"));
});

test('the shift board keeps track of two simultaneous jobs without changing course or losing the choice on Continue',()=>{
 const run=exchange();
 run(`p.shiftClock={samples:[],next:'Lampblack Bank'};placeClockMarks();
 doAction('log')`);
 assert.ok(run("ui.innerHTML.includes('pump:samples')"));
 run("doAction('pump:samples');save();doAction('slot:'+p.slot);keyFlight('KeyN',{})");
 assert.ok(run("!pumpGuidance()&&target()?.clockField==='Lampblack Bank'"));
 run("doAction('log');doAction('pump:case');save();doAction('slot:'+p.slot);keyFlight('KeyN',{})");
 assert.ok(run("target()===shiftHull('rotor')&&p.shiftClock.samples.length===0"));
 run("flight.localCourse={destination:laneRoutePort('Leeds').id}");
 assert.ok(run('!cue()&&!pumpWatchButton()'));
 run("delete flight.localCourse;routeEnd='Cambridge'");
 assert.ok(run('!cue()'));
 run("routeEnd=null;p.mission={source:'job'}");
 assert.ok(run('!cue()'));
});

test('a receiving desk stays marked until Ovenbird has physically cleared the rail',()=>{
 const run=exchange();
 run(`const depot=laneRoutePort(shiftHub);
 press();press();receiveWorksCarrier(lighter,depot);
 dockAt(depot);doAction('launch');if(mode==='approach')finishApproach();
 const oven=shiftHull('bread');
 keyFlight('KeyN',{})`);
 assert.match(run('cue().hint'),/Loading/);
 assert.ok(run('target()===laneRoutePort(shiftHub)&&!control()'));
 run("clearRail(oven);keyFlight('KeyN',{});keyFlight('KeyO',{})");
 assert.ok(run("target()===oven&&oven.scanReport.seal===p.pumpExchange.seal&&control().label==='Join Ovenbird'"));
 run("oven.scanReport.seal='NM-000'");
 assert.equal(run('control().label'),'Scan Ovenbird');
 run("press();receiveWorksCarrier(oven,laneRoutePort('Leeds'));focusId=null");
 assert.equal(run("control().label"),'Select Greyhaven');
 run('press()');
 assert.equal(run("cue().command"),'F3');
 run("flight.auto=target().id;flight.autoMode='dock'");
 assert.ok(run("!control()&&cue().hint.includes('Docking')&&!cue().hint.includes('F3')"));
});

test('Continue restores the inspected lighter independently of formation and drops stale sightings',()=>{
 const run=exchange();
 run(`function resume(){save();doAction('slot:'+p.slot)}
  press();resume()`);
 assert.ok(run("target()===shiftHull('rotor')&&!flight.auto&&control().label==='Scan Crosshead'"));
 run(`press();press();focusId=laneRoutePort(shiftHub).id;resume()`);
 assert.ok(run("target()===laneRoutePort(shiftHub)&&flight.auto===shiftHull('rotor').id"));
 run(`manualFlight();focusId=shiftHull('rotor').id;save();
  const stale=JSON.parse(localStorage.getItem(slotKey(p.slot)));
  stale.saffronPatrols.patrolSight.ship='other/registry';
  localStorage.setItem(slotKey(p.slot),JSON.stringify(stale));doAction('slot:'+p.slot)`);
 assert.ok(run("target()!==shiftHull('rotor')&&!flight.auto"));
});

test('a hull’s first scan links to its updated registration and ambiguous legacy names stay separate',()=>{
 const run=exchange();
 run(`press();press();
  const hullKey=JSON.stringify(['ship',lighter.hullIndex??7]),hullPage=p.notebook[hullKey];
  const first=hullPage.scan.cargo,reg=hullPage.scan.registration;
  const view=()=>p.notebook[notebookChoice],visit=()=>doAction('shiprecord');
  lighter.scanReport.cargo={'Food Rations':4};
  observeContact(lighter,'Ship scan');
  notebookChoice=hullKey;notebookGroup='ship';openPage('notebook')`);
 assert.ok(run("ui.innerHTML.includes('Latest scan · Crosshead')&&hullPage.scan.cargo===first"));
 run('visit()');
 assert.ok(run("notebookChoice===reg&&notebookGroup==='vessel'&&view().cargo.includes('Food Rations')"));
 run("visit();p.notebook.duplicate={...p.notebook[reg]}");
 assert.ok(run("notebookChoice===hullKey&&notebookGroup==='ship'&&relatedShipEntry(view()).key===reg"));
 run('delete hullPage.scan.registration;visit()');
 assert.ok(run('notebookChoice===hullKey&&!relatedShipEntry(view())'));
 run('delete p.notebook.duplicate;visit()');
 assert.equal(run('notebookChoice===reg'),true);
});
