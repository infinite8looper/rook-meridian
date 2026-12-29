'use strict';
// An ordinary guided round carries a spherical trigger. Its centre follows the
// projectile, while the other body's translation is swept over the same time.
function guidedSphereFraction(from,to,center,radius){
 const offset=V.sub(from,center);
 if(V.dot(offset,offset)<=radius*radius)return 0;
 const step=V.sub(to,from),length=V.len(step);
 if(length<1e-8)return null;
 const entry=raySphere(from,V.mul(step,1/length),center,radius);
 return entry!==null&&entry<=length?entry/length:null;
}

function guidedSphereTouchesMesh(mesh,pos,basis,scale,center,radius){
 const local=basis.map(axis=>V.dot(V.sub(center,pos),axis)/scale),r=radius/scale;
 let touches=false;
 nearbyMeshFaces(contactTree(mesh),local.map(x=>x-r),local.map(x=>x+r),face=>{
  if(touches)return;
  const [a,b,c]=face,normal=V.cross(V.sub(b,a),V.sub(c,a)),n2=V.dot(normal,normal);
  const height=V.dot(V.sub(local,a),normal);
  if(height*height>r*r*n2)return;
  let inside=n2>1e-16;
  for(let i=0;i<3;i++){
   const u=face[i],edge=V.sub(face[(i+1)%3],u),q=V.sub(local,u);
   const t=clamp(V.dot(q,edge)/(V.dot(edge,edge)||1),0,1),gap=V.sub(q,V.mul(edge,t));
   if(V.dot(gap,gap)<=r*r){touches=true;return}
   if(V.dot(V.cross(edge,q),normal)<0)inside=false;
  }
  touches=inside;
 });
 return touches;
}

// Use the collision surfaces already flown by the hull and its fitted equipment.
// Spherical shield and countermeasure contacts use their own physical radii.
function visitGuidedFuseBody(e,mesh,sphere){
 const basis=V.basis(e.yaw,e.pitch,e.roll);
 if(e===flight){
  if(p.shield>0)sphere(flight.pos,pilotModelRadius()+.8);
  mesh(shipMesh(ship().model),flight.pos,flight.direction,pilotHullScale);
  visitPlayerEquipment(flight,{mesh(key,build,pos,scale,axes){mesh(build(),pos,axes,scale)}});
 }else if(e.cargoDepot)coldStoreSurface(e,mesh);
 else if(hasStrikeGeometry(e))strikeContact(e,mesh);
 else if(hasFixedBerth(e)){
  const berth=berthFrame(e);
  if(berth.planet)sphere(e.pos,berth.body);else berthBodyContact(e,mesh);
  if(hasCopperWorks(e))mesh(Landmarks.copperWorks(),copperWorksOrigin(e,berth),berth.basis,1);
  if(e.planetRing)planetRingParts(e,berth,(key,build,pos,basis,scale)=>mesh(build(),pos,basis,scale));
  else if(berth.mesh)mesh(berth.mesh(),berth.mouth,berth.basis,berth.scale);
  if(hasShutters(e))shutterContact(e,berth,mesh);
 }else if(e.oreAid||e.kind==='gate'||e.kind==='lane')transitPilotContact(e,{mesh});
 else if(e.cruiserFragment)mesh(Models.recoverySection(recoveryFragmentModel(e.cruiserFragment)),e.pos,e.fragmentAxes,e.scale);
 else if(e.collectorFragment)collectorSurface(e,mesh);
 else if(e.kind==='rock')mesh(asteroidMesh(e),e.pos,asteroidBasis(e),e.scale);
 else if(e.kind==='salvage'&&ordinarySalvage(e)&&guidedLootShell(e)>0)sphere(e.pos,e.r);
 else if(e.ashbyPod)mesh(Landmarks.rescuePod(),e.pos,rescuePodBasis(e,simTime),e.scale);
 else if(isFreightCase(e))mesh(freightCaseMesh(e),e.pos,basis,e.scale);
 else if(isBorderHardware(e))mesh(borderHardwareMesh(e),e.pos,basis,e.scale);
 else if(e.surveySite||e.surveyRecorder)surveyHardwareContact(e,mesh);
 else if(e.supplyArm)loadingArmContact(e,mesh);
 else if(e.arrayInstallation)arraySurface(e,mesh);
 else if(e.cedarGenerator)mesh(Landmarks.cedarGenerator(),e.pos,basis,1);
 else if(e.plasmaBattery)choirDefenseSurface(e,mesh);
 else if(e.lairFeed)mesh(lairFeedMesh(e),e.pos,basis,1);
 else if(e.spherePart){if(e.spherePart!=='cityField')visitSphereHardware(e,mesh)}
 else if(e.wickPart!==undefined)wickHullContact(e,mesh);
 else if(fracturedDigCollar(e))digQuarterContact(e,mesh);
 else if(e.kind==='kesselFrame')mesh(kesselFrameMesh(e),e.pos,basis,e.r);
 else if(hullWreck(e))mesh(e.foundryWreck?vesselHullMesh(e):shipMesh(e.model),e.pos,basis,e.scale);
 else if(fixedWatch(e)){
  if(e.shield>0)sphere(e.pos,e.r);
  watchSurface(e,mesh);
 }
 else if(isFlightVessel(e)){
  if(e.shield>0)sphere(e.pos,e.r);
  visitVesselSolids(e,(body,pos,size,axes)=>mesh(body,pos,axes,size));
 }else if(e.special!=='arch'&&!e.coreChamber&&['planet','decoy','mine','hazard','rangeMine','torpedo','station','wreck','enemy','escort','traffic'].includes(e.kind))sphere(e.pos,e.r);
}

function guidedFuseImpact(b,from,to,pilotFrom,pilotFraction,travel){
 const spec=guidedWarhead(b);
 if(!(spec?.fuse>0))return null;
 const radius=spec.fuse;
 // Share just the conservative bounds of this flight step. The trigger
 // can reach beyond a direct shot, and every round has its own radius.
 const bounds=volleyBounds&&(volleyBounds.guided??=new Map());
 const sweep=radius+Math.max(Math.abs(to[0]-from[0]),Math.abs(to[1]-from[1]),Math.abs(to[2]-from[2]));
 let nearest=null;
 function check(e,origin,owner){
  const safe=spec.ownerSafe??-1;
  const age=b.age??0;
  if(owner&&(safe<0||age<safe))return;
  const first=owner&&travel>0?clamp((safe-(age-travel))/travel,0,1):0;
  const motion=origin&&V.sub(e.pos,origin);
  const initial=motion?V.add(from,motion):from;
  const end=motion&&pilotFraction!==1?V.add(to,V.mul(motion,1-pilotFraction)):to;
  const start=first?V.mix(initial,end,first):initial;
  const bound=e===flight?pilotModelRadius()+6:guidedBodyRadius(e);
  if(guidedSphereFraction(start,end,e.pos,bound+radius)===null)return;
  const step=V.sub(end,start),length=V.len(step),reach=radius+length;
  let bodyFraction=null;
  const record=fraction=>{
   if(fraction!==null&&(bodyFraction===null||fraction<bodyFraction))bodyFraction=fraction;
  };
  visitGuidedFuseBody(e,(mesh,pos,axes,size)=>{
   if(bodyFraction===0)return;
   // A capital ship may have dozens of fittings far from this segment.
   const limit=contactTree(mesh).radius*size+reach;
   if(Math.abs(start[0]-pos[0])>limit||Math.abs(start[1]-pos[1])>limit||Math.abs(start[2]-pos[2])>limit)return;
   if(guidedSphereTouchesMesh(mesh,pos,axes,size,start,radius)){record(0);return}
   if(length<1e-7)return;
   // In the missile's frame the hull translates opposite to the relative shot.
   const hit=sweepHullSphere(mesh,pos,V.sub(pos,step),axes,size,start,radius);
   if(hit)record(hit.distance/length);
  },(pos,size)=>record(guidedSphereFraction(start,end,pos,size+radius)));
  if(bodyFraction===null)return;
  const fraction=first+(1-first)*bodyFraction;
  if(!nearest||fraction<nearest.fraction){
   nearest={...(e===flight?{player:true}:{entity:e}),fraction,point:V.mix(from,to,fraction),proximity:true};
  }
 }
 for(const e of nearbyFlightScene(from,sweep)){
  if(e.dead||e.docked||e.flareSpec)continue;
  if(bounds){
   let extent=bounds.get(e);
   if(extent===undefined){
    extent=sweptVolleyRadius(e,guidedBodyRadius(e));
    bounds.set(e,extent);
   }
   const reach=extent+sweep;
   if(Math.abs(e.pos[0]-from[0])>reach||Math.abs(e.pos[1]-from[1])>reach||Math.abs(e.pos[2]-from[2])>reach)continue;
  }
  check(e,vesselStepOrigins?.get(e),e.id===b.source);
 }
 check(flight,pilotFrom,b.who==='player');
 return nearest;
}
function guidedBodyRadius(e){
 if(fixedWatch(e))return Math.max(e.r,watchRadius(e));
 return hasFixedBerth(e)?berthOuterRadius(e):hasStrikeGeometry(e)?strikeRadius(e):vesselReach(e);
}
