import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Onda’s card opens in the right conversation, survives a turn and returns to the notebook',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:7,metHasumi:true,system:'New Tokyo',port:'Shinagawa Station',rank:14,credits:90000});
 spawnLocal();stationPage('concourse');
 const pass=()=>p.notebook[JSON.stringify(['artifact','onda-pass'])];
 const go=k=>doAction('yard:'+k);
 counter.heading=1.6;counter.spin=true;
 go('turn');stationPage('yard');go('turn');`);
 assert.ok(run('!pass()&&!p.ondaMarks'));
 run("for(let i=0;i<5;i++)go('next')");
 assert.ok(run("validNotebookEntry(pass())&&ui.innerHTML.includes('yard:turn')&&lastPortTab==='yard'"));
 assert.doesNotMatch(run('notebookNote(pass())'),/pencil/);
 run("go('turn');startPilot('classic');stationPage('yard')");
 assert.ok(run("p.ondaMarks&&counter.heading>3&&ui.innerHTML.includes('Read the clock stamp')"));
 run("go('turn');go('next');go('turn')");
 assert.ok(run("!p.yardPassBack&&p.ondaMarks&&counter.heading===1.6&&counter.spin"));
 run("go('next');go('next');go('roll');go('next');go('next');go('later');startPilot('classic')");
 assert.match(run('notebookNote(pass())'),/pencil.*Sumi still counts/);
 assert.ok(run("p.yardDeferred&&!p.mission&&yardLines('offer').includes('returnRoll')"));
});

test('The double-sided gate pass has a clear lanyard hole, a front stamp and handwriting on the reverse',()=>{
 const {run}=game();
 run(`const view=notebookModel(nightGatePass,{}),passMesh=view.mesh;
 const points=passMesh.p;
 let hole=Infinity,front=0,reverseCount=0;
 for(let i=0;i<points.length;i+=3){
  const x=points[i],y=points[i+1],z=points[i+2];
  hole=Math.min(hole,Math.hypot(x-1.86,y-.94));
  if(Math.abs(x)<1.5){if(z>.035)front++;if(z<-.034)reverseCount++}
 }`);
 assert.ok(run('view.desk&&view.mode===36&&hole>.092&&front>100&&reverseCount>100'));
 assert.ok(run('passMesh.n.every(Number.isFinite)&&points.length===passMesh.n.length&&points.length===passMesh.c.length&&points.length===passMesh.e.length*3'));
});
