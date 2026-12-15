import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('all seven unique expansion meshes inherit the donor reactor, repair scaling and zone frame',()=>{
 const {run}=game();
 run("const frames=[8,10,10,10,12,7,6]");
 assert.ok(run(`frames.every((base,i)=>{
  const model=40+i,index=shipyardIndex(model),shipyard=U.ships[index],donor=U.ships[base];
  p.ship=index;
  return shipyard?.name===Models.names[model]&&shipyardFrame(ship())===donor&&
   ShieldMarkets.powerPlant(ship())===ShieldMarkets.powerPlant(donor)&&
   Math.abs(pilotHullUnits(donor.retailHull)-donor.hull)<1e-6&&
   Number.isFinite(zonePilotEquipment().total)&&zonePilotEquipment().total>=donor.retailHull+zoneBodyGroups[donor.model];
 })`));
 assert.ok(run(`U.ships.every((s,i)=>npcHullSpec({model:s.model,hullIndex:i})===s&&
  (!s.expansion||!shipyardFrame(s).expansion)&&hullForModel(s.model)===U.ships.find(v=>v.model===s.model))`));
});

test('the independent salvage ship and industrial collector share a mesh but carry different loads',()=>{
 const {run}=game();
 run(`p.system='New London';spawnLocal();enterFlight();
  const idle=makeEnemy([0,0,440],false,0,{model:31}),worker={...idle,npcHull:dallasSalvageHull,hullIndex:-1};
  const hold={Gold:59};idle.cargo={...hold};worker.cargo={...hold};
  const sample=add('salvage','Loose gold',[1,0,0],{good:'Gold',amount:3});
  const taken=takeDemandParcel(idle,sample);
  const remaining=sample.amount;
  const second=takeDemandParcel(worker,sample);`);
 assert.ok(run("shipyardIndex(31)===-1&&npcHullSpec(idle).name==='Cargo salvage vehicle'&&npcHullSpec(worker)===dallasSalvageHull"));
 assert.ok(run("taken===1&&remaining===2&&second===2&&sample.dead&&demandHoldSpace(idle)===0&&demandHoldSpace(worker)===1000000-61"));
 assert.equal(run("npcWeaponMounts(idle).map(m=>m.key).join(',')"),'0,1,t0');
 assert.ok(run("npcFlightHull(worker)===npcFlightHull(idle)&&npcFlightHull(idle).turn!==U.ships[31].turn"));
});

test('generated merchandise fits each physical hold, zero-capacity bays and assigned manifests survive',()=>{
 const {run}=game();
 run(`p.system='New London';spawnLocal();enterFlight();
  const merchant=(model,n,extra={})=>({name:'Field launch '+n,model,kind:'traffic',personality:'merchant',...extra});
  const mass=c=>Object.values(c).reduce((s,n)=>s+n,0);
  const peak=model=>Math.max(...Array.from({length:160},(_,i)=>mass(npcCargo(merchant(model,i)))));
  const empty=merchant(40,0,{npcHull:{cargo:0}}),assigned=merchant(40,1,{cargo:{Water:35}});`);
 assert.equal(run('peak(40)'),12);
 assert.equal(run('peak(41)'),24);
 assert.ok(run('mass(npcCargo(empty))===0&&npcCargo(assigned).Water===35&&demandHoldSpace(assigned)===0'));
});

test('the scan and individual notebook entry keep a volume snapshot until a new reading',()=>{
 const {run}=game();
 run(`p.system='New London';spawnLocal();enterFlight();
  const e=makeEnemy(V.add(flight.pos,[0,0,200]),false,0,{model:31});
  e.cargo={Gold:5,Water:1};focusId=e.id;
  const entry=()=>p.notebook[JSON.stringify(['vessel',scannedVesselId(e)])];
  scanShip(e);const earlier=e.scanReport;
  takeDemandParcel(e,add('salvage','Canister',e.pos.slice(),{good:'Water',amount:3}));`);
 assert.match(run('scanReportBody(e)'),/Previous hold.*6 \/ 60 units · 54 free/);
 assert.ok(run('earlier.beforeTransfer&&entry().hold.used===6&&e.cargo.Water===4'));
 run("scanShip(e);save();startPilot('free')");
 assert.equal(run('holdReading(earlier)'),'6 / 60 units · 54 free');
 assert.match(run('scannedFittings(entry())'),/9 \/ 60 units · 51 free/);
 assert.equal(run('holdReading({})'),'');
});
