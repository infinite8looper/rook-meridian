import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('retail gun and turret cases keep their recorded hit points, including nonportable hardware',()=>{
 const {run}=game();
 const rows=JSON.parse(run('JSON.stringify(U.guns.map(g=>[g.registry,g.hitPoints??null,!!g.expansion]))'));
 const cases=new Map(rows.map(([name,hp])=>[name,hp]));
 for(const [weapon,hp] of Object.entries({
  'Justice Mk I':400,'Adv. Starbeam':548,'Justice Mk II Turret':750,'Skyrail Turret':1026,
  'Vengeance Turret':1405,'Dissolver Turret':1923,'Flashpoint Turret':2632,'Hornviper Turret':4215,
  'Buckshot Turret':6752,'DIAMONDBACK':6752,'Nomad Energy Cannon':6752,'Nomad Laser D19':6752,
  'Freight train turret':4800,'Transport U3 turret':4800,'Prison liner turret':4800,'Liberty platform turret':4800
 }))assert.equal(cases.get(weapon),hp,weapon);
 assert.ok(rows.every(([,hp,expansion])=>expansion||hp>0));
 const original=run("U.guns.findIndex(g=>g.registry==='Longwatch Lance')");
 assert.equal(run('fittingStrength('+original+')'),36);
 assert.equal(run('pilotGunStrength('+original+')'),36);
});

test('a legacy damaged turret keeps its condition and repair quote after changing hull and reloading',()=>{
 const {run}=game();
 run(`const ti=U.guns.findIndex(g=>g.registry==='Justice Mk II Turret');
  p.ship=7;p.turretMounts=[ti];p.gunOwned.push(ti);inventoryCounts()[ti]=2;
  p.gunWear={[ti]:[6,12]};save();startPilot('free');
  const mount=weaponMounts().find(m=>m.key==='t0'),price=U.guns[ti].price;
  const oldQuote=gunRepairCost(ti,gunWear(ti,0)),spareQuote=spareGunPrice(ti,1);
  const firstCapacity=pilotGunStrength(ti);
  damagePilotGun(mount,pilotHullUnits(750*.25),flight.pos);
  p.ship=27;save();startPilot('free');`);
 assert.equal(run('oldQuote'),run('Math.ceil(price*.125)'));
 assert.equal(run('spareQuote'),run('Math.floor(price*.6)-Math.ceil(price*.25)'));
 assert.notEqual(run('firstCapacity'),run('pilotGunStrength(ti)'));
 assert.equal(run('gunRepairCost(ti,gunSocketWear(mount))'),run('Math.ceil(price*.25)'));
 run(`p.port=sys().base;const cash=p.credits=5000,ok=repairGun(ti,1);
  const excess=damagePilotGun(mount,pilotHullUnits(750*.5)+5,flight.pos);`);
 assert.equal(run('ok&&gunWear(ti,0)===0&&inventoryCounts()[ti]===1'),true);
 assert.equal(run('cash-p.credits'),run('Math.ceil(price*.25)'));
 assert.ok(Math.abs(run('excess')-5)<1e-9);
});

test('legacy NPC cases absorb remaining retail damage and surviving salvage receives its post-explosion condition',()=>{
 const {run}=game();
 run(`world=[];flight.pos=[0,0,0];p.credits=2000000;
  const e=makeEnemy([0,0,100]);Object.assign(e,{model:0,hullIndex:0,gunSlots:1,turretSlots:0,
   gunIndex:0,gunLoadout:[0],shield:0,health:200,maxHealth:200,fittingHealth:{'0':8}});
  const mount=npcWeaponMounts(e)[0],half=hitNpcFitting(e,mount,15,e.pos,true);
  const scanned=scanShip(e),pod=dropShipEquipment(e,0),recovered=recoverEquipment(pod);
  const copy=inventoryCounts()[0]-1;
  const impact={who:'player',damage:18,shieldDamage:18,weaponKind:'laser',ttl:1,vel:[0,0,1]};
  applyProjectileImpact(impact,{entity:e,mount,point:e.pos});`);
 assert.equal(run('half'),0);
 assert.equal(run('scanned&&e.scanReport.weapons[0].condition===25'),true);
 assert.equal(run('recovered&&gunRepairCost(0,gunWear(0,copy))===Math.ceil(U.guns[0].price*.25)'),true);
 assert.equal(run('e.health'),197);
 assert.equal(run("e.fittingHealth['0']"),0);
});

test('four exact quarter-strength hits destroy each retail weapon without phantom health or hull overflow',()=>{
 const {run}=game();
 const failures=run(`(()=>{
  const errors=[];
  for(const [index,g] of U.guns.entries()){
   if(!g.hitPoints||g.npcOnly)continue;
   const e={shield:0},mount={key:g.turret?'t0':'0',index,label:g.name};
   p.mounts=g.turret?[]:[index];p.turretMounts=g.turret?[index]:[];
   p.gunStock={[index]:1};p.gunOwned=[index];p.gunWear={};
   const playerQuarter=pilotGunStrength(index)/4,npcQuarter=fittingStrength(index)/4;
   for(let i=0;i<4;i++){
    if(hitNpcFitting(e,mount,npcQuarter,flight.pos,false)!==0||
       damagePilotGun(mount,playerQuarter,flight.pos)!==0)errors.push(g.registry);
    const survives=i<3;
    if((e.fittingHealth[mount.key]>0)!==survives||
       ((g.turret?p.turretMounts:p.mounts)[0]===index)!==survives)errors.push(g.registry);
   }
  }
  return errors;
 })()`);
 assert.deepEqual(Array.from(failures),[]);
});

test('opening convoy Rogues retain damaged, destroyed and untouched mounts through an in-flight reload',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.port='Manhattan';spawnLocal();p.recruitment={};
  startMission('story',0);enterFlight();p.mission.step=3;buildStage(false);
  const rogue=()=>world.find(e=>e.ambushSlot===0&&!e.dead);
  const [damaged,destroyed,untouched]=npcWeaponMounts(rogue());
  rogue().shield=0;
  hitNpcFitting(rogue(),damaged,npcFittingStrength(damaged)/2,rogue().pos,true);
  hitNpcFitting(rogue(),destroyed,npcFittingStrength(destroyed),rogue().pos,true);
  save();startPilot('classic');`);
 assert.equal(run('rogue().fittingHealth[damaged.key]'),run('gunConditionScale(damaged.index)/2'));
 assert.equal(run('rogue().fittingHealth[destroyed.key]'),0);
 assert.equal(run('npcWeaponMounts(rogue()).some(m=>m.key===destroyed.key)'),false);
 assert.equal(run('npcWeaponMounts(rogue()).some(m=>m.key===untouched.key)'),true);
 assert.equal(run('rogue().fittingHealth[untouched.key]'),undefined);
});

test('physical wear at exact percentage and credit boundaries keeps scan readings and repair bills accurate',()=>{
 const {run}=game();
 run(`const idx=U.guns.findIndex(g=>g.registry==='Adv. Devastator'),e=makeEnemy([0,0,100]);
  Object.assign(e,{model:0,hullIndex:0,gunSlots:1,turretSlots:0,gunIndex:idx,gunLoadout:[idx],shield:0});
  const mount=npcWeaponMounts(e)[0];
  hitNpcFitting(e,mount,fittingStrength(idx)*.75,e.pos,false);
  scanShip(e);
  const justice=U.guns.findIndex(g=>g.registry==='Justice Mk I'),playerMount=weaponMounts().find(m=>m.index===justice);
  damagePilotGun(playerMount,pilotGunStrength(justice)*.9,flight.pos);`);
 assert.equal(run('e.scanReport.weapons[0].condition'),25);
 assert.equal(run('schematicMounts(e)[0].integrity'),25);
 assert.equal(run('gunRepairCost(justice,gunSocketWear(playerMount))'),225);
 assert.ok(run('gunRepairRows().includes("10% integrity")'));
 assert.equal(run('gunRepairCost(justice,gunSocketWear(playerMount)+.00001)'),226);
});

test('even a small paid repair shows up on the fitting and the work order',()=>{
 const {run}=game();
 run(`const unit=weaponMounts()[0],unitIndex=unit.index,small=gunConditionScale(unitIndex)*.002;
  p.gunWear={[unitIndex]:[small]};p.launcherOwned=[p.secondary=0];p.launcherWear=[.001]`);
 assert.equal(run("wornFittings().filter(x=>x.integrity===99).length"),2);
 for(const rows of ['gunRepairRows()','launcherRepairRows()']){
  assert.match(run(rows),/99% integrity/);
  assert.doesNotMatch(run(rows),/100% integrity/);
 }
 assert.ok(run("gunRepairCost(unitIndex,small)>0&&launcherRepairCost(0)>0"));
 assert.equal(run("weaponIntegrity(0)"),100);
 assert.equal(run("weaponIntegrity(.9999)"),1);
 assert.equal(run("weaponIntegrity(1)"),0);
});
