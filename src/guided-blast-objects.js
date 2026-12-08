'use strict';
// A loot object's hull is its container, irrespective of the number or value
// of the items inside. The two hazardous goods use the yellow shell.
function guidedLootShell(e){
 if(!ordinarySalvage(e)||isFreightCase(e)||e.contraband)return 0;
 if(Object.hasOwn(repairSupplyPrice,e.repairSupply))return 250;
 if(!Object.hasOwn(freightDropWorth,e.good))return 0;
 return e.good==='Toxic Waste'||e.good==='MOX'?25:250;
}
function guidedBlastObjectHandled(e){
 if(e?.outerBattery!=null||e?.cityGun!=null||e?.plasmaBattery)return true;
 if(!e||e.mission)return false;
 return !!(armedDockSolar(e)||e.cargoDepot||guidedLootShell(e)||e.kind==='mine'&&e.mineSpec?.cartridge||
  e.kind==='decoy'&&e.flareSpec?.cartridge||guidedDefenseBattery(e)||
  e.kind==='wreck'&&e.burialSerial&&e.wreckFuseDamage||
  e.kind==='station'&&e.stationGuns&&(chartedAster()||e.lensDocks||e.rift5Docks||e.veil19Miner!=null)||
  !p.mission&&(e.kind==='lane'||e.kind==='rock'||e.hazardType==='minefield'));
}
function guidedDefenseBattery(e){
 return e.structure&&(e.newgatePost||e.shelfBattery&&!e.rockPlatform||!p.mission&&
  (e.rockPlatform||e.verdantBattery||e.spireBattery||e.frostlinePlatform!=null));
}

// Native VMeshRef root extents. These three solar bodies have no collision groups.
const platformBlastExtents={company:[[-.023565,.029100,.174766],20.786751],
 ice:[[-1.975,-1.561,-4.265],34.212],ore:[[-.228,.359,-.606],31.021],
 planetFrag:[[-4.328880,-21.107456,3.053908],33.899578],rock2:[[-1.966780,-1.204821,-1.350401],35.204437]};
function areaPlatformDamage(event,e){
 const {shot,center,radius}=event,[local,rootRadius]=platformBlastExtents[e.rockPlatform||'company'];
 if(dist(center,e.pos)>(e.r||rootRadius)+radius)return;
 const origin=mountToWorld(local,e.pos,V.basis(e.yaw,e.pitch,e.roll),1);
 const hullBand=areaBlastStrength(center,origin,rootRadius,radius);
 const caseHit=areaSolarCaseDamage(event,e);
 if((hullBand&&shot.damage>0)||caseHit)
  resolveProjectileContact({...shot,damage:shot.damage*hullBand,shieldDamage:0},{entity:e,point:center});
}

function areaSolarCaseDamage(event,e){
 const {shot,center,radius}=event;
 const attacker=shot.who==='player'?'player':shot.damageOwner??combatAttackerId(getE(shot.source));
 let caseHit=false;
 for(const [mount,sphere] of guidedFittingSpheres(e,e.pos)){
  const band=areaBlastStrength(center,sphere.center,sphere.radius,radius);
  if(band&&shot.damage>0){
   if(armedDockSolar(e))hitBuiltGateGun(e,mount,shot.damage*band,sphere.center,shot.who==='player',attacker);
   else hitNpcFitting(e,mount,shot.damage*band,sphere.center,shot.who==='player',attacker);
   caseHit=true;
  }
 }
 return caseHit;
}

function areaObjectBand(event,e){
 const {center,radius:reach}=event;
 if(!['lane','station','wreck'].includes(e.kind)&&!guidedDefenseBattery(e))
  return areaBlastStrength(center,e.pos,e.r||0,reach);
 const bound=hasFixedBerth(e)?berthOuterRadius(e):vesselReach(e);
 if(dist(center,e.pos)>bound+reach)return 0;
 let band=0;
 function mesh(body,pos,basis,scale){
  if(band===1)return;
  const sphere=blastPartSphere(body,pos,scale,basis);
  const strength=areaBlastStrength(center,sphere.center,sphere.radius,reach);
  if(strength>band&&guidedSphereTouchesMesh(body,pos,basis,scale,center,reach))band=strength;
 }
 if(e.kind==='wreck')derelictSurface(e,mesh);
 else visitGuidedFuseBody(e,mesh,(pos,r)=>{band=Math.max(band,areaBlastStrength(center,pos,r,reach))});
 return band;
}

function guidedBlastObjects(b,center,primary,contacts){
 areaBlastObjects(areaBlastEvent(b,guidedWarhead(b),center),contacts);
}
function areaBlastObjects(event,contacts){
 const {shot:b,center}=event;
 const pod=b.mineBlast?obj():null;
 let cargoChanged=false;
 for(const e of contacts){
  if(e.dead||e.docked||e===b||b.id!=null&&e.id===b.id)continue;
  if(e===pod&&e.ashbyPod){
   const band=areaBlastStrength(center,e.pos,e.r||0,event.radius);
   if(band)damageAshbyPod(e,b.damage*band,center);
   continue;
  }
  if(armedDockSolar(e)){if(dist(center,e.ringBattery?.origin||e.pos)<=(e.ringBattery?.bound||e.r)+event.radius)areaSolarCaseDamage(event,e);continue}
  if(e.cargoDepot){blastColdStore(event,e);continue}
  if(e.outerBattery!=null||e.cityGun!=null||e.plasmaBattery){
   if(dist(center,e.pos)<=e.r+event.radius){
    areaSolarCaseDamage(event,e);
    if(e.cityGun!=null){
     const bounds=blastPartSphere(sphereGeometry(e),e.pos,e.scale,spherePartBasis(e));
     const band=areaBlastStrength(center,bounds.center,bounds.radius,event.radius);
     if(band)resolveProjectileContact({...b,damage:b.damage*band},{entity:e,point:center});
    }
   }
   continue;
  }
  if(!guidedBlastObjectHandled(e))continue;
  if(e.companyPlatform||e.rockPlatform){areaPlatformDamage(event,e);continue}
  // Field asteroids and field mines have empty retail explosion handlers.
  if(e.kind==='rock'||e.hazardType==='minefield')continue;
  const caseHit=(e.rift5Docks||e.veil19Miner!=null)&&dist(center,e.pos)<(e.veil19Miner!=null?berthBodyRadius(e):e.r)+event.radius&&areaSolarCaseDamage(event,e);
  if(caseHit&&b.who==='player')angerAsterStation(e);
  const band=areaObjectBand(event,e);
  if(!band)continue;
  const hull=event.hull*band,shield=event.shieldDamage*band;
  if(e.kind==='lane'){damageLane(e,shield);continue}
  if(!(hull>0))continue;
  const shell=guidedLootShell(e);
  if(shell||e.kind==='mine'||e.kind==='decoy'){
   // Deployed retail mines and countermeasure cartridges each have two HP.
   if(shell)cargoChanged=true;
   e.blastHitPoints=Math.max(0,(e.blastHitPoints??(shell||e.flareSpec?.shellHitPoints||2))-hull);
   if(e.blastHitPoints>0)continue;
   if(!shell){resolveProjectileContact(b,{entity:e,point:e.pos});continue}
   e.dead=true;
   flight.tractorTargets?.delete(e);delete e.tractor;
   if(e.furnaceVein&&p.furnaceDiamonds)delete p.furnaceDiamonds[e.furnaceVein];
   burst(e.pos,'#bc9776',6,15);
  }else if(e.kind==='station'){
   if(b.who==='player')angerAsterStation(e);
  }else{
   // Only source-fused wrecks and persistent free-flight batteries use these
   // contact adapters. Mission ownership and objective callbacks stay direct.
   resolveProjectileContact({...b,damage:e.shield>0?0:b.damage*band,shieldDamage:shield},{entity:e,point:center});
  }
 }
 if(cargoChanged)save();
}
