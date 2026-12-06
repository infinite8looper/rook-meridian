import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function combat(){
 const {run}=game();
 run(`world=[];bolts=[];Math.random=()=>0;flight.pos=[9000,0,0];
  const enemy=makeEnemy([0,0,400]);enemy.health=enemy.maxHealth=100;enemy.shield=0;
  const a=makeEnemy([0,0,0]),b=makeEnemy([200,0,0]);
  const projectile=(owner,points,shield=points,mount=null)=>{
   const shot={who:owner?'ally':'player',source:owner?.id,damage:points,shieldDamage:shield,weaponKind:'kinetic',ttl:3};
   applyProjectileImpact(shot,{entity:enemy,mount,point:enemy.pos});
  };
  const repairPods=()=>world.filter(e=>e.repairSupply).length;
  const initialKills=p.kills,initialCredits=p.credits;`);
 return run;
}
test('guns and repair salvage follow individual damage while every hold is settled and the final shot counts the kill',()=>{
 for(const [rounds,earned,kill] of [
  [['player:40','a:31','b:4000'],true,false],
  [['a:70','player:4000'],false,true],
  [['a:100'],false,false],
  [['a:25','player:25','player:25','a:25'],true,false],
  [['player:25','a:25','a:25','player:25'],false,true]
 ]){
  const run=combat();run("let guns=0,manifest=0;const oldGun=dropShipEquipment,oldCargo=dropNpcCargo;dropShipEquipment=(...x)=>{guns++;return oldGun(...x)};dropNpcCargo=(...x)=>{manifest++;return oldCargo(...x)};");
  for(const shot of rounds){const [owner,n]=shot.split(':');run(`projectile(${owner==='player'?'null':owner},${n})`)}
  assert.equal(run('enemy.dead&&playerEarnedPhantomLoot(enemy)'),earned,rounds.join(', '));
  assert.equal(run('repairPods()>0'),earned);
  assert.equal(run('p.kills===initialKills+1&&p.credits>initialCredits'),kill);
  assert.equal(run('guns'),Number(earned));
  assert.equal(run('manifest'),1);
 }
});
test('shields, exposed fittings and the remaining hull contribute once, and zero-source hazards do not take credit',()=>{
 const run=combat();
 run(`enemy.shield=20;enemy.shieldType='neutral';projectile(null,20,20);
  const mount=npcWeaponMounts(enemy)[0],caseHP=npcFittingStrength(mount);projectile(a,caseHP+10,0,mount);
  const pre=enemy.damageContributors.map(row=>row.slice()),before=enemy.health;
  hurt(enemy,10000,0,'explosive',false);`);
 assert.ok(run("pre[0][0]==='player'&&pre[0][1]===20&&pre[1][0]===a.damageId&&Math.abs(pre[1][1]-caseHP-10)<1e-8&&Math.abs(before-90)<1e-8"));
 assert.equal(run('enemy.damageContributors.length'),2);
 const noSource=combat();noSource("hurt(enemy,1000,0,'explosive',false)");
 assert.ok(noSource('enemy.dead&&!playerEarnedPhantomLoot(enemy)&&!repairPods()'));
});
test('NPC beam and delayed projectile from one ship still count together after the firing ship is lost',()=>{
 const run=combat();
 run(`const beamIndex=U.guns.findIndex(q=>q.beam&&!q.turret&&!q.npcOnly);
  a.gunIndex=beamIndex;a.gunSlots=1;a.gunLoadout=[beamIndex];a.turretLoadout=[];a.yaw=a.pitch=a.roll=0;
  enemy.shield=enemy.maxShield=80;enemy.r=60;const before=enemy.shield;
  const n=fireNpcGuns(a,[0,0,1],enemy,false,enemy.pos,1);
  const loss=before-enemy.shield,key=a.damageId;
  launchBolt(a.pos,[0,0,1000],{who:'enemy',source:a.id,damage:70,shieldDamage:70,weaponKind:'kinetic',ttl:2});
  const round=bolts.at(-1);a.dead=true;world=world.filter(e=>!e.dead);updateProjectile(round,.5);
  const later=enemy.damageContributors?.[0];`);
 assert.ok(run('n===1&&loss>0&&later[0]===key&&later[1]>loss&&enemy.damageContributors.length===1'));
});
test('a saved fighter keeps independent totals, its attacker identity, and the attribution of a surviving NPC mine',()=>{
 const {run}=game();run(`arrive('Tau-23');const route=currentPatrolRoute('bw08/outcasts3');flight.pos=V.mix(...route.legs[0],.5);
  Math.random=()=>.1;updateSaffronPatrols(90);const ships=()=>world.filter(e=>!e.dead&&e.saffronPatrol===route.key);
  const [victim,gunner]=ships();const gunnerSlot=gunner.patrolSlot,targetSlot=victim.patrolSlot;
  const id=combatAttackerId(gunner);victim.health=victim.maxHealth=1200;victim.shield=0;
  hurt(victim,10,0,'kinetic');hurt(victim,14,0,'kinetic',false,false,id);
  const spec=Hardware.mine.find(m=>m.id==='mooring');
  patrolMine(spec,victim.pos.slice(),[0,0,0],20,0,gunnerSlot,'saffron');save();startPilot('free');
  const restored=ships().find(e=>e.patrolSlot===targetSlot),gunnerAgain=ships().find(e=>e.patrolSlot===gunnerSlot);
  const before=JSON.stringify(restored.damageContributors);hurt(restored,6,0,'kinetic',false,false,combatAttackerId(gunnerAgain));
  gunnerAgain.dead=true;save();startPilot('free');
  const last=ships().find(e=>e.patrolSlot===targetSlot),mine=world.find(e=>e.saffronMine&&!e.dead);
  const mineOwner=mine.damageOwner;detonateMine(mine);
  const final=last.damageContributors;`);
 assert.ok(run("before===JSON.stringify([['player',10],[id,14]])&&gunnerAgain.damageId===id&&mineOwner===id&&final.length===2&&final[1][0]===id&&final[1][1]>20&&!playerEarnedPhantomLoot(last)"));
});

test('player beams and deployed mines keep credit while an unowned blast can finish the same target',()=>{
 const run=combat();
 run(`world=world.filter(e=>e!==a&&e!==b);
  const spec=U.guns.find(g=>g.beam&&!g.npcOnly);enemy.shield=40;
  fireBeam([0,0,220],[0,0,1],{...spec,damage:18,shieldDamage:18},'0');
  const beam=enemy.damageContributors[0][1];const mine=add('mine','Pilot mine',enemy.pos.slice(),{
    owner:'player',mineSpec:{radius:40,damage:12,shieldDamage:12},armedAt:0});
  detonateMine(mine);const afterMine=enemy.damageContributors[0][1],length=enemy.damageContributors.length;
  hurt(enemy,1e6,1e6,'explosive',false);`);
 assert.ok(run("beam>0&&afterMine>beam&&length===1&&enemy.damageContributors[0][0]==='player'&&repairPods()>0&&p.kills===initialKills"));
});
