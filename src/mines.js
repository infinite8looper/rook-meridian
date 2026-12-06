'use strict';
function mineTargets(){return [{kind:'player',pos:flight.pos},...world.filter(e=>!e.dead&&!e.docked&&['enemy','traffic','escort'].includes(e.kind))]}
function mineOwnerSafe(mine,target){
 return simTime<(mine.safeUntil||0)&&(target.kind==='player'?mine.owner==='player':target.id===mine.ownerId);
}
function mineClearance(pos,target,threshold){
 const delta=V.sub(target.pos,pos),distance=V.len(delta),pilot=target.kind==='player';
 const radius=pilot?pilotModelRadius():target.ashbyPod?contactTree(Landmarks.rescuePod()).radius*target.scale:target.r||0;
 if(distance>threshold+radius||distance<.001)return distance;
 if(target.ashbyPod)return weaponRayContact(pos,V.mul(delta,1/distance),target,distance)?.distance??distance;
 const mesh=shipMesh(pilot?ship().model:target.model??0),basis=pilot?flight.direction:V.basis(target.yaw||0,target.pitch||0,target.roll||0);
 const hit=orientedMeshContact(mesh,target.pos,basis,pilot?pilotHullScale:target.scale||pilotHullScale,pos,V.mul(delta,1/distance),distance);
 return hit?hit.distance:distance;
}
function detonateMine(mine){
 if(mine.dead)return false;
 mine.dead=true;
 const spec=mine.mineSpec||Hardware.mine[0];
 burst(mine.pos,'#ffb15b',24,65);soundAt('explosion',mine.pos,{size:40});
 if(spec.cartridge)effect3D('detonation',mine.pos,spec.radius);
 const pod=obj(),targets=mineTargets();
 if(pod?.ashbyPod&&!pod.dead)targets.push(pod);
 for(const target of targets){
  if(mineOwnerSafe(mine,target))continue;
  const distance=spec.cartridge?mineClearance(mine.pos,target,spec.radius):dist(target.pos,mine.pos);
  if(distance>=spec.radius)continue;
  const falloff=Math.max(.35,1-distance/spec.radius),damage=spec.damage*falloff,shield=(spec.shieldDamage??spec.damage)*falloff;
  if(target.kind==='player')takeHit(damage,'explosive',shield);
  else if(target.ashbyPod)damageAshbyPod(target,damage,target.pos);
  else if(target.kind==='escort')damageEscort(target,damage,shield,'explosive',mine.owner==='player');
  else if(world.includes(target)){
   const attacker=mine.owner==='player'?'player':mine.damageOwner??combatAttackerId(getE(mine.ownerId));
   hurt(target,damage,shield,'explosive',mine.owner!=='npc',false,attacker);
  }
 }
 return true;
}
function guideRetailMine(mine,spec,dt){
 const targets=mineTargets().filter(t=>!mineOwnerSafe(mine,t));
 let prey=null,nearest=spec.seek;
 for(const target of targets){const d=dist(mine.pos,target.pos);if(d<nearest){nearest=d;prey=target}}
 const old=mine.pos,vel=mine.vel||[0,0,0];
 if(prey){
  const desired=V.mul(V.unit(V.sub(prey.pos,old)),spec.speed),change=V.sub(desired,vel);
  mine.vel=V.add(vel,V.mul(V.unit(change),Math.min(V.len(change),spec.accel*dt)));
 }else mine.vel=V.mul(vel,Math.exp(-spec.drag*dt));
 const travel=V.mul(V.add(vel,mine.vel),dt*.5),length2=V.dot(travel,travel);
 mine.pos=V.add(old,travel);
 for(const target of targets){
  const fraction=length2?clamp(V.dot(V.sub(target.pos,old),travel)/length2,0,1):0;
  const near=V.add(old,V.mul(travel,fraction));
  if(mineClearance(near,target,spec.trigger)<=spec.trigger){mine.pos=near;detonateMine(mine);return}
 }
}
function updateMine(mine,dt){
 const active=Math.min(dt,mine.life);mine.life-=dt;
 if(mine.mineSpec?.cartridge){if(active>0)guideRetailMine(mine,mine.mineSpec,active);if(mine.life<=0)mine.dead=true;return}
 if(mine.life<=0){mine.dead=true;return}if(simTime<(mine.armedAt||0)){if(mine.vel){mine.pos=V.add(mine.pos,V.mul(mine.vel,dt));mine.vel=V.mul(mine.vel,Math.exp(-dt*2))}return}
 const spec=mine.mineSpec||Hardware.mine[0],live=mineTargets().filter(e=>!mineOwnerSafe(mine,e)),targets=live.filter(e=>dist(e.pos,mine.pos)<240).sort((a,b)=>dist(a.pos,mine.pos)-dist(b.pos,mine.pos)),prey=targets[0];if(prey&&spec.speed){const delta=V.sub(prey.pos,mine.pos);mine.pos=V.add(mine.pos,V.mul(V.unit(delta),Math.min(V.len(delta),spec.speed*dt)))}if(live.some(e=>dist(e.pos,mine.pos)<spec.radius))detonateMine(mine);
}
