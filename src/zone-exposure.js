'use strict';

// Live collision-group hit points in shiparch.ini, in the same hull registry
// order as the flight models. A custom paint inherits its underlying frame.
const zoneBodyGroups=[276,450,1100,4029,8704,326,934,534,665,1689,734,700,2940,900,1500,3771,1934,
 795,2565,5103,600,3268,9000,1200,1520,8088,11078,376,930,549,2100];
const zoneShieldCases=[0,400,548,750,1026,1405,1923,2632,4215,6752,6752];
const zoneMineCases={mooring:400,heelhook:750,mudpike:1405,gavel:2632,klaxon:6752,scentline:548,wirefin:1026,auger:1923,shears:4215,serration:6752};
function zonePilotEquipment(){
 const guns=weaponMounts(),launcher=p.secondary!=null&&U.secondaries[p.secondary],hull=ship(),shield=hardwareSpec('shield');
 const frame=shipyardFrame(hull),frameHP=frame?.retailHull||hull.hull/.15;
 // A flight shield and its generator case are different objects. A mine or
 // decoy magazine running dry does not remove the fitted dispenser.
 const generator=shield===emptyShield?0:zoneShieldCases[shield.tier||1];
 const thruster=hardwareSpec('thruster'),boost=thrusterCaseHP(thruster);
 const mine=zoneMineCases[hardwareSpec('mine').id]||400;
 const attachments=guns.reduce((hp,m)=>hp+pilotGunStrength(m.index)/pilotHullUnits(1),0);
 const total=frameHP+(zoneBodyGroups[frame.model]||0)+generator+boost+mine+1000+attachments+(launcher?.hitPoints||0);
 return {guns,launcher,total};
}
function zonePilotLoss(rate){
 return rate/zonePilotEquipment().total*ship().hull*pilotDamageGain();
}
// Time since the ship was created is independent of the damage integral;
// only accumulated damage is cleared after a successful report.
function zonePulse(state,rate,dt,total){
 state.time=Math.min(2,(state.time||0)+dt);
 state.damage=(state.damage||0)+rate*dt;
 const ratio=state.damage/total;
 if(state.time<=1||ratio<=.01)return 0;
 state.damage=0;return ratio;
}
function applyPilotZoneDose(dt,rate){
 const state=flight.zoneExposure??={time:0,damage:0};
 if(!rate&&!state.damage){state.time=Math.min(2,(state.time||0)+dt);return}
 const fit=zonePilotEquipment(),ratio=zonePulse(state,rate,dt,fit.total);
 if(!ratio)return;
 const gain=pilotDamageGain();
 hullExposure(ratio>1?p.hull:ship().hull*ratio*gain);
 if(mode!=='flight')return;
 wearPilotThruster(ratio*gain/5);
 wearPilotShield(ratio*gain/5);
 for(const m of fit.guns)damagePilotGun(m,pilotGunStrength(m.index)*ratio*gain/5,null);
 if(fit.launcher)damagePilotLauncher({index:p.secondary},pilotHullUnits(fit.launcher.hitPoints)*ratio*gain/5,null);
}
function applyPatrolZoneDose(e,dt,rate,frame,armor,otherCases){
 const mounts=[...npcWeaponMounts(e),...npcLauncherMounts(e)];
 const total=frame+otherCases+mounts.reduce((hp,m)=>hp+npcFittingStrength(m)/.15,0);
 const ratio=zonePulse(e.zoneExposure??={},rate,dt,total);
 if(!ratio)return;
 // Each issued maximum already includes the armor and difficulty at muster.
 hurt(e,ratio>1?e.health:e.maxHealth*ratio/armor,0,'zone',false);
 if(e.dead)return;
 for(const m of mounts)hitNpcFitting(e,m,npcFittingStrength(m)*ratio,null,false,null,true);
}
function updateSurveyedPatrolExposure(dt,zone){
 for(const e of world){
  if(e.dead||e.docked)continue;
  const corsair=zone.patrolDose==='gikka'&&e.saffronPatrol?.startsWith('bw07/')&&npcHullSpec(e)?.registry==='Legionnaire';
  const interceptor=zone.patrolDose==='frontier'&&e.frontierSlot!=null;
  if(!corsair&&!interceptor)continue;
  const depth=zoneDepth(zone,e.pos);
  const inAtmosphere=depth&&hazardZones.some(z=>z.star&&dist(e.pos,z.star.lethalCenter||z.pos)<=z.star.lethalRadius);
  const rate=inAtmosphere?0:depth*zone.sourceDamage;
  if(!rate&&!e.zoneExposure?.damage){
   const state=e.zoneExposure??={damage:0};state.time=Math.min(2,(state.time||0)+dt);
  }else if(corsair){
   // Collision groups, class-five generator, thruster, mine and decoy cases.
   applyPatrolZoneDose(e,dt,rate,2400,gikkaCorsairFit.armor,zoneBodyGroups[e.model]+zoneShieldCases[5]+1000+400+1000);
  }else{
   // no_fighter_loadout02 has one no_thruster, no groups and no shield.
   applyPatrolZoneDose(e,dt,rate,4000,frontierInterceptorArmor,8000);
  }
 }
}
