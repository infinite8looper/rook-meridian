import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function pilot(system='New York'){
 const {run}=game();
 run(`p.system=${JSON.stringify(system)};spawnLocal();enterFlight();
  Math.random=()=>.15;flight.throttle=0;
  const fly=seconds=>{for(let i=0;i<Math.round(seconds*20);i++)updateFlight(.05)};
  const order=()=>p.policeWatch?.order,officer=()=>flight.inspector;
  const parcel=()=>world.find(e=>!e.dead&&e.name.includes(' · evidence '));
  p.cargo={Artifacts:3,Cardamine:2,Water:1};const credit=p.credits;`);
 return run;
}

test('nine announced lawful scan lists select single-unit goods by priority',()=>{
 const run=pilot();
 const records={
  'Liberty Navy':'Cardamine','Liberty Security Force':'Artifacts','Liberty Police, Inc.':'Artifacts',
  'Bretonia Armed Forces':'Cardamine','Bretonia Police':'Artifacts','Kusari Naval Forces':'Cardamine',
  'Kusari State Police':'Cardamine','Rheinland Military':'Cardamine','Rheinland Police':'Artifacts'
 };
 run('p.cargo.Artifacts=1;p.cargo.Cardamine=1');
 assert.deepEqual(JSON.parse(run('JSON.stringify(Object.fromEntries(Object.keys(policeScanGoods).map(name=>[name,policeGood(name)])))')),records);
 run('p.cargo.Artifacts=0');assert.equal(run("policeGood('Liberty Security Force')"),null);
 run("Math.random=()=>.30;fly(6)");
 assert.equal(run('order()'),undefined);
 run("const far=world.filter(e=>e.policeSlot!=null);for(const e of far)e.pos=V.add(flight.pos,[6000,0,0]);fly(1.1);far[0].pos=V.add(flight.pos,[0,180,0]);Math.random=()=>.299;fly(1.1)");
 assert.equal(run('order()?.phase'),'scan');
 run("fly(3.2)");assert.ok(run('!order()&&p.cargo.Cardamine===1&&p.credits===credit'));
});

test('the living officer announces, conserves surrendered cargo, and restores both sides of the exchange',()=>{
 const run=pilot();
 run("fly(1.1)");assert.equal(run('order().phase'),'scan');
 run("fly(3.2);const remain=order().remaining,where=officer().pos.slice();save();startPilot('free')");
 assert.ok(run("order().phase==='demand'&&order().remaining===remain&&dist(where,officer().pos)===0&&p.credits===credit&&p.cargo.Artifacts===3"));
 run(`keyFlight('F7',{});doAction('police:drop');const receipt=parcel().name;
  save();startPilot('free');`);
 assert.ok(run("order().phase==='collect'&&parcel().name===receipt&&parcel().amount===3&&p.cargo.Artifacts===0&&p.cargo.Cardamine===2"));
 run("const inspectorSlot=officer().policeSlot;fly(.05);save();startPilot('free');const seized=world.find(e=>e.policeSlot===inspectorSlot)");
 assert.ok(run("!parcel()&&!order()&&npcCargo(seized).Artifacts===3&&p.cargo.Water===1&&p.credits===credit&&Object.keys(p.rep).length===0"));
 // Two 8,571-credit intervals above the first surviving unit make all three recoverable.
 run("p.credits+=17142;hurt(seized,1e6,1e6,'kinetic',true);save();startPilot('free')");
 assert.ok(run("world.filter(e=>!e.dead&&e.good==='Artifacts').reduce((n,e)=>n+(e.amount||1),0)===3&&!world.some(e=>!e.dead&&e.policeSlot===inspectorSlot)"));
});

test('declining or letting the thirty-second demand expire brings real gunfire and a temporary allied berth refusal',()=>{
 for(const timeout of [false,true]){
  const run=pilot();
  run('fly(4.2);const berth=world.find(e=>e.name==="Manhattan");const patrol=officer()');
  assert.ok(run("dockingAllowed(berth)&&!isHostile(patrol)"));
  if(timeout){
   run('updatePoliceInspection(order().remaining-.01)');
   assert.equal(run('order().phase'),'demand');
   run('updatePoliceInspection(.02)');
  }else run("doAction('police:decline')");
  assert.ok(run("order().phase==='hostile'&&isHostile(patrol)&&!checkDocking(berth)&&p.cargo.Artifacts===3"));
  run("patrol.fittingHealth={launcher:0};patrol.missileStock=2;save();startPilot('free');const resumed=officer();");
  assert.ok(run("resumed.fittingHealth.launcher===0&&resumed.missileStock===2"));
  run('fly(10)');
  assert.ok(run("isHostile(resumed)&&Object.keys(resumed.weaponBank.ready).length>0&&p.credits===credit&&Object.keys(p.rep).length===0"));
  run("flight.pos=V.add(resumed.pos,[0,0,8000]);fly(.05)");
  assert.ok(run("!order()&&!isHostile(resumed)&&dockingAllowed(berth)&&p.cargo.Cardamine===2"));
 }
});

test('a lane, accepted berth or missing inspector releases the demand with the cargo still aboard',()=>{
 for(const exit of ['lane','dock','gone','range']){
  const run=pilot();run('fly(4.2);const current=officer();');
  if(exit==='lane')run("const relay=world.find(e=>e.kind==='lane'&&!laneOffline(e));flight.pos=relay.pos.slice();transitStart(relay);fly(.05);");
  if(exit==='dock')run("const base=world.find(e=>e.name==='Manhattan');flight.pos=navigationPoint(base);current.pos=V.add(flight.pos,[300,0,0]);interact(base);");
  if(exit==='dock')assert.equal(run('mode'),'approach');
  if(exit==='gone')run("world=world.filter(e=>e!==current);doAction('police:drop');");
  if(exit==='range')run("flight.pos=V.add(current.pos,[0,0,8000]);fly(.05)");
  assert.ok(run("!order()&&p.cargo.Artifacts===3&&p.credits===credit"),exit);
 }
});

test('active mission customs, civilian flights and permanently hostile patrols stay outside ambient inspections',()=>{
 const run=pilot();
 run("p.rep['Liberty Security Force']=-65;fly(1.2)");
 assert.equal(run('order()'),undefined);
 run("p.rep={};p.mission={source:'story',index:1,step:0,n:0,system:'Colorado',ashbyRevision:8};for(let i=0;i<10;i++)ambient(1)");
 assert.equal(run('p.mission.customs'),undefined);assert.equal(run('order()'),undefined);
 const commercial=pilot('Colorado');commercial("fly(5)");
 assert.ok(commercial("!order()&&!world.some(e=>e.policeSlot!=null)"));
});
