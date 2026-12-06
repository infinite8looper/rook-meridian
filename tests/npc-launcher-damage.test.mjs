import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function patrol(){
 const {run}=game();
 run(`p.system='Omicron Alpha';p.dawnWorldSurvey=1;p.siltPatrol={wait:20,nextSlot:1};
  world=[];flight.pos=[0,0,240];flight.direction=V.basis();
  let e=buildSiltPilot('scout',0,[0,0,0]);Object.assign(e,{yaw:0,pitch:0,roll:0,vel:[0,0,0]});
  const hp=e.health,beam=U.guns.find(g=>g.beam);
  function rackRay(key){
   const frame=npcLauncherRack(e,key),axis=V.mul(frame.basis[1],-1);
   return {start:V.sub(frame.pos,V.mul(axis,50)),end:V.add(frame.pos,V.mul(axis,3)),axis};
  }
  function shoot(key,damage){
   const {start,end}=rackRay(key),shot={who:'player',damage,weaponKind:'laser',ttl:1};
   const hit=projectileImpact(shot,start,end);applyProjectileImpact(shot,hit);return hit;
  }
  function kits(){return schematicMounts(e).filter(m=>m.launcher)}
  function modes(){return bolts.filter(b=>b.source===e.id&&b.missileModel).map(b=>b.missileKind)}
  function volley(charge){flight.charge=charge;e.fire=0;delete e.weaponBank;fireCombatSalvo(e,flight.pos,null,.1)}
 `);
 return run;
}

test('scanned patrol racks can be individually tracked, hit with beam or projectile, and disabled across a reload',()=>{
 const run=patrol();
 run(`const shield=shoot('launcher',5);e.shield=0;scanShip(e);const rails=kits();
  doAction('trackgun:'+e.id+':launcher');const aimed=aimSolution(e,600,flight.pos,true);
  const exposed=shoot('launcher',100);`);
 assert.equal(run('shield.entity===e&&!shield.mount'),true);
 assert.equal(run('rails.length===2&&rails.every(m=>m.integrity===100)'),true);
 assert.equal(run("dist(aimed,npcLauncherRack(e,'launcher').pos)"),0);
 assert.equal(run('exposed.mount.key'),'launcher');
 assert.equal(run("e.fittingHealth.launcher"),1405*.15-100);
 assert.equal(run("e.health===hp&&e.disruptorStock===5&&e.missileStock===20"),true);
 run(`const {start,axis}=rackRay('launcher');
  fireBeam(start,axis,{...beam,damage:e.fittingHealth.launcher+6},0);save();startPilot('free');
  e=world.find(q=>q.siltRole==='scout');flight.pos=V.add(e.pos,[0,0,240]);scanShip(e);`);
 assert.equal(run('e.health'),run('hp')-6);
 assert.equal(run("kits().find(m=>m.key==='launcher').integrity"),0);
 assert.equal(run("kits().find(m=>m.key==='disruptor').integrity"),100);
 assert.equal(run("e.trackedGun==null&&!npcLauncherMounts(e).some(m=>m.key==='launcher')"),true);
 assert.match(run('scanReportBody(e)'),/DESTROYED/);
 run(`Math.random=()=>0;volley(0);volley(1);`);
 assert.deepEqual(Array.from(run('modes()')),['disruptor']);
 assert.equal(run('e.missileStock'),20);
 assert.equal(run('e.disruptorStock'),4);
 assert.ok(run("dist(bolts.find(b=>b.disrupt).pos,npcLauncherRack(e,'disruptor').pos)")<1e-7);
});

test('a broken cruise disruptor leaves the conventional missile rack working and its spent case stays visible',()=>{
 const run=patrol();
 run(`e.shield=0;shoot('disruptor',4215*.15);Math.random=()=>0;e.missileStock=1;volley(1);
  const visibleMeshes=[];visitNpcEquipment(e,{mesh(key){visibleMeshes.push(key)}});
  const retained=shoot('launcher',10);`);
 assert.equal(run('e.disruptorStock'),5);
 assert.equal(run('e.missileStock'),0);
 assert.deepEqual(Array.from(run('modes()')),['missile']);
 assert.equal(run("visibleMeshes.includes(npcLauncherRack(e,'launcher').key)&&!visibleMeshes.includes(npcLauncherRack(e,'disruptor').key)"),true);
 assert.equal(run('retained.mount.key'),'launcher');
 assert.equal(run('e.health'),run('hp'));
});

test('a surviving survey rack reloads from the right bin after a mid-feed patrol save',()=>{
 const run=patrol();
 run(`Math.random=()=>0;volley(0);advanceNpcWeapons(e,.5);save();startPilot('free');
  e=world.find(q=>q.siltRole==='scout');
  const hardware=()=>{const models=[];visitNpcEquipment(e,{mesh(key,build,pos){models.push({key,pos})}});return models};
  const round=()=>hardware().find(row=>row.key==='rack-round-Catapult');
  const halfway=dist(round().pos,npcLauncherRack(e,'launcher').pos);
  advanceNpcWeapons(e,1);`);
 assert.ok(run('halfway')>0);
 assert.ok(run("dist(round().pos,npcLauncherRack(e,'launcher').pos)")<1e-7);
 assert.equal(run('e.missileStock'),19);
 assert.equal(run('e.disruptorStock'),5);
});
