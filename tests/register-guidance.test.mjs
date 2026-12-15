import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the Vale case explains the call after a skip and the advertised scan completes',()=>{
 const {run}=game({startFree:false});
 run("mountViewer=()=>{};renderPortVista=()=>{};showHome();doAction('campaigns')");
 assert.match(run("ui.innerHTML"),/As Rook/);
 run("doAction('slot:register');doAction('skip')");
 assert.equal(run("mode"),'flight');
 assert.equal(run("initialPortDisplay()"),'orders');
 assert.match(run("assignmentText()"),/Kojo Vale.*dead.*approach beacon.*Interact/);
 run("missionTarget();interact()");
 assert.match(run("registerHint(step())"),/Scan begins in range/);
 run("for(let i=0;i<600&&step().kind==='scan';i++)updateFlight(.05)");
 assert.equal(run("step().kind"),'kill');
 assert.match(run("registerHint(step())"),/0 \/ 1 cleared/);
 run("hurt(obj(),9999)");
 assert.equal(run("step().kind"),'dock');
 assert.match(run("DisplayNames.text(assignmentText())"),/recording to Vale on Hearth.*Dock/);
});

test('each Second Register delivery names its berth and all forty steps have flight instructions',()=>{
 const {run}=game();
 run("p=newPilot('register');p.mission={source:'story',index:0,n:0};const stages=Story.flatMap(d=>d.steps)");
 assert.equal(run('stages.length'),40);
 assert.equal(run("stages.filter(s=>s.kind==='dock').length"),8);
 assert.ok(run("stages.filter(s=>s.kind==='dock').every(s=>DisplayNames.text(s.text).includes(DisplayNames.text(s.targetName)))"));
 assert.ok(run("stages.every(s=>registerHint(s).length>0)"));
});
