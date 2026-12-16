import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function escort(){
 const {run,context,updateFlightHud}=game({startFree:false});
 context.refreshOrders=updateFlightHud;
 run(`mountViewer=()=>{};renderPortVista=()=>{};updateFlightConsole=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:2,rank:5,system:'California',port:'California Minor',copperSurvey:1,borderSurvey:1,credits:10000});
 p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};
 spawnLocal();stationPage('concourse');launch();
 const reload=()=>{save();startPilot('classic')};
 const helm=()=>{refreshOrders();const b=$('#pump-helm');return b.hidden?null:b};
 const press=()=>doAction(helm().dataset.action),label=()=>helm()?.textContent;
 const lead=()=>passageShip('lead'),wing=()=>passageShip('wing');
 const depart=()=>{doAction('borderlaunch');finishApproach()};
 const closeUp=()=>{flight.pos=V.add(lead().pos,[50,10,-90]);wing().pos=V.add(lead().pos,[50,-50,0])};
 const join=()=>{depart();Object.assign(passageState(),{phase:'travel',mark:2,entrance:true,convoyOrders:true});
  buildStage(false);closeUp();focusId=lead().id;press()};`);
 return run;
}

test('Copper Reach counts mounted guns separately from purchases, and leaves launch optional',()=>{
 const run=escort();
 assert.match(run('ui.innerHTML'),/1 of 3 gun mounts fitted.*Buy to locker.*Add to bank/);
 run("doAction('dock:outfit');doAction('pickware:170');doAction('transact');launch()");
 assert.match(run('ui.innerHTML'),/1 of 3 gun mounts fitted/);
 run("doAction('dock:outfit');doAction('pickware:170');doAction('fit:add');launch()");
 assert.match(run('ui.innerHTML'),/2 of 3 gun mounts fitted/);
 assert.ok(run("depart();mode==='flight'&&p.mounts.length===2"));
});

test('the actual Orders button follows the lane, clearance and meeting without toggling autopilot off',()=>{
 const run=escort();
 assert.equal(run("depart();focusId=null;label()"),'Select ring 42');
 assert.equal(run('press();label()'),'Enter ring 42');
 assert.ok(run("const stale=helm().dataset.action;press();doAction(stale);flight.auto===borderEntry().id&&!helm()"));
 assert.ok(run("transitStart(borderEntry());doAction(stale);transit.lane&&!helm()"));
 assert.ok(run("updatePlayerLane(transit.duration);passageState().phase==='clearance'&&!helm()"));
 run(`for(let i=0;i<90&&passageState().phase!=='meet';i++){updateRadio(1);updatePassage(1)}
  focusId=null;doAction(stale)`);
 assert.equal(run('label()'),'Select Alder');
 assert.equal(run('press();label()'),'Go to Alder');
 assert.ok(run("press();flight.autoMode==='goto'&&!helm()"));
 assert.equal(run('closeUp();updatePassage(.1);label()'),'Form up with Alder');
 assert.ok(run("press();reload();flight.auto===lead().id&&flight.autoMode==='formation'&&!helm()"));
});

test('a refused formation offers Iona, releases her lost slot and invalidates the old command',()=>{
 const run=escort();
 run("join();hurt(lead(),4,4,'laser',true,false);updatePassage(.1)");
 assert.equal(run('label()'),'Select Iona');
 assert.equal(run('press();label()'),'Form up with Iona');
 assert.ok(run("const old=helm().dataset.action;press();flight.auto===wing().id"));
 run("hurt(wing(),1e5,1e5,'explosive',false);doAction(old)");
 assert.ok(run('!wing()&&!flight.auto&&!flight.autoMode&&!helm()'));
 assert.ok(run('reload();!flight.auto&&!helm()'));
});

test('an existing Pale Reach ticket survives losing the only willing bridge',()=>{
 const run=escort();
 run(`join();hurt(lead(),4,4,'laser',true,false);updatePassage(.1);
  Object.assign(passageState(),{mark:6,relief:true,stationOrders:true});
  lead().pos=V.add(defenseStation().pos,[3400,0,0]);closeUp();updatePassage(.1);focusId=null`);
 assert.equal(run('label()'),'Select Pale Reach');
 assert.equal(run('press();label()'),'Request berth');
 assert.ok(run("press();flight.berthQueued&&flight.auto===wing().id&&!helm()"));
 run("hurt(wing(),1e5,1e5,'explosive',false)");
 for(const restart of ['', 'reload();'])assert.ok(run(restart+"flight.berthQueued&&flight.autoMode==='goto'&&flight.auto===defenseStation().id&&!helm()"));
});
