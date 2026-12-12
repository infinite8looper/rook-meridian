import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function runway(wing=true){
 const run=game(true);
 run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Minor',port:'Toledo',cellCustody:'Juniper receiving',
  mission:{source:'story',index:11,step:3,n:0,system:'Omicron Minor',lairRevision:1,colonyWing:${wing},lairRecalled:['colonyPromise']}});
 spawnLocal();stationPage('lair');
 const reopen=()=>{startPilot('classic');stationPage('bar')};`);
 return run;
}

for(const choice of ['traced','passed'])test('the page from Otto’s book reaches the evacuation register · '+choice,()=>{
 const run=runway();
 assert.ok(run("ui.innerHTML.includes('Flight log')&&!p.juniperLeaf"));
 run("lairAction('trace');lairAction('next');lairAction('next');lairAction('next');reopen()");
 assert.ok(run("lairLine('pad')==='leaf'&&ui.innerHTML.includes('Trace the little glider')&&!p.juniperLeaf"));
 if(choice==='traced'){
  run("lairAction('trace');lairAction('trace');reopen()");
  assert.ok(run("ui.innerHTML.includes('Pencil copy')&&!ui.innerHTML.includes('lair:trace')&&lairLine('pad')==='leaf'"));
 }
 run("lairAction('next');lairAction('trace');reopen()");
 assert.equal(run('p.juniperLeaf'),choice);
 assert.equal(run("lairLine('pad')"),'unload');
 run("lairAction('next');lairAction('next');lairAction('next')");
 assert.ok(run("lairRoom()==='lab'&&p.cellCustody==='Senet'&&!p.juniperRegister"));
 run("for(let i=0;i<65;i++)log('Fuel receipt '+i);logPage()");
 assert.ok(run("ui.innerHTML.includes('Juniper Beacon · Page one')&&!ui.innerHTML.includes('Ridge school')"));
 assert.equal(run("ui.innerHTML.includes('Pencil copy')"),choice==='traced');
 run(`p.chapter=12;p.mission={source:'story',index:12,step:2,n:0,system:p.system,evacRevision:1,evacLine:'apronCase'};stationPage('evac')`);
 assert.ok(run("ui.innerHTML.includes('Ridge school')&&ui.innerHTML.includes('Mina')&&!p.juniperRegister"));
 assert.equal(run("ui.innerHTML.includes('Checked against my copy')"),choice==='traced');
 run("evacuationAction('next');startPilot('classic')");
 assert.ok(run("p.juniperRegister&&evacuationLine('pad')==='apronSeat'&&!hearthReunionLog()"));
 run("logPage();p.pardonGranted=true");
 assert.ok(run("ui.innerHTML.includes('Ridge school')"));
 assert.ok(run('hearthReunionLog()').includes(choice==='traced'?'Four stitches':'knocked low'));
});

test('the older route without the ridge call still goes straight to unloading',()=>{
 const run=runway(false);
 run("lairAction('next');lairAction('next');lairAction('next')");
 assert.ok(run("!p.juniperLeaf&&lairLine('pad')==='unload'"));
});

for(const [reading,answer] of [['tape','echo'],['print','lamp'],['print','next']]){
 test('the '+reading+' reading holds for a correct alignment or Senet’s help · '+answer,()=>{
  const run=game(true);
  run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
   p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Minor',port:'Toledo',folioAwake:true,lairReading:'${reading}',juniperSurvey:1});
   spawnLocal();stationPage('evac');evacuationAction('next');const key=evacuationLine('offer');`);
  assert.ok(run("ui.innerHTML.includes('evac:echo')&&ui.innerHTML.includes('evac:lamp')&&ui.innerHTML.includes('evac:near')"));
  run("evacuationAction('near');evacuationAction('sign');save();startPilot('classic');stationPage('evac')");
  assert.ok(run("!p.folioFix&&!p.mission&&evacuationLine('offer')===key"));
  run(`evacuationAction('${answer}');evacuationAction('near');save();startPilot('classic');stationPage('evac')`);
  assert.equal(run('p.folioFix'),answer==='next'?'guided':answer);
  assert.equal(run("evacuationLine('offer')"),'pin');
 });
}
