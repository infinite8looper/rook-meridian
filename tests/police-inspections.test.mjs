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
 run(`const inspectorSlot=officer().policeSlot;fly(.05);
  const payout=order().tow?.reach>0&&parcel()&&!npcCargo(officer()).Artifacts;
  fly(.65);const stored=parcel().pos.slice(),paid=order().tow.haul;
  save();startPilot('free');const resumed=order().tow.haul===paid&&dist(stored,parcel().pos)<1e-6;
  fly(1.1);save();startPilot('free');const seized=world.find(e=>e.policeSlot===inspectorSlot)`);
 assert.ok(run('payout&&paid>0&&paid<1&&resumed'));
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

test('the pilot can retrieve an unclaimed offer, while a latched case belongs to one tractor until contact breaks',()=>{
 const run=pilot();
 run(`fly(4.3);const clock=order().remaining;
  keyFlight('F7',{});startSalvageTractor(parcel());fly(.25);
  const racing=parcel().tractor&&!order().tow&&!npcCargo(officer()).Artifacts;
  fly(1.1);`);
 assert.ok(run("racing&&!parcel()&&p.cargo.Artifacts===3&&order().phase==='demand'&&order().remaining<=clock"));
 run(`keyFlight('F7',{});fly(.4);const box=parcel(),collector=officer(),pos=box.pos.slice();
  startSalvageTractor(box);const locked=demandHasParcel(box)&&!box.tractor&&!areaTractorCargo(box);
  collector.pos=V.add(flight.pos,[4000,0,0]);updatePoliceInspection(.05);
  startSalvageTractor(box);`);
 assert.ok(run("locked&&!order()&&!!box.tractor&&dist(box.pos,pos)===0&&!npcCargo(collector).Artifacts"));
 run("updateSalvageTractor(2);save();startPilot('free')");
 assert.ok(run("!parcel()&&!order()&&p.cargo.Artifacts===3"));
});

test('a short hold leaves excess at the drop site, including after a mid-transfer save',()=>{
 const run=pilot();
 run(`fly(4.3);const slot=officer().policeSlot;
  officer().cargo={Water:npcHullSpec(officer()).cargo-1};
  respondPoliceOrder('drop');const origin=parcel().pos.slice();
  fly(.6);save();startPilot('free');fly(1);
  const loose=world.filter(e=>!e.dead&&e.good==='Artifacts');
  const owner=world.find(e=>e.policeSlot===slot)`);
 assert.ok(run("loose.length===1&&loose[0].amount===2&&dist(loose[0].pos,origin)<.001"));
 assert.ok(run("npcCargo(owner).Artifacts===1&&!p.cargo.Artifacts&&!order()"));
});

test('the visible beam reaches the canister from the inspector socket, locks, and stops when the case arrives',()=>{
 const run=pilot();
 run(`fly(4.3);keyFlight('F7',{});fly(.05);
  const rays=[],lights=[],pulse=[],locks=[],origin=npcTractorOrigin(officer());
  renderer.clipBeam=line=>line;renderer.project=pos=>({x:dist(origin,pos),y:0,z:1});
  const ink={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},
   arc(x){locks.push(x)},setLineDash(){},set lineDashOffset(v){pulse.push(v)}};
  function checkBeam(){
   drawSalvageTractor({beam:(from,to,color,width,arm)=>rays.push({from,to,arm}),glow:pos=>lights.push(pos)});
   projectTractorLinks(ink,{contact:q=>[q.x,q.y]});
  }
  checkBeam();`);
 assert.ok(run("rays.length===1&&rays[0].arm.owner===officer()&&rays[0].arm.loot===parcel()&&dist(origin,rays[0].from)<1e-5"));
 assert.ok(run("Math.abs(dist(origin,rays[0].to)-100)<.01&&dist(lights.at(-1),rays[0].to)<.01&&pulse[0]>0&&!locks.length"));
 run('fly(.4);checkBeam()');
 assert.ok(run("pulse[1]<0&&locks.length===4&&dist(rays[1].to,parcel().pos)<.01&&pilotSightName(parcel())==='3 × Artifacts'"));
 run("fly(1.45);checkBeam()");
 assert.ok(run("rays.length===2&&!order()&&!parcel()&&!demandReceiver()"));
});

test('the case position follows the same socket path at 30, 60 and 120 Hz',()=>{
 const run=pilot();
 run(`function progress(hz){
  const box={pos:[1200,0,0]},pull={name:'evidence',reach:0,haul:null};
  const advance=()=>advanceNpcPull(pull,box,[0,0,0],1/hz);
  for(let n=0;n<hz;n++)advance();
  const midway=box.pos[0];
  for(let n=0;n<.6*hz-1;n++)if(advance())throw Error('Early transfer');
  if(!advance()||dist(box.pos,[0,0,0])>.001)throw Error('Late transfer');
  return midway;
 }`);
 for(const hz of [30,60,120])assert.ok(Math.abs(run('progress('+hz+')')-777.6)<.001);
});

test('a marked caller survives Continue without steering or accepting a demand',()=>{
 const run=pilot();
 run(`fly(4.3);const old=order().remaining;doAction('police:mark');
  save();startPilot('free');`);
 assert.ok(run('target()===officer()&&order().remaining===old&&p.cargo.Artifacts===3&&!flight.auto'));
 run("doAction('police:mark');save();startPilot('free')");
 assert.ok(run("target()!==officer()&&order().phase==='demand'&&!flight.auto"));
});

test('a marked patrol keeps the receipt and selection on Continue, with the hold confirmed only by rescanning',()=>{
 const run=pilot();
 run(`fly(4.3);doAction('police:mark');const patrol=officer();
  const record=()=>Object.values(p.notebook).find(e=>e.type==='vessel');
  keyFlight('KeyO',{});const initial=record().cargo;
  keyFlight('F7',{});fly(.05);`);
 assert.ok(run('!patrol.demandReceipt&&!patrol.scanReport.beforeTransfer'));
 run('fly(2)');
 assert.ok(run("patrol.demandReceipt.count===3&&!order()&&patrol.scanReport.beforeTransfer&&record().cargo===initial"));
 run("save();startPilot('free')");
 assert.ok(run("target()?.name===patrol.name&&target().demandReceipt.good==='Artifacts'&&!record().demandReceipt"));
 run("keyFlight('KeyO',{});save();startPilot('free')");
 assert.ok(run("record().cargo.includes('3 × Artifacts')&&validNotebookEntry(record())&&relatedShipEntry(record())!=null"));
 assert.match(run('notebookNote(record())'),/3 × Artifacts as evidence/);
});
