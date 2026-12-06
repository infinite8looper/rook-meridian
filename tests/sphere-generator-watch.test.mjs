import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function outerFlight(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
  source:'story',index:12,step:6,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,
  sphereWing:{orrel:{},kade:{},ward:{},otto:{},'sortie2-1':{health:210}}}});
  spawnLocal();enterFlight();updateSphereFlight(.02);
  const r=()=>expeditionState().outerFlight, tick=dt=>updateSphereFlight(dt),
   lose=i=>hurt(expeditionShip('feed'+i),1e5), ward=()=>expeditionShip('ward'),
   moon=()=>{expeditionShip('otto').pos=outerMoonFix.slice();tick(.02)},
   center=()=>{expeditionShip('kade').pos=[0,3499,0];tick(.02)},
   reload=()=>{save();startPilot('classic')},lines=()=>[...r().heard,...r().calls],
   near=(a,b)=>Math.abs(a-b)<1e-8;`);
 return run;
}

test('a first watched loss before Kade locates the lock skips her assignment and still lets her arrive',()=>{
 const run=outerFlight();
 run(`moon();lose(2);reload();center();`);
 assert.ok(run("r().earlyStrike&&r().centre&&!r().feedsMarked&&lines().includes('outerOne')&&!lines().includes('outerLock')&&!lines().includes('outerAssign')"));
 assert.equal(run('sphereOrders()[1]'),'1 / 4 generators disabled');
 run(`ward().health=.1*ward().maxHealth;p.hull=31;const kade=expeditionShip('kade');kade.health=.6*kade.maxHealth;
  const foe=expeditionShip('outer0-0');foe.health=73;
  lose(1);const topped=kade.health===kade.maxHealth&&foe.health===73&&p.hull===31;reload();`);
 assert.ok(run("topped&&near(ward().health,.85*ward().maxHealth)&&lines().filter(k=>k==='outerTwo').length===1"));
 run(`ward().health=17;lose(3);const unchanged=ward().health===17;lose(0);reload();`);
 assert.ok(run("unchanged&&near(ward().health,17+.75*ward().maxHealth)&&lines().filter(k=>k==='outerDrop').length===1&&!expeditionShip('sortie2-0')"));
 assert.equal(run('sphereOrders()[1]'),'Entrance shield draining');
});

test('the total on entry opens the lock even when an earlier loss was outside the moon watchers',()=>{
 const run=outerFlight();
 run(`lose(0);reload();moon();ward().health=12;lose(1);`);
 assert.ok(run("r().moonLosses===1&&r().disabled===2&&ward().health===12&&lines().includes('outerOne')&&!lines().includes('outerTwo')"));
 run(`lose(3);const healed=ward().health===12+.75*ward().maxHealth;ward().health=60;lose(2);tick(2);reload();`);
 assert.ok(run("healed&&ward().health===60&&lines().includes('outerThree')&&!lines().includes('outerDrop')&&!lines().includes('outerDoor')&&sphereObjective().name.includes('airlock')"));
 run('tick(2.99)');assert.ok(run("world.some(e=>e.spherePart==='outerDome')"));
 run('tick(.02)');assert.ok(run("expeditionState().phase==='cross'&&!world.some(e=>e.spherePart==='outerDome')"));
});

test('a briefing already started plays through and older saved losses are settled only once',()=>{
 const run=outerFlight();
 run(`moon();center();lose(0);lose(1);delete r().moonLosses;ward().health=110;
  reload();tick(.03);const paid=ward().health===110;
  // An older save may record a gun hit before its next polling step.
  r().disabled=2;expeditionState().lost.push('feed2');reload();tick(.03);
  const count=lines().filter(k=>k==='outerThree').length;reload();tick(.03);`);
 assert.ok(run("paid&&!r().earlyStrike&&r().disabled===3&&count===1&&lines().filter(k=>k==='outerThree').length===1&&lines().includes('outerAssign')"));
 run("r().heard.push('outerAssign');tick(.02)");
 assert.ok(run("r().feedsMarked&&sphereObjective().feedIndex===3"));
});

test('the patrols arriving after all four losses leave an already open airlock usable',()=>{
 const run=outerFlight();
 run(`for(let i=0;i<4;i++)lose(i);tick(5.01);moon();reload();tick(.02);`);
 assert.ok(run("expeditionState().phase==='cross'&&r().moonLosses===4&&!lines().some(k=>['outerOne','outerTwo','outerDrop'].includes(k))&&!world.some(e=>e.spherePart==='outerDome')"));
});
