import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function setup(){
 const {run}=game();
 run(`world=[];bolts=[];mode='flight';p.port=null;p.mission=null;simTime=2;
  flight.pos=[0,1000,0];flight.direction=V.basis();flight.vel=[0,0,0];
  const spec=Hardware.mine.find(s=>s.id==='mooring'),origin=[0,0,0];
  const close=(a,b)=>Math.abs(a-b)<1e-7;
  const mineAt=(x,owner='player',identity=null)=>add('mine','Fitted mine',[x,0,0],
   {owner,damageOwner:identity,r:1.2,scale:.65,life:10,mineSpec:spec,safeUntil:simTime+4,vel:[0,0,0]});
  const shipAt=(x,shield=1000)=>{const e=makeEnemy([x,0,0]);prepareNpc(e);
   e.r=1;e.maxHealth=e.health=500;e.shield=e.maxShield=shield;e.shieldType='neutral';return e};`);
 return run;
}

test('all ten deployed retail cartridges deliver their original three shield bands and zero reactor damage',()=>{
 const run=setup();
 assert.ok(run(`Hardware.mine.filter(q=>q.cartridge).every((q,i)=>{
  world=[];const yieldPoints=[326,498,808,1394,3260,408,632,1054,2120,3912][i];
  const ships=[0,8,13,17].map(d=>shipAt(d));for(const e of ships)npcWeaponBank(e).energy=93;
  const mine=mineAt(0);mine.mineSpec=q;detonateMine(mine);
  return q.munitionHull===yieldPoints&&!detonateMine(mine)&&ships.every((e,j)=>e.health===500&&
   close(e.shield,1000-yieldPoints*.075*[1,2/3,1/3,0][j])&&e.weaponBank.energy===93);
 })`));
});

test('a nearby ship triggers a fitted, newly launched mine while its layer is still interlocked',()=>{
 const run=setup();
 run(`p.hardware.mine='mooring';p.mines=1;flight.mineReady=0;useSupply('mine');
  const laid=world.find(e=>e.kind==='mine');flight.pos=laid.pos.slice();
  const ally=shipAt(0,.5);ally.pos=laid.pos.slice();ally.faction='Zoners';
  const hull=p.hull;p.shield=100;
  updateMine(laid,1/60);`);
 assert.ok(run('laid.dead&&simTime<laid.safeUntil&&close(p.shield,100-spec.shieldDamage*pilotDamageGain())'));
 assert.ok(run('p.mines===0&&p.hull===hull&&ally.shield===0&&ally.health===500&&ally.aggressed'));
});

test('an exposed pilot loses hull and case HP in the donor hull units while the reactor keeps its charge',()=>{
 const run=setup();
 run(`p.ship=U.ships.findIndex(s=>s.registry==='Humpback');p.shield=0;p.hull=maxHull();
  p.mounts=[0];p.gunStock={0:1};p.gunWear={};flight.energy=72;flight.pos=origin.slice();
  const mine=mineAt(0,'npc','original layer'),hp=p.hull;
  const shapes=guidedFittingSpheres(flight,flight.pos);
  const [mount,shape]=[...shapes].find(([m])=>m.key!=='launcher');
  const band=areaBlastStrength(mine.pos,shape.center,shape.radius,spec.radius);
  const wear=spec.munitionHull*pilotDamageGain()*band/5/U.guns[mount.index].hitPoints*gunConditionScale(mount.index);
  detonateMine(mine);save();startPilot('free');`);
 assert.ok(run('band>0&&close(p.hull,hp-pilotHullUnits(326)*pilotDamageGain())&&close(gunWear(0,0),wear)'));
 assert.equal(run('flight.energy'),72);
});

test('a detonation settles existing, partially hauled cargo and excludes cargo released by the same event',()=>{
 const run=setup();
 run(`const crate=add('salvage','Water',origin,{good:'Water',amount:2,r:2});
  const weak=add('salvage','MOX',[14,0,0],{good:'MOX',amount:4,r:2});
  const edge=add('salvage','Food Rations',[14,0,0],{good:'Food Rations',amount:3,r:2});
  flight.pos=[0,0,-80];startSalvageTractor(crate);
  const targetShip=shipAt(0,0);targetShip.health=1;targetShip.cargo={'Gold':2};targetShip.salvageWorth=1e8;
  const mine=mineAt(0);detonateMine(mine);const fresh=world.filter(e=>!e.dead&&e.kind==='salvage'&&e.good==='Gold');
  const settled=!flight.tractorTargets.has(crate)&&!p.cargo.Water;save();startPilot('free');`);
 assert.ok(run("settled&&crate.dead&&weak.dead&&close(edge.blastHitPoints,250-326/3)&&targetShip.dead&&fresh.length===1&&fresh[0].amount===2&&fresh[0].blastHitPoints==null"));
 assert.ok(run("world.some(e=>e.good==='Food Rations'&&close(e.blastHitPoints,250-326/3))"));
});

test('chained warheads keep their own layer and apply once at the original impact instant',()=>{
 const run=setup();
 run(`const a=mineAt(0),b=mineAt(14,'npc','second layer'),c=mineAt(28,'npc','third layer');
  const victim=shipAt(70);vesselStepOrigins=new Map([[victim,[-42,0,0]]]);
  detonateMine(a,{fraction:.5,playerFrom:flight.pos});vesselStepOrigins=null;
  const counts=Object.fromEntries(victim.damageContributors);
`);
 assert.ok(run('a.dead&&b.dead&&c.dead&&close(victim.shield,1000-spec.shieldDamage*5/3)'));
 assert.ok(run("close(counts.player,spec.shieldDamage/3)&&close(counts['second layer'],spec.shieldDamage)&&close(counts['third layer'],spec.shieldDamage/3)"));
 assert.ok(run('!detonateMine(b)'));
});

test('successive mines finish iteratively and the following flight can detonate another charge',()=>{
 const run=setup();
 run(`const line=Array.from({length:105},(_,i)=>mineAt(i*15));
  let depth=0,peak=0;const detonate=detonateMine;
  detonateMine=(...args)=>{depth++;peak=Math.max(depth,peak);try{return detonate(...args)}finally{depth--}};
  detonateMine(line[0]);const separate=mineAt(9000);detonateMine(separate);`);
 assert.ok(run('line.every(e=>e.dead)&&peak<=2&&separate.dead&&areaBlastBatch===null'));
});

test('NPC-only guided specifications perform the same physical fuse, blast and terminal detonation without a pilot index',()=>{
 const run=setup();
 run(`const warhead={blast:16,fuse:4,munitionHull:300,warheadEnergy:0,damage:45,shieldDamage:22.5};
  const makeShot=(pos,ttl)=>({who:'enemy',warhead,damage:warhead.damage,pos,vel:[0,0,100],weaponKind:'explosive',age:0,ttl,
   missileModel:true,speed:100});
  const targetShip=shipAt(0);targetShip.pos=[0,0,30];targetShip.scale=.01;
  const round=makeShot([0,0,0],1);
  const hit=projectileImpact(round,round.pos,[0,0,100],null,1,1);
  updateProjectile(round,1);const first=targetShip.shield;
  targetShip.pos=[6,0,80];const expired=makeShot([0,0,79],.01);updateProjectile(expired,.01);`);
 assert.ok(run('hit.entity===targetShip&&hit.proximity&&round.age===1&&close(first,1000-22.5)'),run('JSON.stringify({hit:hit.point,proximity:hit.proximity,first,pos:round.pos,age:round.age})'));
 assert.ok(run('expired.missileIndex===undefined&&close(targetShip.shield,first-15)'));
});
