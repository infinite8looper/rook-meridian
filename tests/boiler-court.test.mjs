import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function home(line){
 const run=game(true);
 run(`globalThis.performance={now:()=>100};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
  const draws={};mountViewer=e=>{if(e)counter.view=notebookModel(e,{mesh:(id,mesh,pos,size,axes)=>draws[id]={pos,axes}})};
  p=newPilot('classic');Object.assign(p,{system:'New York',port:'Manhattan',chapter:13,pardonGranted:true,schoolCall:{line:'${line}',taps:3},
   juniperRegister:true,juniperLeaf:'passed',orderContact:true});
  spawnLocal();stationPage('concourse');
  const act=schoolBenchAction,home=()=>stationPage('concourse'),resume=()=>{startPilot('classic');home()};
  const render=()=>{counter.view.schoolRig.start=null;counter.view.extra()};`);
 return run;
}
for(const [line,dir,notch,destination] of [['bunk','left',-2,'roof'],['class','right',1,'sheds']]){
 test('Boiler Court · '+line+' call changes the balance and the clipping survives filing',()=>{
  const run=home(line);
  assert.match(run('schoolParcelCard()'),line==='bunk'?/stamp/:/strip/);
  assert.ok(run("!schoolBench()&&!Object.values(p.notebook).some(e=>e.id===schoolModelId)"));
  run("act('roof');act('open');act('test');render()");
  assert.equal(run("Math.sign(draws['school weight'].axes[0][1])"),Math.sign(notch));
  assert.equal(run("draws['school balance stand'].axes"),null);
  assert.ok(run("!p.schoolBench.level&&p.schoolBench.tested"));
  run("resume();act('sheds');act('open');render()");
  assert.ok(run('!p.schoolBench.sent&&p.schoolBench.tested'));
  for(let i=0;i<Math.abs(notch);i++)run("act('"+dir+"')");
  assert.ok(run('!p.schoolBench.tested'));
  run("act('test');act('left');render()");
  assert.ok(run('p.schoolBench.level'));
  assert.equal(run("draws['school weight'].pos[0]"),notch*.11);
  assert.ok(run("Math.abs(counter.view.schoolRig.angle)<1e-6"));
  run("resume();act('"+destination+"');act('"+(destination==='roof'?'sheds':'roof')+"');resume()");
  assert.equal(run('schoolBench().sent'),destination);
  assert.equal(run('schoolParcelCard()'),'');
  assert.equal(run("availablePortReports().filter(r=>r.id.startsWith('school-')).map(r=>r.id).join()"),'school-'+destination);
  run("stationPage('news');portNewsAction('clipnews','school-"+destination+"');resume()");
  assert.match(run('clippingArchive()'),destination==='roof'?/Friday wash/:/lend Class Two/);
  assert.equal(run("Object.values(p.notebook).filter(e=>e.id===schoolModelId).length"),1);
  assert.match(run('hearthReunionLog()'),line==='bunk'?/laundry/:/mail pilot/);
 });
}
test('the glider only arrives on Hearth after the school call and the final watch',()=>{
 const run=home('bunk');
 for(const code of ["p.slot='free'","p.chapter=12","p.pardonGranted=false","p.schoolCall=null","p.juniperRegister=false","p.port='Pittsburgh'","p.system='California'"]){
  assert.ok(run("(()=>{const old=p;p={...p};"+code+";act('open');const gated=!schoolParcelCard()&&!p.schoolBench;p=old;return gated})()"),code);
 }
});
test('the cloth, stand and travelling weight use finite vertices and unit normals',()=>{
 const run=game();
 for(const book of [false,true]){
  assert.ok(run(`Object.values(Landmarks.schoolGlider(${book})).every(m=>m.p.length>500&&m.n.length===m.p.length&&
   m.c.length===m.p.length&&m.p.length===m.e.length*3&&[...m.p,...m.c,...m.n].every(Number.isFinite)&&
   m.n.every((x,i)=>i%3||Math.abs(Math.hypot(x,m.n[i+1],m.n[i+2])-1)<1e-6))`));
 }
});
