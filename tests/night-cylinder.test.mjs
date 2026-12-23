import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function workshop(call='home',use='school',storage=new Map(),resume=false){
 const {run}=game({storage});
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 const act=doAction,player=k=>act('cylinder:'+k);
 const timers=[],hits=[],pins=Array.from({length:6},()=>({classList:{remove(){},add(){}}}));
 const panel={isConnected:true,querySelectorAll:()=>pins,querySelector:()=>({})};
 const drain=()=>{while(timers.length)timers.shift()()};
 const seat=edda=>{
  p.system=edda?'Galileo':'Kepler';p.port=edda?'Padua Base':'Ames Research Station';
  spawnLocal();stationPage('bar');act('talkresident:'+(edda?'edda':'uli'));
 };
 ${resume?"act('slot:free')":`p=newPilot('free');p.credits=376;
 p.sornCall={call:'${call}',reply:true,done:true};p.cedarWinter={scans:7,chosen:true,use:'${use}'};seat(false);`}
 const rawQuery=ui.querySelector.bind(ui);
 ui.querySelector=sel=>sel==='.night-cylinder'?panel:rawQuery(sel);
 setTimeout=fn=>timers.push(fn);AudioDeck.cue=(name,x,info)=>{if(name==='cylinder-pin'||name==='pipe-knock')hits.push([name,x,info.kind])};
 const pass=()=>{player('test');drain()};
 const tune=(from,to)=>{for(let i=from;i<to;i++)if(cylinderState().pins[i]!==cylinderScore()[i])player('pin'+i)};
 `);
 return run;
}

for(const call of ['awake','home'])for(const use of ['solid','school']){
 test('The night cylinder · '+call+' and '+use+' survive Continue and both endings',()=>{
  const storage=new Map(),a=workshop(call,use,storage);
  assert.ok(a("ui.innerHTML.includes('cylinder:ask')"));
  a("player('ask');player('give');player('shared');player('pin6');player('test');player('stop');drain()");
  assert.ok(a("cylinderState().stage==='setting'&&!cylinderState().retry&&cylinderState().pins==='ssssss'"));
  assert.ok(a("ui.innerHTML.includes(cylinderLines.uli[knockState().call])&&ui.innerHTML.includes(cylinderLines.uli[winterOrder().use])"));
  a("pass()");
  assert.ok(a("cylinderState().retry==='call'&&!Object.values(p.notebook).some(x=>x.id==='night-cylinder')"));
  a("tune(0,3);pass()");
  assert.ok(a("cylinderState().retry==='reply'&&cylinderLog().includes('Cedar Anchor')"));
  const b=workshop(call,use,storage,true);
  assert.ok(b("cylinderState().pins.slice(0,3)===cylinderScore().slice(0,3)"));
  b("tune(3,6);player('test');panel.isConnected=false;drain()");
  assert.equal(b('cylinderState().stage'),'setting');
  b('panel.isConnected=true;hits.length=0;pass()');
  assert.equal(b("hits.map(h=>h[2][0]).join('')"),b('cylinderScore()'));
  assert.ok(b("hits.slice(0,3).every(h=>h[1]<0)&&hits.slice(3).every(h=>h[1]>0)"));
  assert.ok(b("cylinderState().stage==='carry'&&cylinderLog().includes('Sable Anchor')"));
  b("const entry=Object.values(p.notebook).find(x=>x.id==='night-cylinder');const sample=Landmarks.nightCylinder(cylinderScore(),winterOrder().use==='school')");
  assert.ok(b("validNotebookEntry(entry)&&notebookModel(entry).mesh===sample.frame&&[sample.frame,sample.drum,...sample.hammers].every(m=>m.p.length>300&&m.p.every(Number.isFinite))"));
  b("player('give');player('kept');player('pin0');seat(true);player('shared')");
  assert.ok(b("cylinderState().stage==='carry'"));
  b("player('give');drain()");
  assert.equal(b("cylinderState().stage"),"listen");
  for(const ending of ['kept','shared']){
   const c=workshop(call,use,new Map(storage),true);
   assert.ok(c("ui.innerHTML.includes(cylinderLines.edda.ask)"));
   c("player('"+ending+"');player('"+(ending==='kept'?'shared':'kept')+"');player('give');drain()");
   assert.equal(c('cylinderState().stage'),ending);
   assert.ok(c("!cylinderLog()&&p.credits===376&&!p.mission&&p.sornCall.done&&p.cedarWinter.scans===7"));
   c("player('inspect');hits.length=0;player('class');drain()");
   assert.equal(c('hits.length'),ending==='shared'?12:0);
   c("seat(false)");
   assert.ok(c("ui.innerHTML.includes(cylinderLines.uli[cylinderState().stage])"));
  }
 });
}

test('Unfinished family visits, counterfeit scores and other tables do not unlock the cylinder',()=>{
 const r=workshop();
 r("p.sornCall.done=false;player('ask')");
 assert.ok(r("!p.nightCylinder&&!cylinderLog()"));
 r("p.sornCall.done=true;p.cedarWinter={scans:7};player('ask')");
 assert.ok(r("!p.nightCylinder"));
 r("p.cedarWinter={scans:7,chosen:true,use:'school'};act('residentleave');player('ask')");
 assert.ok(r("!p.nightCylinder"));
 r("p.nightCylinder={stage:'carry',pins:'ssssss'};seat(true);player('give');drain()");
 assert.ok(r("!cylinderState()&&!cylinderLog()"));
});

test('Drum indexes one sixth of a turn and lifts only the current clapper',()=>{
 const r=workshop();
 r("const m={angle:0,started:100,beat:2,run:cylinderRun,duration:1100}");
 assert.ok(r("cylinderHammer(m,118,2)>.17&&cylinderHammer(m,118,4)===0"));
 assert.ok(r("Math.abs(cylinderAngle(m,1200)-Math.PI)<1e-6"));
 assert.ok(r("Math.abs(cylinderHammer(m,1200,2))<.0001"));
 r('cylinderRun++');
 assert.equal(r("cylinderHammer(m,118,2)"),0);
});

test('Uli can finish a partially tuned cylinder without six pin selections',()=>{
 const r=workshop();
 r("player('ask');player('pin2');player('finish')");
 assert.ok(r("cylinderState().stage==='carry'&&cylinderState().pins===cylinderScore()"));
});
