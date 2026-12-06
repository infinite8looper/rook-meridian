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
