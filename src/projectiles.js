'use strict';
// Retail keeps one running damage total per ship, in first-hit order. A saved
// attacker needs the same identity after sector actors receive new runtime IDs.
function combatAttackerId(ship){
 if(!ship)return null;
 if(ship.regionalSlot!=null)return 'regional/'+p.system+'/'+ship.regionalSlot;
 if(ship.damageId==null){p.nextDamageId=(p.nextDamageId||0)+1;ship.damageId=p.nextDamageId}
 return ship.damageId;
}
function recordCombatDamage(ship,attacker,amount){
 if(!(amount>0)||!Number.isFinite(amount))return;
 if(sphereInterceptor(ship))recordSphereWingDamage(ship,amount);
 if(!attacker)return;
 const totals=ship.damageContributors??=[],previous=totals.find(row=>row[0]===attacker);
 if(previous)previous[1]+=amount;
 else totals.push([attacker,amount]);
}
function playerEarnedPhantomLoot(ship){
 let winner=null,highest=0;
 for(const [attacker,amount] of ship.damageContributors||[]){
  if(amount>=highest){highest=amount;winner=attacker}
 }
 return winner==='player'&&highest>0;
}
// Sweep each travel segment and resolve the nearest surface, independent of world insertion order.
function pilotShotContact(from,to,pilotFrom,pilotFraction=1){
 const motion=pilotFrom?V.sub(flight.pos,pilotFrom):[0,0,0];
 // Freeze the ship at its end pose and sweep the relative displacement.
 const start=V.add(from,motion),end=V.add(to,V.mul(motion,1-pilotFraction)),delta=V.sub(end,start),length=V.len(delta);
 if(length<1e-8)return null;
 const axis=V.mul(delta,1/length),envelope=pilotModelRadius()+.8;
 const entry=raySphere(start,axis,flight.pos,p.shield>0?envelope:envelope+4);
 if(entry===null||entry>length)return null;
 if(p.shield>0)return {fraction:entry/length};
 let first=orientedMeshContact(shipMesh(ship().model),flight.pos,flight.direction,pilotHullScale,start,axis,length);
 let mount=null,firstMount=null;
 visitPlayerEquipment(flight,{fitting(label,weapon){mount=weapon},mesh(key,make,pos,scale,basis){
  const hit=orientedMeshContact(make(),pos,basis,scale,start,axis,first?.distance??length);
  if(hit&&(!first||hit.distance<first.distance)){first=hit;firstMount=mount}
 }});
 return first?{fraction:first.distance/length,mount:firstMount}:null;
}
// Where each flying vessel stood when the current flight step began. Set only
// while that step's projectiles advance, so a shot is swept against the ship's
// whole movement in the step and not just its final position.
let vesselStepOrigins=null;
// The first ray to reach a bounded surface records a conservative box for
// subsequent rounds in this simulation step. Include the whole motion,
// even when a round expires partway through the step. Only record bounds
// from the exact test for this surface. Gates and stations have their own.
let volleyBounds=null;
function sweptVolleyRadius(e,radius){
 const start=vesselStepOrigins?.get(e);
 return radius+(start?Math.max(Math.abs(start[0]-e.pos[0]),Math.abs(start[1]-e.pos[1]),Math.abs(start[2]-e.pos[2])):0);
}
function rememberVolleyHull(e,radius=Math.max(vesselReach(e),contactTree(vesselHullMesh(e)).radius*e.scale+4)){
 volleyBounds.set(e,sweptVolleyRadius(e,radius));
}
function projectileImpact(b,from,to,pilotFrom=null,pilotFraction=1,travel=0){
 let nearest=guidedFuseImpact(b,from,to,pilotFrom,pilotFraction,travel);
 const delta=V.sub(to,from),length=V.len(delta),axis=length>=1e-8?V.mul(delta,1/length):null;
 let best=nearest?nearest.fraction*length:length+1e-7;
 for(const e of nearbyFlightScene(from,length+1e-7,true)){
  // The Forge perimeter has hundreds of fixed hazards and slip members.
  // Match the radius in kesselFrameContact, including its three metres
  // of clearance. Keep moving vessels and special gate geometry below.
  if(e.kind==='hazard'||e.kind==='kesselFrame'){
   const reach=e.r+3+best;
   if(Math.abs(e.pos[0]-from[0])>reach||Math.abs(e.pos[1]-from[1])>reach||Math.abs(e.pos[2]-from[2])>reach)continue;
  }else if((e.kind==='rock'||e.kind==='lane')&&!e.builtGate&&!e.choirGate){
   const reach=(e.fieldRock?fieldRockReach*e.scale:Math.max(e.r||0,4*e.scale))+best;
   if(Math.abs(e.pos[0]-from[0])>reach||Math.abs(e.pos[1]-from[1])>reach||Math.abs(e.pos[2]-from[2])>reach)continue;
  }else if(volleyBounds){
   const radius=volleyBounds.get(e);
   if(radius!==undefined){
    const reach=radius+best;
    if(Math.abs(e.pos[0]-from[0])>reach||Math.abs(e.pos[1]-from[1])>reach||Math.abs(e.pos[2]-from[2])>reach)continue;
   }
  }
  if(e.flareSpec){
   const hit=(!e.dead||e.expired)&&retailFlareImpact(b,e,from,to,pilotFraction,travel);
   if(hit&&(!nearest||hit.fraction<nearest.fraction)){nearest=hit;best=hit.fraction*length}
   continue;
  }
  if(!axis||e.dead||e.docked||e.id===b.source||(b.decoy!==e.id&&!e.strikeCore&&!e.veilPart&&!isBorderHardware(e)&&!isFreightCase(e)&&!e.ashbyPod&&e.coldStoreCase==null&&!e.surveySite&&!e.surveyRecorder&&!e.oreAid&&!e.contraband&&!['enemy','traffic','escort','rock','planet','station','wreck','lairHull','kesselFrame','kesselWreck','cruiserDebris','beckfordDebris','gate','lane','hazard','rangeMine','mine','torpedo'].includes(e.kind)))continue;
  const margin=b.who==='player'&&['enemy','traffic'].includes(e.kind)?(prefs.assist?3:1):0;
  if(e.towStep&&travel>0){
   const hit=ashbyTowImpact(e,from,to,travel);
   if(hit&&hit.fraction*length<best){nearest=hit;best=hit.fraction*length}
   continue;
  }
  const origin=vesselStepOrigins?.get(e);
  if(origin){
   // As for the pilot: hold the vessel at its end pose and sweep the relative path.
   const motion=V.sub(e.pos,origin),start=V.add(from,motion),relative=V.sub(V.add(to,V.mul(motion,1-pilotFraction)),start),reach=V.len(relative);
   if(reach<1e-8)continue;
   const course=V.mul(relative,1/reach),hit=weaponRayContact(start,course,e,reach*Math.min(1,best/length),margin),along=hit?hit.distance/reach*length:Infinity;
   if(along<best){best=along;nearest={entity:e,mount:hit.mount,fraction:hit.distance/reach,point:V.mix(from,to,hit.distance/reach)}}
   continue;
  }
  const hit=weaponRayContact(from,axis,e,Math.min(length,best),margin);if(hit&&hit.distance<best){best=hit.distance;nearest={entity:e,mount:hit.mount,fraction:best/length,point:V.mix(from,to,best/length)}}
 }
 if(axis&&b.who==='enemy'){const hit=pilotShotContact(from,to,pilotFrom,pilotFraction);if(hit&&hit.fraction*length<best)nearest={player:true,mount:hit.mount,fraction:hit.fraction,point:V.mix(from,to,hit.fraction)}}
 return nearest;
}
function applyProjectileImpact(b,hit,pilotFrom=null,stepFraction=1){
 b.age=b.ttl;
 if(hit)b.pos=hit.point.slice();
 if(hit?.entity?.collectorWing&&b.who==='player'&&!hit.proximity)collectorPlayerHit(hit.entity);
 if(hit&&b.who==='enemy'&&p.mission?.assault?.rally?.wings)reportDepotScoutHit(b,hit.player?flight:hit.entity);
 const spec=guidedWarhead(b);
 if(spec?.blast&&hit?.entity?.kind==='decoy'){
  if(!hit.entity.flareSpec||!hit.proximity)resolveProjectileContact(b,hit);
  return;
 }
 if(b.missileKind==='emp'){effect3D('emp',b.pos,spec?.blast||27);soundAt('laser',b.pos,{kind:'pulse'})}
 else if(b.missileModel||b.track){const size=spec?.blast||(b.missileKind==='torpedo'?55:19);effect3D('detonation',b.pos,size);soundAt('explosion',b.pos,{size})}
 if(spec?.blast)detonateGuidedRound(b,hit,pilotFrom,stepFraction);
 else if(hit)resolveProjectileContact(b,hit);
}
// Scale only incoming fire at impact. A round can also hit a wingmate,
// and pilotDamageGain() is shared by collisions and environmental hazards.
function pilotIncomingFireScale(shot){
 if(shot.who!=='enemy'||shot.mineBlast)return 1;
 // With pilotDamageGain this lands 22.5% / 30.42% / 135% on Cadet / Pilot / Ace.
 return prefs.difficulty==='Cadet'?.5:prefs.difficulty==='Pilot'?.39:1;
}
// A cruiser and its escorts can land forty hits during one turn. Give
// the pilot time to return fire without changing the first hit or the
// damage from scattered shots. Track actual lost protection, so a miss,
// a shot stopped by cover or a hit on a fitting spends no hull allowance.
function recentPilotFireLoss(){
 const recent=flight.incomingFire;
 if(!recent||simTime<recent.time)return 0;
 // Overlapping attack runs leave a little more time to turn away.
 // Even a saturated run clears completely after six quiet seconds.
 return Math.max(0,recent.loss-(simTime-recent.time)*.08);
}
function resolveProjectileContact(b,hit){
 if(hit.player){
  // Include crossfire, rounds already in flight and their blast damage.
  // Mines and the pilot's own warheads remain physical hazards.
  if(b.who==='enemy'&&!b.mineBlast&&p.system==='Dublin'&&wagerTrafficTruce(getE(b.source)))return;
  if(b.disrupt)disruptPlayerCruise();
  const gun=b.gunSpec||U.guns[b.weaponIndex],hullDamage=gun?.munitionHull>0?pilotHullUnits(gun.munitionHull*b.damage/gun.damage):b.damage;
  const assist=b.who==='enemy'&&!b.mineBlast&&prefs.difficulty!=='Ace';
  const prior=assist?recentPilotFireLoss():0;
  // Keep at least ten percent of each follow-up hit. The pressure
  // fades in simulation time, independent of browser refresh rate.
  const scale=pilotIncomingFireScale(b)*(1-.9*smoothStep(clamp((prior-.20)/.13,0,1)));
  const shield=p.shield,hull=p.hull;
  takeHit(hullDamage*scale,b.weaponKind,(b.shieldDamage??b.damage)*scale,hit,b.exposedBlast);
  if(assist&&(p.shield<shield||p.hull<hull)){
   const lost=(shield-p.shield)/Math.max(1,maxShield())+(hull-p.hull)/maxHull();
   // One large strike alone isn't sustained fire. Even the largest
   // shield pulse leaves the next impact at its normal strength.
   flight.incomingFire={time:simTime,loss:Math.min(.45,prior+Math.min(.20,lost))};
  }
  return;
 }const e=hit.entity,player=b.who==='player';
 const attacker=player?'player':b.damageOwner??combatAttackerId(getE(b.source));
 if(e.coldStoreCase!=null){hitColdStoreCase(e,Math.fround(b.damage/.15));return}
 if(armedDockSolar(e)){hitBuiltGateGun(e,hit.mount,b.damage,hit.point,player,attacker);return}
 if(e.cargoDepot){if(hit.mount?.coldStorePod)hitColdStore(e,Math.fround(b.damage/.15),player,hit.point,hit.mount.slot);return}
 if(b.guidedCollateral){resolveVesselProjectile(b,hit,player,attacker);return}
 if(isWalkerRig(e)){burst(hit.point,'#f4bf85',5,18);if(player)angerWalkerRig(e);return}
 if(e.burialSerial&&e.kind==='wreck'&&(player||e.wreckFuseDamage)){damageDawnStores(e,hit.point,b.damage,hit.mount);return}
 if(e.driftBreach&&getE(b.source)?.driftGallery)markDriftBreach(e,hit.point);
 if(e.lanternMine)lanternGalleryHit(e,b);
 if(e.beckford&&collectorImpact(e,b,hit.point))return;
 if(strikeImpact(e,b.damage,b))return;
 if(isBorderHardware(e)||e.borderSample){damageBorderHardware(e,b.damage,player);return}
 if(e.ashbyPod){damageAshbyPod(e,b.damage,hit.point);return}
 if(e.arrestPod){damageArrestPod(e,b.damage);return}
 if(e.disposalCase!==undefined){damageDisposalCase(e,b.damage,player);return}
 if(e.warrantDrum){damageWarrantDrum(e,b.damage);return}
 if(e.courierPacket){damageCourierPacket(e,b.damage);return}
 if(e.recoveryCase!==undefined){damageRecoveryCase(e,b.damage);return}
 if(player&&(e.surveySite||e.surveyRecorder)){damageSurveyHardware(e,b.damage);return}
 if(e.depot){
  if(b.depotTorpedo||!player&&p.mission?.assault?.rally?.gunsClear)strikeDepot(e,b);
  else if(player){warnDepotGunner();effect3D('shield',hit.point,12)}
  return;
 }
 if(e.depotSlot>=5&&finishDepotHit(e)){
  hurt(e,1e6,1e6,'explosive',player,false,attacker);return;
 }
 if(e.kind==='decoy'){e.dead=true;delete e.expired;burst(e.pos,'#dcf9ff',8,25);return}
 if(e.torpedoSerial){clearDefenseTorpedo(e);return}
 if(e.bellCharge){detonateBellCharge(e);return}
 if(hitBellStation(e,b.damage,b.shieldDamage,b.weaponKind,player,hit.point))return;
 if(e.kind==='mine'){detonateMine(e);return}
 if(e.contraband){damageContraband(e,b.damage);return}
 if(e.kind==='lane'){damageLane(e,b.damage);return}
 if(e.kind==='hazard'){e.health-=b.damage;if(e.health<=0)explodeHazard(e);return}
 if(e.kind==='station'){if((e.tidalGuns||isGasRefinery(e)||e.rift5Docks)&&hit.mount)hitNpcFitting(e,hit.mount,b.damage,hit.point,player,attacker);hitWatchPort(e,b.damage,getE(b.source),b.missileModel,hit.point);defenseImpact(e,b.damage,!!b.missileModel)}
 if(player&&e.stationGuns)angerAsterStation(e);
 if(witnessMissileImpact(e,b))return;
 if(['enemy','traffic','escort'].includes(e.kind)){resolveVesselProjectile(b,hit,player,attacker);return}
 if((e.texasDrifter||e.ironCarbon==='chip'||e.plasmaRock==='chip'||e.gikkaRock&&e.gikkaType===1)&&!player){e.dead=true;burst(hit.point,'#bf9877',5,21);return}
 if(e.kind==='rock'&&player){
  e.hp=(e.hp??26)-b.damage;burst(hit.point,'#bf9877',5,21);
  if(e.hp<=0)fractureRock(e,(U.goods.find(v=>v.name===e.good)||U.goods[0]).name);
  return;
 }
 burst(hit.point,b.col||'#9edcff',3,10);
}
function resolveVesselProjectile(b,hit,player,attacker){
 const e=hit.entity;
 if(e.kind==='escort'){
  foundryProjectileHit(e,b.damage);
  damageEscort(e,b.damage,b.shieldDamage??b.damage,b.weaponKind,player,hit.mount,hit.point,b);
  return;
 }
 if(e.colonyWatch!=null&&applyKesselHit(e,b))return;
 if(e.recoveryCapital&&!b.guidedCollateral)carrierHullStrike(e,b,hit.point);
 if(player&&!b.guidedCollateral&&e.watchRole==='survey'&&hitSurveyDrive(e,b.damage,V.unit(b.vel),b.disrupt,player))return;
 if(b.disrupt)disruptNpcCruise(e);
 const hull=hitNpcFitting(e,hit.mount,b.damage,hit.point,player,attacker);
 hurt(e,hull,b.shieldDamage,b.weaponKind,player,b.patrolCrossfire,attacker,b.exposedBlast,hit.point);
}
// A direct strike throws fragments away from the contact. Keep the blue
// field ripple for an actual shield hit, even when a shot breaks through.
function vesselImpactLight(e,point,field,metal){
 if(field)fieldContact(e,point,clamp(e.r*.32,3,8));
 if(!metal)return;
 const out=V.unit(V.sub(point,e.pos));
 for(let i=0;i<4;i++){
  const dir=V.unit(V.add(out,[Math.random()-.5,Math.random()-.5,Math.random()-.5]));
  debris.push({pos:point.slice(),vel:V.add(e.vel||[0,0,0],V.mul(dir,11+Math.random()*26)),
   age:0,ttl:.12+Math.random()*.22,col:i?'#ffad57':'#fff0bb',size:.36+Math.random()*.64,streak:true});
 }
}
function updateProjectile(b,dt,pilotFrom=null){
 if(b.age>=b.ttl)return;
 const travel=Math.min(dt,b.ttl-b.age),fraction=dt>0?travel/dt:1,old=b.pos.slice();
 const mean=burnMissileMotor(b,travel);guideMissile(b,travel);b.age+=travel;
 b.pos=b.endpoint&&b.age>=b.ttl?b.endpoint.slice():V.add(old,V.mul(b.vel,travel*mean));
 const hit=projectileImpact(b,old,b.pos,pilotFrom,fraction,travel);
 if(hit||b.age>=b.ttl&&guidedWarhead(b)?.blast)
  applyProjectileImpact(b,hit,pilotFrom,fraction*(hit?.fraction??1));
 if(b.ashbyDisruptor&&b.age>=b.ttl)resolveWardMissile(hit);
}
