import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function escape(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 p=newPilot('classic');Object.assign(p,{system:'Omega-3',chapter:4,rank:9,port:'Sprague',riftSurvey:1,senetPanels:'aboard'});
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(st=>st.expedition==='ice'),
  n:0,system:p.system,quillRevision:1,escapeCollar:true};
 spawnLocal();launch();finishApproach();
 const station=()=>laneRoutePort('Wick Sound Survey Station');
 const listed=()=>bandContacts('Solars').includes(station());
 const known=()=>chartBaseEntries().some(([,entry])=>entry.wick);
 function closeSurvey(){
  flight.pos=V.add(station().pos,[0,0,410]);flight.notebookCheck=0;
  updateNotebookSightings();
 }`);
 return run;
}

test('the ice pocket hides Wick Sound from sensors, targets, chart and visual survey until Senet gives the fix',()=>{
 const run=escape();
 assert.ok(run("station()&&!sensorVisible(station())&&sensorVisible(laneRoutePort('Sprague'))"));
 run(`const s=expeditionState(),run=s.escapeCollar;
 run.gone=run.route=run.stopped=run.formation=true;run.calls=['hidden'];
 expeditionPhase('listen');
 const mark=obj();chart.selected=station().id;selectContact(station().id);
 const cycle=new Set();
 for(let i=0;i<=world.length;i++){findTarget();if(!target()||cycle.has(target()))break;cycle.add(target())}
 closeSurvey();`);
 assert.ok(run("mark.name==='Quiet pocket'&&!listed()&&!known()&&!cycle.has(station())&&navChoice!==station().id"));
 assert.ok(run("!chartContactVisible(station())&&chartSelectedContact()!==station()"));
 run("run.heard.push(run.calls.shift());updateExpedition(.05);closeSurvey()");
 assert.ok(run("s.phase==='shelter'&&obj()===station()&&listed()&&known()&&chartSelectedContact()===station()"));
 run("save();startPilot('classic')");
 assert.ok(run("listed()&&known()&&sensorVisible(station())&&chartContactVisible(station())"));
});

test('Continue keeps a previous pilot’s Wick Sound identification in the ice cloud',()=>{
 const run=escape();
 run("observeContact(station(),'Visual identification');save();startPilot('classic')");
 assert.ok(run("expeditionState().phase==='start'&&known()&&listed()&&chartContactVisible(station())"));
});
