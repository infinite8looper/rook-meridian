import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function london(cargo={Gold:5,Water:3},rep=0,chance=.23){
 const {run}=game();
 run(`p.system='New London';spawnLocal();enterFlight();p.cargo=${JSON.stringify(cargo)};
  p.rep.Junkers=${rep};Math.random=()=>${chance};radio=null;
  flight.pos=V.add(world[0].pos,[2700,160,130]);flight.throttle=0;spawnClock=.01;
  const fly=n=>{for(let i=0;i<Math.round(20*n);i++)updateFlight(.05)};
  const order=()=>p.policeWatch?.order,caller=()=>flight.inspector;
  const raider=()=>world.find(e=>e.ambientRaider&&!e.dead);
  const reload=()=>{save();startPilot('free')};
  const lot=name=>U.goods.findIndex(g=>g.name===name);
  const credit=p.credits;fly(1.15);`);
 return run;
}
test('sixteen silent scan lists and the normal neutral Junkers flight use priority, stock, standing and the encounter roll',()=>{
 const run=london();
 assert.ok(run("Object.keys(pirateScanGoods).length===16&&Object.values(pirateScanGoods).flat().length===205&&Object.values(pirateScanGoods).flat().every(name=>U.goods.some(g=>g.name===name))"));
 assert.ok(run("order()?.phase==='demand'&&order().count===5&&order().good==='Gold'&&caller()===raider()&&radio.line.includes('Drop')&&!isHostile(caller())"));
 assert.equal(london({Water:2})('order()?.good'),'Water');
 assert.equal(london({Copper:2})('order()'),undefined);
 assert.equal(london({Gold:1},40)('order()'),undefined);
 assert.ok(london({Gold:1},-40)('!order()&&isHostile(raider())'));
 assert.equal(london({Gold:1},0,.30)('order()'),undefined);
 const limited=london({});assert.equal(limited("npcHullSpec(raider()).cargo"),60);
 limited(`raider().cargo={Water:58};raider().policeSeen=false;
    p.cargo={Gold:7};radio=null;fly(1.1);`);
 assert.equal(limited('order()?.count'),2);
});
test('manifest drops, a recovered offer and the F7 balance settle once on the pirate’s scannable ship through reload',()=>{
 const run=london();
 run(`const pos=caller().pos.slice(),remaining=order().remaining,original=JSON.stringify(npcCargo(caller()));
  reload();const resumed=order().remaining===remaining&&dist(pos,caller().pos)===0;
  jettison(lot('Water'),1);const wrong=order().parcels.length===0;
  jettison(lot('Gold'),2);const first=pirateParcels(order())[0];recoverCommodity(first);
  fly(.1);const unpaid=pirateOutstanding(order())===5;
  jettison(lot('Gold'),2);const paidName=order().parcels[0];reload();
  const pending=pirateParcels(order())[0].name===paidName&&p.cargo.Gold===3;
  fly(.1);const paying=order().received===0&&order().tow.name===paidName;
  reload();fly(1.75);const partial=order().received===2&&pirateOutstanding(order())===3;
  keyFlight('F7',{});doAction('police:drop');const parcel=pirateParcels(order())[0];
  const final=parcel.amount===3&&order().phase==='collect';reload();fly(.8);const underway=order().tow.haul;
  reload();const savedTow=underway>0&&underway<1&&order().tow.haul===underway;
  fly(1.05);reload();
  scanShip(raider());
  const durable=raider().scanReport.cargo.Gold===(JSON.parse(original).Gold||0)+5;
  hurt(raider(),1e6,1e6,'kinetic',false);reload();`);
 assert.ok(run('resumed&&wrong&&unpaid&&pending&&paying&&partial&&final&&savedTow&&durable'));
 assert.ok(run("!order()&&!raider()&&!p.cargo.Gold&&p.cargo.Water===2&&p.credits===credit&&p.rep.Junkers===0"));
 assert.equal(run("world.filter(e=>!e.dead&&e.good==='Gold').length"),0,'uncredited destruction of the pirate releases no carried Gold');
});
test('a pre-refit salvager keeps a damaged third socket through a scan and repeated Continue',()=>{
 for(const fraction of [0,.5]){
  const run=london();
  run(`scanShip(caller());
   const last=caller().scanReport.weapons.at(-1);
   Object.assign(last,{key:'2',label:'Gun 3',index:3,name:U.guns[3].name});
   caller().fittingHealth={2:gunConditionScale(3)*${fraction},launcher:0};
   npcWeaponBank(caller()).ready[2]=.47;
   const oldCargo=JSON.stringify(caller().cargo);
   reload();`);
  assert.ok(run("!caller().scanned&&!caller().scanReport&&JSON.stringify(caller().cargo)===oldCargo"));
  assert.equal(run("npcWeaponMounts(caller()).some(m=>m.key==='t0')"),fraction>0);
  run("scanShip(caller());reload()");
  assert.equal(run("caller().scanReport.weapons.find(m=>m.key==='t0').condition"),fraction*100);
  assert.ok(run("caller().weaponBank.ready.t0===.47&&caller().fittingHealth.launcher===0&&!(2 in caller().fittingHealth)&&!(2 in caller().weaponBank.ready)"));
 }
});
test('rejection and timeout cause a local armed pursuit that ends on escape and leaves lawful ports open',()=>{
 for(const timed of [false,true]){
  const run=london();run(`const port=world.find(e=>e.kind==='station'&&dockingAllowed(e));const before=order().remaining;
   ${timed?"updatePoliceInspection(before-.01);const waited=order().phase==='demand';updatePoliceInspection(.011)":"const waited=true;keyFlight('F8',{})"}
   const refused=isHostile(caller())&&order().phase==='hostile'&&dockingAllowed(port);
   caller().fittingHealth={launcher:0};caller().missileStock=2;reload();const same=isHostile(caller())&&caller().fittingHealth.launcher===0&&caller().missileStock===2;
   fly(5);const armed=Object.keys(caller().weaponBank.ready).length>0;
   const actor=caller();flight.pos=V.add(actor.pos,[5000,0,0]);fly(.05);`);
  assert.ok(run('waited&&refused&&same&&armed&&!order()&&!isHostile(actor)&&p.cargo.Gold===5&&p.credits===credit&&p.rep.Junkers===0'));
 }
});
test('an active job, missing pirate, lane or accepted berth ends its demand without moving freight',()=>{
 for(const close of ['mission','death','dock','lane']){
  const run=london();run(`const e=caller();`);
  if(close==='mission')run("p.mission={source:'job',def:{system:p.system,steps:[{kind:'visit',targetName:'New London'}]},step:0};ambient(.05)");
  if(close==='death')run("hurt(e,1e6,1e6,'kinetic',false);doAction('police:drop')");
  if(close==='dock')run("const base=world.find(e=>e.kind==='station'&&dockingAllowed(e));flight.pos=navigationPoint(base);e.pos=V.add(flight.pos,[300,0,0]);interact(base)");
  if(close==='lane')run("const relay=world.find(e=>e.kind==='lane'&&!laneOffline(e));flight.pos=relay.pos.slice();transitStart(relay);fly(.05)");
  assert.ok(run('!order()&&p.cargo.Gold===5&&p.rep.Junkers===0'),close);
 }
});

test('a charted Outcast squad continues its temporary pursuit after losing its caller, independent of other groups',()=>{
 const {run}=game();
 run(`arrive('Tau-23');const route=currentPatrolRoute('bw08/outcasts3'),crew=()=>world.filter(e=>!e.dead&&e.saffronPatrol===route.key);
  Math.random=()=>.1;p.rep.Outcasts=0;p.cargo={Gold:2};flight.pos=V.mix(...route.legs[1],.5);updateSaffronPatrols(90);
  const leader=crew()[0],wing=crew()[1];flight.pos=V.add(leader.pos,[0,60,200]);radio=null;customsTimer=0;ambient(.05);
  const requested=p.policeWatch?.order?.good;
  respondPoliceOrder('decline');const all=crew().every(isHostile);
  const other=createSaffronPatroller(route,'outcast',150,149,1,1,false,V.add(flight.pos,[0,800,0]));
  const outside=!isHostile(other);hurt(leader,1e6,1e6,'energy',false);save();startPilot('free');
  const inherited=flight.inspector?.patrolSlot===wing.patrolSlot&&isHostile(flight.inspector);
  const remaining=crew().filter(q=>q.patrolGroup===wing.patrolGroup);flight.pos=V.add(flight.pos,[12000,0,0]);updatePoliceInspection(.1);`);
 assert.ok(run("requested==='Gold'&&all&&outside&&inherited&&remaining.length===2&&remaining.every(e=>!isHostile(e))&&!p.policeWatch.order&&p.rep.Outcasts===0"));
});

test('Silt and Shelf encounter batches retain separate wings across a saved demand and the caller’s loss',()=>{
 for(const system of ['Omicron Alpha','Omicron Beta']){
  const {run}=game();
  run(`p.system=${JSON.stringify(system)};p.port=null;p.dawnWorldSurvey=1;p.shelfWorksChart=1;
   spawnLocal();enterFlight();p.rep.Outcasts=0;p.cargo={Gold:3};Math.random=()=>.5;
   const silt=p.system==='Omicron Alpha';
   if(silt){
    flight.pos=siltSound.pos.slice();p.siltPatrol={wait:0,nextSlot:0};updateSiltPatrol(.05);
    flight.pos=V.add(flight.pos,[0,600,0]);p.siltPatrol.wait=0;updateSiltPatrol(.05);
   }else{
    const area=shelfAreas[0];flight.pos=area.center.slice();p.shelfTraffic={next:0,wait:{}};
    launchShelfEncounter(area,'guard',4,p.shelfTraffic);
    flight.pos=V.add(flight.pos,[0,600,0]);launchShelfEncounter(area,'guard',4,p.shelfTraffic);
   }
   const ships=()=>world.filter(e=>!e.dead&&(silt?e.siltRole==='scout':e.shelfRole==='guard'));
   const groups=new Set(ships().map(e=>e.raidGroup));const captain=ships()[0];flight.pos=V.add(captain.pos,[0,0,100]);
   Math.random=()=>.2;radio=null;customsTimer=0;ambient(.05);save();startPilot('free');
   const order=p.policeWatch.order,caller=flight.inspector,squad=caller.raidGroup;keyFlight('F8',{});
   const attacked=ships().filter(isHostile);hurt(caller,1e6,1e6,'energy',false);save();startPilot('free');`);
  assert.ok(run('groups.size===2&&attacked.length>=2&&attacked.every(e=>e.raidGroup===squad)&&flight.inspector.raidGroup===squad&&ships().every(e=>isHostile(e)===(e.raidGroup===squad))'),system);
 }
});

test('a salvage ship has its own scan, model and receipts without a spurious shipyard discovery',()=>{
 const run=london();
 run(`doAction('police:mark');const actor=caller(),mesh=actor.model;
  const entries=()=>Object.values(p.notebook).filter(v=>v.type==='vessel');
  const before=observeContact(actor,'Sighted');
  keyFlight('KeyO',{});const first=entries()[0],original=first.cargo;`);
 assert.ok(run("!before&&Models.names[mesh]==='CSV'&&actor.scanReport.role==='Salvage ship'&&first.shipName==='Cargo salvage vehicle'"));
 assert.ok(run("validNotebookEntry(first)&&!relatedShipEntry(first)&&first.model===mesh&&first.fit.guns.length===npcWeaponMounts(actor).length"));
 assert.ok(run("!Object.values(p.notebook).some(v=>v.type==='ship'&&v.id===mesh)"));
 run("keyFlight('F7',{});fly(2.1)");
 assert.ok(run("!order()&&actor.demandReceipt.count===5&&actor.scanReport.beforeTransfer&&entries()[0].cargo===original&&!entries()[0].demandReceipt"));
 assert.match(run('scanReportBody(actor)'),/Before transfer.*Refresh scan/);
 assert.match(run('sensorReadout()'),/CARGO CHANGED/);
 run("reload();keyFlight('KeyO',{});const updated=entries()[0]");
 assert.ok(run("target()===raider()&&!raider().scanReport.beforeTransfer&&entries().length===1&&updated.cargo.includes('5 × Gold')"));
 assert.match(run('notebookNote(updated)'),/beam take 5 × Gold/);
 assert.match(run('scannedFittings(updated)'),/Cargo salvage vehicle · Last hold scan.*5 × Gold/);
 run("focusId=null;reload()");
 assert.ok(run("target()!==raider()&&entries().length===1&&validNotebookEntry(entries()[0])"));
});

test('scanner resolves mesh-only hulls past the service craft and respects assigned shipyard variants',()=>{
 const run=london();
 assert.ok(run(`U.ships.every((s,i)=>scannedHull({hullIndex:i,model:s.model})===s&&
  scannedHull({model:s.model})===U.ships.find(ship=>ship.model===s.model))`));
 assert.equal(run("scannedHull({model:31,vesselClass:'Rescue tender'}).name"),'Rescue tender');
 assert.equal(run("scannedHull({model:31,npcHull:{name:'Freight tender'}}).name"),'Freight tender');
});
