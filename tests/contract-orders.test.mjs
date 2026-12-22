import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function pilot(){
 const {run,context,updateFlightHud}=game({startFree:false});
 context.refreshOrders=updateFlightHud;
 run(`mountViewer=()=>{};renderPortVista=()=>{};showHome();
 Math.random=seeded('night shift');
 p=newPilot('classic');
 Object.assign(p,{system:'Leeds',port:'Leeds',rank:10,chapter:5,senetSheltered:true,greyhavenSurvey:1,credits:65000});
 beginStoryInterval();spawnLocal();stationPage('concourse');
 const resumePilot=()=>{save();startPilot('classic')};
 const helmButton=()=>{refreshOrders();return $('#pump-helm')};
 const tapOrders=()=>{const b=helmButton();if(b.hidden)throw Error(assignmentText());doAction(b.dataset.action)};
 const helmText=()=>helmButton().hidden?'':helmButton().textContent;
 const nearMark=(e=obj(),range=300)=>{manualFlight(false);focusId=e.id;flight.pos=V.add(e.pos,[0,0,-range])};
 const signShift=()=>{p.port=pumpPort;stationPage('dispatch');
 const idx=jobs().findIndex(j=>nightShiftPosting(j,nightShiftLead()));
 if(idx<0)throw Error('Missing '+nightShiftLead());
 doAction('job:'+idx);finishApproach()};`);
 return run;
}

test('Cobalt Crossing survives Continue but a new target cancels the optional docking command',()=>{
 const run=pilot();
 run("doAction('pantry:baker');doAction('shiftchart');doAction('chartgoto:'+chart.selected);resumePilot();launch();finishApproach()");
 assert.match(run('helmText()'),/Dock at Cobalt Crossing/);
 run('const portId=focusId,order=helmButton().dataset.action;focusId=null;doAction(order)');
 assert.ok(run('!flight.auto&&!p.mission'));
 run('focusId=portId;tapOrders()');
 assert.ok(run("flight.auto===portId&&flight.autoMode==='dock'&&!helmText()"));
});

test('Recovery Orders follow the log, carrier, individual seals and return berth',()=>{
 const run=pilot();
 run('signShift()');
 assert.equal(run('helmText()'),'Plot recovery course');
 run('tapOrders()');
 assert.ok(run('flight.localCourse?.destination===obj().id&&!helmText()'));
 run('nearMark()');
 assert.equal(run('helmText()'),'Read freight log');
 run('tapOrders();nearMark(obj(),1800);updateRecovery(.1);nearMark()');
 assert.equal(run('helmText()'),'Scan the hold');
 run('tapOrders();obj().shield=0');
 assert.equal(run('helmText()'),'Hail Pilgrim Six');
 run('tapOrders();const boxes=world.filter(e=>e.recoveryCase!==undefined&&!e.dead);nearMark(boxes[1],42)');
 assert.match(run('helmText()'),/Tractor seal/);
 run('const stale=helmButton().dataset.action;nearMark(boxes[0],42);doAction(stale)');
 assert.ok(run('boxes.length===3&&boxes.every(e=>!e.tractor)'));
 run('for(const e of boxes){nearMark(e,42);tapOrders();updateSalvageTractor(2)}');
 assert.equal(run('helmText()'),'Plot return course');
});

test('The timing grid waits out the count and rejects a cruise command from the previous attempt',()=>{
 const run=pilot();
 run(`p.port=pumpPort;stationPage('dispatch');
 const course={title:boardTrials[2].name,reward:5550,steps:trialSteps(2,pumpPort,p.system),system:p.system};
 startMission('job',0,course);finishApproach()`);
 assert.equal(run('helmText()'),'Go to the grid');
 run('tapOrders();resumePilot()');
 assert.ok(run('getE(flight.auto)?.trialGrid&&!helmText()'));
 run('const stageGrid=()=>{nearMark(obj(),0);flight.speed=0;updateBoardTrial(.1)};stageGrid()');
 assert.ok(run("p.mission.trial.phase==='countdown'&&!helmText()"));
 run('updateBoardTrial(3)');
 assert.equal(run('helmText()'),'Engage cruise');
 run(`const prior=helmButton().dataset.action;
 updateBoardTrial(trialDeadline(p.mission.trial)+1);stageGrid();updateBoardTrial(3);doAction(prior)`);
 assert.ok(run("p.mission.trial.attempt===2&&!flight.charge&&!flight.cruise"));
 run('tapOrders()');
 assert.ok(run('flight.charge&&!helmText()'));
 run(`while(p.mission.trial.phase==='lap'){
  const gate=trialMark(p.mission.trial);
  flight.pos=V.add(gate.pos,gate.gateAxis);
  updateBoardTrial(.1,V.sub(gate.pos,gate.gateAxis));
 }
 resumePilot()`);
 assert.equal(run('helmText()'),'Dock at Cobalt Crossing Station');
 run('tapOrders()');
 assert.ok(run("flight.autoMode==='dock'&&!helmText()"));
});

test('Plotting the Wager course at Dispatch still plays Kade’s call once before relay controls appear',()=>{
 const run=pilot();
 run(`p.rank=11;p.storyWork.earned=true;stationPage('dispatch');doAction('acceptstory');
 const plotted=p.wagerPath.join('/');
 launch();finishApproach();updateWagerCall(11.9)`);
 assert.ok(run("p.wagerCourse&&p.wagerDispatch?.fromPort&&!p.hollisCalled&&!helmText()"));
 run("resumePilot();updateWagerCall(.11)");
 assert.ok(run("p.hollisCalled&&radio?.flightOrder==='summons'&&!helmText()"));
 run("radio.time=0;updateWagerCall(.01);prepareWagerCall(true)");
 assert.ok(run("!p.wagerDispatch&&p.wagerPath.join('/')===plotted"));
 run("if(helmText().startsWith('Select '))tapOrders()");
 assert.match(run("helmText()"),/Enter the relay|Cross to/);
 run('tapOrders()');
 assert.ok(run("flight.auto===obj().id&&flight.autoMode==='dock'&&!helmText()"));
});

test('Payroll offers let the pilot prepare before signing and distinguish a crossing from docking',()=>{
 const run=pilot();
 run(`p.pumpReceipt={system:p.system,port:pumpPort,filed:true,heard:true};
 p.notebook={pump:{type:'station',name:pumpPort,system:p.system,pumpNote:'heard'}};
 p.port=pumpPort;stationPage('dispatch');
 const payroll=jobs().find(j=>nightShiftPosting(j,'payroll'))`);
 assert.match(run('custodyPrep(payroll)'),/cruise disruptor/);
 run('signShift()');
 assert.match(run('helmText()'),/Cross to/);
 run('tapOrders()');
 assert.match(run('custodyGuide().hint'),/Crossing to/);
 assert.ok(run('!helmText()'));
});

test('the new rank goal and pump lead precede the older survey payout at Greyhaven',()=>{
 const run=pilot();
 run(`p.lastFieldReport={port:p.port,system:p.system,reward:3100,title:'Telemetry sweep',line:'Record corrected.'};
 stationPage('dispatch');const homeDesk=dispatchBody();`);
 assert.match(run('homeDesk'),/Senet is developing.*Gain .* cr in net worth.*Kade will call.*Night shift.*shiftchart.*Telemetry sweep/s);
 assert.equal(run("homeDesk.split('shiftchart').length"),2);
});
