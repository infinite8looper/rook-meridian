import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

test('Verdant Gate saves the guard stop and Krell’s arrival on opposite sides of the photo handoff',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{system:'Tau-23',chapter:6,port:'Cali Base',verdantSurvey:true,
   mission:{source:'story',step:7,index:6,n:0,system:'Tau-23',krellRevision:3}});
   spawnLocal();stationPage('concourse');doAction('dock:krell')`);
 for(const [key,art] of [['mask','krell-guard'],['halt','krell-guard'],['stand','krell-guard'],
     ['arrive','krell-hangar'],['thanks','krell-hangar'],['child','krell-hangar']]){
  if(key==='stand'||key==='arrive')run("resume();doAction('dock:krell')");
  assert.equal(run("krellLines(krellRoom())[p.mission.krellLine||0]"),key);
  assert.equal(run('storyBackdrop'),art);
  assert.match(run('ui.className'),/story-illustration/);
  run("doAction('krell:next')");
 }
 run("resume();doAction('dock:krell')");
 assert.equal(run('storyBackdrop'),'krell-chart-room');
 assert.match(run('ui.className'),/story-illustration/);
});
