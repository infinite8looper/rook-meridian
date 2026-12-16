import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

test('the dust fixes, intake and queued berth each name the next control',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=3;p.port='Manhattan';
 p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2};
 spawnLocal();launch();finishApproach();escapePhase('dust');`);
 assert.match(run('assignmentText()'),/Outer dust fix.*Go To/);
 run(`flight.pos=escapeObjective().pos.slice();maneuver('goto',escapeObjective());updateEscapeFlight(.1)`);
 assert.match(run('assignmentText()'),/Cold antenna.*Following/);
 run('flight.pos=escapeObjective().pos.slice();updateEscapeFlight(.1)');
 assert.match(run('assignmentText()'),/Collector approach/);
 run('flight.pos=escapeObjective().pos.slice();updateEscapeFlight(.1)');
 assert.match(run('assignmentText()'),/Dock/);
 run(`const lab=laneRoutePort('Beckford Research Station');
 flight.pos=navigationPoint(lab).slice();holdBeckfordBerth(lab)`);
 assert.match(run('assignmentText()'),/Berth queued.*Kade/);
});

for(const inspect of [false,true])test('the lab preserves the '+(inspect?'ticket and lamp comparison':'ladder account without a bench exam')+' through the alarm',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:3,port:'Beckford Research Station',
  havenStone:{witness:'Kez Marr',evidence:'${inspect?'ticket':'ladder'}'},cressetSurvey:1});
 p.mission={source:'story',index:3,step:2,n:0,system:p.system,departureRevision:2,escapeFlight:{boats:[{aboard:true}]}};
 spawnLocal();showBeckford();`);
 assert.match(run('assignmentText()'),/Optional.*Answer the infirmary/);
 run("beckfordAction('phone')");
 assert.match(run('assignmentText()'),/patient.*Back to the lab/);
 run("beckfordAction('hang');for(let i=0;i<beckfordTalk.door.length;i++)beckfordAction('next')");
 assert.match(run('assignmentText()'),/Examine the stone/);
 if(inspect){
  run("beckfordAction('bench');beckfordAction('right');renderBeckfordLab(1)");
  assert.match(run('assignmentText()'),/Dim the lamp/);
  run("beckfordAction('lamp');renderBeckfordLab(.7);save();const copy=JSON.stringify(p);readStore=()=>JSON.parse(copy);startPilot('classic')");
  assert.match(run('assignmentText()'),/Light the lamp at this angle/);
  run("beckfordAction('lamp');renderBeckfordLab(.1)");
  assert.match(run('assignmentText()'),/Notebook updated.*Return to Van Esch/);
  run("beckfordAction('bench')");
 }
 run(`for(let i=0;i<beckfordTalk.stone.length;i++)beckfordAction('next')`);
 assert.equal(run('beckfordLines()[p.mission.labLine]===beckfordTalk[p.havenStone.evidence]'),true);
 run("beckfordAction('next')");
 assert.match(run('assignmentText()'),/patrol.*escape plan/);
 run("for(let i=1;i<beckfordTalk.alarm.length;i++)beckfordAction('next')");
 assert.match(run('assignmentText()'),/lower collar/);
 run("beckfordAction('next');finishApproach()");
 assert.match(run('assignmentText()'),/Quill.*patrol.*Kade/);
 assert.equal(run('!!p.beckfordOptics'),inspect);
});
