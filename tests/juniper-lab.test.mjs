import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function juniper(step){
 const {run}=game({storage:new Map()});
 run(`mountViewer=renderPortVista=()=>{};ui.querySelector=()=>null;
 p=newPilot('classic');Object.assign(p,{chapter:11,juniperSurvey:1,archFolio:true,system:'Omicron Minor',
  port:${step===2?null:"'Toledo'"},cellCustody:${step===2?"'Rook'":step===3?"'Juniper receiving'":"'Senet'"},
  mission:{source:'story',index:11,step:${step},n:0,system:'Omicron Minor',lairRevision:1,lairChart:1,colonyWing:1}});
 let media=null,offset=null,playing=false;
 AudioDeck.recordedTime=()=>media;AudioDeck.isSpeaking=()=>playing;
 AudioDeck.speak=(line,actor,age=0)=>offset=age;
 const reopen=()=>{save();offset=null;startPilot('classic')};
 const wait=()=>{for(let i=0;i<1800;i++)updateLairDialogue(.05);return lairLine(lairRoom())};
 const act=a=>lairAction(a);
 spawnLocal();if(p.port)stationPage('lair');else enterFlight();`);
 return run;
}
test('arrival resumes the recording and leaves the page and the sling in the pilot’s hands',()=>{
 const run=juniper(3);
 assert.equal(run('media=1.78;reopen();offset'),1.78);
 assert.equal(run('media=null;playing=true;wait()'),'place');
 assert.equal(run('playing=false;wait()'),'leaf');
 assert.ok(run('!p.juniperLeaf&&!lairSpeechCue()'));
 assert.equal(run('reopen();wait()'),'leaf');
 assert.equal(run("act('next');wait()"),'hand');
 assert.ok(run("p.juniperLeaf==='passed'&&p.cellCustody==='Juniper receiving'"));
 assert.equal(run('reopen();offset'),null);
 assert.ok(run("act('next');p.cellCustody==='Senet'&&!lairSpeechCue()"));
});
for(const [path,instrument,after] of [['tape','recorder','answer'],['print','negative','sound']]){
 test('the reader waits at every decision, including after help and restore · '+path,()=>{
  const run=juniper(4);
  assert.equal(run('wait()'),'choose');
  assert.ok(run('!p.lairReading&&!p.folioStudy'));
  assert.equal(run("act('"+path+"');wait()"),instrument);
  assert.equal(run("act('next');reopen();wait()"),instrument);
  assert.ok(run("p.mission.readerGuided&&!lairSpeechCue()&&!p.folioStudy"));
  assert.equal(run("act('file');wait()"),after);
  assert.ok(run("p.folioStudy.guided&&!p.mission.readerGuided"));
  if(path==='tape')assert.equal(run("act('listen');act('next');wait()"),'sound');
  assert.equal(run("act('sound');reopen();wait()"),'lit');
  assert.equal(run("act('next');wait()"),'there');
  assert.equal(run("act('next');p.chapter"),12);
 });
}
for(const voiced of [true,false])test('the last two landing calls survive docking in order · '+(voiced?'recorded':'caption'),()=>{
 const run=juniper(2);
 run(`lairState().phase='berth';const rescue=lairState().colonyRescue;
 rescue.calls=['colonyPromise','colonyLamp'];radio=null;
 playing=${voiced};playFlightOrders(rescue,lairTalk,colonyCallSeconds);
 if(playing)media=1.25;else radio.time-=1.25;
 dockAt(cellBerth());stationPage('lair');`);
 assert.equal(run("p.mission.lairRecalled.join(',')"),'colonyPromise,colonyLamp');
 assert.ok(run('Math.abs(offset-1.25)<.001'));
 assert.equal(run("act('next');lairLine('pad')"),'colonyLamp');
});
