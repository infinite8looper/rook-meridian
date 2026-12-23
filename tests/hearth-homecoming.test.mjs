import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function returnToHearth(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Minor',port:'Toledo'});
 spawnLocal();startMission('story',12,{signed:true});
 Object.assign(p,{system:'Omicron Major',port:null,folioMounted:true});
 Object.assign(p.mission,{step:7,system:p.system,sphereRevision:1,insideWall:true,sphereWing:{}});
 delete p.mission.evacLine;spawnLocal();enterFlight();
 beginSphereFilm(expeditionState());finishSphereFilm(expeditionState());`);
 return run;
}

for(const choice of ['keep','later']){
 test('the homecoming resumes each saved line and keeps the '+choice+' reply in the pilot log',()=>{
  const run=returnToHearth(),credits=run('p.credits');
  for(let i=0;i<17;i++){
   const line=run("evacuationLine('home')"),screen=run('ui.innerHTML');
   run("startPilot('classic')");
   assert.equal(run('ui.innerHTML'),screen,'restoring '+line);
   assert.equal(run('lastPortTab'),'evac');
   assert.equal(run('p.credits'),credits);
   const card=['terms','keep','later'].includes(line);
   assert.match(run('ui.className'),/story-illustration cedar-gallery juniper-reading/,line);
   assert.equal(run("storyBackdrop==='hearth-private-number'"),card,line);
   assert.ok(run("!!homecomingShots[storyBackdrop]"),line);
   if(line==='terms')assert.ok(screen.includes('evac:keep')&&screen.includes('evac:later'));
   const brief=run('assignmentText()');
   if(line==='bulletin')assert.match(brief,/Meridian Wire/);
   if(line==='pardon')assert.match(brief,/Join Kade and Ward/);
   if(line==='terms')assert.match(brief,/private number/);
   if(line===choice)assert.match(brief,/last booth/);
   if(line==='introduction')assert.match(brief,/Petra Ilan/);
   if(line==='free')assert.match(brief,/concourse/);
   const history=run('hearthReunionLog()');
   if(['bulletin','pardon'].includes(line))assert.equal(history,'');
   else {
    assert.match(history,/Solitary Star/);
    assert.match(history,/Hasumi/);
    if(run('p.orderContact===undefined')){
     assert.doesNotMatch(history,/I (took|left) Orrel’s number/);
     assert.equal(run("reportNote({id:'pardon'})"),'');
    }
   }
   run("evacuationAction("+JSON.stringify(line==='terms'?choice:'next')+")");
  }
  assert.equal(run('lastPortTab'),'concourse');
  assert.equal(run('p.mission'),null);
  run("for(let i=0;i<55;i++)log('Flight receipt '+i);save();startPilot('classic');logPage()");
  const record=run('ui.innerHTML');
  assert.equal(record.split('Hearth · After the watch').length,2);
  assert.match(record,/Ward filled four of the six blanks/);
  assert.doesNotMatch(record,/Inside the city ·/);
  assert.match(record,choice==='keep'?/I took Orrel’s number/:/I left Orrel’s number/);
  assert.equal(run('p.credits'),credits+20000);
  assert.equal(run('p.rank'),18);
  assert.equal(run('p.port'),'Manhattan');
 });
}

test('a completed legacy pilot can read the homecoming without inferring a private reply or settling twice',()=>{
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:13,port:'Manhattan',credits:235,rep:{'Liberty Navy':-17}});
 spawnLocal();save();startPilot('classic');logPage()`);
 assert.match(run('ui.innerHTML'),/von Kessel/);
 assert.doesNotMatch(run('ui.innerHTML'),/I (took|left) Orrel’s number/);
 assert.ok(run("p.credits===235&&p.rep['Liberty Navy']===-17&&p.orderContact===undefined"));
 run("p=newPilot('free');p.chapter=13;logPage()");
 assert.doesNotMatch(run('ui.innerHTML'),/Hearth · After the watch/);
});

test('the letter waits for the last reunion line and remembers which reply was given to Orrel',()=>{
 for(const reply of ['keep','later']){
  const run=returnToHearth();
  run("p.wardReply='iona';p.passageArrival='leader';p.passageStatement='listen'");
  for(let n=0;n<17;n++){
   assert.equal(run('secondCopyPage()'),null);
   run("evacuationAction(evacuationLine('home')==='terms'?'"+reply+"':'next')");
  }
  run("startPilot('classic');doAction('dock:bar')");
  assert.match(run('ui.innerHTML'),/hat on my knee/);
  assert.equal(run('secondCopyPage().actions[0][0]'),reply==='keep'?'call':'envelope');
 }
});
