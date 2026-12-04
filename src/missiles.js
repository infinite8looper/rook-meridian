'use strict';
const launcherLockRange=1150;
function secondaryLockRange(spec){
 if(spec.expansion)return launcherLockRange;
 if(spec.kind==='disruptor')return spec.registry==='Hornet'?3000:2500;
 return spec.kind==='torpedo'?1500:1000;
}
function secondaryRefire(spec){return spec.expansion?1.4:['missile','torpedo'].includes(spec.kind)?2:1}
function secondarySpeed(spec){return spec.kind==='disruptor'?(spec.tier>=6?800:700):spec.kind==='torpedo'?165:250}
function disruptPlayerCruise(){flight.cruise=false;flight.charge=0;p.cruiseDisabled=5;notify('Cruise disrupted · drive restart in 5 seconds',3000);sound('alert')}

function canLockMissile(e){return isHostile(e)||customsDriveTarget(e)&&U.secondaries[p.secondary]?.kind==='disruptor'}
function missileReadiness(target){if(!canLockMissile(target)||!sensorVisible(target))return 'NO HOSTILE TARGET';const offset=V.sub(target.pos,flight.pos),range=V.len(offset);if(range>secondaryLockRange(U.secondaries[p.secondary]))return 'OUT OF RANGE';if(V.dot(V.unit(offset),flight.direction[2])<.5)return 'AIM FORWARD';
 const origin=forwardPoint(9),ray=V.unit(V.sub(target.pos,origin)),distance=dist(origin,target.pos);for(const e of world){if(e===target||e.dead||!e.veilPart&&!e.veilFighter&&!['station','planet','rock','kesselFrame','kesselWreck'].includes(e.kind))continue;const hit=e.veilPart||e.veilFighter?weaponRayContact(origin,ray,e,distance)?.distance??null:entityRayHit(origin,ray,e);if(hit!==null&&hit<distance)return 'TARGET OBSCURED'}return 'MISSILE READY'}
function missileTarget(){const selected=target();if(canLockMissile(selected))return selected;return nearest(world.filter(e=>missileReadiness(e)==='MISSILE READY'))}
function guideMissile(b,dt){if(!b.track)return;let prey=b.decoy?getE(b.decoy):b.who==='player'?getE(b.lock):b.victim?getE(b.victim):{pos:flight.pos};if(!prey||prey.dead){b.track=0;return}
 const delta=V.sub(prey.pos,b.pos);if(V.len(delta)<.001)return;const desired=V.unit(delta),axis=V.unit(b.vel),cos=clamp(V.dot(axis,desired),-1,1);if(cos<(b.seekerCos??-.5)){b.track=0;return}
 const angle=Math.acos(cos),step=Math.min(angle,b.track*dt);let direction=desired;if(angle>1e-6&&step<angle){const normal=V.unit(V.sub(desired,V.mul(axis,cos)));direction=V.add(V.mul(axis,Math.cos(step)),V.mul(normal,Math.sin(step)))}b.vel=V.mul(direction,b.speed||V.len(b.vel));
}
