import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

// Every Continue gets a fresh realm and only what the last autosave wrote.
function pilot(saved=null){
 const run=game(true);
 run(`mountViewer=renderPortVista=renderBerthView=()=>{};
 let stored=${JSON.stringify(saved)},spoken=[],receipts=[];
 localStorage.getItem=key=>key===slotKey('register')?stored:null;
 localStorage.setItem=(key,value)=>{if(key===slotKey('register'))stored=value};
 AudioDeck.unlock=()=>{};AudioDeck.speak=line=>spoken.push(line);
 notify=msg=>{if(msg.startsWith('Mission complete'))receipts.push(msg)};
 const cameras=()=>{for(const t of [0,1.2,16]){cinema.shotAge=t;const c=cinemaCam();
  if(![...c.eye,...c.basis.flat(),c.fov].every(Number.isFinite))throw Error('camera '+cinema.index)}};
 if(stored)startPilot('register')`);
 return run;
}
// Stand at the last order of a chapter and complete it through the
// game's own settlement.
function close(chapter){
 const run=pilot();
 run(`p=newPilot('register');p.chapter=${chapter-1};
 const d=Story[p.chapter],last=d.steps.at(-1);
 p.system=d.system;p.port=null;spawnLocal();enterFlight();
 p.mission={source:'story',index:p.chapter,step:d.steps.length-1,n:(last.count||1)-1,system:p.system};
 if(last.kind==='dock')p.port=last.targetName;
 const before=p.credits;progressStage()`);
 assert.equal(run('mode'),'cine');
 return run;
}
const lines=run=>JSON.parse(run('JSON.stringify(cinema.frames.map(f=>f.line))'));

for(let chapter=1;chapter<=13;chapter++)test('chapter '+chapter+' finishes its closing call after a reload, and pays once',()=>{
 const first=close(chapter),all=lines(first),credits=first('p.credits');
 assert.ok(credits>first('before'));
 first('advanceScene()');
 const next=pilot(first('stored'));
 assert.equal(next('mode'),'cine');
 assert.deepEqual(lines(next),all);
 assert.equal(next('cinema.index'),1);
 assert.deepEqual(JSON.parse(next('JSON.stringify(spoken)')),[all[1]]);
 next(`while(mode==='cine'){cameras();advanceScene()}`);
 assert.equal(next('p.credits'),credits);
 assert.equal(next('receipts.length'),1);
 assert.equal(next('mode'),next('p.port')?'station':'flight');
 // Once heard, the call belongs to the log. Continue goes straight on.
 const later=pilot(next('stored'));
 assert.notEqual(later('mode'),'cine');
 assert.equal(later('p.chapter'),chapter);
 assert.equal(later('p.credits'),credits);
});

for(let chapter=1;chapter<=13;chapter++)test('chapter '+chapter+' resumes its opening call at the interrupted sentence',()=>{
 const first=pilot();
 first(`p=newPilot('register');p.chapter=${chapter-1};p.system=Story[p.chapter].system;
 p.port=null;spawnLocal();enterFlight();startMission('story',p.chapter);advanceScene()`);
 const next=pilot(first('stored'));
 assert.equal(next('mode'),'cine');
 assert.equal(next('cinema.index'),1);
 assert.ok(next('cinema.frames===Story[p.chapter].scenes'));
 next(`while(mode==='cine'){cameras();advanceScene()}`);
 assert.ok(next(`mode==='flight'&&p.mission.step===0&&!p.mission.opening&&!!obj()`));
 const later=pilot(next('stored'));
 assert.equal(later('mode'),'flight');
 assert.ok(later('p.mission.step===0&&!!obj()'));
});

test('a call reopened on a landing pad still launches the pilot afterwards',()=>{
 const first=pilot();
 first(`p=newPilot('register');p.chapter=1;p.system='New York';p.port='Manhattan';p.loc=null;
 spawnLocal();stationPage('dispatch');startMission('story',1)`);
 const next=pilot(first('stored'));
 assert.equal(next('mode'),'cine');
 next('advanceScene(true)');
 assert.notEqual(next('mode'),'cine');
 assert.ok(next(`flight.portRequest?.kind==='launch'||mode==='approach'`));
 assert.ok(!next('p.mission.opening'));
});

test('a skipped call stays skipped and an older save has nothing to replay',()=>{
 const first=close(4);first('advanceScene(true)');
 assert.ok(!first('p.registerDebrief'));
 assert.notEqual(pilot(first('stored'))('mode'),'cine');
 const old=JSON.parse(close(4)('stored'));delete old.registerDebrief;
 assert.notEqual(pilot(JSON.stringify(old))('mode'),'cine');
});
