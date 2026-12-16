import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function launchFromBuffalo(){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'New York',port:'Buffalo Base',chapter:10,vigilSurvey:1,hearthSurvey:1});
 p.mission={source:'story',index:10,step:4,n:0,system:p.system,ferryOrigin:'Texas',rescueRevision:1};
 spawnLocal();stationPage('concourse');doAction('launch');finishApproach();
 let state=expeditionState(),fold=state.vigilFold,inner=rescuePortal();
 const tick=(dt=.05)=>updateFlight(dt);
 const until=fn=>{for(let i=0;i<2000&&!fn();i++)tick();if(!fn())throw Error('Timeout in '+state.phase)};
 const reopen=()=>{save();startPilot('classic');state=expeditionState();fold=state.vigilFold;inner=rescuePortal()};
 const f3=()=>{focusId=inner.id;keyFlight('F3',{})};
 const parkAt=d=>{flight.pos=V.add(inner.pos,[d,0,0]);flight.vel=[0,0,0];flight.speed=flight.throttle=0};
 const pose=()=>JSON.stringify([flight.pos,flight.vel,flight.yaw,flight.pitch,flight.roll,transit?.age]);`);
 return run;
}

test('Kade and Ward join on the first call; the 4 km fold transmission and the five-second briefing have separate triggers',()=>{
 const run=launchFromBuffalo();
 run(`const k=expeditionShip('kade'),w=expeditionShip('ward'),before=[k.pos.slice(),w.pos.slice()];
 until(()=>fold.clock>=6.95);const early=!fold.heard.length&&!fold.calls.length&&dist(k.pos,before[0])<.001&&dist(w.pos,before[1])<.001;
 until(()=>radio?.flightOrder==='package');const awaiting=dist(k.pos,before[0])<.001;
 until(()=>fold.heard.includes('package'));until(()=>dist(k.pos,before[0])>2&&dist(w.pos,before[1])>2);
 until(()=>fold.splitAt!=null);const split=fold.splitAt;
 parkAt(4000);updateBadlandsFold(state,0);const edge=!fold.calls.includes('lowEnd');
 parkAt(3999.99);updateBadlandsFold(state,0);const first=fold.calls.slice();
 reopen();until(()=>fold.clock>=split+4.9);const quiet=!fold.calls.includes('dish');
 until(()=>fold.clock>=split+5.1);const briefing=fold.calls.includes('dish');
 until(()=>fold.heard.includes('lowEnd'));const order=rescueOrders()[0];`);
 assert.ok(run('early&&awaiting&&edge&&quiet&&briefing'));
 assert.deepEqual([...run('first')],['lowEnd']);
 assert.equal(run('order'),'Enter the inner Badlands fold (N → F3).');
 run("focusId=null;keyFlight('KeyN',{})");
 assert.ok(run("target()===inner&&rescueHelmControl()?.label==='Take inner fold'"));
 assert.ok(run("!fold.heard.includes('silence')"));
});

test('F3 works with a distant wing and a cargo briefing still on air; a saved crossing arrives once at the other mouth',()=>{
 const run=launchFromBuffalo();
 run(`until(()=>radio?.flightOrder==='dish');const k=expeditionShip('kade'),w=expeditionShip('ward');
 k.health=810;w.health=747;parkAt(70);updateBadlandsFold(state,0);
 const order=fold.calls.slice(),far=dist(k.pos,inner.pos)>4000&&dist(w.pos,inner.pos)>4000;
 f3();const admitted=transit?.e===inner&&!fold.heard.includes('lowEnd');tick(.32);const a=pose();reopen();
 const first=a===pose()&&transit.e===inner;while(transit.age<=transit.align+.02)tick();const b=pose();reopen();
 const second=b===pose()&&transit.e===inner;until(()=>!transit);
 const outer=rescueMouth('shortOut'),entry=expeditionState(),newK=expeditionShip('kade'),newW=expeditionShip('ward');
 const fresh=[newK,newW].every(q=>q.health===q.maxHealth)&&dist(newK.pos,slateSurveyPoint(67767,-4690,36445))<.001&&dist(newW.pos,slateSurveyPoint(67801,-4726,36364))<.001;
 const arrived=expeditionLeg()==='rescueFence'&&p.mission.step===5&&p.system==='New York'&&dist(flight.pos,outer.pos)<210&&entry.vigilArray.clock===0;
 focusId=outer.id;keyFlight('F3',{});const noReturn=!transit;
 until(()=>entry.vigilArray.deployed);const at=entry.vigilArray.deployed;reopen();`);
 assert.ok(run('far&&admitted&&first&&second&&fresh&&arrived&&noReturn'));
 assert.deepEqual([...run('order.slice(0,2)')],['dish','lowEnd']);
 assert.ok(run("at>=8&&at<8.1&&p.mission.step===5&&expeditionShips().filter(q=>q.expeditionRole==='ward').length===1"));
});

test('launch clearance accepts an immediate F3 or an older held approach before the captain splits',()=>{
 for(const legacy of [false,true]){
  const run=launchFromBuffalo();
  run(`parkAt(75);if(${legacy}){fold.waiting=true;reopen();tick()}else f3();const allowed=transit?.e===inner;until(()=>!transit)`);
  assert.ok(run("allowed&&p.mission.step===5&&expeditionLeg()==='rescueFence'"));
 }
});

test('the four watch fighters change captain and keep the handedness of both source formations',()=>{
 const run=launchFromBuffalo();
 run(`const watch=expeditionShip('selvedge0'),captain=expeditionShip('striderFighter'),two=expeditionShip('selvedge1');
 function steeringSign(ship,leader){
  ship.pos=leader.pos.slice();ship.vel=[0,0,0];leader.vel=[0,0,0];
  const basis=V.basis(leader.yaw,leader.pitch,leader.roll);moveBadlandsFold(ship,state,.05);
  return [ship.slotLeader===leader.id,Math.sign(V.dot(ship.vel,basis[0])),Math.sign(V.dot(ship.vel,basis[2]))];
 }
 const before=[steeringSign(two,watch),steeringSign(captain,watch)];until(()=>fold.splitAt!=null);
 const after=[steeringSign(watch,captain),steeringSign(two,captain)];`);
 assert.equal(run('JSON.stringify(before)'),JSON.stringify([[true,1,-1],[true,-1,-1]]));
 assert.equal(run('JSON.stringify(after)'),JSON.stringify([[true,1,-1],[true,-1,-1]]));
});
