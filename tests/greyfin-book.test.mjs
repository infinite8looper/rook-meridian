import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function family(){
 const {run}=game();
 run(`mountViewer=e=>{counter.view=e?notebookModel(e,renderer):null};
 renderPortVista=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:ClassicStory.length,system:'New York',port:'Manhattan',greyfinPost:'open',striderFell:true});
 spawnLocal();stationPage('concourse');
 const post=k=>doAction('greyfinPost:'+k),book=k=>doAction('flyleaf:'+k);
 const land=port=>{enterFlight();dockAt(laneRoutePort(port))};
 const resume=()=>{save();startPilot('classic');stationPage('concourse')};
 const copy=()=>p.notebook?.[JSON.stringify(['artifact',greyfinProofId])];`);
 return run;
}

test('the proof requires a signed letter and a landing beyond Hearth',()=>{
 const run=family();
 run("land('Newark Station');book('open')");
 assert.ok(run('!greyfinMail()&&!p.greyfinBook&&!copy()'));
 run("land('Manhattan');post('eyelet');post('clock');land('Manhattan')");
 assert.ok(run("!p.greyfinBook&&p.greyfinPost==='clock'"));
 run("p.slot='free';receiveGreyfinProof('Newark Station')");
 assert.ok(run('!p.greyfinBook'));
});

for(const [reply,choice,detail,first] of [
 ['cap',null,'fourteen tons','home'],['clock',null,'count the last minute','ship'],
 ['eyelet','pocket','perfect bird','ship'],['eyelet','fare','blue one','home']
]){
 test('the '+(choice||reply)+' proof follows the pilot through a second landing',()=>{
  const run=family();
  if(choice)run(`p.eyelet={choice:'${choice}'}`);
  run(`post('${reply}');const original=greyfinMemory();land('Newark Station');resume();`);
  assert.ok(run("greyfinMail().includes('Open the envelope')&&!copy()"));
  run("stationPage('bar');book('open');stationPage('concourse');book('ship')");
  assert.ok(run('!copy()&&!p.greyfinBook.first'));
  run("book('open');book('ship')");
  assert.ok(run("greyfinBookPanel().includes(original)&&!greyfinBookPanel().includes(greyfinPages().home)"));
  assert.ok(run("copy()&&page==='notebook'&&!p.greyfinBook.first&&counter.view.mesh.surfaceAtlas==='paper/greyfin-'+greyfinEdition()"));
  assert.ok(run(`(()=>{
   const {uv,p}=counter.view.mesh;
   return uv.length>p.length*.55&&uv.every((v,i)=>v>0&&v<1&&(i%2||Math.sign(v-.5)===Math.sign(p[3*i/2]*(uv[i+1]>.5?1:-1))));
  })()`));
  run("counter.heading=1.6;counter.view.extra()");
  assert.ok(run('!p.greyfinBook.turned'));
  if(first==='home'){
   run("book('turn');counter.view.extra()");
   assert.ok(run('!p.greyfinBook.turned'));
   run('delete counter.view.turn');
  }
  run("counter.heading=Math.PI;counter.view.extra()");
  assert.ok(run("counter.view.flyleafSide==='Home · Her page'&&greyfinBookPanel().includes(original)"));
  assert.ok(run(`greyfinBookPanel().includes('${detail}')&&p.greyfinBook.turned`));
  run("resume();book('open');const here=p.port;p.port=null;book('ship');p.port=here");
  assert.ok(run('!p.greyfinBook.first'));
  run(`book('${first}');book('ship');book('home');resume();land('Newark Station')`);
  assert.ok(run(`p.greyfinBook.first==='${first}'&&!p.greyfinBook.bound&&!greyfinMail()`));
  run("land('Pittsburgh');resume();book('open')");
  assert.ok(run("p.greyfinBook.finished&&greyfinBookPanel().includes(greyfinReading())"));
  assert.match(run('greyfinReading()'),first==='home'?/my aunt/:/empty chairs/);
  assert.ok(run(`(Math.cos(counter.heading)<0)===${first==='home'}`));
  run("resume();land('Newark Station');book('open')");
  assert.ok(run("!greyfinMail()&&p.greyfinBook.finished&&greyfinMemory()===original&&greyfinPostLog().includes(original)&&copy()"));
 });
}
