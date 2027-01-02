import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function alarm(){
 const {run,context,updateFlightHud}=game({startFree:false});
 context.refreshOrders=updateFlightHud;
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 p=newPilot('classic');
 Object.assign(p,{system:'Omega-3',chapter:4,rank:9,port:'Wick Sound Survey Station',riftSurvey:1,senetPanels:'aboard'});
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(st=>st.quillRoom==='darkroom'),
  n:0,system:p.system,quillRevision:1,escapeCollar:true};
 const alerts=[];notify=text=>alerts.push(text);
 spawnLocal();showExpeditionRoom();
 for(const key of ['print','next','next','next','window','next','next','receive'])wickSceneAction(key);
 const orders=()=>{refreshOrders();return $('#objectivebox').innerHTML};
 const advanceCall=()=>{updateRadio(30);updateExpedition(.05)};`);
 return run;
}

test('the pressure alarm leads to a single launch prompt without disclosing the route',()=>{
 const run=alarm();
 assert.match(run('assignmentText()'),/Pressure alarm/);
 run("wickSceneAction('next')");
 assert.match(run('assignmentText()'),/Carry the print/);
 run("alerts.length=0;wickSceneAction('deck')");
 assert.ok(run("atWickDeck()&&alerts.length===0"));
 assert.match(run('step().text'),/Protect Senet’s freighter/);
 assert.doesNotMatch(run('step().text+assignmentText()+ui.innerHTML'),/survey hole|Scholar’s Reach/i);
 run("startPilot('classic')");
 assert.match(run('assignmentText()'),/Launch to meet Kade/);
 assert.ok(run("ui.innerHTML.includes('data-action=\"launch\"')&&atWickDeck()"));
});

test('attackers are counted explicitly and Orders wait for Senet’s route, then Kade’s clearance',()=>{
 const run=alarm();
 run(`wickSceneAction('next');wickSceneAction('deck');launch();finishApproach();
 leaveFlightBroadcast();updateExpedition(.05);`);
 assert.match(run('orders()'),/minilabel compact-orders.*7 attackers.*\[R\] targets a hostile/);
 assert.doesNotMatch(run('assignmentText()'),/hole|gate|Scholar’s Reach/i);
 run(`navigator.maxTouchPoints=1;updateExpedition(10);
 const foes=expeditionHostiles();
 for(const foe of foes.slice(1))hurt(foe,1e6,1e6,'pulse',false);`);
 assert.match(run('orders()'),/1 attacker\..*Combat → Nearest hostile/);
 run(`hurt(foes[0],1e6,1e6,'pulse',false);updateExpedition(.05);
 for(let i=0;i<8&&radio.flightOrder!=='back';i++)advanceCall();`);
 assert.equal(run('radio.flightOrder'),'back');
 assert.match(run('orders()'),/Wait for Senet’s route/);
 assert.doesNotMatch(run('assignmentText()'),/survey hole|Scholar’s Reach/i);
 run("advanceCall();flight.pos=V.add(obj().pos,[500,0,0]);updateExpedition(.05)");
 assert.match(run('orders()'),/Hold at the survey hole.*Wait for Kade’s clearance/);
 assert.doesNotMatch(run('assignmentText()'),/first/);
 run("for(let i=0;i<10&&!expeditionState().wickAssault.released;i++)advanceCall()");
 assert.match(run('orders()'),/Cross to Scholar’s Reach first/);
});

test('landscape Orders keep the relay and passage commands, then switch to the touch combat hint',()=>{
 const run=alarm();
 run(`navigator.maxTouchPoints=1;p.system='Cambridge';p.port=null;
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(st=>st.expedition==='defectors'),
  n:0,system:p.system,quillRevision:1,wickPassage:true};
 spawnLocal();enterFlight();const s=expeditionState();s.wickReturn.route=true;selectExpedition();
 const helm=()=>offeredOrder();`);
 assert.match(run('orders()'),/compact-orders.*Lead Senet to the Amber Crossing relay.*Go To \[1\]/);
 assert.ok(run("!helm().hidden&&helm().textContent==='Go To relay'&&helm().dataset.action.startsWith('quillhelm:F2/')"));
 run("s.margravineSurvey=true;expeditionPhase('guide');focusId=expeditionShip('kade').id");
 assert.match(run('orders()'),/compact-orders.*Follow Voll to the Greyhaven hole.*Go To \[1\]/);
 assert.ok(run("!helm().hidden&&helm().textContent==='Select objective'&&helm().dataset.action.startsWith('quillhelm:KeyN/')"));
 run("quillHelm(helm().dataset.action.split(':')[1]);orders()");
 assert.ok(run("!helm().hidden&&helm().textContent==='Go To passage'&&helm().dataset.action.startsWith('quillhelm:F2/')"));
 run("expeditionPhase('battle')");
 assert.match(run('orders()'),/compact-orders.*attackers.*Combat → Nearest hostile/);
 assert.ok(run('helm().hidden'));
});
