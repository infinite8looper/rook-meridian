'use strict';
let beamShots=[];
function raySphere(origin,axis,center,radius){const q=V.sub(origin,center),b=V.dot(q,axis),c=V.dot(q,q)-radius*radius,d=b*b-c;if(d<0)return null;const t=-b-Math.sqrt(d);return t>=0?t:c<=0?0:null}
// A shield intercepts incoming fire outside the hull. Once it falls, the
// first triangle along the ray decides whether armor or an exposed gun is hit.
// A vessel that is drawn as its hull model plus fitted batteries and has no
// purpose-built weapon surface of its own.
function plainVesselHull(e){
 // Kind first: this runs for every shot against every entity, most of them rocks and rings.
 return (e.kind==='enemy'||e.kind==='traffic'||e.kind==='escort'&&(e.freightPods||e.depotTube))&&e.health!=null&&isFlightVessel(e)&&!e.evacHeavy&&!e.plasmaBattery&&!e.archCruiser&&!e.prisonTransport&&
  !e.lairFeed&&!e.coreChamber&&!e.oreAid&&e.special!=='arch'&&!hasFixedBerth(e);
}
function hullWreck(e){return e.kind==='wreck'&&e.model!=null&&!e.alborada&&!e.collectorFragment&&!e.supplyArm&&!e.veilPart}
// The same hull and battery meshes the pilot's ship collides with.
function vesselSurfaceContact(e,from,axis,limit){
 const entry=raySphere(from,axis,e.pos,Math.max(vesselReach(e),contactTree(vesselHullMesh(e)).radius*e.scale+4));
 if(entry===null||entry>limit)return null;
 let nearest=null;
 visitVesselSolids(e,(mesh,pos,scale,basis)=>{
  const hit=orientedMeshContact(mesh,pos,basis,scale,from,axis,nearest?.distance??limit);
  if(hit&&(!nearest||hit.distance<nearest.distance))nearest=hit;
 });
 return nearest;
}
function weaponRayContact(from,axis,e,limit,margin=0){
 // Every surface of a Choir gun platform is a mesh, shielded or not. The farthest
 // part bounds all the shots of this step.
 if(volleyBounds&&e.plasmaBattery&&!volleyBounds.has(e)){
  let radius=Math.max(vesselReach(e),contactTree(vesselHullMesh(e)).radius*e.scale+4);
  choirDefenseSurface(e,(mesh,pos,basis,size)=>{radius=Math.max(radius,dist(pos,e.pos)+contactTree(mesh).radius*size);return null});
  rememberVolleyHull(e,radius+1);
 }
 if(fixedWatch(e)){
  const bound=watchRadius(e),field=e.shield>0?entityRayHit(from,axis,e,margin):null;
  if(volleyBounds&&!volleyBounds.has(e))rememberVolleyHull(e,Math.max(bound,e.r+3));
  const entry=raySphere(from,axis,e.pos,bound);
  if(entry!==null&&entry<=limit&&entry<(field??Infinity)){
   const hit=watchSurface(e,(hull,pos,axes,size)=>orientedMeshContact(hull,pos,axes,size,from,axis,Math.min(field??limit,limit)));
   if(hit)return hit;
  }
  return field!==null&&field<=limit?{distance:field}:null;
 }
 if(e.collectorFragment){
  const entry=raySphere(from,axis,e.pos,e.r);if(entry===null||entry>limit)return null;
  return collectorSurface(e,(mesh,pos,basis,scale)=>orientedMeshContact(mesh,pos,basis,scale,from,axis,limit));
 }
 if(e.cruiserFragment){
  if(volleyBounds&&!volleyBounds.has(e))rememberVolleyHull(e,e.r);
  const entry=raySphere(from,axis,e.pos,e.r);
  return entry===null||entry>limit?null:orientedMeshContact(Models.recoverySection(recoveryFragmentModel(e.cruiserFragment)),e.pos,e.fragmentAxes,e.scale,from,axis,limit);
 }
 if(surveyedBuiltGate(e))return transitFrameContact(e,from,axis,limit);
 if(e.cargoDepot){
  const entry=raySphere(from,axis,e.pos,e.r);if(entry===null||entry>limit)return null;
  return coldStoreSurface(e,(mesh,pos,basis,scale)=>orientedMeshContact(mesh,pos,basis,scale,from,axis,limit));
 }
 if(e.coldStoreCase!=null){
  const finish=looseCaseFinish(e);
  return orientedMeshContact(Landmarks.looseCase(finish,enamelByGood.get(e.good),false),e.pos,looseCaseBasis(finish,worldClock),e.scale,from,axis,limit);
 }
 if(e.walkerGas&&e.rechargeAt>(p.walkerGasTime||0))return null;
 if(e.ringBattery||e.tidalGuns||isGasRefinery(e)||e.rift5Docks)return berthSurface(e,from,axis,limit);
 if(e.prisonBatteries)return vesselSurfaceContact(e,from,axis,limit);
 if(e.spherePart)return sphereContact(e,from,axis,limit);
 if(e.arrayInstallation&&e.shield<=0){
  const entry=raySphere(from,axis,e.pos,e.r+4);if(entry===null||entry>limit)return null;
  return arraySurface(e,(mesh,pos,basis,scale)=>orientedMeshContact(mesh,pos,basis,scale,from,axis,limit));
 }
 if(e.cedarGenerator&&e.shield<=0)return orientedMeshContact(Landmarks.cedarGenerator(),e.pos,V.basis(e.yaw,e.pitch,e.roll),1,from,axis,limit);
 if(e.supplyArm){
  const entry=raySphere(from,axis,e.pos,3.3*e.scale);if(entry===null||entry>limit)return null;
  return loadingArmContact(e,(mesh,pos,basis,size)=>orientedMeshContact(mesh,pos,basis,size,from,axis,limit));
 }
 if(hasStrikeGeometry(e)){
  const entry=raySphere(from,axis,e.pos,strikeRadius(e));if(entry===null||entry>limit)return null;
  return strikeContact(e,(mesh,pos,basis,size)=>orientedMeshContact(mesh,pos,basis,size,from,axis,limit));
 }
 if(e.crossingMarker)return orientedMeshContact(crossingMarkerMesh(e),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale,from,axis,limit);
 if(e.wardRig)return orientedMeshContact(Landmarks.ward(e.wardRig),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale,from,axis,limit);
 if(e.weatherRelay)return orientedMeshContact(Landmarks.freightWeatherRelay(),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale,from,axis,limit);
 if(isBorderHardware(e))return orientedMeshContact(borderHardwareMesh(e),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale,from,axis,limit);
 if(e.ashbyPod)return orientedMeshContact(Landmarks.rescuePod(),e.pos,rescuePodBasis(e,simTime),e.scale,from,axis,limit);
 if(isFreightCase(e))return orientedMeshContact(freightCaseMesh(e),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale,from,axis,limit);
 if(e.burialSerial&&e.kind==='wreck'&&raySphere(from,axis,e.pos,e.r+(e.walkerWreck?5:0))===null)return null;
 if(e.recoveryLog||e.burialSerial&&e.kind==='wreck')return derelictSurface(e,(m,pos,basis,scale)=>orientedMeshContact(m,pos,basis,scale,from,axis,limit));
 if((e.expeditionRole==='flag'&&p.mission?.expeditionState?.margravineRun||(e.cedarDefense||e.veilPicket!=null||e.recoveryCapital&&cedarGunLayout(e))&&e.capital)&&e.shield<=0){
  if(volleyBounds&&e.recoveryCapital&&!volleyBounds.has(e))rememberVolleyHull(e,vesselReach(e));
  const entry=raySphere(from,axis,e.pos,vesselReach(e));
  if(entry===null||entry>limit)return null;
  let nearest=null;
  visitVesselSolids(e,(mesh,pos,scale,basis,mount)=>{
   const hit=orientedMeshContact(mesh,pos,basis,scale,from,axis,nearest?.distance??limit);
   if(hit&&(!nearest||hit.distance<nearest.distance))nearest=mount?{...hit,mount}:hit;
  });
  return nearest;
 }
 if(e.gunDeck){
  // Her gun houses can be hit through the field. Everything else is behind it.
  if(volleyBounds&&!volleyBounds.has(e))rememberVolleyHull(e,vesselReach(e));
  const entry=raySphere(from,axis,e.pos,vesselReach(e));if(entry===null||entry>limit)return null;
  // A shell can enter the field several frames before it reaches a gun.
  // Test the same line as a beam to find the aperture, but only damage
  // the fitting once the shell has actually travelled that far.
  const field=e.shield>0?entityRayHit(from,axis,e,margin):null;
  const depth=field!=null&&field<=limit?Infinity:limit;
  let first=null;
  visitVesselSolids(e,(mesh,pos,scale,basis,mount)=>{
   const hit=orientedMeshContact(mesh,pos,basis,scale,from,axis,first?.distance??depth);
   if(hit&&(!first||hit.distance<first.distance))first=mount?{...hit,mount}:hit;
  });
  const gun=first?.mount?first:deckGunGraze(e,from,axis,first?.distance??depth);
  if(gun)return gun.distance<=limit?gun:null;
  if(!(e.shield>0))return first;
  const near=Math.min(field??Infinity,first?.distance??Infinity);
  return near<=limit?{distance:near}:null;
 }
 if(e.surveySite||e.surveyRecorder)return surveyRayContact(e,from,axis,limit);
 if(hullWreck(e)){
  const hull=e.foundryWreck?vesselHullMesh(e):shipMesh(e.model),bound=contactTree(hull).radius*e.scale;
  if(volleyBounds&&!volleyBounds.has(e))rememberVolleyHull(e,bound);
  const entry=raySphere(from,axis,e.pos,bound);
  return entry===null||entry>limit?null:orientedMeshContact(hull,e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale,from,axis,limit);
 }
 const plain=plainVesselHull(e);
 if(plain&&volleyBounds&&!volleyBounds.has(e))rememberVolleyHull(e);
 // With its shield down a cruiser or other vessel without separate gun
 // targets is struck on its hull, not on the sphere that used to stand in for it.
 if(plain&&!(e.shield>0)&&!hasTargetableFittings(e))return vesselSurfaceContact(e,from,axis,limit);
 if(e.health==null||e.shield>0||!hasTargetableFittings(e)){
  const distance=entityRayHit(from,axis,e,margin);
  const shieldInRange=distance!==null&&distance<=limit;
  // An exposed bow can intercept a shot before its path enters the shield.
  if(plain&&e.shield>0&&distance!==0&&contactTree(vesselHullMesh(e)).radius*e.scale>e.r+margin){
   const hull=vesselSurfaceContact(e,from,axis,shieldInRange?distance:limit);
   if(hull)return {distance:hull.distance};
  }
  return shieldInRange?{distance}:null;
 }
 const hull=vesselHullMesh(e),bound=Math.max(vesselReach(e),contactTree(hull).radius*e.scale+4);
 const entry=raySphere(from,axis,e.pos,bound);
 if(entry===null||entry>limit)return null;
 const basis=V.basis(e.yaw,e.pitch,e.roll);
 let first=orientedMeshContact(hull,e.pos,basis,e.scale,from,axis,limit),mount=null;
 visitNpcEquipment(e,{
  fitting(value){mount=value},
  mesh(key,build,pos,scale,axes){
   const hit=orientedMeshContact(build(),pos,axes,scale,from,axis,first?.distance??limit);
   if(hit&&(!first||hit.distance<first.distance))first={distance:hit.distance,mount};
  }
 });
 return first;
}
function entityRayHit(from,axis,e,margin=0){
 if(e.spherePart)return sphereContact(e,from,axis)?.distance??null;
 if(e.evacHeavy||e.plasmaBattery)return evacHeavyContact(e,from,axis)?.distance??null;
 if(e.lairFeed)return orientedMeshContact(lairFeedMesh(e),e.pos,V.basis(e.yaw,e.pitch,e.roll),1,from,axis)?.distance??null;
 if(e.coreChamber)return coreSurface(from,axis)?.distance??null;
 if(e.kind==='lairHull')return lairSurface(from,axis)?.distance??null;
 if(e.oreAid||e.kind==='gate'||e.kind==='lane')return transitFrameContact(e,from,axis)?.distance??null;
 if(hasFixedBerth(e))return berthSurface(e,from,axis)?.distance??null;
 if(e.kind==='rock'){
  if(raySphere(from,axis,e.pos,e.scale*1.6)===null)return null;
  return orientedMeshContact(asteroidMesh(e),e.pos,asteroidBasis(e),e.scale,from,axis)?.distance??null;
 }
 if(fracturedDigCollar(e))return digQuarterContact(e,(mesh,pos,basis,scale)=>orientedMeshContact(mesh,pos,basis,scale,from,axis))?.distance??null;
 if(e.wickPart!==undefined)return wickHullContact(e,(m,pos,basis,size)=>orientedMeshContact(m,pos,basis,size,from,axis))?.distance??null;
 if(e.kind==='kesselFrame')return kesselFrameContact(e,from,axis)?.distance??null;
 if(e.special==='arch')return archSurfaceHit(from,axis,e);
 if(e.archCruiser){
  const b=V.basis(e.yaw,e.pitch||0);let best=null;
  for(const z of [-1.48,-.75,0,.75,1.44]){
   const center=mountToWorld([0,.13,z],e.pos,b,e.scale),hit=raySphere(from,axis,center,e.scale*(Math.abs(z)>1?.42:.59)+margin);
   if(hit!==null&&(best===null||hit<best))best=hit;
  }
  return best;
 }
 if(!e.prisonTransport)return raySphere(from,axis,e.pos,e.r+margin);
 // Adjacent pressure decks form a long, narrow hull. Shots beside the
 // amidships section pass through clear space.
 if(raySphere(from,axis,e.pos,e.scale*5)===null)return null;
 const forward=V.basis(e.yaw,e.pitch)[2];let closest=null;
 for(let z=-4;z<=3.5;z+=.75){
   const center=V.add(e.pos,V.mul(forward,z*e.scale));
   const t=raySphere(from,axis,center,e.scale*(z>2.5?.83:1.02));
   if(t!==null&&(closest===null||t<closest))closest=t;
 }
 return closest;
}
function fractureRock(rock,good){
 if(rock.dead)return;
 rock.dead=true;
 if(rock.texasDrifter)rock.ore=texasScrapYield();
 if(rock.spireStone)(p.spireMined??={})[rock.spireStone]=true;
 if(rock.furnaceFragment&&rock.ore)releaseFurnaceDiamond(rock);
 else for(let i=0;i<(rock.ore??1);i++){
  add('salvage',good+' fragment',V.add(rock.pos,[i*5,0,0]),{good,r:3,scale:2,
   ...(rock.miningDrifter&&p.shiftClock&&!p.shiftClock.choice&&clockOpen()?{assaySource:rock.miningDrifter}:{})});
 }
 notify(rock.ore===0?'Rock fractured · no recoverable ore':'Ore released · B to tractor');
}
// Measure the two front rims after the mounted model has been normalized.
// The inspection model has its own scale and includes the display shoe.
const splitBeamRims=new WeakMap();
function splitBeamProfile(spec,shoe){
 const compact=shoe?.stop,mesh=compact?escortReceiver(spec):Items.mountedWeapon(spec);
 if(splitBeamRims.has(mesh))return splitBeamRims.get(mesh);
 const p=mesh.p,scale=compact?1:.36;
 let front=-Infinity,left=Infinity,right=-Infinity,low=Infinity,high=-Infinity;
 for(let i=2;i<p.length;i+=3)front=Math.max(front,p[i]);
 for(let i=0;i<p.length;i+=3){
  if(p[i+2]<front-1e-6||p[i]<0)continue;
  left=Math.min(left,p[i]);right=Math.max(right,p[i]);
  low=Math.min(low,p[i+1]);high=Math.max(high,p[i+1]);
 }
 const rims={offset:[0,(low+high)*.5*scale,front*scale+(compact?.27:0)],halfSpan:(left+right)*.5*scale};
 splitBeamRims.set(mesh,rims);
 return rims;
}
function splitBeamMuzzle(spec,shoe,center,axes){
 return mountToWorld(splitBeamProfile(spec,shoe).offset,center,axes,1);
}
function fireBeam(origin,axis,spec,mount,right=flight.direction[0],commanded=null,shoe=null){let hit=null,fitting=null,range=spec.range;
 for(const e of world){if(e.dead||e.docked||(e.flareSpec&&!e.ownerEntity&&simTime<e.safeUntil)||(!e.flareSpec&&!e.strikeCore&&!e.veilPart&&!e.wardRig&&!e.crossingMarker&&!e.weatherRelay&&!isBorderHardware(e)&&!isFreightCase(e)&&!e.ashbyPod&&e.coldStoreCase==null&&!e.surveySite&&!e.surveyRecorder&&!e.oreAid&&!e.contraband&&!['escort','enemy','rock','traffic','station','planet','wreck','lairHull','kesselFrame','kesselWreck','cruiserDebris','beckfordDebris','gate','lane','hazard','rangeMine','mine','torpedo'].includes(e.kind)))continue;const contact=weaponRayContact(origin,axis,e,range);if(contact&&contact.distance<range){range=contact.distance;hit=e;fitting=contact.mount}}
 const end=V.add(origin,V.mul(axis,range));beamShots.push({from:origin.slice(),to:end,born:simTime,life:spec.beamLife,color:spec.color,width:spec.beamWidth,
  pilotEmitter:!!commanded,split:spec.splitBeam?right.slice():null,halfSpan:spec.splitBeam?splitBeamProfile(spec,shoe).halfSpan:0,mount});
 if(hit?.collectorWing)collectorPlayerHit(hit);
 if(hit&&isWalkerRig(hit)){burst(end,spec.color,4,12);angerWalkerRig(hit);return}
 if(hit?.coldStoreCase!=null){hitColdStoreCase(hit,spec.munitionHull??spec.damage/.15);return}
 if(armedDockSolar(hit)){hitBuiltGateGun(hit,fitting,spec.damage,end,true,'player');return}
 if(hit?.cargoDepot){if(fitting?.coldStorePod)hitColdStore(hit,spec.munitionHull??spec.damage/.15,true,end,fitting.slot);return}
 if(hit&&strikeImpact(hit,spec.damage))return;
 if(isBorderHardware(hit)||hit?.borderSample)damageBorderHardware(hit,spec.damage);
 else if(hit?.ashbyPod)damageAshbyPod(hit,spec.damage,end);
 else if(hit?.arrestPod)damageArrestPod(hit,spec.damage);
 else if(hit?.disposalCase!==undefined)damageDisposalCase(hit,spec.damage,true);
 else if(hit?.warrantDrum)damageWarrantDrum(hit,spec.damage);
 else if(hit?.courierPacket)damageCourierPacket(hit,spec.damage);
 else if(hit?.recoveryCase!==undefined)damageRecoveryCase(hit,spec.damage);
 if(hit?.surveySite||hit?.surveyRecorder)damageSurveyHardware(hit,spec.damage);
 if(hit?.kind==='escort'){foundryProjectileHit(hit,spec.damage);damageEscort(hit,spec.damage,spec.shieldDamage??spec.damage,spec.kind,true,fitting,end);}
 if(hit?.burialSerial&&hit.kind==='wreck')damageDawnStores(hit,end,spec.damage,fitting);
 if(hit?.torpedoSerial)clearDefenseTorpedo(hit);
 if(hit?.bellCharge)detonateBellCharge(hit);
 if(hit?.bellStation&&hitBellStation(hit,spec.damage,spec.shieldDamage,spec.kind,true,end))return;
 if(hit?.flareSpec){resolveProjectileContact({who:'player'},{entity:hit,point:end});return}
 if(hit?.kind==='mine')detonateMine(hit);
 if(hit?.contraband)damageContraband(hit,spec.damage);
 if(hit?.kind==='lane')damageLane(hit,spec.damage);
 if(hit?.kind==='hazard'){hit.health-=spec.damage;if(hit.health<=0)explodeHazard(hit)}
 if(hit?.kind==='enemy'){
  if(hit.depotSlot>=5&&finishDepotHit(hit))hurt(hit,1e6,1e6,'explosive',true);
  else hurt(hit,hitNpcFitting(hit,fitting,spec.damage,end,true),spec.shieldDamage,spec.kind,true,false,'player',null,end);
 }
 if(hit?.kind==='rock'){
  hit.hp=(hit.hp??26)-spec.damage;burst(end,spec.color,4,12);
  if(hit.hp<=0)fractureRock(hit,hit.good||'Scrap Metal');
 }
 if(hit?.kind==='station'){if((hit.tidalGuns||isGasRefinery(hit)||hit.rift5Docks)&&fitting)hitNpcFitting(hit,fitting,spec.damage,end,true);angerAsterStation(hit);hitWatchPort(hit,spec.damage,null,false,end);defenseImpact(hit,spec.damage)}
 if(hit?.kind==='traffic'&&!hitSurveyDrive(hit,spec.damage,axis,false,true))hurt(hit,hitNpcFitting(hit,fitting,spec.damage,end,true),spec.shieldDamage,spec.kind,true,aimingAtPatrolEnemy(origin,axis,spec,null,commanded));
}
function tractorEffect(e){const loose=ordinarySalvage(e);beamShots.push({loose,from:loose?tractorOrigin():flight.pos.slice(),to:e.pos.slice(),born:simTime,life:1.4,color:loose?tractorColor:e.artifact?'#e2a2ff':'#66f4e1',width:.65,tractor:true});}
// From the pilot's seat the wing muzzles sit beside and behind the eye. A beam
// drawn from there fills the side windows with a band several metres wide, so
// it is picked up a short way ahead, where it enters the windshield, widens to
// full strength over the next few metres, and its muzzle glow is left out.
// Exterior cameras are far enough away to show it all.
const seatedBeamReach=9,seatedBeamLead=8,seatedBeamTaper=12,seatedBeamSteps=5;
function seatedBeamStart(r,from,to){
 const eye=r?.cam?.eye;if(!eye||r.cam.closeupDetail||dist(eye,from)>=seatedBeamReach)return null;
 const span=dist(from,to);if(span<1e-6)return null;
 return V.mix(from,to,Math.min(.6,seatedBeamLead/span));
}
// An end-on ribbon projects to a line of zero length. Give it a single
// luminous tip, sized in screen space independently of the collision hull.
function drawRoundTip(r,b){
 const z=V.dot(V.sub(b.pos,r.cam.eye),r.cam.basis[2]);
 if(z<.21)return;
 const trail=b.builtGateSource&&b.gunSpec?.trail;
 const color=trail?.length===2?V.mix(rgb(trail[0]),rgb(trail[1]),clamp(b.age/(b.ttl*.551724),0,1)):b.col;
 const height=r.canvas.height,span=2*z*(r.gl?r.lens[1]:1);
 const px=clamp((b.gunSpec?.spear||trail?2.2:.95)*height/span,5,Math.max(7,height*.017));
 r.glow(b.pos,color,px*span/height);
}
// Damage and the distant contact stay at the trigger-time solution. During
// the brief afterglow the near end follows the moving recoil slide.
function beamEmitter(b){
 if(!b.pilotEmitter||b.born===simTime)return null;
 const key=String(b.mount),turret=key.startsWith('t'),slot=+(turret?key.slice(1):key);
 const spec=U.guns[(turret?p.turretMounts:p.mounts)?.[slot]];
 return spec?.beam?playerMountPose(slot,turret,spec):null;
}
function renderBeams(r){
 drawSalvageTractor(r);
 // Longer, depth-tested tracers make projectile weapons readable in motion.
 for(const b of bolts){
  // Modeled rounds already emit at the motor bell. A second gun tracer
  // cuts a bright rectangle through the casing and survives burnout.
  if(b.missileModel)continue;
  const spear=b.gunSpec?.spear;
  if(spear){
   const axis=V.unit(b.vel),length=Math.min(spear.length,V.len(b.vel)*b.age);
   if(length<=0)continue;
   const tail=V.sub(b.pos,V.mul(axis,length)),tip=V.sub(b.pos,V.mul(axis,Math.min(spear.head,length)));
   const mid=V.mix(tail,tip,.56);
   r.beam(tail,mid,spear.tail,spear.width*.23);r.beam(mid,tip,spear.outer,spear.width*.5);
   r.beam(mid,tip,spear.center,spear.core*.26);r.beam(tip,b.pos,spear.tip,spear.width*.33);continue;
  }
  const tracer=b.builtGateSource&&b.gunSpec?.trail;
  if(tracer){
   if(tracer.length===2)continue;
   const axis=V.unit(b.vel),tail=V.sub(b.pos,V.mul(axis,Math.min(tracer[3],V.len(b.vel)*b.age)));
   const middle=V.mix(tail,b.pos,.45);
   r.beam(tail,middle,tracer[2],.95);r.beam(middle,b.pos,tracer[1],1.55);continue;
  }
  const speed=V.len(b.vel),length=Math.min(speed*b.age,b.track?20:Math.max(25,speed*.065));
  if(length>0)r.beam(V.sub(b.pos,V.mul(V.unit(b.vel),length)),b.pos,b.col,b.track?.55:.37,{pulse:true});
 }
 for(const b of beamShots){const age=simTime-b.born;if(age>=b.life)continue;const fade=Math.min(1,(b.life-age)*8);
  const pose=beamEmitter(b),origin=pose?.muzzle||b.from;
  const seat=b.tractor?null:seatedBeamStart(r,origin,b.to);
  const from=b.loose?tractorOrigin():b.tractor?forwardPoint(3):seat||origin;
  if(b.split){
   const split=pose?.basis[0]||b.split;
   const delta=V.sub(b.to,from),distance=V.len(delta),bend=V.add(from,V.mul(delta,Math.min(.36,34/Math.max(1,distance))));
   for(const side of [-1,1]){
    const tip=V.add(from,V.mul(split,side*(b.halfSpan??.162))),arc=V.add(bend,V.mul(split,side*Math.min(2.2,distance*.03)));
    r.beam(tip,arc,b.color,b.width*fade);r.beam(arc,b.to,b.color,b.width*fade);
   }
  }else if(seat){
   const span=dist(seat,b.to),grow=Math.min(seatedBeamTaper,span*.5)/span;
   for(let i=0;i<seatedBeamSteps;i++)r.beam(V.mix(seat,b.to,grow*i/seatedBeamSteps),V.mix(seat,b.to,grow*(i+1)/seatedBeamSteps),b.color,b.width*fade*(i+1)/(seatedBeamSteps+1));
   r.beam(V.mix(seat,b.to,grow),b.to,b.color,b.width*fade);
  }else r.beam(from,b.to,b.color,b.width*fade,!!b.tractor,b.pilotEmitter);
  if(b.tractor){for(let i=0;i<7;i++){const t=(age*1.7+i/7)%1;r.glow(V.mix(b.to,from,t),b.color,1.5+2*t)}r.glow(b.to,b.color,4*fade)}else{if(!seat)r.glow(from,b.color,(r.cam?.closeupDetail?.24:2.5)*fade);r.glow(b.to,b.color,2*fade)}
 }
}
