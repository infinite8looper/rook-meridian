import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function range(){
 const {run}=game();
 run(`p.ship=U.ships.findIndex(h=>h.name==='Lintel');
 const lance=U.guns.findIndex(g=>g.name==='Violet Lance I'),heavy=U.guns.findIndex(g=>g.name==='Violet Lance IV'),
  wind=U.guns.findIndex(g=>g.name==='Windrow Mk II');
 p.gun=lance;p.mounts=[lance,lance,heavy,heavy];p.turretMounts=[];p.up.reactor=3;`);
 return run;
}

test('the dealer predicts the actual mount discharges over 20 seconds of held fire',()=>{
 const run=range();
 run(`world=[];spawnClock=100;focusId=null;flight.pos=[0,0,0];flight.direction=V.basis(0);flight.yaw=flight.pitch=flight.roll=0;
 renderer.cam=null;let fired=0;
 const realFire=markMountFired;
 markMountFired=(actor,key,...rest)=>{
  if(actor===flight)fired+=U.guns[p.mounts[key]].damage;
  return realFire(actor,key,...rest)
 };
 const shoot=()=>{
  fired=0;simTime=0;flight.energy=100;flight.gunTimers=[];mouse.fire=true;
  for(let i=0;i<1200;i++)updateFlight(1/60);
  mouse.fire=false;return Math.round(fired);
 };`);
 for(const fit of ["p.weaponStandby={}","p.mounts[1]=null;p.weaponStandby={0:true}","p.up.reactor=0;p.weaponStandby={}","p.mounts=[wind,wind,wind,wind];p.gun=wind"]){
  run(fit);
  const damage=run('forwardGunTrial().damage');
  assert.ok(damage>0);
  assert.equal(run('shoot()'),damage);
 }
});

test('comparison distinguishes range from sustained damage and leaves cash, weapons and switches alone',()=>{
 const run=range();
 run(`const long=forwardGunTrial(),short=forwardGunTrial([wind,wind,wind,wind]);
 p.mounts[1]=null;p.weaponStandby={0:true};const before=JSON.stringify(p);
 const card=forwardGunComparison(wind);`);
 assert.ok(run('long.limited&&!short.limited&&long.range>short.range&&long.damage<short.damage'));
 assert.match(run('card'),/Replace gun 1.*Fill slot 2/);
 assert.ok(run('before===JSON.stringify(p)'));
 run('p.weaponStandby={0:true,2:true,3:true}');
 assert.ok(run('!forwardGunTrial().damage&&!forwardGunTrial().range'));
});
