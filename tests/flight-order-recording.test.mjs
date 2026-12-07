import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the Zone 21 reply resumes at its recorded playhead through pause, Continue and a second save',()=>{
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,hearthSurvey:1,zone21Survey:1,vigilSurvey:1});
 p.mission={source:'story',index:10,step:5,system:p.system,foldCrossed:true,rescueRevision:1};spawnLocal();enterFlight();
 let orders=expeditionState().vigilArray;
 Object.assign(orders,{gateWatch:true,heard:['fenceChallenge'],calls:['fenceReply','fenceBreak']});
 expeditionState().phase='prototypes';
 const beginnings=[];let activeVoice=null,mediaPosition=0;
 AudioDeck.speak=(line,speaker,time)=>{activeVoice=VoiceBank.key(line,speaker);mediaPosition=time;if([rescueTalk.fenceReply[1],rescueTalk.fenceBreak[1]].includes(line))beginnings.push(time)};
 AudioDeck.stopVoice=()=>{activeVoice=null};AudioDeck.isSpeaking=()=>!!activeVoice;
 AudioDeck.recordedTime=key=>key===activeVoice?mediaPosition:null;
 radio=null;
 const play=()=>playFlightOrders(orders,rescueTalk,frostlineGateTimes);
 const reopen=()=>{openPage('pause');startPilot('classic');orders=expeditionState().vigilArray;play()};
 play();mediaPosition=2.375;reopen();
 mediaPosition=4.125;reopen();
 const remaining=orders.calls.slice(),saved=orders.orderRecording;
 AudioDeck.stopVoice();play();
 const completed=orders.heard.slice(),active=radio.flightOrder;`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(beginnings)')),[0,2.375,4.125,0]);
 assert.ok(run("saved.time===4.125&&saved.key==='fenceReply'&&saved.voice===VoiceBank.key(rescueTalk.fenceReply[1],rescueTalk.fenceReply[0])"));
 assert.ok(run("remaining.join('/')==='fenceReply/fenceBreak'&&completed.join('/')==='fenceChallenge/fenceReply'&&active==='fenceBreak'&&!orders.orderRecording"));
});

test('a different transmission or a pre-recording pilot starts at the beginning',()=>{
 const {run}=game();
 run(`const seen=[];AudioDeck.speak=(line,speaker,offset)=>seen.push(offset);
 const queue={calls:['fenceReply'],heard:[]},bank=rescueTalk;
 const other=VoiceBank.key(bank.fenceChallenge[1],bank.fenceChallenge[0]);
 for(const saved of [undefined,{key:'fenceChallenge',voice:other,time:4},{key:'fenceReply',voice:other,time:3}]){
  queue.orderRecording=saved;radio=null;playFlightOrders(queue,bank,frostlineGateTimes);
 }
 playFlightOrders(queue,bank,frostlineGateTimes);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(seen)')),[0,0,0]);
 assert.ok(run("!queue.heard.length&&radio.time>0"));
});
