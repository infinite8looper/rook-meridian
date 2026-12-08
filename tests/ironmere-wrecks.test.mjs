import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function wreck(){
 const {run}=game();
 run(`arrive('Manchester');flight.pos=[-20900,2400,-51500];p.saffronPatrols={system:p.system,next:100,wait:{}};
 const route=ironmereScavengerRoutes.get(ironmereMiningAssaultZones[0])[1];
 const e=createSaffronPatroller(route,route.fleet,33,33,0,0,false,V.add(flight.pos,[0,0,150]));
 e.health=e.maxHealth=100;e.shield=0;e.cargo={};p.credits=2000000;
 const dumps=()=>world.filter(q=>!q.dead&&ordinarySalvage(q));
 const contents=()=>dumps().map(q=>[q.equipmentIndex??q.repairSupply??q.good,q.amount??1,q.weaponWear??null]);
 const ruined=()=>{e.fittingHealth=Object.fromEntries(npcWeaponMounts(e,true).map(m=>[m.key,0]))};`);
 return run;
}
test('a surviving stowed spare and its fitted mate roll together and acquire fresh case damage',()=>{
 const run=wreck();
 run(`const mounts=npcWeaponMounts(e),spareIndex=mounts[0].index;
 e.fittingHealth={};for(const m of mounts.slice(1))e.fittingHealth[m.key]=0;
 const casePod=equipmentCanister(spareIndex,e.pos,gunConditionScale(spareIndex)*.9);transferIronmereLoot(e,casePod);
 e.salvageWorth=2000000;dropIronmereWreck(e,true,()=>.15);
 const gear=dumps().filter(q=>q.equipmentIndex===spareIndex),before=contents();
 dropIronmereWreck(e,true,()=>0);`);
 assert.ok(run('gear.length===1&&Math.abs(gear[0].weaponWear/gunConditionScale(spareIndex)-.455)<.00002'));
 assert.ok(run('JSON.stringify(before)===JSON.stringify(contents())'));
});
test('repair supplies use independent fractional stack counts, nearby worth and a strict random boundary',()=>{
 const run=wreck();
 assert.deepEqual(JSON.parse(run(`JSON.stringify([
 survivingScavengerKits(4,10000,()=>.31),survivingScavengerKits(4,10000,()=>.33),
 survivingScavengerKits(10,4,()=>.32),survivingScavengerKits(10,0,()=>0),
 survivingScavengerKits(1,999,()=>10814/32768),survivingScavengerKits(1001,30000,()=>.9)
 ])`)),[2,1,2,0,0,330]);
 run(`ruined();e.ironmereRecovered={bots:4,bats:3};e.salvageWorth=10000;
 dropIronmereWreck(e,true,()=>0);const kits=dumps().filter(q=>q.repairSupply);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(kits.map(q=>[q.repairSupply,q.amount]))')),[['bats',1],['bots',2],['bots',1],['bats',1]]);
});
test('original archetype order and container sizes limit a mixed hold before ranked loot',()=>{
 const run=wreck();
 run(`ruined();e.ironmereRecovered={bots:8,bats:10};e.cargo={'Toxic Waste':12,Water:150};e.salvageWorth=2000000;
 dropIronmereWreck(e,true,()=>0);`);
 // Water starts first and uses five crates. The next type may itself produce up
 // to six crates; the server checks its limit again before later types or kits.
 assert.deepEqual(JSON.parse(run('JSON.stringify(dumps().map(q=>[q.good,q.amount]))')),
  [['Water',30],['Water',30],['Water',30],['Water',30],['Water',30],['Toxic Waste',5],['Toxic Waste',5],['Toxic Waste',2]]);
});
test('a cold-restored scavenger with carried gear leaves transferable cases only for the top individual attacker',()=>{
 for(const [damage,wins] of [[80,false],[10,true]]){
  const run=wreck();
  run(`ruined();const spareIndex=0;e.ironmereRecovered={guns:[{index:spareIndex,wear:.01}],bots:4};e.cargo.Water=2;
  save();startPilot('free');const same=world.find(q=>q.saffronPatrol===route.key&&q.patrolSlot===33);
  const stored=JSON.stringify(same.ironmereRecovered),oldKills=p.kills;Math.random=()=>0;
  const other=makeEnemy(V.add(same.pos,[250,0,0]));hurt(same,${damage},0,'kinetic',false,false,combatAttackerId(other));
  hurt(same,10000,0,'kinetic',true,false,'player');const before=JSON.stringify(contents());
  save();startPilot('free');const match=before===JSON.stringify(contents());`);
  assert.ok(run('stored.includes("guns")&&same.dead&&match&&p.kills===oldKills+1&&!world.some(q=>q.saffronPatrol===route.key&&q.patrolSlot===33)'));
  assert.equal(run('dumps().some(q=>q.equipmentIndex===spareIndex)'),wins);
  assert.equal(run('dumps().some(q=>q.good==="Water")'),wins);
  assert.equal(run('dumps().some(q=>q.repairSupply==="bots")'),wins);
  if(wins)assert.ok(run(`const q=dumps().find(q=>q.equipmentIndex===spareIndex),n=inventoryCounts()[spareIndex];recoverEquipment(q,false);
   save();startPilot('free');inventoryCounts()[spareIndex]===n+1&&!dumps().some(q=>q.equipmentIndex===spareIndex)`));
 }
});
test('a distant credited pilot has zero worth for the stowed gun and kit; default-ineligible fittings leave no gun at any worth',()=>{
 for(const [range,expected] of [[4999,true],[5001,false]]){
  const run=wreck();
  run(`ruined();e.pos=V.add(flight.pos,[0,0,${range}]);const eligibleIndex=0;
   e.ironmereRecovered={guns:[{index:eligibleIndex},{index:U.guns.findIndex(g=>g.registry==='Reaper Mk III')}],bots:4};
   e.pilotLevel=101;dropIronmereWreck(e,true,()=>0);`);
  assert.equal(run('dumps().filter(q=>q.equipmentIndex!==undefined).length'),Number(expected));
  assert.equal(run('dumps().some(q=>q.equipmentIndex===eligibleIndex)'),expected);
  assert.equal(run('dumps().some(q=>q.repairSupply==="bots")'),expected);
 }
});
