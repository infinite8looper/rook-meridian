import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function gateFlight(options={}){
 const {run}=game();
 // A faster volley can finish the fight before the fourth combat call
 // ends. Replay the same engagement for that timing check. The separate
 // code-entry test forces the handover mid-count and checks the reset.
 if(options.combatRecall)run("Math.random=seeded('kade-call-1')");
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{hullRegistry:177357101,chapter:10,system:'New York',port:null,hearthSurvey:1,zone21Survey:1,vigilSurvey:1});
 p.mission={source:'story',index:10,step:5,system:p.system,ferryOrigin:'Texas',foldCrossed:true,rescueRevision:1};
 spawnLocal();enterFlight();let s=expeditionState(),r=s.vigilArray;
 Object.assign(r,{clock:150,deployed:8,watchArrived:10,departed:150});s.lost=['dish',...Array.from({length:6},(_,i)=>'screen'+i)];
 rescuePhase('muster');r.heard.push('fence');const lead=expeditionShip('strider');
 expeditionShip('kade').pos=V.add(lead.pos,[2499,0,0]);updateFrostlineMuster(s,0);
 const k=()=>expeditionShip('kade'),park=(at)=>{flight.pos=at;flight.auto=null;flight.cruise=false;flight.speed=flight.throttle=0;flight.vel=[0,0,0]};
 const tick=()=>updateFlight(.2),until=fn=>{for(let i=0;i<1800&&!fn();i++)tick();if(!fn())throw Error('Timeout '+JSON.stringify([s.phase,r.clock,r.recall,r.heard,mode]))};
 const reopen=()=>{save();startPilot('classic');s=expeditionState();r=s.vigilArray};
 park(V.add(slateSurveyPoint(79750,100,13012),[0,8500,0]));
 until(()=>r.heard.includes('fenceBreak'));until(()=>r.breakAt!=null);`);
 return run;
}

test('a distant pilot hears four completed combat recalls from Kade, can Continue during grace or speech, and can retry the rendezvous',()=>{
 const run=gateFlight({combatRecall:true});
 run(`until(()=>r.recall?.due!=null);const first=r.recall.due;until(()=>r.clock>first-9);
 const saved=[r.clock,r.recall.due,...r.recall.from];reopen();
 const exact=JSON.stringify(saved)===JSON.stringify([r.clock,r.recall.due,...r.recall.from]);
 until(()=>r.clock>=first-.2);const early=!r.recall.calls.length&&!r.recall.heard.length;
 until(()=>radio?.orderBook===r.recall);while(radio.time>3)tick();
 const remaining=r.recall.reading;reopen();tick();const resumed=radio.orderBook===r.recall&&Math.abs(radio.time-remaining)<.15;
 `);
 run(`until(()=>r.recall.heard.length===3);const stillFlying=mode==='flight';
 `);
 run(`until(()=>radio?.orderBook===r.recall&&r.recall.calls.length>0);const duringFourth=mode==='flight'&&r.recall.heard.length===3;
 until(()=>mode==='dead');const reason=r.recallFailed,completed=r.recall.heard.length;startPilot('classic');
 const failure=mode==='dead'&&ui.innerHTML.includes(frostlineRecallFailure[24196]);
 doAction('respawn');const retry=mode==='flight'&&!expeditionState().vigilArray.recallFailed;`);
 assert.deepEqual(JSON.parse(run('JSON.stringify({exact,early,resumed,stillFlying,retry})')),{exact:true,early:true,resumed:true,stillFlying:true,retry:true});
 assert.ok(run('failure'));
 assert.ok(run('duringFourth'));
 assert.deepEqual([run('reason'),run('completed')],[24196,4]);
});

test('the 4 km and 900 m boundaries, combat state and Kade’s formation control each warning',()=>{
 const run=gateFlight();
 run(`const sample=()=>updateFrostlineRecall(s),at=d=>park(V.add(k().pos,[d,0,0]));
 delete r.recall;at(4000);sample();const edge=r.recall.due==null;
 at(5000);sample();let deadline=r.recall.due;at(4100);r.clock=deadline;sample();const progress=r.recall.due==null&&!r.recall.calls.length;
 sample();deadline=r.recall.due;at(4000);r.clock=deadline;sample();const returned=r.recall.due==null&&r.recall.heard.length===0;
 at(6000);sample();flight.auto=expeditionShip('ward').id;flight.autoMode='formation';r.clock=r.recall.due;sample();const joined=!r.recall.calls.length;
 flight.auto=null;const guards=expeditionHostiles().filter(e=>e.frostlineGuard);guards.forEach(e=>e.dead=true);
 r.clock=r.recall.due;sample();const calm=r.recall.due==null&&!r.recall.calls.length;`);
 assert.ok(run('edge&&progress&&returned&&joined&&calm'));
});

test('code entry replaces the battle counter after the second line and gate clearance replaces it with the gate objective',()=>{
 const run=gateFlight();
 run(`until(()=>r.recall?.due!=null);const old=r.recall;
 old.heard.push('recall','recall','recall');for(const e of expeditionShips())if(e.gateOriginal){e.dead=true;s.lost.push(e.expeditionRole)}
 r.inRange=true;until(()=>s.phase==='codes');const during=r.recall===old&&r.recall.reason===24196;
 until(()=>r.heard.includes('codes'));const replaced=r.recall!==old&&r.recall.reason===24197&&!r.recall.heard.length;
 const mid=r.recall.due;reopen();const saved=r.recall.due===mid&&r.recall.reason===24197;
 until(()=>s.phase==='open');const ended=r.recall.reason===24178&&!r.recall.heard.length&&!r.recallFailed&&mode==='flight';`);
 assert.ok(run('during&&replaced&&saved&&ended'));
});

for(const [reason,order,take] of [[24196,'frostRecall','2457c96c012836f8467c'],[24178,'frostGateRecall','590cbfb96fdbb7821078']]){
 test(order+' spends its warning only when the matching recorded playback finishes, including after Continue',()=>{
  const run=reason===24178?openGateFlight():gateFlight();
  run(`let speaking=false,head=.81,restoredOffset;
  AudioDeck.speak=(line,speaker,offset)=>{speaking=true;restoredOffset=offset};
  AudioDeck.isSpeaking=()=>speaking;AudioDeck.stopVoice=()=>{speaking=false};
  AudioDeck.recordedTime=()=>head;radio=null;
  const order=${JSON.stringify(order)},line=rescueTalk[order],key=VoiceBank.key(line[1],line[0]);
  r.recall={reason:${reason},calls:[order],heard:[],due:r.clock+20,from:flight.pos.slice()};
  updateFrostlineRecall(s);radio.time=0;updateFrostlineRecall(s);
  const waiting=r.recall.heard.length===0;reopen();updateFrostlineRecall(s);
  const resumed=restoredOffset===head&&radio.orderVoiced&&VoiceBank.clips[key].endsWith('${take}.mp3');
  speaking=false;updateFrostlineRecall(s);const done=r.recall.heard.length===1&&!r.recall.calls.length;`);
  assert.ok(run('waiting&&resumed&&done'));
 });
}

function openGateFlight(){
 const run=gateFlight();
 run(`for(const e of expeditionShips())if(e.gateOriginal){e.dead=true;s.lost.push(e.expeditionRole)}
 r.inRange=true;until(()=>s.phase==='open');`);
 return run;
}

test('gate clearance arms a one-metre objective and resets all four warnings for 900 m of progress',()=>{
 const run=openGateFlight();
 run(`const gate=rescueGate(),atGate=d=>park(V.add(gate.pos,[d,0,0])),sample=()=>updateFrostlineRecall(s);
 for(const e of expeditionHostiles())e.dead=true;
 delete r.recall;atGate(1);sample();const edge=r.recall.due==null;
 atGate(1.001);sample();const firstGrace=r.recall.due===r.clock+20;
 atGate(1);r.clock=r.recall.due;sample();const returned=r.recall.due==null;
 atGate(4000);sample();r.recall.heard=['old','old','old'];atGate(3100);r.clock=r.recall.due;sample();
 const progressed=r.recall.due==null&&r.recall.heard.length===0;
 sample();atGate(2201);k().pos=flight.pos.slice();r.clock=r.recall.due;sample();
 const gateOnly=r.recall.calls[0]==='frostGateRecall'&&radio?.flightOrder==='frostGateRecall';
 radio=null;r.recall.calls=[];flight.auto=k().id;flight.autoMode='formation';r.clock=r.recall.due;sample();
 const joined=r.recall.calls.length===0;`);
 assert.ok(run('edge&&firstGrace&&returned&&progressed&&gateOnly&&joined'));
});

test('Continue restores the gate transmission and failure follows completion of the fourth warning',()=>{
 const run=openGateFlight();
 run(`const firstDue=r.recall.due;reopen();const preserved=r.recall.due===firstDue;
 until(()=>radio?.orderBook===r.recall&&r.recall.calls.length);tick();const remain=r.recall.reading;
 reopen();tick();const resumed=radio.flightOrder==='frostGateRecall'&&Math.abs(radio.time-remain)<.15;
 until(()=>r.recall.heard.length===3&&radio?.orderBook===r.recall&&r.recall.calls.length>0);
 const alive=mode==='flight';until(()=>mode==='dead');const failed=r.recallFailed===24178;
 startPilot('classic');const textOnLoad=mode==='dead'&&ui.innerHTML.includes(frostlineRecallFailure[24178]);`);
 assert.ok(run('preserved&&resumed&&alive&&failed&&textOnLoad'));
});

test('a legacy open gate starts a fresh warning, a distant F3 keeps it and actual system exit cancels it',()=>{
 const run=openGateFlight();
 run(`delete r.recall;reopen();const gate=rescueGate();focusId=gate.id;keyFlight('F3',{});tick();
 const waiting=r.recall.reason===24178&&r.recall.heard.length===0&&r.recall.due>r.clock&&!transit&&flight.auto===gate.id;
 r.clock=r.recall.due;updateFrostlineRecall(s);const quiet=!r.recall.calls.length&&r.recall.due===r.clock+20;
 manualFlight();r.clock=r.recall.due;updateFrostlineRecall(s);const warned=r.recall.calls[0]==='frostGateRecall';
 park(V.add(gate.pos,V.mul(V.basis(gate.yaw,gate.pitch,gate.roll)[2],-gate.scale*.9)));focusId=gate.id;keyFlight('F3',{});
 const actual=transit?.e===gate&&r.recall.reason===24178;
 until(()=>p.system==='Alaska');const cleared=!r.recall&&radio?.flightOrder!=='frostGateRecall'&&p.mission.step===6;
 reopen();const onward=p.system==='Alaska'&&!p.mission.expeditionState.vigilArray?.recall;`);
 for(const check of ['waiting','quiet','warned','actual','cleared','onward'])assert.ok(run(check),check);
});
