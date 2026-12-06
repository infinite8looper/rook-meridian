import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function lookout(system,slot){
 const {run}=game();
 run(`arrive('${system}');const post=world.find(e=>e.rockPlatform),slot=${slot};
  const {b,anchor}=defenseMount(post,slot),radians=Math.PI/180;
  const direction=(yaw,pitch)=>V.add(V.mul(b[1],Math.sin(pitch*radians)),
   V.mul(V.add(V.mul(b[2],Math.cos(yaw*radians)),V.mul(b[0],Math.sin(yaw*radians))),Math.cos(pitch*radians)));
  function placeTarget(yaw,pitch){flight.pos=V.add(anchor,V.mul(direction(yaw,pitch),350));flight.vel=[0,0,0]}
  function advance(dt){simTime+=dt;updateDefenseBattery(post,flight,dt)}
  post.fire=0;post.fittingHealth={['t'+(1-slot)]:0};post.batteries=[];post.batteryReload=[];bolts=[];`);
 return run;
}

test('rock turret yaw and elevation traverse independently at 90 degrees per second and retain their stops',()=>{
 const run=lookout('Magellan',1);
 run(`placeTarget(70,50);advance(.25);const quarter=post.batteries[slot];
  advance(1);const aimed=post.batteries[slot];
  placeTarget(70,-80);advance(2);const low=post.batteries[slot];
  placeTarget(70,90);advance(2);const high=post.batteries[slot],verticalPose=defenseBatteryPose(post,slot);
  const expectedSide=V.unit(V.cross(b[1],direction(70,0)));`);
 assert.ok(run('dist(quarter,direction(22.5,22.5))<1e-10'));
 assert.ok(run('dist(aimed,direction(70,50))<1e-10'));
 assert.ok(run('Math.abs(Math.asin(V.dot(low,b[1]))+.349069983)<1e-9'));
 assert.ok(run('Math.abs(Math.asin(V.dot(high,b[1]))-1.570779920)<1e-8'));
 assert.ok(run('V.dot(expectedSide,verticalPose.aim[0])>.999999'));
});

for(const [system,slot,clearYaw,blockedYaw] of [['Magellan',1,0,45],['Tau-23',0,100,0]]){
 test(system+' exposed depressed mount fires synchronized pairs and holds fire through its own rock',()=>{
  const run=lookout(system,slot);
  run(`placeTarget(${clearYaw},-15);post.batteries[slot]=direction(${clearYaw},-15);advance(0);
   const first=bolts.slice(),pose=defenseBatteryPose(post,slot);
   const hasCorrectOrigins=first.length===2&&first.every((bolt,j)=>dist(bolt.pos,pose.muzzles[j])<1e-9);
   advance(.499);const waiting=bolts.length;advance(.00101);const secondCount=bolts.length;
   placeTarget(${blockedYaw},-15);post.batteries[slot]=direction(${blockedYaw},-15);
   const before=simTime;advance(.6);const occludedCount=bolts.length;
   const cannon=defenseBatteryPose(post,slot,0,0);
   const rockOccluded=cannon.muzzles.some(start=>!shelfCanTrain(post,start,V.unit(V.sub(flight.pos,start))));`);
  assert.ok(run('hasCorrectOrigins&&Math.abs(dist(first[0].pos,first[1].pos)-1.536)<1e-9'));
  assert.ok(run("first.every(bolt=>bolt.mount==='t'+slot&&bolt.source===post.id&&bolt.who==='enemy')"));
  assert.ok(run('first.every(bolt=>Math.abs(bolt.damage-19.77)<.001&&Math.abs(V.len(bolt.vel)-1222.199951)<.001)'));
  assert.ok(run('waiting===2&&secondCount===4'));
  assert.ok(run('rockOccluded&&occludedCount===4&&post.batteryFlash[slot]<=before'));
 });
}

test('both exposed gun muzzles converge on the same moving target lead; the first muzzle controls the cone',()=>{
 const run=lookout('Tau-23',0);
 run(`placeTarget(20,50);flight.vel=V.mul(b[0],90);post.batteries[slot]=direction(0,50);
  const lead=intercept(flight,1222.199951,anchor);advance(0);const pair=bolts.slice();
  const misses=pair.map(bolt=>V.len(V.cross(V.sub(lead,bolt.pos),V.unit(bolt.vel))));
  function shootAtCone(degrees){
   bolts=[];post.batteryReload[slot]=0;
   const cannon=defenseBatteryPose(post,slot,0,0);
   const delta=V.add(V.mul(cannon.axis,Math.cos(degrees*radians)),V.mul(cannon.aim[0],Math.sin(degrees*radians)));
   flight.pos=V.add(cannon.muzzles[0],V.mul(delta,350));flight.vel=[0,0,0];advance(0);return bolts.length;
  }
  const inside=shootAtCone(39.999),outside=shootAtCone(40.001);`);
 assert.ok(run('pair.length===2&&misses.every(miss=>miss<1e-8)&&dist(lead,pair[0].pos)>100'));
 assert.ok(run('dist(V.unit(pair[0].vel),V.unit(pair[1].vel))>.002'));
 assert.equal(run('inside'),2);
 assert.equal(run('outside'),0);
});
