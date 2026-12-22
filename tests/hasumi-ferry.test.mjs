import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

test('both chart room questions lead back to Quill before the museum referral',()=>{
 for(const question of ['names','debt']){
  const run=wagerVisit();
  run(`p=newPilot('classic');Object.assign(p,{system:'Tau-23',port:'Cali Base',chapter:6,
    mission:{source:'story',index:6,step:8,n:0,system:'Tau-23',krellRevision:3,krellLine:4}});
    spawnLocal();stationPage('concourse');doAction('dock:krell');
    doAction('krell:${question}');doAction('krell:next');doAction('krell:next')`);
  assert.equal(run("krellLines(krellRoom())[p.mission.krellLine]"),'book');
  assert.match(run('brief()'),/Quill.*stone/);
  assert.match(run("doAction('krell:next');brief()"),/Meridian Folio/);
  assert.match(run("doAction('krell:next');brief()"),/Hasumi.*Azure Coast/);
 }
});

test('the ferry bar keeps the ticket separate from the seal, with the right lead after Continue',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{system:'Kyushu',port:'Kyushu',chapter:6,rank:12,
   mission:{source:'story',index:6,step:11,n:0,system:'Kyushu',krellRevision:3}});
   spawnLocal();stationPage('concourse');doAction('dock:krell')`);
 for(const [key,art,note] of [
  ['ticket','hasumi-ferry','Hasumi knew her father'],
  ['reply','hasumi-ferry','Hasumi knew her father'],
  ['case','hasumi-seal','titanium case'],
  ['memory','hasumi-seal','museum case and register page'],
  ['later','hasumi-seal','reach his contact']
 ]){
  if(key==='reply'||key==='case')run("resume();doAction('dock:krell')");
  assert.equal(run("krellLines(krellRoom())[p.mission.krellLine||0]"),key);
  assert.equal(run('storyBackdrop'),art);
  assert.match(run('ui.className'),/story-illustration hasumi-room/);
  assert.ok(run('ui.innerHTML.includes(brief())&&brief().includes('+JSON.stringify(note)+')'),key);
  assert.ok(!run('p.metHasumi'));
  run("doAction('krell:next')");
 }
 run('resume()');
 assert.ok(run('p.metHasumi&&p.chapter===7'));
 assert.equal(run('p.log.filter(line=>line.includes("Takase’s seal")&&line.includes("register page")).length'),1);
 assert.match(run('brief()'),/rank 14.*Hasumi/);
});
