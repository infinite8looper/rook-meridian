import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the original salvage grades change the cargo families at D10 and stop producing freight above D19',()=>{
 const {run}=game();
 run(`const wreck={pos:[0,0,100],faction:'Liberty Rogues'};const lots=(grade,quantityRoll)=>{
  wreck.pilotLevel=grade;let quantity=false;
  return dropPhantomLoot(wreck,()=>{quantity=!quantity;return quantity?0:quantityRoll})
   .filter(e=>e.good).map(e=>[e.good,e.amount]);
 };`);
 const lots=(grade,draw)=>JSON.parse(run('JSON.stringify(lots('+grade+','+draw+'))'));
 assert.deepEqual(lots(0,0),[['Scrap Metal',1],['Oxygen',1],['Water',1],['Food Rations',1]]);
 assert.deepEqual(lots(9,.999999),[['Scrap Metal',15],['Oxygen',15],['Water',16],['Food Rations',16]]);
 assert.deepEqual(lots(10,0),[['Silver',6],['Niobium',5],['H-Fuel',4],['Pharmaceuticals',7],['Consumer Goods',13]]);
 assert.deepEqual(lots(19,.999999),[['Silver',50],['Niobium',50],['H-Fuel',50],['Pharmaceuticals',50],['Consumer Goods',50]]);
 assert.deepEqual(lots(20,0),[]);
 run("wreck.faction='Nomads'");assert.deepEqual(lots(19,0),[]);
});

test('an earned D10 parcel survives mid-tractor reload and a partial hold without changing the scanned manifest',()=>{
 const {run}=game();
 run(`world=[];flight.pos=[0,0,0];flight.direction=V.basis();p.cargo={Water:holdSize()-3};
  const e=makeEnemy([0,0,480]);Object.assign(e,{pilotLevel:10,faction:'Liberty Rogues',model:5,cargo:{Gold:2},shield:0,health:20});
  const manifest=JSON.stringify(npcCargo(e));Math.random=()=>0;
  hurt(e,50,0,'kinetic',true);const silver=()=>world.find(x=>!x.dead&&x.good==='Silver');
  const first=silver().amount;focusId=silver().id;collect(true);updateSalvageTractor(.65);
  const inTransit=!!silver().tractor&&!p.cargo.Silver;save();startPilot('free');updateSalvageTractor(1);
  const remainder=silver().amount;save();startPilot('free');
  const siblings=world.filter(x=>!x.dead&&x.good==='Silver').length;
  const manifestPod=world.find(x=>x.good==='Gold'&&!x.dead);`);
 assert.equal(run('manifest'),'{"Gold":2}');assert.equal(run('manifestPod.amount'),2);
 assert.equal(run('first'),6);assert.equal(run('inTransit'),true);
 assert.equal(run('siblings'),1);assert.equal(run('remainder'),3);
 assert.equal(run('silver().amount'),3);assert.equal(run('p.cargo.Silver'),3);
});

test('ordinary freight survival uses the pre-bounty worth within five kilometres and the winning contributor',()=>{
 const {run}=game();run(`world=[];flight.pos=[0,0,0];pilotWorth=()=>p.credits;
  Math.random=()=>.99;
  const fight=(distance,worth,wins)=>{
   const target=makeEnemy([0,0,distance]);target.cargo={Water:160};target.shield=0;target.health=100;
   p.credits=worth;
   hurt(target,wins?60:40,0,'kinetic',true);hurt(target,1000,0,'kinetic',false,false,75);
   const amount=world.find(e=>e.good==='Water'&&!e.dead)?.amount||0;
   world=[];return amount;
  };`);
 for(const [distance,worth,wins,amount] of [[5000,1851,true,1],[5000,1852,true,2],[5000.01,1852,true,1],
  [10,1852*170,true,150],[10,5e6,false,0]]){
  assert.equal(run('fight('+[distance,worth,wins].join(',')+')'),amount);
 }
 run(`p.credits=1840;const e=makeEnemy([0,0,300]);e.cargo={Water:20};e.shield=0;e.health=2;hurt(e,5,0,'kinetic')`);
 assert.ok(run('p.credits>1852'));assert.equal(run("world.find(q=>q.good==='Water').amount"),1);
 assert.equal(run('U.goods.filter(g=>g.standardCommodity).every(g=>freightDropWorth[g.name]>0)'),true);
 assert.equal(run('Object.keys(freightDropWorth).length'),38);
});

// Stage the same scanned load at three points in a pilot's career. Separate
// the dealer proceeds from combat rewards and the cost of other freight.
for(const [region,shipIndex,credits,units,price] of [
 ['New York',0,6500,2,867],['New London',7,40000,6,476],['Omicron Alpha',10,390000,51,387]
])test('a partial tractor load survives Continue and pays once at the best open local market · '+region,()=>{
 const {run}=game();
 run(`mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('free');
  p.system=${JSON.stringify(region)};p.ship=${shipIndex};p.credits=${credits};spawnLocal();enterFlight();
  const index=U.goods.findIndex(g=>g.name==='Gold'),item=U.goods[index];
  const [buyer,bid]=world.filter(e=>isChartPort(e)&&dockingAllowed(e))
   .map(e=>[e.name,quoteAt(item,sys(),e.name).sell]).sort((a,b)=>b[1]-a[1])[0];
  const pod=()=>world.find(e=>e.kind==='salvage'&&e.good==='Gold'&&!e.dead);
  const actor=makeEnemy(V.add(flight.pos,[0,0,480]),false,0,{model:31});
  actor.cargo={Gold:60};actor.shield=0;actor.health=4;Math.random=()=>.999;
  focusId=actor.id;scanShip(actor);const scanned=actor.scanReport.hold.used;
  hurt(actor,20,0,'kinetic',true);const released=pod().amount;
  const space=Math.min(released-1,5);p.cargo.Water=holdSize()-load()-space;
  const pull=()=>{focusId=pod().id;collect(true)};
  const resume=()=>{save();startPilot('free')};
  pull();updateSalvageTractor(.65);const latched=!!pod().tractor;
  resume();updateSalvageTractor(1.5);resume();`);
 assert.equal(run('scanned'),60);
 assert.equal(run('released'),units);
 assert.ok(run('latched&&p.cargo.Gold===space&&pod().amount===released-space&&load()===holdSize()'));
 run(`jettison(U.goods.findIndex(g=>g.name==='Water'),pod().amount);
  pull();updateSalvageTractor(2);resume();`);
 assert.ok(run("!pod()&&p.cargo.Gold===released&&p.basis.Gold===0&&dockingAllowed(laneRoutePort(buyer))"));
 run(`dockAt(laneRoutePort(buyer));const before=p.credits;tradeCommodity(index,released,true);resume();`);
 assert.equal(run('bid'),price);
 assert.equal(run('p.credits-before'),units*price);
 assert.ok(run('!p.cargo.Gold&&!tradeCommodity(index,1,true)'));
});
