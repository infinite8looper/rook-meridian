'use strict';

// Preserve the physical warhead yield alongside the damage units used by
// existing ship and shield adapters. A salvo can carry a scaled charge.
function areaBlastEvent(shot,warhead,center){
 const scale=shot.damage/warhead.damage;
 return {shot,center,warhead,radius:warhead.blast??warhead.radius,hull:warhead.munitionHull*scale,
  energy:(warhead.warheadEnergy||0)*scale,shieldDamage:shot.shieldDamage??warhead.shieldDamage*scale};
}
// The original ship damage passes compare squared distances after subtracting
// the receiving part's squared radius. Equality belongs to the weaker band.
function areaBlastStrength(center,position,targetRadius,radius){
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
function areaBlastShip(event,e,position,primary){
 const {shot,center,radius:reach}=event,pilot=e===flight;
 const shield=pilot?p.shield:e.shield;
 const radius=shield>0?(pilot?pilotModelRadius()+.8:e.r||0):guidedBlastHullRadius(e);
 const band=areaBlastStrength(center,position,radius,reach);
 // An exposed gun can be inside the blast when the hull centre is outside.
 // Use a coarse bound here; the fitting pass measures each mounted part.
 if(!band&&(shield>0||dist(center,position)>radius+reach+(pilot?4:vesselReach(e))||
     !areaBlastFittings(event,e,position,false)))return;
 const hull=shield>0?0:band*(pilot?pilotHullUnits(event.hull):shot.damage);
 const shieldDamage=event.shieldDamage*band;
 const impact={...shot,guidedExplosion:true,guidedCollateral:!primary,damage:hull,shieldDamage,disrupt:shot.disrupt&&band>0,
  exposedBlast:shield>0?null:()=>areaBlastFittings(event,e,position)};
 const hit=primary?{...primary,mount:null}:{entity:e,player:pilot,point:center};
 resolveProjectileContact(impact,hit);
}

// A mine killed by an explosion has its own warhead, owner and contact set.
// Capture that set when it dies and finish the current pass before the next.
let areaBlastBatch=null;
function distributeAreaBlast(event,hit=null,position=null){
 // Secondary explosions happen at the same instant in the flight step.
 const entry={event,hit,position:position??areaBlastBatch?.position??(e=>e.pos),contacts:world.slice()};
 if(areaBlastBatch){areaBlastBatch.events.push(entry);return}
 areaBlastBatch={events:[entry]};
 try{
  for(const next of areaBlastBatch.events){
   areaBlastBatch.position=next.position;
   applyAreaBlast(next);
  }
 }finally{areaBlastBatch=null}
}
function installationFuseContact(e,center,radius){
 // A projecting rib or an angled plate can trip the spherical fuse
 // before the centreline reaches the casing. Recheck the same meshes
 // at the detonation pose, never the installation's bounding sphere.
 let contact=false;
 visitGuidedFuseBody(e,(body,pos,axes,scale)=>{
  if(!contact)contact=guidedSphereTouchesMesh(body,pos,axes,scale,center,radius);
 },()=>{});
 return contact;
}
function applyAreaBlast({event,hit,position,contacts}){
 const {shot,center}=event,primary=hit?.player?flight:hit?.entity;
 if(primary===flight||guidedBlastVessel(primary))areaBlastShip(event,primary,position(primary),hit);
 else if(primary&&!guidedBlastObjectHandled(primary)){
  // Retain the centreline rule for contacts without fitted structure geometry.
  const origin=V.add(center,V.sub(primary.pos,position(primary)));
  const assignedDepot=shot.depotTorpedo&&primary.depot&&shot.victim===primary.id;
  const radius=event.warhead.fuse+.001;
  if(!hit.proximity||assignedDepot||weaponRayContact(origin,V.unit(shot.vel),primary,radius)||
    primary.structure&&installationFuseContact(primary,origin,radius))
   resolveProjectileContact(shot,hit);
 }
 for(const e of contacts){
  if(e===primary||e.dead||e.docked||!guidedBlastVessel(e))continue;
  areaBlastShip(event,e,position(e),null);
 }
 if(primary!==flight&&mode==='flight')areaBlastShip(event,flight,position(flight),null);
 areaBlastObjects(event,contacts);
}
