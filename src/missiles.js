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
 if(point)burst(point,'#ffb879',damage>=remaining?12:4,19);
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
function incomingMissileWarning(){
 return p.cm>0?'Incoming missile. Deploy countermeasures.':'Incoming missile.';
}
function homingMissile(){return nearest(bolts.filter(b=>countermeasureThreat(b)&&!b.victim))}
// The alarm sounds at every launch. While somebody else is on the radio the
// computer speaks over them and leaves their caption on the glass.
function callIncomingMissile(){
 const warning=incomingMissileWarning(),computer='Ship computer';
 sound('alert');
 if(radio?.time>0&&radio.speaker!==computer){AudioDeck.warn?.(warning,computer);return}
 if(radio?.time>0&&radio.line===warning)return;
 say(warning,computer);
 if(radio.line===warning)radio.missileCall=true;
}
// The written warning lasts as long as the missile does. A voice already
// speaking may finish its sentence.
function updateMissileCall(){
 if(!flight)return;
 const homing=!!homingMissile();
 if(flight.missileHoming&&!homing)flight.missileClearAt=simTime;
 flight.missileHoming=homing;
 if(radio?.missileCall&&!homing)radio.time=0;
}
// Target acquisition keeps running while the physical rack reloads.
function missilePanelStatus(contact){
 if(!U.secondaries[p.secondary])return 'NO LAUNCHER FITTED';
 if(!p.missiles)return 'MISSILE RACK EMPTY';
 if(transit||warp)return 'TRANSIT INTERLOCK';
 if(flight.cruise||flight.charge>0)return 'CRUISE INTERLOCK';
 if(flight.missileCD>0)return 'RELOADING '+(Math.ceil(flight.missileCD*10)/10).toFixed(1)+' S';
 return missileReadiness(contact);
}
function missileTarget(){const selected=target();if(canLockMissile(selected))return selected;return nearest(world.filter(e=>missileReadiness(e)==='MISSILE READY'))}
function guideMissile(b,dt){if(!b.track)return;let prey=b.decoy?getE(b.decoy):b.who==='player'?getE(b.lock):b.victim?getE(b.victim):{pos:flight.pos};if(!prey||prey.dead){b.track=0;return}
 const delta=V.sub(prey.pos,b.pos);if(V.len(delta)<.001)return;const desired=V.unit(delta),axis=V.unit(b.vel),cos=clamp(V.dot(axis,desired),-1,1);if(cos<(b.seekerCos??-.5)){b.track=0;return}
 const angle=Math.acos(cos),step=Math.min(angle,b.track*dt);let direction=desired;if(angle>1e-6&&step<angle){const normal=V.unit(V.sub(desired,V.mul(axis,cos)));direction=V.add(V.mul(axis,Math.cos(step)),V.mul(normal,Math.sin(step)))}b.vel=V.mul(direction,b.speed||V.len(b.vel));
}

function guidedWarhead(b){
 return b.warhead??U.secondaries[b.missileIndex];
}
function guidedBlastStrength(center,position,targetRadius,index){
 return areaBlastStrength(center,position,targetRadius,U.secondaries[index]?.blast);
}
function guidedBlastShip(b,e,center,position,hit){
 areaBlastShip(areaBlastEvent(b,guidedWarhead(b),center),e,position,hit);
}
function detonateGuidedRound(b,hit,pilotFrom,stepFraction){
 const event=areaBlastEvent(b,guidedWarhead(b),b.pos);
 distributeAreaBlast(event,hit,e=>{
  const before=e===flight?pilotFrom:vesselStepOrigins?.get(e);
  return before?V.mix(before,e.pos,stepFraction):e.pos;
 });
}
