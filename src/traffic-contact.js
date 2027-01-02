'use strict';
// The field streamer appends hundreds of fixed rocks to the flight scene.
// Keep the flight order intact for ties. Only the ordinary static fragments
// are partitioned here. Gas pockets, drifting stones and wrecks stay live.
// No field rock's surface lies farther than this from its center, in scales.
const fieldRockReach=2;
let flightIndex=null;
function flightSceneIndex(){
 if(world.length<96){flightIndex=null;return null}
 if(flightIndex?.scene===world&&flightIndex.count===world.length)return flightIndex;
 const actors=[],groups=[];
 let group;
 for(const e of world){
  if(e.kind!=='rock'||!(e.outerRockCell||e.mantleCell||e.wagerTailings||e.juniperCell||e.silverCell||e.plasmaCube)||!e.fieldRock){
   actors.push(e);group=null;continue;
  }
  if(!group||group.rocks.length>=12){
   group={at:actors.length,rocks:[],spare:Infinity,min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
   groups.push(group);
  }
  group.rocks.push(e);
  // Guided fuses use the wider vessel bound, direct fire uses 4 × scale.
  const extent=vesselReach(e);
  group.spare=Math.min(group.spare,extent-fieldRockReach*e.scale);
  for(let i=0;i<3;i++){
   group.min[i]=Math.min(group.min[i],e.pos[i]-extent);
   group.max[i]=Math.max(group.max[i],e.pos[i]+extent);
  }
 }
 return flightIndex={scene:world,count:world.length,actors:groups.length?actors:world,groups};
}
function flightActors(){return flightSceneIndex()?.actors||world}
// A direct shot needs only the rocks whose surface it can touch.
function nearbyFlightScene(pos,reach,shot=false){
 const scene=flightSceneIndex();
 if(!scene?.groups.length)return world;
 let results=null,cursor=0;
 const [x,y,z]=pos,wide=reach;
 for(const {min,max,at,rocks,spare} of scene.groups){
  const reach=shot?wide-spare:wide;
  if(x+reach<min[0]||x-reach>max[0]||y+reach<min[1]||y-reach>max[1]||z+reach<min[2]||z-reach>max[2])continue;
  results??=[];
  while(cursor<at)results.push(scene.actors[cursor++]);
  for(const rock of rocks)results.push(rock);
 }
 if(!results)return scene.actors;
 while(cursor<scene.actors.length)results.push(scene.actors[cursor++]);
 return results;
}
function isFlightVessel(e){
 return !e.dead&&!e.docked&&!e.structure&&!e.spherePart&&!e.lairCell&&!e.rescueDish&&
  !e.depot&&!e.yardBattery&&e.archFeed===undefined&&e.wagerPlatform===undefined&&
  (e.kind==='traffic'||e.kind==='enemy'||e.kind==='escort'||e.kind==='racer'||e.kind==='isarContact'||!!e.foundryWreck);
}
function vesselReach(e){
 if(e.cruiserFragment)return e.r+3;
 const bound=Math.max(e.r||0,(e.scale||1)*5)+3;
 const assault=e.expeditionRole==='flag'&&p.mission?.expeditionState;
 return assault?.margravineRun?.fuseAt==null?bound:bound+9*Math.max(0,assault.age-assault.margravineRun.fuseAt);
}
function isGlassHeron(e){
 return e?.model===43&&(e.expeditionRole==='heron'||!!e.spireFreighter);
}
function vesselHullMesh(e){
 if(isGlassHeron(e))return Models.glassHeron();
 if(e.reliefFreighter)return Landmarks.fareHardware('ship');
 if(e.valeTug)return Landmarks.valeTug();
 if(e.waterTender)return Landmarks.waterTender();
 if(e.helmstead)return Models.helmstead();
 if(e.recoveryFerry)return Models.recoveryFerry();
 if(recoveryBreachedHull(e))return recoveryCruiserHullMesh(e);
 if(e.foundryWreck)return Models.transportPart(e.model,e.foundryPart,e.paint);
 if(e.evacHeavy)return e.gunboat?Landmarks.choirGunboat():Landmarks.choirLaunchVessel();
 if(e.prisonTransport)return Landmarks.prisonTransport();
 if(e.veilFlagship)return Landmarks.veilFlagship(e.name);
 if(e.krellFlag)return Landmarks.sundial(!!e.gunDeck);
 if(e.expeditionRole==='flag')return Landmarks.margravine();
 if(isCedarDestroyer(e))return Landmarks.cedarDestroyer();
 if(e.gunboat)return Landmarks.directorateGunboat(e.name);
 return shipMesh(e.kesselHull||e.capital&&/nomad/i.test(e.name)?39:e.model);
}
function visitVesselSolids(e,part){
 let fitting=null;
 const basis=V.basis(e.yaw,e.pitch,e.roll),r={glow(){},fitting(value){fitting=value},mesh(key,build,pos,scale,axes){part(build(),pos,scale,axes,fitting)}};
 if(foundryBreakupAge(e)!=null){visitFoundryBreakup(e,r);return}
 const assault=e.expeditionRole==='flag'&&p.mission?.expeditionState;
 if(assault?.margravineRun?.fuseAt!=null){
  const age=assault.age-assault.margravineRun.fuseAt;
  visitMargravineSections(e,age,(key,build,pos,scale,axes)=>part(build(),pos,scale,axes));
  if(age<3.2)drawDefenseBattery(e,r,worldClock);
  return;
 }
 if(e.cruiserFragment){part(Models.recoverySection(recoveryFragmentModel(e.cruiserFragment)),e.pos,e.scale,e.fragmentAxes);return}
 if(recoveryBreachedHull(e))visitRecoveryHull(e,(key,pos,size,axes)=>part(Models.recoverySection(key),pos,size,axes));
 else part(vesselHullMesh(e),e.pos,e.scale,basis);
 const batteryHull=e.evacHeavy||e.cellGunboat||e.rescueCapital||e.kesselCapital||e.collarCruiser||e.archCruiser||e.gunboat||e.krellFlag||e.expeditionRole==='flag';
 if(batteryHull||e.escapeBattery||e.returnCruiser||e.defenseRole==='guard'||e.paleRepairRole==='guard')drawDefenseBattery(e,r,worldClock);
 if(!batteryHull&&(!e.prisonTransport||e.prisonBatteries)&&!e.kesselHull&&!e.capital&&(e.depotFlight!=null||e.freightSlot!==undefined||e.prisonBatteries||e.kind==='enemy'||e.kind==='traffic'))visitNpcEquipment(e,r);
}
function movingVesselHit(e,from,to,delta,own){
 // Translate the sweep into the struck ship's final frame. This also handles
 // a stationary pilot struck by a moving freighter.
 const start=V.add(from,delta),travel=dist(start,to),bound=vesselReach(e)+(own?vesselReach(own):pilotModelRadius()+4);
 if(travel<1e-7||dist(to,e.pos)>travel+bound||segmentGap(start,to,e.pos)>bound)return null;
 // A pair spawned inside one another must be able to clear an existing
 // overlap. Interior triangles would otherwise catch on every outward step.
 const mover=own||flight,offset=V.sub(start,e.pos),relative=V.sub(to,start);
 const clearance=trafficClearance(mover)+trafficClearance(e),separation=V.len(offset);
 const embedded=separation<clearance*.5;
 const lastNormal=mover.trafficContact?.id===e.id?mover.trafficContact.normal:
  e.trafficContact?.id===(own?.id??'pilot')?V.mul(e.trafficContact.normal,-1):null;
 if(lastNormal){
  if(V.dot(relative,offset)>=0&&(embedded||V.dot(relative,lastNormal)>0))return null;
 }
 const sweep=own?fittedShipSweep(start,to,part=>visitVesselSolids(own,part)):fittedPilotSweep(start,to);
 let hit=null;
 visitVesselSolids(e,(mesh,pos,scale,basis)=>{
  if(hit?.distance===0)return;
  const part=sweep.mesh(mesh,pos,basis,scale,separation<clearance,hit?Math.min(1,hit.distance/travel):1);
  if(part&&(!hit||part.distance<hit.distance))hit=part;
 });
 if(hit?.embedded){
  // Use centre separation only after two fitted surfaces actually intersect.
  // A normal from an interior face can point farther into the other hull.
  hit.normal=separation>1e-7?V.mul(offset,1/separation):lastNormal||V.mul(relative,-1/travel);
  if(V.dot(relative,hit.normal)>0)return null;
 }
 return hit?{e,start,delta,hit,time:hit.distance/travel}:null;
}
function inverseTrafficMass(e){
 if(e.cruiserFragment)return 1/e.cruiserFragment.mass;
 if(e===flight)return 1/ship().hull;
 if(onTrafficTrack(e))return 0;
 const rating=npcHullSpec(e)?.hull||hullForModel(e.model)?.hull||100;
 return 1/(rating*(e.scale/pilotHullScale)**3);
}
function onTrafficTrack(e){return e.foundryWreck||e.mission||e.npcPort||e.npcLane||e.claimVisit||e.asterVisit&&['approach','service','release'].includes(e.asterVisit.phase)}
function shareTrafficImpulse(own,e,positionChange,velocityChange,normal){
 const ownWeight=inverseTrafficMass(own),otherWeight=inverseTrafficMass(e);
 const share=otherWeight/(ownWeight+otherWeight);
 const offset=V.mul(positionChange,share),impulse=V.mul(velocityChange,share);
 e.pos=V.sub(e.pos,offset);e.vel=V.sub(e.vel,impulse);own.pos=V.sub(own.pos,offset);own.vel=V.sub(own.vel,impulse);
 if(own.cruiserFragment)rememberRecoveryImpact(own);
 if(e.cruiserFragment)rememberRecoveryImpact(e);
 if(own!==flight&&!onTrafficTrack(own))own.trafficContact={id:e.id,normal};
 if(!onTrafficTrack(e))e.trafficContact={id:own===flight?'pilot':own.id,normal:V.mul(normal,-1)};
}
function openEmbeddedHulls(own,start,otherVelocity,normal,dt){
 // Keep tangential motion. The existing 35 m/s separation speed applies
 // only to real overlap, and the impulse below is shared by the two masses.
 const opening=V.dot(V.sub(own.vel,otherVelocity),normal);
 own.vel=V.add(own.vel,V.mul(normal,Math.max(0,35-opening)));
 const separation=V.dot(V.sub(own.pos,start),normal);
 own.pos=V.add(own.pos,V.mul(normal,Math.max(0,35*dt-separation)));
}
function resolveMovingTraffic(records,playerFrom,dt){
 if(flight.trafficContact){
  const other=getE(flight.trafficContact.id);
  if(!other||dist(flight.pos,other.pos)>trafficClearance(flight)+trafficClearance(other)+14)flight.trafficContact=null;
 }
 const moving=[];
 for(const [e,before] of records){
  if(!isFlightVessel(e)&&!(e.cruiserFragment&&!e.dead))continue;
  const delta=V.sub(e.pos,before),length=V.len(delta);
  // A scripted jump or respawn has no path through the intervening space.
  if(length>40+dt*(100+V.len(e.vel))*1.6)continue;
  const reach=vesselReach(e);
  moving.push({e,before,delta,lo:Math.min(before[0],e.pos[0])-reach,hi:Math.max(before[0],e.pos[0])+reach});
 }
 let first=null;
 if(playerFrom)for(const {e,delta} of moving){
  const pick=movingVesselHit(e,playerFrom,flight.pos,delta);
  if(pick&&(!first||pick.time<first.time))first=pick;
 }
 if(first){
  const {e,start,delta,hit}=first,otherVelocity=V.mul(delta,1/dt),initial=flight.vel,end=flight.pos;
  if(hit.embedded){
   flight.trafficContact={id:e.id,normal:hit.normal};
   openEmbeddedHulls(flight,start,otherVelocity,hit.normal,dt);
  }
  else{flight.vel=V.sub(initial,otherVelocity);resolveHullImpact(start,V.unit(V.sub(end,start)),hit);flight.vel=V.add(flight.vel,otherVelocity)}
  shareTrafficImpulse(flight,e,V.sub(flight.pos,end),V.sub(flight.vel,initial),hit.normal);
  sweepFlightSolids(end,flight.pos);flight.speed=V.len(flight.vel);
  if(e.trialRival)interruptBoardTrial(isWagerTrial(p.mission?.trial)?'Contact with Hollis':'Contact with Sayer');
 }
 // Retain authored rendezvous between two scripted ships. Civilian traffic
 // still yields to them and to a ship that holds a port clearance.
 moving.sort((a,b)=>a.lo-b.lo||a.e.id-b.e.id);
 for(let i=0;i<moving.length;i++){
  const a=moving[i],own=a.e;
  for(let j=i+1;j<moving.length;j++){
   const b=moving[j],e=b.e;
   if(b.lo>a.hi)break;
   if(onTrafficTrack(own)&&onTrafficTrack(e))continue;
   // A part detaching from its parent starts inside its own mounting flange.
   if(own.cruiserFragment&&own.cruiserFragment.role===e.expeditionRole||e.cruiserFragment&&e.cruiserFragment.role===own.expeditionRole)continue;
   const pick=movingVesselHit(e,a.before,own.pos,V.sub(e.pos,b.before),own);
   if(!pick)continue;
   const end=own.pos,initial=own.vel,axis=V.unit(V.sub(end,pick.start)),normal=pick.hit.normal;
   if(pick.hit.embedded)openEmbeddedHulls(own,pick.start,V.mul(pick.delta,1/dt),normal,dt);
   else{
    own.pos=V.add(V.add(pick.start,V.mul(axis,Math.max(0,pick.hit.distance-.12))),V.mul(normal,.12));
    const closing=V.dot(V.sub(V.sub(end,a.before),pick.delta),normal)/dt;
    own.vel=V.sub(own.vel,V.mul(normal,Math.min(0,closing)*1.2));
   }
   shareTrafficImpulse(own,e,V.sub(own.pos,end),V.sub(own.vel,initial),normal);
  }
 }
}

// Limit the inward component in the neighbour's frame, leaving the
// pass free to slide across the bow. Only apply the change in velocity
// to the step so earlier steering and hull corrections still count.
function limitTrafficClosure(e,start,other,dt,buffer,separation=0){
 const delta=V.sub(start,other.pos),d=V.len(delta);
 if(d>buffer+50||d<.001)return;
 const axis=V.mul(delta,1/d),closing=V.dot(V.sub(other.vel||[0,0,0],e.vel),axis);
 const correction=closing-Math.max(-separation,(d-buffer)*3);
 if(correction<=0)return;
 e.vel=V.add(e.vel,V.mul(axis,correction));
 e.pos=V.add(e.pos,V.mul(axis,correction*dt));
}
function clearCivilianTraffic(e,start,dt){
 // Raiders bank away from their target but the outside of that turn
 // can cut straight through a ferry or its escort.
 for(const ship of flightActors()){
  if(ship.kind!=='traffic'||!isFlightVessel(ship)||ship.npcLane)continue;
  const buffer=trafficClearance(e)+trafficClearance(ship)+10;
  if(Math.abs(start[0]-ship.pos[0])<=buffer+50)limitTrafficClosure(e,start,ship,dt,buffer);
 }
}

// Predict when the two courses would occupy the same space. Transverse
// traffic gets time to cross. A stopped or oncoming vessel must be skirted.
function trafficConflict(e,pilot,course,speed,horizon,held=false,margin=8){
 const offset=V.sub(e.pos,pilot.pos),along=V.dot(offset,course);
 if(along<=0||along>horizon+vesselReach(e))return null;
 // A wingmate turns with its leader. Projecting an instant change of
 // heading for just the leader can put the same wing across every new
 // course. Check actual relative motion while the slot is tracking.
 const wing=simTime-e.slotTime<.15&&(pilot===flight?e.slotLeader==='pilot':
  pilot.saffronPatrol&&pilot.id!=null&&e.slotLeader===pilot.id&&pilot.patrolGroup===e.patrolGroup);
 const velocity=e.vel||[0,0,0],closing=V.sub(wing?pilot.vel:V.mul(course,speed),velocity),rate=V.dot(closing,closing);
 if(rate<1)return null;
 const radius=trafficClearance(e)+trafficClearance(pilot)+margin;
 const transverse=V.sub(velocity,V.mul(course,V.dot(velocity,course))),across=V.len(transverse);
 // Crossing traffic normally moves on. An interceptor keeps steering at
 // the pilot, so braking to give it right of way can hold us indefinitely.
 const yieldToTraffic=across>15&&(pilot!==flight||!isHostile(e));
 if(held&&yieldToTraffic){
  const lateral=V.sub(offset,V.mul(course,along)),crossTime=-V.dot(lateral,transverse)/(across*across);
  if(crossTime>=-radius/across&&crossTime<=5&&V.len(V.add(lateral,V.mul(transverse,crossTime)))<radius)return {yield:true,time:crossTime};
 }
 const t=V.dot(offset,closing)/rate;
 if(t<0||t>Math.min(wing ? .5 : 5,horizon/speed))return null;
 if(V.len(V.sub(offset,V.mul(closing,t)))>radius)return null;
 return {yield:yieldToTraffic&&along>radius+speed*.30,center:V.add(e.pos,V.mul(velocity,t)),radius,time:t};
}
function trafficClearance(e){return e===flight?pilotModelRadius():Math.max(e.r||0,(e.scale||1)*2.4)}

// A repaired lane can catch up to a pilot still coasting inside its bore.
// Uncouple the rider before contact while it can still steer around the pilot.
function laneBlockedByPilot(e,pose,dt){
 if(e.dispatchLag!=null||transit||warp||mode!=='flight'||dt<=0)return false;
 const travel=dist(e.pos,pose.pos);
 if(travel<=160*dt)return false; // ordinary capture and release speeds
 const lane=e.npcLane,look=Math.min(.35,lane.duration-lane.age);
 const clearance=vesselReach(e)+pilotModelRadius()+8;
 if(dist(pose.pos,flight.pos)>clearance+travel+(2500+V.len(flight.vel))*(dt+look))return false;
 // The pilot has already moved this frame. Sweep the current step in its
 // frame, then check the actual remaining track, including the exit brake.
 const from=V.add(e.pos,V.mul(flight.vel,dt));
 if(segmentGap(from,pose.pos,flight.pos)<=clearance)return true;
 if(!look)return false;
 const ahead=npcLanePose(lane,lane.age+look);
 return segmentGap(pose.pos,V.sub(ahead.pos,V.mul(flight.vel,look)),flight.pos)<=clearance;
}

function clearTrafficContact(e,dt){
 const contact=e.trafficContact;
 if(!contact||onTrafficTrack(e))return false;
 const other=contact.id==='pilot'?flight:getE(contact.id);
 if(!other||other.dead||other.docked||dist(e.pos,other.pos)>trafficClearance(e)+trafficClearance(other)+14){
  e.trafficContact=null;return false;
 }
 // Keep the drive from immediately accelerating into the vessel
 // it just touched. Preserve tangential momentum while opening a safe gap.
 const offset=V.sub(e.pos,other.pos),distance=V.len(offset);
 const embedded=distance<(trafficClearance(e)+trafficClearance(other))*.5;
 const away=distance>1e-6&&(embedded||V.dot(contact.normal,offset)<0)?V.mul(offset,1/distance):contact.normal;
 const opening=V.dot(V.sub(e.vel,other.vel),away);
 e.cruise=false;e.cruiseCharge=0;e.vel=V.add(e.vel,V.mul(away,Math.max(0,35-opening)));e.pos=V.add(e.pos,V.mul(e.vel,dt));
 return true;
}

function civilianTrafficCourse(ship,course,speed,distance){
 const held=ship.trafficHold;ship.trafficHold=null;
 let first=null,other=null;
 function consider(e,key){
  const conflict=trafficConflict(e,ship,course,speed,Math.min(distance,speed*5),held===key);
  if(!conflict||first&&conflict.time>=first.time)return;
  // A pilot already yielding has ceded this crossing. Two route pilots use
  // the same tie-break so they cannot both wait for the other's clearance.
  if(e.trafficHold===ship.id&&(e!==flight||e.auto))return;
  if(conflict.yield&&e.kind==='traffic'&&e.routeDestination&&!onTrafficTrack(e)&&ship.id<e.id)return;
  first=conflict;other=key;
 }
 if(ship.dispatchLag==null&&!transit&&!flight.sequence)consider(flight,'pilot');
 for(const e of flightActors())if(e!==ship&&isFlightVessel(e))consider(e,e.id);
 if(!first)return null;
 if(first.yield){ship.trafficHold=other;return course;}
 const right=V.unit(V.cross(Math.abs(course[1])>.95?[0,0,1]:[0,1,0],course));
 const lateral=V.dot(V.sub(first.center,ship.pos),right);
 return V.unit(V.add(course,V.mul(right,lateral>2?-1.6:1.6)));
}
