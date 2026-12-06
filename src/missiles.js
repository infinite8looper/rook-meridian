'use strict';
const launcherLockRange=1150;
// Ownership order identifies individual copies. The first copy of the selected
// model is mounted. Older pilots and newly salvaged copies have zero wear.
function launcherWear(copy){return p.launcherWear?.[copy]||0}
function spareLauncherCopy(index){
 const fitted=p.secondary===index?p.launcherOwned.indexOf(index):-1;
 return p.launcherOwned.indexOf(index,fitted+1);
}
function removeLauncherCopy(copy){
 p.launcherOwned.splice(copy,1);
 p.launcherWear?.splice(copy,1);
}
function equipLauncherCopy(index){
 if(p.secondary===index){
  const spare=spareLauncherCopy(index),fitted=p.launcherOwned.indexOf(index);
  if(spare>=0&&p.launcherWear){
   [p.launcherWear[fitted],p.launcherWear[spare]]=[launcherWear(spare),launcherWear(fitted)];
  }
  return;
 }
 const ammo=p.ammo??={};
 if(p.secondary!=null)ammo[p.secondary]=p.missiles;
 p.secondary=index;p.missiles=ammo[index]||0;
 delete flight.rackShot;flight.rackNext=0;
}
function damagePilotLauncher(mount,damage,point){
 const index=p.secondary,copy=p.launcherOwned.indexOf(index);
 if(!(damage>0)||index!==mount.index||copy<0)return damage;
 const spec=U.secondaries[index],capacity=pilotHullUnits(spec.hitPoints);
 const wear=launcherWear(copy),remaining=capacity*(1-wear);
 if(damage<remaining){
  (p.launcherWear??=[])[copy]=wear+damage/capacity;
 }else{
  removeLauncherCopy(copy);
  (p.ammo??={})[index]=p.missiles;
  p.secondary=null;p.missiles=0;
  delete flight.rackShot;flight.rackNext=0;
  notify('Launcher destroyed · '+spec.name);
 }
 burst(point,'#ffb879',damage>=remaining?12:4,19);
 return Math.max(0,damage-remaining);
}
function secondaryLockRange(spec){
 if(spec.seekerRange)return spec.seekerRange;
 if(spec.expansion)return launcherLockRange;
 if(spec.kind==='disruptor')return spec.registry==='Hornet'?3000:2500;
 return spec.kind==='torpedo'?1500:1000;
}
function secondaryRefire(spec){return spec.refire??(spec.expansion?1.4:['missile','torpedo'].includes(spec.kind)?2:1)}
// Top speed relative to the launching ship, once the motor has burned out.
function secondarySpeed(spec){
 if(spec.muzzle!==undefined)return Math.round(spec.muzzle+spec.motorAccel*spec.motorBurn);
 return spec.kind==='disruptor'?(spec.tier>=6?800:700):spec.kind==='torpedo'?165:250;
}
function secondarySeekerCos(spec){
 const angle=spec.seekerFov??(spec.kind==='torpedo'?60:['missile','emp'].includes(spec.kind)?85:120);
 return Math.cos(angle*Math.PI/180);
}
// A surveyed round leaves the rail with its carrier's velocity plus the muzzle speed.
// Its motor then pushes it along its heading for the burn time.
function missileFlight(spec,heading,carrier){
 if(spec.muzzle===undefined){
  const speed=secondarySpeed(spec);
  return {vel:V.mul(heading,speed),speed,ttl:Math.max(6.5,secondaryLockRange(spec)/speed+.25),seekerCos:secondarySeekerCos(spec)};
 }
 const vel=V.add(carrier||[0,0,0],V.mul(heading,spec.muzzle));
 return {vel,speed:V.len(vel),ttl:spec.lifetime,motor:spec.motorAccel,burn:spec.motorBurn,radius:spec.fuse,seekerCos:secondarySeekerCos(spec)};
}
// Returns the factor that turns the new speed into the mean speed of this step.
function burnMissileMotor(b,dt){
 const time=Math.min(dt,(b.burn||0)-b.age);
 if(!b.motor||time<=0)return 1;
 const before=b.speed||V.len(b.vel),after=before+b.motor*time;
 b.vel=V.mul(V.len(b.vel)>1e-6?V.unit(b.vel):[0,0,1],after);b.speed=after;
 return (before*time+after*(dt-time)+.5*b.motor*time*time)/(after*dt);
}
function disruptPlayerCruise(){flight.cruise=false;flight.charge=0;p.cruiseDisabled=5;notify('Cruise disrupted · drive restart in 5 seconds',3000);sound('alert')}

function canLockMissile(e){return isHostile(e)||customsDriveTarget(e)&&U.secondaries[p.secondary]?.kind==='disruptor'}
function missileReadiness(target){if(!U.secondaries[p.secondary])return 'NO LAUNCHER FITTED';if(!canLockMissile(target)||!sensorVisible(target))return 'NO HOSTILE TARGET';const offset=V.sub(target.pos,flight.pos),range=V.len(offset);if(range>secondaryLockRange(U.secondaries[p.secondary]))return 'OUT OF RANGE';if(V.dot(V.unit(offset),flight.direction[2])<Math.max(.5,secondarySeekerCos(U.secondaries[p.secondary])))return 'AIM FORWARD';
 const origin=forwardPoint(9),ray=V.unit(V.sub(target.pos,origin)),distance=dist(origin,target.pos);for(const e of world){if(e===target||e.dead||!e.veilPart&&!e.veilFighter&&!['station','planet','rock','kesselFrame','kesselWreck'].includes(e.kind))continue;const hit=e.veilPart||e.veilFighter?weaponRayContact(origin,ray,e,distance)?.distance??null:entityRayHit(origin,ray,e);if(hit!==null&&hit<distance)return 'TARGET OBSCURED'}return 'MISSILE READY'}
function missileTarget(){const selected=target();if(canLockMissile(selected))return selected;return nearest(world.filter(e=>missileReadiness(e)==='MISSILE READY'))}
function guideMissile(b,dt){if(!b.track)return;let prey=b.decoy?getE(b.decoy):b.who==='player'?getE(b.lock):b.victim?getE(b.victim):{pos:flight.pos};if(!prey||prey.dead){b.track=0;return}
 const delta=V.sub(prey.pos,b.pos);if(V.len(delta)<.001)return;const desired=V.unit(delta),axis=V.unit(b.vel),cos=clamp(V.dot(axis,desired),-1,1);if(cos<(b.seekerCos??-.5)){b.track=0;return}
 const angle=Math.acos(cos),step=Math.min(angle,b.track*dt);let direction=desired;if(angle>1e-6&&step<angle){const normal=V.unit(V.sub(desired,V.mul(axis,cos)));direction=V.add(V.mul(axis,Math.cos(step)),V.mul(normal,Math.sin(step)))}b.vel=V.mul(direction,b.speed||V.len(b.vel));
}

// The original ship damage passes compare squared distances after subtracting
// the receiving part's squared radius. Equality belongs to the weaker band.
function guidedBlastStrength(center,position,targetRadius,index){
 const radius=U.secondaries[index]?.blast;
 if(!(radius>0))return 0;
 const r2=Math.fround(radius*radius),delta=V.sub(center,position);
 const d2=Math.max(0,V.dot(delta,delta)-targetRadius*targetRadius);
 if(d2<Math.fround(r2*Math.fround(1/9)))return 1;
 if(d2<Math.fround(r2*Math.fround(4/9)))return 2/3;
 return d2<r2?1/3:0;
}
function guidedBlastHullRadius(ship){
 if(ship===flight)return pilotModelRadius();
 if(plainVesselHull(ship)&&ship.scale>0)return contactTree(vesselHullMesh(ship)).radius*ship.scale;
 return ship.r||0;
}
function guidedBlastVessel(e){
 return ['traffic','enemy','escort'].includes(e?.kind)&&isFlightVessel(e);
}
function guidedBlastShip(b,e,center,position,primary){
 const pilot=e===flight,spec=U.secondaries[b.missileIndex];
 const shield=pilot?p.shield:e.shield;
 const radius=shield>0?(pilot?pilotModelRadius()+.8:e.r||0):guidedBlastHullRadius(e);
 const band=guidedBlastStrength(center,position,radius,b.missileIndex);
 // An exposed gun can be inside the blast when the hull centre is outside.
 // Use a coarse bound here; the fitting pass measures each mounted part.
 if(!band&&(shield>0||dist(center,position)>radius+spec.blast+(pilot?4:vesselReach(e))||
     !guidedBlastTouchesFittings(b,e,center,position)))return;
 const factor=b.damage/spec.damage;
 const hull=shield>0?0:band*(pilot?pilotHullUnits(spec.munitionHull*factor):b.damage);
 const shieldDamage=(b.shieldDamage??spec.shieldDamage*factor)*band;
 const impact={...b,guidedExplosion:true,guidedCollateral:!primary,damage:hull,shieldDamage,disrupt:b.disrupt&&band>0,
  exposedBlast:shield>0?null:()=>guidedBlastFittings(b,e,center,position)};
 const hit=primary?{...primary,mount:null}:{entity:e,player:pilot,point:center};
 resolveProjectileContact(impact,hit);
}
function detonateGuidedRound(b,hit,pilotFrom,stepFraction){
 const center=b.pos,primary=hit?.player?flight:hit?.entity;
 // Nothing from a destroyed ship can be struck by the blast which created it.
 const contacts=world.slice();
 const position=e=>{
  const before=e===flight?pilotFrom:vesselStepOrigins?.get(e);
  return before?V.mix(before,e.pos,stepFraction):e.pos;
 };
 const shipHit=primary===flight||guidedBlastVessel(primary);
 if(shipHit)guidedBlastShip(b,primary,center,position(primary),hit);
 else if(primary&&!guidedBlastObjectHandled(primary)){
  // A nearby mission prop can trigger a round. Preserve scripted direct-hit
  // cues only if the round was actually heading into the prop's surface.
  const origin=V.add(center,V.sub(primary.pos,position(primary)));
  const assignedDepot=b.depotTorpedo&&primary.depot&&b.victim===primary.id;
  if(!hit.proximity||assignedDepot||weaponRayContact(origin,V.unit(b.vel),primary,U.secondaries[b.missileIndex].fuse+.001))
   resolveProjectileContact(b,hit);
 }
 for(const e of contacts){
  if(e===primary||e.dead||e.docked||!guidedBlastVessel(e))continue;
  guidedBlastShip(b,e,center,position(e),null);
 }
 if(primary!==flight&&mode==='flight')guidedBlastShip(b,flight,center,position(flight),null);
 guidedBlastObjects(b,center,primary,contacts);
}
