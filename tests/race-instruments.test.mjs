import test from 'node:test';
import assert from 'node:assert/strict';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function heat(){
 const run=wagerVisit();
 run(`reach('door');reply('fare');reach('offer');reply('sign');reach(null);
 doAction('launch');finishApproach();
 let s=wagerState();flight.pos=wagerGrid();wagerRival().pos=hollisGrid();stageWagerGrid();
 const clock={dataset:{}},instrument={};
 const readings=()=>{
   updateTrialClock(clock);
   updateTrialInstrument({querySelector:key=>instrument[key]??={}});
   return Object.values(instrument).map(o=>o.textContent).join(' / ');
 };
 const reloadHeat=()=>{resume();s=wagerState()};
 const gridRace=()=>{startWagerLap(s);flight.auto=null};
 `);
 return run;
}

test('a rematch stops directing a parked pilot back to the grid and waits for Hollis',()=>{
 const run=heat();
 run(`gridRace();wagerLose(false,true);
 s.regrid.started=true;s.regrid.leg='grid';selectWager();
 flight.pos=V.add(wagerGrid(),[60,0,0]);wagerRival().pos=V.add(hollisGrid(),[1750,0,0]);
 reloadHeat()`);
 assert.match(run('brief()'),/Hold at the starting grid.*Waiting for Hollis/);
 assert.equal(run('wagerControl()'),undefined);
 assert.doesNotMatch(run("__spoken.at(-1).line"),/Flight log restored/);
 run("flight.pos=V.add(wagerGrid(),[110,0,0])");
 assert.match(run('brief()'),/Return to the starting grid/);
 assert.ok(run('wagerControl()'));
 run("flight.pos=wagerGrid();wagerRival().pos=hollisGrid()");
 assert.match(run('brief()'),/Wait for race control/);
});

test('the cockpit compares actual common crossings, holds the split over reload and clears it at the next start',()=>{
 const run=heat();
 assert.match(run('consoleMarkup("Nav")'),/console:Timing/);
 assert.equal(run("deckRoleAction('race')[0]"),'Timing');
 run("s.time=26;readings()");
 assert.equal(run('clock.textContent'),'Count 3');
 run(`gridRace();doAction('console:Timing');
 const ring=wagerGate(0),approach=V.mul(ring.gateAxis,3);
 s.previous=V.sub(ring.pos,approach);flight.pos=V.add(ring.pos,approach);
 updateWagerRace(.2)`);
 assert.equal(run("flight.consolePage"),'Timing');
 assert.equal(run('s.lapClock.rook[0]'),.1);
 assert.match(run('readings()'),/Waiting for both ships/);
 run("for(let i=0;i<100&&!s.rivalPassed;i++)updateWagerRace(.05)");
 assert.ok(run("s.lapClock.hollis[0]>.1&&s.lapClock.hollis[0]<=s.time"));
 const before=run('readings()');
 assert.match(before,/Gate 2 .*At gate 1 · Rook by/);
 run("reloadHeat()");
 assert.equal(run('readings()'),before);
 run("s.time=s.gateStart+23;readings()");
 assert.equal(run("clock.dataset.urgent"),'true');
 assert.equal(run("clock.textContent"),'G2 · 7.0 s');
 run("wagerLose(false,true);stageWagerGrid();gridRace()");
 assert.match(run('readings()'),/Waiting for both/);
 assert.ok(run('!s.lapClock.rook.length&&!s.lapClock.hollis.length'));
});

test('a missed gate behind or below the windshield still has a numbered bearing on clear glass',()=>{
 const run=heat();
 run(`gridRace();const gate=wagerGate(0);
 s.missed=s.passed;flight.pos=V.add(gate.pos,V.mul(gate.gateAxis,400));
 const guide=missedFrameGuide(),ink=[];
 const brush={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){},fill(){},
  translate(){},rotate(){},fillText:(text,x,y)=>ink.push({text,x,y})};
 const glass=(x,y,dx,dy)=>x-dx>60&&x+dx<940&&y-dy>36&&y+dy<370;
 renderer.cam={eye:V.add(guide.point,[0,120,400]),basis:V.basis()};
 for(const z of [-400,400]){
  renderer.project=()=>({x:.5,y:.79,z});
  drawCourseGuide(1000,600,brush,guide,[],glass,new Set());
 }`);
 assert.equal(run("ink.filter(t=>t.text==='1'&&glass(t.x,t.y,16,16)).length"),2);
 assert.equal(run("ink.filter(t=>t.text==='Gate 1 entry').length"),2);
});

test('missed plane recovery survives reload, rejects a reverse pass and preserves the original deadline',()=>{
 const run=heat();
 run(`gridRace();const gate=wagerGate(0),axis=gate.gateAxis,side=V.basis(gate.yaw,gate.pitch)[0];
 const outside=V.add(gate.pos,V.mul(side,1.25*gate.scale));
 flight.cruise=true;s.previous=V.sub(outside,axis);flight.pos=V.add(outside,axis);
 updateWagerRace(.1);const sight=missedFrameGuide().point;
 const entryDepth=V.dot(V.sub(sight,gate.pos),axis),rim=V.dot(V.sub(sight,gate.pos),side);
 reloadHeat()`);
 assert.ok(run("entryDepth<-2*gate.scale&&rim>1.5*gate.scale&&dist(sight,missedFrameGuide().point)<.001"));
 assert.match(run('brief()'),/Cancel cruise.*purple diamond/);
 assert.equal(run('wagerFrameSignal(wagerGate(1))'),'idle');
 run("const stale=wagerControl().action;doAction(stale);doAction(stale)");
 assert.ok(run('!flight.cruise&&!flight.charge'));
 run("flight.pos=sight;updateWagerRace(.3)");
 assert.ok(run('!missedFrameGuide()&&!s.passed&&s.gateStart===0&&s.time===.4'));
 assert.equal(run('wagerFrameSignal(wagerGate(1))'),'next');
 run("flight.pos=V.add(gate.pos,axis);updateWagerRace(.1)");
 assert.ok(run('s.passed===1&&s.gateStart>.4&&s.gateStart<=.5'));
});

test('posted trials use the same entry sight without moving the timing frame',()=>{
 const run=wagerVisit();
 run(`p=newPilot('free');spawnLocal();enterFlight();
 const issuer=world.find(hasFixedBerth),def={title:'Timing',steps:trialSteps(1,issuer.name,p.system)};
 p.mission={source:'job',system:p.system,step:0,n:0,def};buildStage(false);
 const s=p.mission.trial;flight.pos=s.grid.slice();flight.speed=0;
 updateBoardTrial(.1);updateBoardTrial(3);
 const goal=trialMark(s),origin=goal.pos.slice(),axis=goal.gateAxis;
 const outside=V.add(origin,V.mul(V.basis(goal.yaw,goal.pitch)[1],goal.scale*2));
 const from=V.sub(outside,axis);
 flight.pos=V.add(outside,axis);flight.charge=.6;updateBoardTrial(.1,from)`);
 assert.match(run('trialGuide().hint'),/purple diamond/);
 assert.equal(run('trialGuide().control.label'),'Cancel cruise');
 run("const prior=trialGuide().control.action;doAction(prior);doAction(prior)");
 assert.ok(run("!flight.charge&&dist(goal.pos,origin)===0&&missedFrameGuide().number===1"));
 run("const above=flight.pos;flight.pos=missedFrameGuide().point;updateBoardTrial(.3,above)");
 assert.ok(run('s.passed===0&&!missedFrameGuide()&&trialMark(s)===goal'));
 run("const start=flight.pos;flight.pos=V.add(origin,axis);updateBoardTrial(.1,start)");
 assert.equal(run("s.passed"),1);
});
