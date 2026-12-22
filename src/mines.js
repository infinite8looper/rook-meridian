'use strict';
function mineTargets(){return [{kind:'player',pos:flight.pos},...world.filter(e=>!e.dead&&!e.docked&&['enemy','traffic','escort'].includes(e.kind))]}
function mineOwnerSafe(mine,target,time=simTime){
 if(time>=(mine.safeUntil||0))return false;
 if(target===flight||target.kind==='player')return mine.owner==='player';
 if(mine.owner!=='npc'||mine.ownerGone)return false;
 if(mine.ownerId!=null)return target.id===mine.ownerId;
 return mine.damageOwner!=null&&mineOwnerIdentity(target)===mine.damageOwner;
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
function detonateMine(mine,contact=null){
 if(mine.dead)return false;
 mine.dead=true;
 const spec=mine.mineSpec||Hardware.mine[0];
 // The attached charge casts hot fragments along the impact axis.
 if(!mine.contactBody)burst(mine.pos,'#ffb15b',24,65);
 soundAt('explosion',mine.pos,{size:40});
 if(spec.cartridge){
  effect3D('detonation',mine.pos,spec.radius);
  const shot={id:mine.id,who:mine.owner==='player'?'player':'enemy',source:mine.ownerId,damageOwner:mine.damageOwner,
   pos:mine.pos,vel:mine.vel||[0,0,0],mineBlast:true,weaponKind:'explosive',damage:spec.damage};
  const position=contact?e=>{
   const from=e===flight?contact.playerFrom:vesselStepOrigins?.get(e);
   return from?V.mix(from,e.pos,contact.fraction):e.pos;
  }:null;
  distributeAreaBlast(areaBlastEvent(shot,spec,mine.pos),null,position);
  return true;
 }
 const pod=obj(),targets=mineTargets();
 if(pod?.ashbyPod&&!pod.dead)targets.push(pod);
 for(const target of targets){
  if(mineOwnerSafe(mine,target))continue;
  const distance=dist(target.pos,mine.pos);
  if(distance>=spec.radius)continue;
  // A contact charge couples a fixed fraction into the struck hull.
  // Nearby ships still receive only the radial blast at their own position.
  const falloff=mine.contactBody===target?spec.contactFraction:Math.max(.35,1-distance/spec.radius);
  const damage=spec.damage*falloff,shield=(spec.shieldDamage??spec.damage)*falloff;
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
function updateMine(mine,dt,playerFrom=null){
 const active=Math.min(dt,mine.life);mine.life-=dt;
 if(mine.mineSpec?.cartridge){if(active>0)guideRetailMine(mine,mine.mineSpec,active,playerFrom,dt);if(mine.life<=0)mine.dead=true;return}
 if(mine.life<=0){mine.dead=true;return}if(simTime<(mine.armedAt||0)){if(mine.vel){mine.pos=V.add(mine.pos,V.mul(mine.vel,dt));mine.vel=V.mul(mine.vel,Math.exp(-dt*2))}return}
 const spec=mine.mineSpec||Hardware.mine[0],live=mineTargets().filter(e=>!mineOwnerSafe(mine,e)),targets=live.filter(e=>dist(e.pos,mine.pos)<240).sort((a,b)=>dist(a.pos,mine.pos)-dist(b.pos,mine.pos)),prey=targets[0];if(prey&&spec.speed){const delta=V.sub(prey.pos,mine.pos);mine.pos=V.add(mine.pos,V.mul(V.unit(delta),Math.min(V.len(delta),spec.speed*dt)))}if(live.some(e=>dist(e.pos,mine.pos)<spec.radius))detonateMine(mine);
}
