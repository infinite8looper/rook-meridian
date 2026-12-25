import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function approach(){
 const {run}=game({startFree:false});
 run(`p=newPilot('free');Object.assign(p,{system:'Sigma-19',port:'Luxury Liner Laniakea'});
 spawnLocal();enterFlight();radio=null;const spoken=[];let busy=false;
 AudioDeck.speak=(line,speaker)=>{spoken.push([line,speaker])};AudioDeck.isSpeaking=()=>busy;
 const visit=fix=>{flight.pos=veil19Point(fix);updateEnvironment(0)};
 const hiryu=[-23162,0,-1942],donryu=[5711,0,-21000],outside=[0,40000,0];`);
 return run;
}

test('a chart boundary never cuts off the current recording and an expired advisory stays silent',()=>{
 const run=approach();
 run("say('Incoming missile. Deploy countermeasures.','Ship computer',1);const existing=radio;busy=true;visit(hiryu);");
 assert.ok(run("radio===existing&&flight.environmentCall===VoiceBank.environmentWarnings.hiryu&&spoken.length===1"));
 run("visit(outside);busy=false;radio.time=0;visit(outside)");
 assert.ok(run('!flight.environmentCall&&spoken.length===1'));
 run("visit(hiryu);visit(hiryu);");
 assert.ok(run("radio.line===VoiceBank.environmentWarnings.hiryu&&spoken.length===2&&VoiceBank.clips[VoiceBank.key(radio.line,radio.speaker)]"));
 run("busy=true;visit(donryu);radio.time=0;visit(donryu);busy=false;visit(donryu);");
 assert.ok(run("spoken.length===3&&radio.line===VoiceBank.environmentWarnings.donryu&&VoiceBank.clips[VoiceBank.key(radio.line,radio.speaker)]"));
});

test('regional, thermal and obstacle warnings all resolve to prerecorded ship-computer lines',()=>{
 const run=approach();
 const cases={'Hiryu Cloud · nebula':'hiryu','Donryu Cloud · nebula':'donryu',
  'Veil-19 companion · stellar atmosphere / Donryu Cloud · nebula':'stellar','Hiran · planetary atmosphere':'planet',
  'Restricted mine belt · minefield':'mines','Foundry · debris':'debris','Cinder Veil · gas':'cloud','Launch screen':'general'};
 for(const [label,key] of Object.entries(cases)){
  assert.ok(run(`(()=>{const line=environmentalCall(${JSON.stringify(label)});return line===VoiceBank.environmentWarnings[${JSON.stringify(key)}]&&!!VoiceBank.clips[VoiceBank.key(line,'Ship computer')]})()`),label);
 }
});

test('a warning with no caption never brings back a caption that has closed',()=>{
 const run=approach();
 // The caption outlasts its timer only while its own recording is playing.
 run("say('Twelve. You missed one.','Kojo Vale',1);busy=true;for(let i=0;i<200;i++)updateRadio(.05)");
 assert.equal(run('radio.time'),.25);
 run("busy=false;for(let i=0;i<10;i++)updateRadio(.05);busy=true;updateRadio(.05)");
 assert.ok(run('radio.time<=0'));
});
