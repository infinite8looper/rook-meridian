import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function port(){
 const {run}=game();
 run(`p=newPilot('free');p.port='Manhattan';p.system='New York';p.rank=18;mode='station';p.credits=20000;
 const locker=()=>pilotThrusterLocker(),fitted=()=>fittedPilotThruster(),doCase=(action,key)=>servicePilotThruster(action,String(key));
 const cold=()=>{save();startPilot('free')};mountViewer=()=>{};`);
 return run;
}

test('two equal models have independent wear, price, mount, repair and sale receipts',()=>{
 const r=port();
 assert.ok(r(`const a=fitted();a.wear=.65;const aKey=a.key;
 doCase('buy','yard')&&locker().cases.length===2&&p.credits===19500`));
 assert.ok(r(`const b=locker().cases.find(c=>c.key!==a.key),bKey=b.key;doCase('mount',b.key)&&fitted().key===bKey&&fitted().wear===0&&a.wear===.65`));
 assert.ok(r(`wearPilotThruster(.1);cold();const old=locker().cases.find(c=>c.key===aKey),other=fitted();
 old.wear===.65&&other.key===bKey&&other.wear===.1&&thrusterRepairCost(old)===97&&thrusterRepairCost(other)===15&&
 thrusterCaseRows(null,true).includes('97 cr')&&equipmentCargoBody().includes('90% integrity')`));
 assert.ok(r(`const credits=p.credits;doCase('repair',old.key)&&old.wear===0&&p.credits===credits-97&&
 !doCase('repair',old.key)&&!doCase('sell',bKey)&&doCase('sell',old.key)&&!doCase('sell',old.key)&&
 p.credits===credits-97+300&&fitted().key===bKey&&fitted().wear===.1`));
});

test('Donryu damages only the mounted case, and the last surviving point delivers rated thrust until loss',()=>{
 const r=port();
 r(`doCase('buy','yard');const key=fitted().key;arrive('Sigma-19');flight.pos=veil19Point([5711,0,-21000]);
 const healthy=zonePilotEquipment().total;updateEnvironment(1.01);const wear=fitted().wear,spare=locker().cases.find(c=>c.key!==key);
 const hardwareSeen=()=>{const labels=[];visitPlayerEquipment(flight,{mesh(){},fitting(n){labels.push(n)}});return labels.includes('Thruster')};
 const fieldShip=JSON.stringify(flight.pos);cold();`);
 assert.ok(r(`Math.abs(wear-80.8/healthy*pilotDamageGain()/5)<1e-12&&fitted().wear===wear&&spare.wear===0&&hardwareSeen()`));
 r(`flight.pos=veil19Point([35000,0,35000]);flight.throttle=0;flight.vel=[0,0,0];fitted().wear=1-1e-10;
 keys.add('Tab');for(let n=0;n<120;n++)updateFlight(1/120);const speed=V.len(flight.vel),reserve=flight.thruster;keys.delete('Tab');`);
 assert.ok(r("flight.boost&&speed>ship().speed*1.49&&Math.abs(reserve-93.5)<1e-6"));
 assert.ok(r(`flight.pos=JSON.parse(fieldShip);updateEnvironment(1);const empty=hardwareSpec('thruster')===emptyThruster;
 flight.pos=veil19Point([35000,0,35000]);keys.add('Tab');updateFlight(.1);keys.delete('Tab');
 empty&&!flight.boost&&flight.thruster>reserve&&!hardwareSeen()&&zonePilotEquipment().total===healthy-1000&&
 locker().cases.length===1&&locker().cases[0].wear===0`));
 assert.ok(r(`cold();!fitted()&&!hardwareSeen()&&p.hardware.thruster==='empty'&&locker().cases.length===1`));
});

test('an old unrecorded mount, duplicate spares, and an incompatible workshop fit survive migration and hull changes',()=>{
 const r=port();
 assert.ok(r(`delete p.thrusterLocker;p.hardware.thruster='relay';p.hardwareOwned.thruster=['yard'];
 p.hardwareSpares={relay:2,standard:2};cold();const restoredBoosters=locker().cases;
 restoredBoosters.filter(c=>c.id==='relay').length===3&&fitted().id==='relay'&&restoredBoosters.every(c=>!c.wear)&&p.hardwareSpares.standard===2`));
 assert.ok(r(`const rk=fitted().key;wearPilotThruster(.25);cold();fitted().key===rk&&fitted().wear===.25&&locker().cases.length===4`));
 assert.ok(r(`p.ship=4;fitHardware('thruster','sprint');const oldRocket=fitted();wearPilotThruster(.15);p.ship=0;
 fitted().id==='standard'&&fitted().wear===0&&oldRocket.wear===.15&&p.hardware.thruster==='sprint'`));
 assert.ok(r(`p.ship=4;fitted().key===oldRocket.key&&fitted().wear===.15&&thrusterCaseHP(thrusterModel('relay'))===8000`));
});
