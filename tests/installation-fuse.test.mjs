import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function range(){
 const {run}=game();
 run(`p.port=null;mode='flight';flight.pos=[0,0,400];flight.direction=V.basis(0);
 const bearing=V.unit([.7,0,.7]),start=V.mul(bearing,-150);
 const offer=opts=>{
  world=[];bolts=[];
  return add('enemy','Generator',[0,0,0],{structure:true,scale:1,yaw:0,pitch:0,roll:0,shield:0,health:7500,...opts});
 };
 const makeRound=index=>{
  const spec=U.secondaries[index];
  return {who:'player',missileIndex:index,missileModel:true,age:1,ttl:12,vel:bearing,damage:spec.damage,shieldDamage:spec.shieldDamage};
 };`);
 return run;
}

test('a guided round that trips on a projecting generator rib delivers its full charge exactly once',()=>{
 const run=range();
 run(`const generator=offer({lairFeed:true,plasmaFeed:true,r:67});
 const round=makeRound(8),contact=projectileImpact(round,start,generator.pos);
 const reach=guidedWarhead(round).fuse;
 const direct=weaponRayContact(contact.point,bearing,generator,reach+.001);
 const damage=generator.health;
 applyProjectileImpact(round,contact);`);
 assert.ok(run('contact.proximity&&contact.entity===generator&&!direct'));
 assert.equal(run('generator.health'),run('damage-round.damage'));
});

test('the fitted contact also counts on earlier generators, the collector dish and array batteries',()=>{
 const run=range();
 const result=run(`(()=>{
  const delivered=[];
  const resolve=resolveProjectileContact;
  resolveProjectileContact=(shot,hit)=>delivered.push(hit.entity);
  for(const part of [{lairFeed:true,r:31},{cedarGenerator:true,r:42},{arrayInstallation:true,rescueDish:true,r:62,scale:44},
   {arrayInstallation:true,yardBattery:true,r:22,scale:11}]){
   const e=offer(part);
   for(const index of [0,2,8,10,15]){
    const round=makeRound(index),contact=projectileImpact(round,start,e.pos);
    if(!contact?.proximity||contact.entity!==e)return false;
    applyProjectileImpact(round,contact);
    if(delivered.length!==1||delivered.pop()!==e)return false;
   }
  }
  resolveProjectileContact=resolve;
  return true;
 })()`);
 assert.ok(result);
});

test('a detonation just outside the real fuse radius does not count against a fluted generator or a bare hull',()=>{
 const run=range();
 run(`const e=offer({plasmaFeed:true,lairFeed:true,r:67});
 const round=makeRound(8),contact=projectileImpact(round,start,e.pos);
 const short=V.sub(contact.point,V.mul(bearing,.25));
 const miss=projectileImpact(round,start,short);
 const before=e.health;
 applyProjectileImpact(round,{...contact,point:short});`);
 assert.ok(run('!miss&&!installationFuseContact(e,short,guidedWarhead(round).fuse+.001)&&before===e.health'));
 run(`world=[];const wing=makeEnemy([0,0,0],false,0,{model:0});wing.shield=0;wing.yaw=wing.pitch=wing.roll=0;
 const line=makeRound(0),touch=projectileImpact(line,start,wing.pos);
 const end=V.sub(touch.point,V.mul(bearing,.25));`);
 assert.ok(run('touch.proximity&&touch.entity===wing&&!projectileImpact(line,start,end)'));
});
