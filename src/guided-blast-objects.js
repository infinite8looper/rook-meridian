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
 if(!e||e.mission)return false;
 return !!(guidedLootShell(e)||e.kind==='mine'&&e.mineSpec?.cartridge||
  e.kind==='decoy'&&e.flareSpec?.cartridge||guidedDefenseBattery(e)||
  e.kind==='wreck'&&e.burialSerial&&e.wreckFuseDamage||
  e.kind==='station'&&e.stationGuns&&chartedAster()||
  !p.mission&&(e.kind==='lane'||e.kind==='rock'||e.hazardType==='minefield'));
}
function guidedDefenseBattery(e){
 return e.structure&&(e.shelfBattery&&!e.rockPlatform||!p.mission&&
  (e.rockPlatform||e.verdantBattery||e.spireBattery||e.frostlinePlatform!=null));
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
  if(!guidedBlastObjectHandled(e))continue;
  // Field asteroids and field mines have empty retail explosion handlers.
  if(e.kind==='rock'||e.hazardType==='minefield')continue;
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
