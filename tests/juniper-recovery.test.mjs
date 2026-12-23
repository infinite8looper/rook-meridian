import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function arrival(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,juniperSurvey:1,system:'Omicron Minor',port:null,cellCustody:'Rook',
  mission:{source:'story',index:11,step:2,n:0,system:'Omicron Minor',lairRevision:1,lairChart:2,colonyWing:1}});
  spawnLocal();enterFlight();Math.random=seeded('Juniper landing');
  const state=lairState(),r=state.colonyRescue;
  const first=colonyFoes().filter(e=>e.colonyWatch===0),heavy=first[0],scout=first[1];`);
 return run;
}

test('Pilot marks the first screen before the gunboat, respecting a manual lock and the Ace selection',()=>{
 const run=arrival();
 run(`heavy.pos=V.add(flight.pos,[0,0,260]);scout.pos=V.add(flight.pos,[0,0,480]);
  scout.cloak=heavy.cloak=0;`);
 assert.ok(run("prefs.difficulty==='Pilot'&&colonyObjective(state)===scout"));
 assert.ok(run("prefs.difficulty='Ace';colonyObjective(state)===heavy"));
 assert.ok(run("prefs.difficulty='Pilot';focusId=heavy.id;colonyObjective(state)===heavy"));
});

test('Kade identifies the running lights before Otto speaks even when the first watch falls early',()=>{
 const run=arrival();
 run(`updateLairFlight(1.1);updateLairFlight(3);
  for(const e of first){moveColonyRescue(e,state,.01);if(!e.capital)hurt(e,1e5)}
  updateLairFlight(.1);const calls=()=>[...r.heard,...r.calls];`);
 assert.ok(run("r.kesselAt<30&&state.phase==='relief'&&calls().includes('sight')&&calls().indexOf('sight')<calls().indexOf('kessel')"));
 run('updateLairFlight(27)');
 assert.equal(run("calls().filter(k=>k==='sight').length"),1);
});

test('interceptors clear the gunboat on the opening pass and its velocity settles at firing range',()=>{
 const run=arrival();
 run(`r.clock=5;r.revealed[0]=1;
  heavy.pos=V.add(flight.pos,[0,0,900]);scout.pos=V.add(heavy.pos,[0,0,86]);
  let nearestGap=Infinity;
  for(let i=0;i<40;i++){
   moveColonyRescue(heavy,state,.05);moveColonyRescue(scout,state,.05);
   nearestGap=Math.min(nearestGap,dist(heavy.pos,scout.pos));
  }`);
 assert.ok(run('nearestGap>heavy.r+scout.r&&dist(heavy.pos,flight.pos)<=720'));
 assert.equal(run('V.len(heavy.vel)'),0);
});

test('Kade and Ward keep their hulls apart while engaging the same interceptor',()=>{
 const run=arrival();
 run(`const kade=expeditionShip('kade'),ward=expeditionShip('ward');
  r.clock=5;r.revealed[0]=1;state.phase='fight';
  // A crossing turn from opposite headings used to take the two
  // escorts straight through each other before either could bank.
  kade.pos=V.add(flight.pos,[0,0,200]);kade.yaw=0;
  ward.pos=V.add(flight.pos,[0,0,231]);ward.yaw=Math.PI;
  scout.pos=V.add(flight.pos,[0,0,460]);scout.cloak=0;
  let nearestGap=Infinity;
  for(let i=0;i<12;i++){
   updateFlight(.05);
   nearestGap=Math.min(nearestGap,dist(kade.pos,ward.pos));
  }`);
 assert.ok(run('nearestGap>kade.r+ward.r'),String(run('nearestGap')));
});

test('an early N then F2 waits out the first cloak without firing on Kade',()=>{
 const run=arrival();
 run(`updateLairFlight(1.1);
  const kade=expeditionShip('kade');
  keyFlight('KeyN',{});keyFlight('F2',{});keys.add('KeyJ');
  let rounds=0;
  const mark=markMountFired;
  markMountFired=(e,...args)=>{if(e===flight)rounds++;mark(e,...args)};`);
 assert.ok(run("first.every(e=>e.cloak>.9)&&flight.colonyMark===kade.id&&flight.auto===kade.id"));
 assert.match(run("lairOrders().join(' ')"),/Tracking on sight/);
 run("for(let i=0;i<30;i++)updateFlight(.05)");
 assert.equal(run('rounds'),0);
 run("for(let i=0;i<16;i++)updateFlight(.05)");
 assert.ok(run("visibleColonyFoe(target())&&!target().capital&&flight.auto===focusId&&flight.autoMode==='track'&&!flight.colonyMark"));
});
test('choosing a different contact during the reveal cancels the queued objective',()=>{
 const run=arrival();
 run(`updateLairFlight(1.1);keyFlight('KeyN',{});focusId=expeditionShip('ward').id;
  for(let i=0;i<50;i++)updateFlight(.05)`);
 assert.ok(run("!flight.colonyMark&&target()===expeditionShip('ward')&&visibleColonyFoe(obj())"));
});

test('relief draws the later interceptors while the original wings keep attacking',()=>{
 const run=arrival();
 run(`const attackers=colonyFoes().filter(e=>e.passSlot===1);
  const aimedAtPilot=()=>attackers.filter(e=>colonyVictim(e)===flight).length`);
 assert.equal(run('aimedAtPilot()'),5);
 run("r.kesselAt=5;buildColonyRescue(state);const otto=expeditionShip('otto')");
 assert.ok(run('otto&&aimedAtPilot()===2&&attackers.every(e=>colonyVictim(e)===(e.colonyWatch<2?flight:otto))'));
 assert.equal(run("prefs.difficulty='Cadet';aimedAtPilot()"),2);
 assert.equal(run("prefs.difficulty='Ace';aimedAtPilot()"),5);
 assert.equal(run("prefs.difficulty='Pilot';otto.dead=true;aimedAtPilot()"),5);
});
