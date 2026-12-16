import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function invited(){
 const {run,context,updateFlightHud}=game({startFree:false});
 context.refreshOrders=updateFlightHud;
 run(`mountViewer=()=>{};renderPortVista=()=>{};updateFlightConsole=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:4,rank:9,system:'Leeds',port:null,tobinGift:true,
  kadeCheckedIn:true,knownPassages:{},storyWork:{chapter:4,earned:true,target:72000},credits:76000,
  noonCopy:{post:'deep',stamp:'11:59:57',mail:{early:true}}});
 spawnLocal();enterFlight();radio=null;contactFromWayfarer();
 const buttonNow=()=>{refreshOrders();const b=$('#pump-helm');return b.hidden?null:b.dataset.action};
 const listen=()=>{radio.time=0;contactFromWayfarer()};
 const destination=()=>flight.localCourse?.destination??flight.auto;`);
 return run;
}

test('the marked crossing waits for the call and a press, then accepts only the current leg',()=>{
 const run=invited();
 assert.ok(run("p.quillPlotPending&&!buttonNow()"));
 assert.match(run("const foe=makeEnemy(V.add(flight.pos,[180,0,0]),false,0);focusId=foe.id;listen();const gate=obj(),press=buttonNow();press"),/^university:/);
 assert.ok(run("target()===foe&&!flight.auto&&gate.destination==='New London'"));
 assert.ok(run("routeEnd='Dublin';doAction(press);!flight.auto&&!buttonNow()&&target()===foe"));
 assert.ok(run("routeEnd='Cambridge';doAction(press);doAction(press);destination()===gate.id&&!buttonNow()&&!birthdayDiversion()"));
 assert.ok(run("pilotCommand('manual');p.system='Cambridge';routeEnd=null;spawnLocal();enterFlight();doAction(press);!flight.auto"));
 assert.match(run("const last=buttonNow();last"),/^university:Cambridge/);
 assert.ok(run("doAction(last);destination()===laneRoutePort('Cambridge').id&&!buttonNow()"));
});

test('choosing crew mail takes the player to the right counter without replacing Kade’s invitation',()=>{
 const run=invited();
 run("listen();const gate=buttonNow(),home=laneRoutePort('Leeds'),cardAction=birthdayDiversion().action");
 assert.match(run("consoleMarkup('Nav')"),/Collect Pip’s cards at Greyhaven/);
 assert.ok(run("doAction('console:Nav');doAction(cardAction);doAction(gate);doAction(cardAction);!flight.consolePage&&destination()===home.id&&p.quillCourse"));
 assert.match(run("independentBrief()"),/Dispatch → Four birthdays/);
 run("dockAt(home);stationPage('dispatch');doAction('job:0');finishApproach()");
 assert.match(run("const post=buttonNow();post"),/^postdock:/);
 assert.ok(run("doAction(cardAction);doAction(gate);!flight.auto&&p.mission.def.birthdays"));
 assert.ok(run("doAction(post);doAction(post);destination()===laneRoutePort(birthdayCounter).id&&!buttonNow()"));
 run(`dockAt(laneRoutePort(birthdayCounter));
 for(const k of ['broom','soap','bell','boat','reply'])doAction('birthday:'+k);
 launch();finishApproach();doAction(cardAction);doAction(post)`);
 assert.ok(run("carryingReply()&&!flight.auto&&buttonNow().startsWith('university:')"));
 assert.match(run("consoleMarkup('Nav')"),/Bring Pip’s reply/);
 assert.match(run("doAction(birthdayDiversion().action);independentBrief()"),/Bar → Give Els the reply/);
});
