import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function crossing(){
 const {run}=game();
 run(`mountViewer=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:2,copperSurvey:1,system:'California',port:null,rank:5});
 p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:7};
 spawnLocal();enterFlight();placeWitnessArrival('New York');updateFlight(.05);
 const s=witnessState(),spoken=[],pauseThenResume=()=>{openPage('pause');back()};
 AudioDeck.isSpeaking=()=>false;
 AudioDeck.speak=(line,speaker,time)=>spoken.push({line,speaker,time});`);
 return run;
}

test('returning from Pause seeks within Milo’s hail and keeps the same radio and deadline',()=>{
 const run=crossing();
 run(`updateWitness(2.5);const active=radio,until=s.voiceUntil;
 pauseThenResume();`);
 assert.ok(run("mode==='flight'&&s.lastCall==='hail'&&radio===active&&s.voiceUntil===until"));
 assert.ok(run("spoken.length===1&&spoken[0].line===active.line&&spoken[0].speaker===active.speaker&&Math.abs(spoken[0].time-2.5)<.001"));
});

test('a patrol cue includes its lead-in offset, but a completed call or another speaker stays untouched',()=>{
 const run=crossing();
 run(`witnessCall(s,'order');spoken.length=0;s.age+=1;pauseThenResume()`);
 assert.ok(run("spoken.length===1&&Math.abs(spoken[0].time-1.22)<.001"));
 run(`s.age=s.voiceUntil-.1;pauseThenResume()`);
 assert.equal(run("spoken.length"),1);
 run(`witnessCall(s,'plea');say('Break away.','Traffic',3);spoken.length=0;pauseThenResume()`);
 assert.equal(run("spoken.length"),0);
});

test('delayed playback keeps its last syllable without blocking a stalled player or delaying the permit',()=>{
 const run=crossing();
 run(`const hailKey=VoiceBank.key(radio.line,radio.speaker);
 AudioDeck.recordedTime=key=>key===hailKey?8.6:null;
 s.age=s.voiceUntil;updateWitness(.01)`);
 assert.equal(run('s.lastCall'),'hail');
 run('AudioDeck.recordedTime=()=>null;updateWitness(.01)');
 assert.equal(run('s.lastCall'),'lists');
 run('AudioDeck.recordedTime=()=>0;s.age=s.voiceUntil+1;updateWitness(.01)');
 assert.equal(run('s.lastCall'),'meet');
 run(`witnessCall(s,'plea');s.age=witnessCallEnd(s);s.heard=6;s.contactAge=1;updateWitness(.01)`);
 assert.equal(run('s.lastCall'),'order');
});
