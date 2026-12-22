'use strict';

function pilotDamageGain(){
 return prefs.difficulty==='Cadet'?.45:prefs.difficulty==='Ace'?1.35:.78;
}

// The articulated case can have a shoe, a yoke and a barrel. Bound the
// assembled equipment once. A loaded cartridge has no separate case health.
const blastMeshBounds=new WeakMap();
function blastPartSphere(mesh,pos,scale,basis){
 let local=blastMeshBounds.get(mesh);
 if(!local){
  const {lo,hi}=contactTree(mesh),center=V.mix(lo,hi,.5);
  let radius=0;
  for(let i=0;i<mesh.p.length;i+=3){
   radius=Math.max(radius,Math.hypot(mesh.p[i]-center[0],mesh.p[i+1]-center[1],mesh.p[i+2]-center[2]));
  }
  local={center,radius};blastMeshBounds.set(mesh,local);
 }
 return {center:mountToWorld(local.center,pos,basis,scale),radius:local.radius*scale};
}

function guidedFittingSpheres(e,position){
 const pilot=e===flight,craft={...e,pos:position,scale:e.scale||pilotHullScale},cases=new Map();
 let mount;
 const visitor={
  fitting(label,weapon){mount=pilot?weapon:label},
  mesh(key,make,pos,scale,basis){
   if(!mount||key.startsWith('rack-round-')||key==='kiln-starkiller-round')return;
   const part=blastPartSphere(make(),pos,scale,basis),prev=cases.get(mount);
   if(!prev){cases.set(mount,part);return}
   const gap=dist(prev.center,part.center);
   if(gap+part.radius<=prev.radius)return;
   if(gap+prev.radius<=part.radius){cases.set(mount,part);return}
   const radius=(prev.radius+gap+part.radius)/2;
   cases.set(mount,{center:V.mix(prev.center,part.center,(radius-prev.radius)/gap),radius});
  }
 };
 if(e.outerBattery!=null||e.cityGun!=null||e.plasmaBattery){
  for(let i=0;i<defenseGunCount(e);i++){
   if(e.fittingHealth?.['t'+i]===0)continue;
   const pose=defenseBatteryPose(craft,i);
   mount=sphereEmitterMount(e,i);
   if(e.plasmaBattery){
    visitor.mesh('seat',pose.socketMesh||Landmarks.choirGunSocket,pose.anchor,pose.seatSize,pose.b);
    if(e.shellPlatformIndex>=6)visitor.mesh('carriage',Landmarks.plasmaTwinCarriage,pose.pivot,1,pose.aim);
   }
   visitor.mesh('emitter',pose.emitterMesh||Landmarks.choirGunEmitter,pose.breech,pose.size,pose.aim);
  }
  return cases;
 }
 if(armedDockSolar(e))visitBuiltGateGuns(craft,visitor);
 else if(isGasRefinery(e)||e.rift5Docks)visitRift5StationGuns(craft,visitor,V.basis(e.yaw,e.pitch,e.roll));
 else if(e.companyPlatform)visitCompanyPlatform(craft,visitor);
 else if(e.rockPlatform)visitRockEmplacement(craft,visitor,V.basis(e.yaw,e.pitch,e.roll),worldClock);
 else if(pilot)visitPlayerEquipment(craft,visitor);
 else visitNpcEquipment(craft,visitor);
 return cases;
}

function guidedBlastTouchesFittings(b,e,center,position){
 return guidedBlastFittings(b,e,center,position,false);
}

function guidedCaseIsLive(e,mount){
 if(e!==flight)return (e.fittingHealth?.[mount.key]??1)>0;
 if(mount.key!=='launcher')return gunSocketWear(mount)<gunConditionScale(mount.index);
 const copy=p.launcherOwned.indexOf(mount.index);
 return copy>=0&&launcherWear(copy)<1;
}

function guidedBlastFittings(b,e,center,position,apply=true){
 return areaBlastFittings(areaBlastEvent(b,guidedWarhead(b),center),e,position,apply);
}
function areaBlastFittings(event,e,position,apply=true){
 const {shot:b,center,radius}=event,pilot=e===flight,hull=pilot?ship():npcWeaponHull(e);
 if(!radius||!hull&&!cedarGunLayout(e)||(pilot?p.shield:e.shield)>0||!pilot&&!guidedBlastVessel(e))return false;
 // Exposed cases and EMP draw from the original blast, outside takeHit.
 const gain=pilot?pilotDamageGain()*pilotIncomingFireScale(b):1,player=b.who==='player';
 const damageOwner=()=>player?'player':b.damageOwner??combatAttackerId(getE(b.source));
 // The retail player's attached equipment has five times its nominal hit points.
 const caseDamage=pilot?pilotHullUnits(event.hull)*gain/5:b.damage;
 let damaged=false;
 if(caseDamage>0&&(pilot||cedarGunLayout(e)||!e.prisonTransport&&!e.kesselHull&&!twinBatteryShip(e)&&npcHullSpec(e))){
  for(const [mount,shape] of guidedFittingSpheres(e,position)){
   const amount=caseDamage*areaBlastStrength(center,shape.center,shape.radius,radius);
   if(!(amount>0)||!guidedCaseIsLive(e,mount))continue;
   if(!apply)return true;
   if(!pilot)hitNpcFitting(e,mount,amount,shape.center,player,damageOwner());
   else if(mount.key==='launcher')damagePilotLauncher(mount,amount,shape.center);
   else damagePilotGun(mount,amount,shape.center);
   damaged=true;
  }
 }
 if(!(event.energy>0)||cedarGunLayout(e))return damaged;
 const strength=areaBlastStrength(center,position,guidedBlastHullRadius(e),radius);
 const capacity=ShieldMarkets.reactor(hull),before=pilot?flight.energy:e.weaponBank?.energy??100;
 const available=before*capacity/100,drain=Math.min(available,event.energy*gain*strength);
 if(!(drain>0))return damaged;
 if(!apply)return true;
 const energy=drain===available?0:before-drain*100/capacity;
 if(pilot)flight.energy=energy;
 else{
  npcWeaponBank(e).energy=energy;
  recordCombatDamage(e,damageOwner(),drain*.15);
 }
 return true;
}
