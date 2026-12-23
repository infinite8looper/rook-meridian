import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

function deck(question){
 const {run}=game();
 run(`mountViewer=renderPortVista=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:10,port:ferryName,system:'New York',vigilSurvey:1,hearthSurvey:1,
  striderFell:true,iversAboard:true,wardRecorder:'Kade',plateQuestion:'${question}'});
 p.mission={source:'story',index:10,system:p.system,step:10,rescueRevision:1,ferryOrigin:'Texas'};
 spawnLocal();mode='station';showPresidentialRoom();
 renderer.gl={};let now=100;lastRender=now;
 const frames=n=>{for(let i=0;i<n;i++)gameLoop(now+=50)};
 const line=()=>rescueLine('report'),advance=()=>doAction('president:next');
 const reopen=()=>{save();startPilot('classic')};
 let audioTime=null,at=null;
 AudioDeck.recordedTime=()=>audioTime;
 AudioDeck.speak=(text,speaker,age=0)=>at=age;
 AudioDeck.isSpeaking=()=>false;`);
 return run;
}

for(const [choice,action,shot,other] of [['ticket','linen','fold','plate'],['aunt','letters','plate','fold']]){
 test('Night Ferry restores each '+choice+' recording and never shows the other envelope',()=>{
  const run=deck(choice),lines=Array.from(run("rescueLines('report')"));
  assert.equal(lines.length,18);
  assert.equal(lines[7],action);
  const shots=new Set();
  for(const key of lines){
   assert.equal(run('line()'),key);
   assert.equal(run('p.mission.reportCue.age'),0);
   run("at=null;audioTime=1.125;save();audioTime=null;startPilot('classic')");
   assert.equal(run("lastPortTab"),'president');
   assert.equal(run("line()"),key);
   assert.equal(run('at'),1.125);
   const frame=run("recoveryDeckScene(rescueLines('report'),line())");
   assert.ok(frame.alt&&frame.unshaded&&existsSync(new URL('../assets/art/'+frame.art+'.webp',import.meta.url)));
   assert.ok(run("recoveryDeckSeconds[line()]>1.125"));
   shots.add(frame.art);
   run('advance()');
  }
  assert.ok(shots.has('night-ferry-'+shot)&&!shots.has('night-ferry-'+other));
  assert.equal(shots.size,11);
  assert.equal(run('lastPortTab'),'concourse');
  assert.equal(run('p.chapter'),11);
  assert.equal(run('p.wardRecorder'),'Vigil');
  assert.equal(run('p.iversAboard'),false);
  assert.equal(run('p.greyfinPost'),'waiting');
  assert.match(run('vigilRescueLog()'),choice==='ticket'?/reply back through the laundry/:/slipped his plate/);
 });

 test('silent reading holds the '+choice+' reply until Rook acts, even after Continue',()=>{
  const run=deck(choice);
  run("frames(160)");
  assert.equal(run('line()'),'hand');
  run("frames(20)");
  assert.equal(run('line()'),'homeWounded');
  run("frames(1270);at=null;reopen();frames(90)");
  assert.equal(run("line()"),action);
  assert.equal(run('at'),null);
  assert.equal(run('p.chapter'),10);
  assert.ok(run('p.iversAboard'));
  run("advance();frames(8)");
  assert.equal(run("line()"),'homeHelm');
  run("frames(2030)");
  assert.equal(run('p.chapter'),11);
  assert.equal(run('lastPortTab'),'concourse');
 });
}
