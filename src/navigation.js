'use strict';
let localProfile=null,portMotion=null,radioTimer=0,transit=null,customsTimer=0,jumpArrival=null;
function standing(faction){return factionStanding(faction)}
function systemRadio(role,event){let faction=role==='hostile'?localProfile.rival:role==='merchant'?'merchant':role==='port'?'port':localProfile.faction;
 return Voices.line(sys(),faction,event,standing(faction),Math.floor(simTime*.2)+p.visited.length)}
function resetRegion(){localProfile=Regions.profile(sys());AudioDeck.setSystem(p.system,sys().house,localProfile);radioTimer=12+hash(p.system)%11;customsTimer=1}
// Routine civilian flights carry the colours of a port in the system. A port held by a
// faction that opens fire on a new pilot (an outlaw base) is passed over for the next
// lawful owner, so a freighter beside the launch berth is not an attacker. Where every
// port is an outlaw's, their own shipping keeps their colours.
function civilianOperator(turn){
 const owners=(sys().ports||[]).map(port=>port.owner).filter(Boolean);
 if(!owners.length)return 'Independent traders';
 for(let i=0;i<owners.length;i++){const owner=owners[(turn+i)%owners.length];if(!initialHostileFactions.has(owner))return owner}
 return owners[turn%owners.length];
}
function regionalTraffic(){
 if(p.system==='Omicron Beta'&&p.shelfWorksChart&&!p.mission)world=world.filter(e=>!['Police patrol','Independent merchant','Freight convoy','Courier flight','Trade escort'].includes(e.name));
 const l=localProfile,random=seeded(p.system+' traffic'),faction=l.faction||sys().house;let turns=0;
 for(let e of world.filter(c=>c.kind==='traffic'&&!c.shelfRole&&!c.claimTrain&&!c.claimEscort&&!c.saffronPatrol&&!c.walkerPacket&&!c.gateWatch&&!c.structure&&!c.silverSupply&&!c.spireFreighter&&!c.cedarMail)){const patrol=turns%3===0,ids=patrol?l.policeModels:l.civilianModels,mi=ids?.length?ids[turns%ids.length]:e.model;
 e.regionalSlot=turns;e.patrol=patrol;e.faction=patrol?faction:civilianOperator(turns);e.model=mi;e.name=(patrol?faction:(U.ships[mi]?.role==='Freighter'?'Freight convoy':'Civilian flight'))+' '+(['One','Three','Six','Eight','Nine'][turns%5]);
 if(patrol&&!e.mission&&Object.hasOwn(policeScanGoods,faction))e.policeSlot=turns;
 if(patrol&&!e.mission&&pirateScanGoods[faction])e.pirateSlot='regional/'+turns;
 if(!e.mission&&U.ships[mi]){
  const tier=regionalCombatProfile().tier;
  if(!patrol)e.fitClass=Math.max(1,tier-2);
  const difficulty=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
  fitRegionalFighter(e,U.ships[mi],difficulty,turns);
 }
 if(turns>=2&&random()>(.24+.76*l.traffic))e.dead=true;e.scale=U.ships[mi]?.role==='Freighter'?4.8:2.8;e.personality=patrol?'patrol':'merchant';turns++}
 for(let e of world.filter(c=>c.kind==='rock'&&!c.good)){let ores=l.ores||['Scrap Metal'];e.good=ores[(e.model+Math.floor(random()*ores.length))%ores.length]}
 world=world.filter(e=>!e.dead);
}
// A pilot starts a flight with room to leave. Every new flight, from a rescue, a
// saved game, a launch, a jump or the end of a chapter, runs this once. Passing
// traffic that counts Rook as an enemy begins well clear and lets the ship go
// unless Rook comes back to it or opens fire. Story, contract and pursuit
// contacts are part of the flight, so they stay where they were placed.
const clearStartRange=2600,clearStartTime=60,clearStartReach=1000;
function passingHostile(e){
 // An officer or raider already dealing with Rook is an encounter, not traffic.
 if(e===flight.inspector||e.policeSlot!=null&&p.policeWatch?.order)return false;
 return e.kind==='traffic'&&(e.regionalSlot!=null||e.silverSupply)&&!e.mission&&!e.dead&&!e.docked&&!e.aggressed&&!e.retaliating&&isHostile(e)&&!piratePursuer(e)&&!policeHostileTo(e.faction);
}
// The rescue boat won't set a pilot down under the guns of a base that wants him
// dead. This moves only a ship nobody has placed. A saved position, a jump exit
// and the start of a story flight all stay as they are.
const baseGunClearance=3200;
function clearBaseGuns(){
 if(p.mission&&p.mission.system===p.system)return;
 const guns=world.filter(e=>e.structure&&!e.mission&&!e.dead&&isHostile(e)&&['enemy','traffic'].includes(e.kind));
 const under=pos=>guns.some(e=>dist(e.pos,pos)<baseGunClearance);
 if(!under(flight.pos))return;
 const open=pos=>!under(pos)&&!world.some(q=>!q.dead&&q.pos&&dist(pos,q.pos)<Math.max(q.r||0,q.avoidRadius||0)+(['station','planet'].includes(q.kind)?300:80));
 const dose=pos=>{const air=environmentAt(pos);return (air.sourceDamage||0)+(air.radiation||0)};
 let best=null,least=Infinity;
 for(let reach=1000;reach<=12000;reach+=500)for(let i=0;i<24;i++){
  const turn=i*Math.PI/12,point=V.add(flight.pos,[Math.sin(turn)*reach,0,Math.cos(turn)*reach]);
  if(!open(point))continue;
  const harm=dose(point);
  if(harm===0){flight.pos=point;return}
  if(harm<least){best=point;least=harm}
 }
 if(best)flight.pos=best;
}
function clearFlightStart(unplaced=false){
 if(unplaced)clearBaseGuns();
 for(const e of world){
  if(!passingHostile(e))continue;
  e.passingUntil=simTime+clearStartTime;
  const away=V.sub(e.pos,flight.pos),range=V.len(away);
  if(range>=clearStartRange)continue;
  const bearing=Math.atan2(away[0],away[2]);
  for(let i=0;i<16;i++){
   const turn=bearing+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/8;
   const point=V.add(flight.pos,[Math.sin(turn)*clearStartRange,clamp(away[1],-200,200),Math.cos(turn)*clearStartRange]);
   if(world.some(q=>q!==e&&!q.dead&&q.pos&&dist(point,q.pos)<Math.max(q.r||0,q.avoidRadius||0)+(['station','planet'].includes(q.kind)?250:60)))continue;
   e.pos=point;e.vel=[0,0,0];delete e.routeLane;break;
  }
 }
}
function lettingPilotPass(e,range){
 if(e.passingUntil==null)return false;
 if(!e.aggressed&&!e.retaliating&&!(e.returnFireUntil>simTime)&&(simTime<e.passingUntil||range>clearStartReach))return true;
 delete e.passingUntil;return false;
}
// Patrols and armed flights speak for their faction; only haulers use the merchant voice,
// whose hostile line is a freighter's mayday.
function hailVoice(e){return e.patrol||e.faction&&e.personality!=='merchant'&&(e.saffronPatrol||isHostile(e))?e.faction:'merchant'}
function ambient(dt){if(inLairCore()||!localProfile||mode!=='flight'||warp||transit)return;radioTimer-=dt;updatePoliceInspection(dt);
 if(radioTimer<0){radioTimer=29+Math.random()*26;if(!p.mission&&(!radio||radio.time<=0)&&!AudioDeck.isSpeaking()){let e=nearest(world.filter(e=>e.kind==='traffic'));if(e&&dist(e.pos,flight.pos)<900)say(Voices.line(sys(),hailVoice(e),'hail',standing(e.faction),Math.floor(simTime/13)),e.name)}}

}
// A relay carries its route’s chart name in both directions. Keep the
// active sight unambiguous when we’re riding the line in reverse.
function pilotSightName(e){
 // Give the combat glass short, unique callsigns. Keep the full names
 // in Contacts, on the scanner and in the discovery log.
 if(Number.isInteger(e.innerCrystal))return 'Crystal '+(e.innerCrystal+1);
 if(Number.isInteger(e.cityGun))return 'Battery '+(e.cityGun+1);
 if(Number.isInteger(e.innerRaid)&&Number.isInteger(e.passSlot))
  return 'Interceptor '+(e.innerRaid+1)+'-'+(e.passSlot+1);
 // Ring identifiers belong to the steelwork. The lane leg suffix is
 // identical at both ends, and a relay can be approached from either side.
 if(e.kind==='lane'&&transit?.lane&&e.id===objectiveId&&e!==transit.e&&
    p.yardCourse&&!p.mission&&transit.e===yardApproachLane()&&transit.e.gridRings?.includes(e.id))
  return 'Lane exit · Relay '+(e.gridIndex+1);
 if(e.kind==='lane'&&transit?.lane&&e.id===objectiveId&&e!==transit.e&&
    p.mission?.expeditionState?.serpentFlight&&transit.e===yardLane()&&transit.e.gridRings?.includes(e.id))
  return 'Gate line exit · Relay '+(e.gridIndex+1);
 if(e.kind==='lane'&&p.borderSurvey&&e.laneRoute===passageRoute&&Number.isInteger(e.gridIndex))
  return 'Ring '+(42+e.gridIndex)+' · Border lane';
 if(e.kind==='salvage'&&p.policeWatch?.order?.tow?.name===e.name)
  return e.amount+' × '+e.good;
 if(e.kind==='lane'&&transit?.lane&&e.id===objectiveId&&e!==transit.e&&
    p.mission?.expeditionState?.azureFlight&&transit.e.gridRings?.includes(e.id))
  return (p.mission.expeditionState.route?'Azure Coast':'Willow Landing')+' exit · Relay '+(e.gridIndex+1);
 if(e.kind==='lane'&&transit?.lane&&e.id===objectiveId&&e!==transit.e&&
    p.system==='Leeds'&&p.greyhavenSurvey&&(greyhavenReturn(true)||greyhavenReturn(false))&&
    transit.e.gridRings?.includes(e.id))return 'Greyhaven exit · Relay '+(e.gridIndex+1);
 return e.name;
}
function gateName(e){return e.kind==='hole'?'Jump hole':e.kind==='lane'?'Trade lane':'Jump gate'}
// Within the plane itself, momentum (or the nose of a stationary ship) chooses the face.
function gateTravelAxis(gate,toward,fallback){
 const normal=V.basis(gate.yaw,gate.pitch,gate.roll)[2];
 let along=V.dot(normal,toward);
 if(Math.abs(along)<1e-7)along=V.dot(normal,fallback);
 return V.mul(normal,along<0?-1:1);
}
// A clearance radius also includes the outside of a ring. Approach an
// axial fix on the entry side before giving the coupling control of motion.
// Hold the chosen face while skirting the frame, even across its plane.
function ringIntercept(e,f,trafficExit=null){
 if(e.kind!=='lane'&&e.kind!=='gate'||e.constructionFrame||e.channelLamp||e.oreAid)return null;
 // Dock checks direct clearance before engaging an approach. Go To
 // always selects the opening and leaves the pilot outside it.
 if(twinLaneRelay(e)||surveyedBuiltGate(e)){
  if(trafficExit||f.autoMode!=='goto')return null;
  return approachOpening(e,f);
 }
 // Marker-only relays have no aperture large enough for a physical capture.
 if(e.scale<=1)return null;
 const prior=f.relayApproach;
 if(prior?.ring===e.id&&prior.axis){
  if(prior.bypass&&dist(prior.point,f.pos)<19){prior.point=prior.bypass;delete prior.bypass}
  return prior;
 }
 const basis=V.basis(e.yaw,e.pitch,e.roll),toward=V.sub(e.pos,f.pos);
 const motion=Math.abs(V.dot(f.vel,basis[2]))>.01?f.vel:f.direction?.[2]||basis[2];
 const face=gateTravelAxis(e,toward,motion);
 const exit=trafficExit||e.kind==='lane'&&(plottedLaneExit(e)||coupledExit(e,e.throughRelay?face:toward));
 if(e.kind==='lane'&&!exit)return null;
 const axis=exit?V.unit(V.sub(exit.pos,e.pos)):face;
 const range=fieldRange(e);
 const depth=V.dot(toward,axis),offset=V.len(V.sub(toward,V.mul(axis,depth)));
 // Inside the throat, align in place. Don't hand an oblique entry to
 // the high-speed lane curve, or send a pilot back through the frame.
 if(V.len(toward)<range&&offset<e.scale*.9&&Math.abs(depth)<e.scale*.65+8){
  if(trafficExit)return null;
  const up=laneFrameUp(e,axis);
  // At the centre of the coupling plane the ship has already arrived.
  // This also lets a convoy release a pilot held there for clearance.
  if(f.autoMode!=='goto'&&(e.kind!=='lane'||offset<4&&(Math.abs(depth)<1||ringAttitudeReady(f.direction,axis,up))))return null;
  return {ring:e.id,axis,point:V.sub(e.pos,V.mul(axis,depth)),up};
 }
 const reach=trafficExit?vesselReach(f):pilotModelRadius();
 const distance=Math.min(range*.77,Math.max(52,e.scale*1.15+24,reach+38));
 const point=V.sub(e.pos,V.mul(axis,distance));
 const leg={ring:e.id,axis,point,up:laneFrameUp(e,axis)};
 // Never fly backwards through the hoop to reach the start of a lane.
 // Pass abeam on the nearer side, then move in across the entry face.
 if(exit&&depth<0){
  const radial=V.sub(V.mul(axis,depth),toward);
  const side=offset>1?V.unit(radial):lookAt([0,0,0],axis).basis[0];
  const radius=transitFrameRadius(e)+reach+38;
  if(segmentGap(f.pos,point,e.pos)<radius-12){
   leg.bypass=point;
   // The nose turns toward the exit once the bypass clears. Leave room
   // for that turn on the entry side so the lateral jets cannot pull
   // the ship back across the rim before it has cleared the hoop.
   const shoulder=V.add(e.pos,V.mul(side,radius));
   const lead=Math.min(distance*.85,(-depth+offset)*.48);
   leg.point=trafficExit?shoulder:V.sub(shoulder,V.mul(axis,lead));
  }
 }
 return leg;
}
function ringAttitudeReady(frame,axis,up){
 return V.dot(frame[2],axis)>.999&&V.dot(frame[1],up)>.998;
}
// Carry the deck normal back through the shortest turn from the entry
// heading to our present nose. Banking on the inbound leg leaves only
// the turn onto the centreline at the mouth, even on a steep approach.
function inboundDeck(nose,axis,up){
 const k=1+V.dot(nose,axis);
 return k<.01?up:V.sub(up,V.mul(V.add(nose,axis),V.dot(nose,up)/k));
}
// When arriving abeam, touch the centreline at the near edge of the
// docking envelope. Slide the aim down the line as the pilot centres.
// Feed this point to the obstacle planner as well as the steering servo.
function berthArrivalAim(f,entry,fix){
 const offset=V.len(V.cross(V.sub(fix,f.pos),entry.axis));
 return V.sub(fix,V.mul(entry.axis,Math.min(44,offset*2)));
}
// The autopilot drive follows velocity with a 2.4/s response. A damped
// position servo (natural frequency 2.5/s) cancels drift as the ship
// slews. Preserve forward speed over collinear gate fixes when the hull
// will still be inside the 10 m capture radius after coasting.
function arrivalThrust(f,frame,axis,error,drive,through){
 const response=2.4,frequency=2.5;
 const velocity=V.sub(V.mul(error,frequency*frequency/response),V.mul(f.vel,2*frequency/response-1));
 const along=V.dot(error,axis);
 if(through&&along>0&&V.dot(frame[2],axis)>.999&&
    V.len(V.cross(error,axis))<5&&V.len(V.cross(V.sub(error,V.mul(f.vel,1/response)),axis))<6){
  const forward=V.mul(axis,drive*1.55-V.dot(velocity,axis));
  return V.add(velocity,forward);
 }
 return velocity;
}
// The dock controller inherits the real velocity and brakes over .46 s.
// Transfer a lined-up ship as soon as it enters the clearance envelope
// if the end of that brake is still outside the sill and on centre.
function inboundCapture(f,error,axis){
 const pivot=V.sub(error,V.mul(f.vel,.23));
 return f.speed<=95&&V.dot(f.vel,axis)>0&&V.dot(pivot,axis)>=0&&
  V.len(V.cross(error,axis))<7&&V.len(V.cross(pivot,axis))<4;
}
function approachOpening(e,f){
 if(twinLaneRelay(e))return twinLaneDockPoint(e,f)&&f.relayApproach;
 const prior=f.relayApproach;
 if(prior?.ring===e.id&&prior.axis){
  if(prior.bypass&&dist(prior.point,f.pos)<10){
   prior.point=prior.bypass;prior.bypass=prior.final;
   delete prior.final;
  }
  return prior;
 }
 const sign=builtGateTravelSign(e,f.pos),axis=V.mul(V.basis(e.yaw,e.pitch,e.roll)[2],sign);
 // Go To shares the physical clearance checks with Dock. It hands back
 // control on the coupling line and never reserves a gate or triggers transit.
 const [x,y,z]=localWeaponAxis(V.sub(f.pos,e.pos),V.basis(e.yaw,e.pitch,e.roll));
 const path=Math.hypot(x-builtGateDockMount[0],y-builtGateDockMount[1])>=60?
  abeamGateFixes(e,sign,x,y,z*sign):[];
 // A detour may join the centreline outside the admission radius.
 // Finish inside it so a subsequent Dock command starts immediately.
 const [mx,my,mz]=builtGateDockMount;
 if(!path.length||path.at(-1)[2]<mz-builtGateDockRadius+20)path.push([mx,my,clamp(z*sign,mz-150,mz)]);
 const [point,bypass,final]=path.map(fix=>builtGatePoint(e,builtGateFacePoint(fix,sign)));
 return {ring:e.id,axis,point,bypass,final,up:laneFrameUp(e,axis)};
}
// Project the painted top of the frame onto the actual travel plane.
// A reverse crossing keeps the same top, even on a tilted two-way relay.
function laneFrameUp(ring,axis){
 const up=V.basis(ring.yaw,ring.pitch,ring.roll)[1];
 const projected=V.sub(up,V.mul(axis,V.dot(up,axis)));
 return V.len(projected)>.01?V.unit(projected):lookAt([0,0,0],axis).basis[1];
}
function laneBank(ring,axis){
 const up=laneFrameUp(ring,axis);
 return deckRoll([V.cross(up,axis),up,axis]);
}
function laneRideBank(t,exit){
 const first=laneBank(t.e,t.axis),last=exit?laneBank(exit,t.axis):first;
 return first+normAngle(last-first)*smoothStep(clamp((t.age-.7)/Math.max(.01,t.duration-.7),0,1));
}
function alignTransit(t,f,blend,axis,roll){
 if(blend<=0){
  f.yaw=t.startYaw;f.pitch=t.startPitch;f.roll=t.startRoll;
  f.direction=V.basis(f.yaw,f.pitch,f.roll);return;
 }
 const initial=cameraQuaternion(V.basis(t.startYaw,t.startPitch,t.startRoll));
 const final=V.basis(Math.atan2(axis[0],axis[2]),Math.asin(clamp(axis[1],-1,1)),roll);
 f.direction=blend>=1?final:cameraBasis(sphereFilmSlerp(initial,cameraQuaternion(final),blend));
 const nose=f.direction[2];
 f.yaw=Math.atan2(nose[0],nose[2]);f.pitch=Math.asin(clamp(nose[1],-1,1));f.roll=deckRoll(f.direction);
}
function gateRunIn(gate,axis,from){
 const relative=V.sub(from,gate.pos),depth=-V.dot(relative,axis);
 const offset=V.len(V.add(relative,V.mul(axis,depth)));
 // Inside the clear bore a centered pilot can continue forward from their present depth.
 // A ship arriving abeam needs enough stand-off to clear the frame before centering.
 const clearance=offset>gate.scale*1.45?gate.scale*.72+8:0;
 return clamp(depth*.68,clearance,gate.scale*2.9+18);
}
// A few lanes let go with a hull, a ring or a rock ahead. Measure the
// room from the release point, along the way the ship will face. There the
// lane brings it down to a speed the idle drive can lose inside that room.
const laneReleaseSpeed=60,laneReleaseRoom=2000,laneBerthingSpeed=20;
function laneReleasePace(from,axis){
 const end=V.add(from,V.mul(axis,laneReleaseRoom)),radius=pilotModelRadius();
 const craft={kind:'traffic',model:ship().model,scale:pilotHullScale,r:radius,pos:end,yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(clamp(axis[1],-1,1)),roll:0};
 const solids=nearbyFlightScene(from,laneReleaseRoom+radius).filter(e=>!isFlightVessel(e));
 const hit=sweepFlightSolids(from,end,0,{solids,craft,radius,route:true});
 // The air of a planet or star burns the hull before the ground is near.
 const air=hazardZones.filter(z=>z.star&&segmentGap(from,end,z.pos)<z.r+radius).map(z=>Math.max(0,dist(from,z.pos)-z.r-radius));
 if(!hit&&!air.length)return laneReleaseSpeed;
 const room=Math.min(hit?hit.distance:Infinity,...air);
 // An idle ship sheds its speed at 600/mass a second.
 return clamp(.5*Math.max(0,room-10)*600/ship().flightMass,6,laneBerthingSpeed);
}
function prepareLaneMotion(ride,release=laneReleaseSpeed){
 const {e,from,to,axis}=ride;
 ride.align=0;ride.end=V.add(to,V.mul(axis,95));ride.duration=1+dist(from,ride.end)/1200;
 if(release<laneReleaseSpeed)ride.finishVelocity=V.mul(axis,release);
 ride.startVelocity=flight.vel.slice();ride.startYaw=flight.yaw;ride.startPitch=flight.pitch;ride.startRoll=flight.roll;
 if(e.gridRings){
  ride.gridRide=gridLaneRide(e,from,flight.vel,ride.end,axis,release);
  ride.duration=ride.gridRide.duration;
 }
}
function transitStart(e){if(transit||warp)return;const restriction=concordGateRestriction(e);if(restriction){flight.auto=null;notify(restriction);return}if(holdWagerCall(e)||borderLaneHold(e)||holdReturnPort(e)||holdRecoveryDeparture(e)||holdBell(e)||holdExpedition(e)||holdOutlawRoute(e)||holdAtAshbyGate(e)||holdBlockadeLane(e))return;rememberLocation(e);if(laneOffline(e)){flight.auto=null;notify(e.convoyJammed?'Lane jammed · raider signal active':'Lane offline · awaiting automatic repair');return}const convoyExit=e.kind==='lane'&&foundryEarlyLane(e);flight.cruise=false;flight.charge=0;flight.auto=null;flight.engineKill=false;flight.controlBank=0;const lane=e.kind==='lane',hole=e.kind==='hole';
 const motion=Math.abs(V.dot(flight.vel,V.basis(e.yaw,e.pitch,e.roll)[2]))>.01?flight.vel:flight.direction[2];
 const toward=V.sub(e.pos,flight.pos);
 // At an intermediate relay, passing the exact ring plane must not
 // override the pilot's momentum. Plotted and mission exits still win.
 const bearing=e.throughRelay?gateTravelAxis(e,toward,motion):toward;
 const mate=convoyExit||plottedLaneExit(e)||coupledExit(e,bearing);
 const approach=V.unit(lane&&mate?V.sub(mate.pos,e.pos):toward);
 const d=e.kind==='gate'||e.chartedFold?gateTravelAxis(e,toward,motion):approach;
 const from=flight.pos.slice(),to=lane&&mate?(twinLaneRelay(e)?texasLaneBore(mate,d):mate.pos):e.pos,pre=V.sub(e.pos,V.mul(d,lane?19:hole?22:gateRunIn(e,d,from)));
 transit={e,age:0,align:lane?.7:hole?.7:1.42,duration:lane?2.25:hole?2.15:2.6,from,to,pre,axis:d,lane,hole,gate:e.id};
 // Boarding may save immediately. Give all lane users a complete trajectory.
 if(lane){transit.exitRing=mate?.id;prepareLaneMotion(transit,laneReleasePace(V.add(to,V.mul(d,95)),d));boardExpeditionLane(e,mate);boardBellLane(e);followEscapeLane(e);markGreyhavenExit();if(p.yardCourse&&!p.mission)markYardExit()}
 if(lane){enterBorderLane(e);startBeringLaneRaid(e,mate);populateAsterLaneEnd(e,mate);populateHudsonLaneExit(e,mate);populateIronmereLaneExit(e,mate)}
 if(surveyedHolePassage(e)||surveyedBuiltGate(e)){
  Art.cache('art/transit-filaments.webp');
  transit=solarPassage(e,hole?'out':'launch',null,undefined,hole?undefined:builtGateTravelSign(e,from));
  if(!hole&&flight.builtApproach?.gate===e.builtGate.id)transit.captionLead=flight.builtApproach.captionAge||0;
  flight.speed=0;flight.vel=[0,0,0];flight.throttle=0;flight.boost=false;delete flight.holeArrivalRest;
 }else if(!lane){
  Art.cache('art/transit-filaments.webp');
  if(!hole)transit.align=Math.max(1.05,dist(from,pre)/65);
  transit.startYaw=flight.yaw;transit.startPitch=flight.pitch;transit.startRoll=flight.roll;
  let entryFrom=from,entryVelocity=flight.vel.slice();
  if(!hole){
   const delta=V.sub(from,e.pos),depth=-V.dot(delta,d),offset=V.len(V.add(delta,V.mul(d,depth)));
   const standOff=e.scale*.72+8;
   if(depth<standOff&&offset>e.scale*1.45){
    entryFrom=V.sub(from,V.mul(d,standOff-depth+6));
    transit.withdraw={from,end:entryFrom,startVelocity:entryVelocity,finishVelocity:[0,0,0],axis:d,duration:.85,brakeTime:.045};
    entryVelocity=[0,0,0];
    transit.align=Math.max(1.05,dist(entryFrom,pre)/65);
   }
  }
  const axialDistance=V.dot(V.sub(pre,entryFrom),d);
  const entrySpeed=hole?40:clamp(1.4*axialDistance/transit.align,0,40);
  const coupled=V.mul(d,entrySpeed);
  transit.entry={from:entryFrom,end:pre,startVelocity:entryVelocity,finishVelocity:coupled,axis:d,duration:transit.align};
  if(!hole){
   const depth=Math.max(.001,V.dot(V.sub(e.pos,entryFrom),d));
   transit.entry.brakeTime=Math.min(.52,depth*.42/Math.max(.01,V.dot(entryVelocity,d)));
  }
  transit.align+=transit.withdraw?.duration||0;
  transit.passage={from:pre,end:V.add(e.pos,V.mul(d,195)),startVelocity:coupled,finishVelocity:V.mul(d,60),axis:d,duration:transit.duration};
  if(!hole){
   // Start the mist when the pilot actually crosses the gate plane.
   let lo=0,hi=transit.duration;
   for(let i=0;i<24;i++){
    const mid=(lo+hi)/2,pos=playerLanePose(transit.passage,mid).pos;
    if(V.dot(V.sub(pos,e.pos),d)<0)lo=mid;else hi=mid;
   }
   transit.threshold=hi;
  }
 }
 if(hole)holdHoleTerminal(e,flight.pos);
 const previousCall=radio;
 say(lane?'Lane coupling confirmed. Maintain formation.':hole?'Gravitational shear stable. Hold this heading.':'You are clear to jump. Line up on the blue lights.',hole?'Ship computer':'Lane control');
 if(!lane&&radio&&radio!==previousCall)radio.portalClearance=e.id;
 if(!transit.passagePhase)sound('jump',{transit:lane?'lane':hole?'hole':'gate'});
 notify(lane?'Trade lane coupling':hole?'Jump hole synchronized':'Jump clearance granted')
}
// Keep the entire initial manual flight leg clear. Several reciprocal gates
// have a trade-lane frame almost exactly at the old fixed release distance.
function portalReleaseDistance(port,axis,origin,distance,checkAllSolids=false,behind=0){
 const cruiseOut=180,margin=Math.max(12,pilotModelRadius()+5);
 const blocked=[];
 function block(center,radius){
  const offset=V.sub(center,origin),depth=V.dot(offset,axis);
  const cross=V.len(V.sub(offset,V.mul(axis,depth))),safe=radius+margin;
  if(cross>=safe)return;
  const half=Math.sqrt(safe*safe-cross*cross);
  blocked.push([depth-half-cruiseOut,depth+half+behind]);
 }
 for(const e of world){
  if(e===port||e.dead||e.docked)continue;
  if(checkAllSolids&&e.kind==='planet')block(e.pos,Math.max(e.r,e.avoidRadius||0));
  if(hasFixedBerth(e)){
   const frame=berthFrame(e);block(e.pos,Math.max(e.r,frame.body));block(frame.ringCenter||frame.mouth,frame.bound);
  }else if(e.kind==='gate'||e.kind==='lane')block(e.pos,Math.max(e.r,e.scale*(e.kind==='lane'?2.22:2.7)));
  else if(checkAllSolids&&hasStrikeGeometry(e))block(e.pos,strikeRadius(e));
  else if(e.kind==='rock')block(e.pos,e.scale*1.65);
  else if(e.kind==='station'||checkAllSolids&&(e.kind==='wreck'||e.kind==='ring'))block(e.pos,e.r);
  else if(isFlightVessel(e))block(e.pos,vesselReach(e));
 }
 if(checkAllSolids)for(const zone of hazardZones)if(zone.star?.lethalRadius)block(zone.star.lethalCenter||zone.pos,zone.star.lethalRadius);
 blocked.sort((a,b)=>a[0]-b[0]);
 for(const [near,far] of blocked){if(distance<near)break;if(distance<=far)distance=far+1;}
 return distance;
}
function portalReleasePosition(port,axis){
 return V.add(port.pos,V.mul(axis,portalReleaseDistance(port,axis,port.pos,port.r+145)));
}
// Solar::ChooseSystemArrivalLocation uses this ring for both JUMP_GATE and JUMP_HOLE.
function solarReleasePosition(port,basis,behind=0){
 const angle=Math.random()*2*Math.PI,axis=V.mul(basis[2],-1);
 let best=null,least=Infinity;
 // Keep the native ring whenever a different azimuth has a clear run ahead.
 for(let i=0;i<24;i++){
  const a=angle+i*Math.PI/12;
  const start=mountToWorld([500*Math.cos(a),500*Math.sin(a),-350],port.pos,basis,1);
  const shift=portalReleaseDistance(port,axis,start,0,true,behind);
  if(shift===0)return start;
  if(shift<least){least=shift;best=V.add(start,V.mul(axis,shift))}
 }
 return best;
}
function placeJumpArrival({e,previous,axis,holePassage=false}){
 const reciprocal=e.rescueMouth==='shortIn'?rescueMouth('shortOut'):e.rescueMouth==='shortOut'?rescueMouth('shortIn'):
  world.find(g=>g.destination===previous&&g.portalIndex===e.portalIndex);
 if(!reciprocal)return;
 const nativeHole=reciprocal.holeChart&&p.jumpHoleSurveys?.[p.system];
 const nativeGate=e.builtGate&&reciprocal.builtGate&&e.kind==='gate'&&reciprocal.kind==='gate';
 if(independentPassageFlight()&&(nativeHole||nativeGate)){
  const basis=V.basis(reciprocal.yaw,reciprocal.pitch,reciprocal.roll);
  flight.pos=solarReleasePosition(reciprocal,basis,holePassage?2000*holeBrake:0);
  // The native ship looks down local -Z. Rook's nose is +Z.
  flight.yaw=normAngle((reciprocal.yaw||0)+Math.PI);flight.pitch=-(reciprocal.pitch||0);flight.roll=-(reciprocal.roll||0);
  flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
  // Existing airborne saves use this bit to distinguish a stopped release from ordinary cruise.
  flight.speed=flight.throttle=0;flight.vel=[0,0,0];flight.holeArrivalRest=true;
  return;
 }
 const inward=V.unit(V.mul(reciprocal.pos,-1));
 const direction=reciprocal.chartedFold?V.basis(reciprocal.yaw,reciprocal.pitch,reciprocal.roll)[2]:reciprocal.kind==='gate'?gateTravelAxis(reciprocal,inward,axis):inward;
 const wickReturn=previous==='Omega-3'&&p.system==='Cambridge'&&e.kind==='hole'&&p.mission?.wickPassage&&expeditionLeg()==='defectors';
 const tideArrival=chartedTidehaven()&&previous==='Frankfurt'&&e.portalIndex===1&&expeditionLeg()==='kesselFerry';
 const vigilArrival=p.vigilSurvey&&e.rescueMouth==='departure'&&expeditionLeg()==='rescueAmbush';
 flight.pos=vigilArrival?slateSurveyPoint(15325,50,83760):tideArrival?[70390,100,-28142]:wickReturn?[67162,78,-49450]:portalReleasePosition(reciprocal,direction);
 const heading=tideArrival?V.basis(tidehavenEntry.yaw,tidehavenEntry.pitch)[2]:direction;
 flight.yaw=Math.atan2(heading[0],heading[2]);flight.pitch=Math.asin(clamp(heading[1],-1,1));
 flight.roll=tideArrival?0:portalRoll(reciprocal,heading);
 flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
 flight.vel=V.mul(heading,60);flight.speed=60;flight.throttle=clamp(60/ship().speed,0,1);
 placeWitnessArrival(previous);
}
// Client JumpShipEffect: a hole (0x800) has zero external departure time.
// Seven seconds in the outgoing tunnel precede three in the receiving system.
// JumpInAction then brakes for one second. The controls unlock one second later.
const holeJumpOut=7,holeTunnelIn=3,holeBrake=1,holeClear=1;
function surveyedHolePassage(e){return !!e?.holeChart&&!!p.jumpHoleSurveys?.[p.system]&&independentPassageFlight()}
const gateJumpLaunch=1.5,gateJumpExit=[1.039,-.8785,215.8084];
function solarPassage(e,phase,end=null,tunnelSeed=hash(e.holeChart?.nickname||locationKey(e)),travelSign){
 if(phase==='launch'){
  const basis=V.basis(e.yaw,e.pitch,e.roll);
  return {e,gate:e.id,passagePhase:phase,tunnelSeed,age:0,align:0,duration:gateJumpLaunch,
   axis:V.mul(basis[2],travelSign||1),travelSign,end:builtGatePoint(e,builtGateFacePoint(gateJumpExit,travelSign||1)),
   from:flight.pos.slice(),orientation:cameraQuaternion(flight.direction)};
 }
 return {e,gate:e.id,hole:e.kind==='hole',passagePhase:phase,tunnelSeed,age:0,align:0,
  duration:phase==='out'?holeJumpOut:holeTunnelIn+holeBrake+holeClear,
  axis:flight.direction[2].slice(),end};
}
// The external camera and the ship share the forced displacement during a jump.
function movePassagePilot(pos){
 if(flight.cam)flight.cam=V.add(flight.cam,V.sub(pos,flight.pos));
 flight.pos=pos;
}
function gateLaunchCourse(gate,from,end,axis,signed){
 const delta=V.sub(end,from),depth=V.dot(delta,axis),axial=V.mul(axis,depth);
 // Finish centering before the ring plane. Older launches retain their
 // straight interpolation and angular timing through to the exit socket.
 const centerAt=signed?clamp(.85*V.dot(V.sub(gate.pos,from),axis)/depth,.001,1):1;
 return {from,axial,lateral:V.sub(delta,axial),centerAt,signed};
}
function sampleGateLaunch(course,fraction){
 const {from,axial,lateral,centerAt,signed}=course,eased=fraction*fraction;
 const u=clamp(eased/centerAt,0,1),center=signed?u*(2-u):eased;
 const lateralRate=signed?2*(1-u)/centerAt:1;
 return {center,pos:V.add(from,V.add(V.mul(axial,eased),V.mul(lateral,center))),
  vel:V.mul(V.add(axial,V.mul(lateral,lateralRate)),2*fraction/gateJumpLaunch)};
}
// On the opposite face reverse the right vector along with the nose.
// The gate's overhead structure stays overhead in either direction.
function portalRoll(gate,axis){
 if(gate.kind!=='gate'&&!gate.chartedFold)return 0;
 const basis=V.basis(gate.yaw,gate.pitch,gate.roll);
 return V.dot(basis[2],axis)<0?-deckRoll(basis):deckRoll(basis);
}
function gateLaunchOrientation(gate,sign){
 const basis=V.basis(gate.yaw,gate.pitch,gate.roll);
 if(sign===-1){basis[0]=V.mul(basis[0],-1);basis[2]=V.mul(basis[2],-1)}
 return cameraQuaternion(basis);
}
function placeGateLaunchPilot(t){
 const course=t.course??=gateLaunchCourse(t.e,t.from,t.end,t.axis,t.travelSign);
 const pose=sampleGateLaunch(course,clamp(t.age/gateJumpLaunch,0,1));
 flight.direction=cameraBasis(sphereFilmSlerp(t.orientation,gateLaunchOrientation(t.e,t.travelSign),pose.center));
 const nose=flight.direction[2];
 flight.yaw=Math.atan2(nose[0],nose[2]);flight.pitch=Math.asin(clamp(nose[1],-1,1));flight.roll=deckRoll(flight.direction);
 movePassagePilot(pose.pos);
 flight.vel=pose.vel;flight.speed=V.len(flight.vel);flight.throttle=1;
}
function placeReceivingPilot(t){
 const elapsed=clamp(t.age-holeTunnelIn,0,holeBrake),remaining=1-elapsed/holeBrake;
 // PhySys beams an invulnerable ship from +solar Z towards its release position.
 const pos=V.sub(t.end,V.mul(t.axis,2000*holeBrake*remaining*remaining));
 movePassagePilot(pos);
 flight.speed=t.age>=holeTunnelIn?4000*remaining:0;
 flight.vel=V.mul(t.axis,flight.speed);
 flight.throttle=0;
}
// A pilot can visit the chart while the receiving ring still owns the helm.
// Keep a fix, never an entity ID, a grant of clearance or an executable action.
function arrivalDestination(order){
 const ref=order?.target;
 if(!ref||ref.ship!=null||ref.ring!=null||typeof ref.name!=='string'||
    !['station','planet','gate','hole','beacon','installation','wreck','waypoint'].includes(ref.kind)||
    !['localcourse','lanedock','goto','contactdock'].includes(order.kind)||
    p.port||p.mission||!canRouteToLocalPort()||warp||flight.sequence)return;
 const e=chartHelmEntity(ref);
 if(!e||e.kind!==ref.kind||e.name!==ref.name||e.mission||!chartContactVisible(e))return;
 if((order.kind==='lanedock'||order.kind==='contactdock')&&!canRouteToBerth(e))return;
 return e;
}
function queueArrivalOrder(e,kind){
 const order={target:chartHelmContact(e),kind};
 if(transit.passagePhase!=='in'||page!=='map'||!e||arrivalDestination(order)!==e){
  notify('Wait for transit to finish, then check the local chart.');return;
 }
 if(p.walkerTraffic)delete p.walkerTraffic.rejoin;
 transit.arrivalOrder=order;
 stack.length=0;enterFlight(true);save();
 notify('After exit · '+DisplayNames.text(e.name)+' · Cancel course to stay here');
}
function startArrivalOrder(order){
 const e=arrivalDestination(order);
 if(!e){notify('Course cancelled · check the local chart and landing clearance');return}
 if(order.kind==='goto'||order.kind==='contactdock')maneuver(order.kind==='goto'?'goto':'dock',e);
 else plotLocalCourse(e,order.kind==='lanedock');
 if(flight.auto!=null||flight.localCourse)delete flight.holeArrivalRest;
}
function updateSolarPassage(t,dt){
 const previousAge=t.age;t.age+=dt;
 if(t.passagePhase==='launch'){
  placeGateLaunchPilot(t);
  if(t.age>=gateJumpLaunch-1e-10){
   transit=solarPassage(t.e,'out',null,t.tunnelSeed);
   transit.captionLead=t.captionLead;
   flight.speed=flight.throttle=0;flight.vel=[0,0,0];
   const extra=Math.max(0,t.age-gateJumpLaunch);
   if(extra>0)updateSolarPassage(transit,extra);
  }
 }else if(t.passagePhase==='in'){
  placeReceivingPilot(t);
  watchWarning(t);
  if(previousAge<holeTunnelIn+holeBrake&&t.age>=holeTunnelIn+holeBrake)
   say(VoiceBank.arrivalLine(p.system),'Ship computer');
  if(t.age>=t.duration-1e-10){
   transit=null;flight.holeArrivalRest=true;flight.boost=false;
   if(t.arrivalOrder)startArrivalOrder(t.arrivalOrder);
   finishAsterCrossing(t);
   if(p.ternPost)rejoinTern(t);
   if(p.mailRejoin)rejoinLonghand(t);
   rejoinRiftPacket(t);
   save();
  }
 }else if(t.age>=t.duration-1e-10){
  const extra=Math.max(0,t.age-t.duration);
  finishPortalTransit(t);
  if(transit?.passagePhase==='in'&&extra>0)updateSolarPassage(transit,extra);
 }
 return true;
}
function savedSolarPassage(){
 const t=transit;
 if(!t?.passagePhase)return {};
 const record={slot:p.slot,system:p.system,phase:t.passagePhase,age:t.age,end:t.end,tunnelSeed:t.tunnelSeed};
 if(t.passagePhase==='in'&&t.arrivalOrder)record.arrivalOrder=t.arrivalOrder;
 if(t.hole)return {holePassage:{...record,source:t.e.holeChart.nickname}};
 if(t.passagePhase==='launch'){record.from=t.from;record.orientation=t.orientation;record.travelSign=t.travelSign}
 return {gatePassage:{...record,source:t.e.builtGate.id,captionLead:t.captionLead}};
}
function restoreSolarPassage(){
 const built=p.loc?.gatePassage,s=built||p.loc?.holePassage;
 if(!s||s.slot!==p.slot||s.system!==p.system||!Number.isFinite(s.age)||s.age<0)return;
 if(!(built?['launch','out','in']:['out','in']).includes(s.phase))return;
 const e=built?world.find(q=>surveyedBuiltGate(q)&&q.builtGate.id===s.source):
  world.find(q=>surveyedHolePassage(q)&&q.holeChart.nickname===s.source);
 const finiteVector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
 if(!e||s.phase==='in'&&!finiteVector(s.end,3))return;
 if(s.phase==='launch'&&(!finiteVector(s.from,3)||!finiteVector(s.orientation,4)||Math.abs(Math.hypot(...s.orientation)-1)>.001))return;
 flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
 const sign=s.travelSign===1||s.travelSign===-1?s.travelSign:undefined;
 const t=solarPassage(e,s.phase,s.end,s.tunnelSeed,sign);
 if(s.age>=t.duration)return;
 if(built&&Number.isFinite(s.captionLead))t.captionLead=clamp(s.captionLead,0,8);
 t.age=s.age;transit=t;flight.speed=flight.throttle=0;flight.vel=[0,0,0];
 if(t.passagePhase==='in'&&s.arrivalOrder){
  const destination=arrivalDestination(s.arrivalOrder);
  if(destination)t.arrivalOrder={target:chartHelmContact(destination),kind:s.arrivalOrder.kind};
 }
 if(t.passagePhase==='in')placeReceivingPilot(t);
 if(t.passagePhase==='launch'){t.from=s.from;t.orientation=s.orientation;placeGateLaunchPilot(t)}
}
function updateTransit(dt){const t=transit;if(!t)return false;if(t.passagePhase)return updateSolarPassage(t,dt);if(t.formation)return updateFormationLane(dt);if(t.lane&&laneOffline(t.e)){releaseDisruptedLane();return true}if(t.lane)return updatePlayerLane(dt);t.age+=dt;let f=flight,d=t.axis;
 const withdraw=t.withdraw?.duration||0;
 const pose=t.age<withdraw?playerLanePose(t.withdraw,t.age):t.age<t.align?playerLanePose(t.entry,t.age-withdraw):playerLanePose(t.passage,t.age-t.align),blend=smoothStep(clamp(t.age/(t.align*(t.hole?1:.72)),0,1));
 f.pos=pose.pos;f.vel=pose.vel;f.speed=V.len(f.vel);alignTransit(t,f,blend,d,portalRoll(t.e,d));f.boost=t.age>=t.align;
 if(t.age>=t.align+t.duration)finishPortalTransit(t);
 return true}
function finishPortalTransit(t){
  transit=null;flight.boost=false;const previous=p.system;
  // A short jump can finish while the entry clearance is still displayed.
  // Leave any later or higher-priority transmission alone.
  if(radio?.portalClearance!=null&&radio.portalClearance===t.e.id){
   radio=null;AudioDeck.stopVoice();
  }
  if(t.e.destination==='Leeds'&&(p.slot==='free'||outlawStage()==='raid'&&p.mission.outlaw?.raid&&outlawCrossing(t.e))){
   p.greyhavenSurvey=1;
   if(outlawStage()==='raid')p.mission.greyhavenArrival={calls:[],heard:[]};
  }
  if(t.e.destination==='Tau-31')p.cedarSurvey=1;
  if(t.e.destination==='New Tokyo')p.hoshinSurvey=1;
  if(t.e.destination==='Tohoku'){p.silentArchSurvey=1;p.retreatSurvey=1}
  if(t.e.destination==='Chugoku')p.brassSpireSurvey=1;
  if(t.e.destination==='Honshu')p.heartwaterSurvey=1;
  if(t.e.destination==='Kyushu')p.azureSurvey=1;
  if(t.e.destination==='Tau-23')p.verdantSurvey=1;
  if(t.e.destination==='Tau-29')p.hollowSurvey=1;
  if(t.e.destination==='Omega-3')p.riftSurvey=1;
  if(t.e.destination==='Cambridge')p.scholarsReachSurvey=1;
  if(t.e.destination==='Magellan'&&(p.slot==='free'||p.mission?.outlaw?.collector?.cleared))p.wayfarerSurvey=1;
  const destination=t.e.destination;
  // The near-side pilots are retired by finishExpeditionLeg. Only a
  // wing already at the mouth can fly out together at the lower end.
  const pairedFold=t.e.rescueMouth==='shortIn'&&p.mission?.expeditionState?.vigilFold&&vigilWingReady(t.e);
  if(bellCrossing(t.e))finishBellLeg(destination);
  else if(expeditionCrossing(t.e))finishExpeditionLeg(destination);
  else if(ashbyCrossing(t.e)||outlawCrossing(t.e))progressStage(destination);
  if(t.passagePhase==='out'&&!p.mission&&surveyPilotEligible())observeContact(t.e,'Outbound passage');
  arrive(destination,{e:t.e,previous,axis:t.axis,holePassage:t.passagePhase==='out',pairedFold});
  if(p.ternPost)receiveTern(previous,t.e);
  if(p.mailCrossing)receiveLonghand(previous,t.e);
  populateAsterArrival(flight.pos);populateIronmereLaneArrival(flight.pos);populateHudsonArrival(flight.pos);populateFurnaceArrival(flight.pos);populateShelfArrival(flight.pos);populateDriftWatch(flight.pos);populateHollowWatch(flight.pos);
  populateGikkaHoleArrival(previous);
  const receiving=t.passagePhase==='out'&&world.find(e=>e.kind===t.e.kind&&e.destination===previous&&e.portalIndex===t.e.portalIndex);
  receiveRiftPackets(previous,receiving);
  if(surveyedHolePassage(receiving)||surveyedBuiltGate(receiving)){
   recordArrivalWatch(receiving,t.e,previous);
   transit=solarPassage(receiving,'in',flight.pos.slice(),t.tunnelSeed);
   delete flight.holeArrivalRest;placeReceivingPilot(transit);
  }else jumpArrival={age:0,phase:t.duration,hole:t.hole};
  const ward=world.find(q=>q.caseWing);
  if(ward){ward.pos=forwardPoint(75,35,8);ward.vel=flight.vel.slice();ward.yaw=flight.yaw;ward.pitch=flight.pitch;}
  save();
}
function solarSwitchWhite(t){
 if(!t?.passagePhase||t.passagePhase==='launch')return 0;
 return clamp(t.passagePhase==='out'?(t.age-holeJumpOut+1.5)/1.5:1-t.age/1.5,0,1);
}
function portalVFX(w,h){if(transit?.passagePhase)return;const g=pen;g.save();
 if(transit){const phase=clamp((transit.age-transit.align)/transit.duration,0,1),alpha=Math.sin(Math.PI*phase);g.translate(w*.5,h*.47);const rad=Math.hypot(w,h)*.65;for(let i=0;i<62;i++){const a=i*2.39996,c=(i*.317+phase*1.4)%1,r=rad*c*c;g.lineWidth=.5+3*c;g.strokeStyle='rgba('+(transit.lane?'99,212,235':'184,173,255')+','+alpha*(.15+.7*c)+')';g.beginPath();g.moveTo(Math.cos(a)*r*.75,Math.sin(a)*r*.75);g.lineTo(Math.cos(a)*(r+12),Math.sin(a)*(r+12));g.stroke()}}
 g.restore();
}
function laneReadout(e){
 if(e.kind!=='lane')return '';
 if(e.convoyJammed)return '<small>OFFLINE · JAMMING SIGNAL</small>';
 if(cordonClosed(e))return e.laneRoute===escapeRoutes[1]?'<small>HOLD · AWAIT CLEARANCE</small>':'<small>OFFLINE · NAVAL BLOCKADE</small>';
 if(beringRaidOffline(e))return '<small>OFFLINE · RAID IN PROGRESS</small>';
 const seconds=Math.ceil(laneRepairUntil(e)-simTime);
 return seconds>0?'<small>OFFLINE · REPAIR '+seconds+'s</small>':'';
}
function sensorReadout(){
 const climb=flight.sequence;
 if(climb?.kind==='dock'&&climb.surfaceAge!=null&&azurePier(climb.port)){
  return '<span class="minilabel">Azure Coast</span><b>Ferry pier</b><small>'+Math.round(azurePadPose(climb).offset[1])+' m above pad</small>';
 }
 if(climb?.kind==='launch'&&climb.surfaceAge!=null){
  const height=Math.max(0,Math.round(surfacePadPose(climb).offset[1]));
  const fix=surfacePadDuration(climb)-climb.surfaceAge<2.4?'Orbital lock':height+' m above pad';
  return '<span class="minilabel">Departure</span><b>'+esc(climb.port.name)+'</b><small>'+fix+'</small>';
 }
 const e=target();if(!sensorVisible(e))return '';
 const hostile=isHostile(e),convoy=convoySlot(e)>=0,d=dist(pilotSightFix(e),flight.pos);
 const s=hostile||convoy?Math.ceil(e.shield||0):null;
 const h=convoy?convoyHull(e):(hostile&&!spentShip(e)||striderAlly(e)||e.kind==='escort'||e.ashbyPod)&&Number.isFinite(e.health)?Math.round(100*e.health/(e.maxHealth||e.health||1)):null;
 return '<span class="minilabel">'+esc(maskedByPlate(e)?'Behind plating':maskedByCityField(e)?'Behind city shield':spentShip(e)?'Out of the fight · Leave her':hostile?reachTargetReport(e)||'Combat tracking':contactClass(e))+'</span><b>'+esc(pilotSightName(e))+'</b><small><span data-sight-range>'+esc(displayDistance(d))+'</span>'+(e.saffronTerminal&&(flight.auto===e.id||flight.sequence?.port===e)?' · Bay '+(saffronBaySlot(e)+1):'')+(concordGateRestriction(e)?' · '+esc(concordGateRestriction(e)):'')+(hostile?' · '+missilePanelStatus(e):'')+(e.rescuePod&&recoveringAshby()?' · AIR '+podAirClock():'')+'</small>'+arrestVitals(e)+(e.scanReport?.borderPermit?'<small>PERMIT · '+esc(e.scanReport.borderPermit)+'</small>':'')+(e.serial&&e.borderRelay!==undefined?'<small>SERIAL · '+esc(e.serial)+'</small>':'')+(e.scanReport?.driveSerial?'<small>DRIVE · '+esc(e.scanReport.driveSerial)+'</small>':'')+(e.scanReport?.activity?'<small>'+esc(e.scanReport.activity)+'</small><small>'+e.scanReport.weapons.length+' EMPLACEMENTS</small>':e.scanReport&&(e.shelfBattery||e.shelfBerth)?'<small>'+e.scanReport.weapons.length+(e.scanReport.weapons.length===1?' EMPLACEMENT · ':' EMPLACEMENTS · ')+e.scanReport.weapons[0].range+' m</small>':e.scanReport?.beforeTransfer?'<small>CARGO CHANGED · RESCAN</small>':e.scanReport?'<small>SCANNED CARGO · '+esc(scanCargoText(e.scanReport))+'</small>':e.demandReceipt?'<small>TRANSFERRED · SCAN HOLD</small>':'')+(e.fleeing?'<small>'+esc(e.cruiseDisabled>0?'CRUISE DISRUPTED · '+Math.ceil(e.cruiseDisabled)+'s':e.cruise?'FLEEING · CRUISE':e.cruiseCharge>0?'FLEEING · CHARGING':'BREAKING OFF')+'</small>':'')+(e.salvaged?'<small>SALVAGE RECOVERED</small>':'')+laneReadout(e)+collectorReadout(e)+(e.lanternMine?lanternLampReading(e):'')+(h==null?'':'<small>'+(s==null?'':'SHIELD '+s+' &nbsp; ')+'HULL '+h+'%</small>')}
function sensorAction(e,d){
 const sleeve=winterRelay(e);
 if(sleeve)return ['sensorcmd:KeyO',winterScanned(sleeve)?'Sleeve on file':flight.winterScan?'Sampling '+Math.floor(flight.winterScan.elapsed/3*100)+'%':'Scan sleeve',!winterScanReady(e)||!!flight.winterScan];
 const locked=!!(transit||warp||flight.sequence),s=p.mission?.courier;
 const bell=yardBellSlot(e);
 if(bell>=0&&flight.yardPickup?.id===e.id)return ['sensorcmd:KeyO','Recording beam',true];
 if(bell>=0)return ['sensorcmd:KeyO',d>380?'Approach to 380 m':p.yardBells.samples[bell]?'Hear beam again':'Record beam',locked||d>380];
 if(wardSearchMarker(e)){
  const contact=wardSignalContact();
  return ['wardfollow',!contact?'Searching for launch':contact.artifactCase?'Target loose spool':'Approach launch',locked||!contact];
 }
 if(e.artifact===wardSpool.id)return ['tractortarget',!inTractorRange(e)?'Approach within '+fieldRange(e)+' m':load()>=holdSize()?'Free one cargo space':'Tractor spool',locked||!inTractorRange(e)||load()>=holdSize()];
 if(e.lanternMine&&lanternLampInRange(e)&&p.mission.outlaw.ice.replyAt==null&&p.mission.outlaw.ice.guideFlashAt==null)
  return ['sensorcmd:BracketRight','Flash back',locked||simTime<(flight.signalUntil||0)];
 if(collectorFormationRisk(e))return ['sensorcmd:manual','Break formation',locked];
 if(fieldGasRefinery(e))return ['sensorcmd:F3','Request H-fuel transfer moor',locked||!dockingAllowed(e)];
 if(guildMoor(e)&&ship().mooring)return ['sensorcmd:F3','Moor for ore transfer',locked||!dockingAllowed(e)];
 if(isBorderHardware(e))return ['sensorcmd:KeyO',e.borderPost?'Read watch bulletin':e.borderPylon!==undefined?'Read lane clearance':'Read transmitter serial',locked||d>700+e.r];
 if(e.borderRole==='buyer')return ['sensorcmd:KeyO','Copy receiving invoice',locked||d>700+e.r||p.mission?.border?.phase!=='copy'];
 if(e.borderSlot!==undefined&&p.mission?.border?.phase!=='report'){
  const s=p.mission.border,matched=e.borderSlot===s.flag;
  if(matched&&['shadow','listen'].includes(s.phase))return ['sensorcmd:trail','Trail at 900 m',locked];
  return s.inspected[e.borderSlot]?['sensorcmd:KeyP',matched?'Challenge permit':'Hail cleared ship',locked||d>700+e.r]:['sensorcmd:KeyO','Read cargo permit',locked||!canScanShip(e)||!inInspectionRange(e)];
 }
 if(e.arrestPod&&e.stowed)return ['tractortarget','Collar engaged',true];
 if(e.reliefShip&&p.mission?.escortRun?.phase==='case')return ['sensorcmd:KeyP','Leave the case',locked||d>900];
 if(e.reliefShip&&p.mission?.escortRun?.phase==='locate')return ['sensorcmd:KeyO','Read starter',locked||d>450];
 if(e.reliefShip&&p.mission?.escortRun?.phase==='transfer')return ['sensorcmd:F4','Hold formation',locked||!pilotControlState('wing',e,currentManeuver()).available];
 if(e.arrestLead)return ['sensorcmd:KeyO','Read flight record',locked||d>700+e.r];
 if(e.arrestRole==='subject'&&arrestJob()?.variant===1&&p.mission.arrest.phase==='contact'&&p.mission.arrest.contact)return ['sensorcmd:F4','Match transport',locked||!pilotControlState('wing',e,currentManeuver()).available];
 if(e.arrestRole==='subject'&&platformHailReady())return ['sensorcmd:KeyP','Send receipt',locked||d>700+e.r];
 if(e.arrestRole==='watch'||e.arrestRole==='subject'&&p.mission?.arrest?.phase==='contact'&&(arrestJob()?.variant===1||p.mission.arrest.offered||arrestJob()?.variant===2&&e.cruiseDisabled>0))return ['sensorcmd:KeyP',e.arrestRole==='watch'?'Hear watch officer':arrestJob().variant===1?'Open transfer channel':'Accept surrender',locked||d>700+e.r];
 if(e.warrantRole==='lead'&&step()?.kind==='boardWarrant'){
  const action=warrantCases[step().variant].action;
  return ['sensorcmd:'+(action==='hail'?'KeyP':'KeyO'),action==='hail'?'Hear witness':action==='scan'?'Read service log':'Read transmission',locked||d>700+e.r];
 }
 if(e.disposalCase!==undefined){
  const c=p.mission.disposal.cases[e.disposalCase];
  if(!c.read||!c.protected)return ['sensorcmd:KeyO',c.medical?'Read carton seal':'Inspect freight',locked||d>700+e.r];
 }
 if(e.warrantRole==='wing'&&p.mission?.warrant?.phase==='inspect')return ['sensorcmd:KeyO','Read drive serial',locked||!canScanShip(e)||!inInspectionRange(e)];
 if(e.strikeRole==='support'&&p.mission?.strike?.variant===0&&!p.mission.strike.cleared)return ['sensorcmd:KeyP','Call shift launch',locked||d>700];
 if(e.strikeCore&&e.variant===1&&p.mission?.strike?.phase==='clearance'&&!p.mission.strike.cleared)return ['sensorcmd:KeyO','Designate depot',locked||d>550];
 if(e.fennPilot){
  const s=p.mission.fennRide;
  if(!s.cold||s.hot)return ['sensorcmd:KeyO',s.hot?'Scan warm drive':'Scan cold drive',locked||!inInspectionRange(e)];
  return ['sensorcmd:F4','Formation',!pilotControlState('wing',e,currentManeuver()).available];
 }
 if(e.strikeBearing||e.strikeCore)return ['sensorcmd:KeyO',e.strikeBearing?'Read bearing':'Scan installation',locked||d>550];
 if(e.searchFor)return ['sensorcmd:KeyP','Hail rescue boat',locked];
 if(e.foundryWreck)return foundryBeaconAction(e,locked);
 if(e.havenSection)return ['sensorcmd:KeyO','Read section plates',locked||d>e.r+700];
 if(e.watchAddress){
  const state=p.mission?.expeditionState;
  if(state?.phase!=='watch'||!state.heartwaterFlight||e.dead||watchAddress(state)!==e.watchAddress)return null;
  return watchSensor(state,locked,d);
 }
 if(orderScanTrack(e))return ['sensorcmd:KeyO','Copy cabin track',locked||d>orderScanRange(e)];
 if(lampScanKey(e))return ['sensorcmd:KeyO',e.name==='Kite String'?'Copy lamp plate':'Read watch bell',locked||d>lampRange(e)];
 if(breakfastReader(e))return ['sensorcmd:KeyO','Read breakfast slip',locked||d>breakfastRange(e)];
 if(e.alborada)return ['sensorcmd:KeyO','Survey colony ship',locked||d>e.r+700];
 if(convoySlot(e)>=0)return ['sensorcmd:F4',flight.auto===e.id&&flight.autoMode==='formation'?'Break formation':'Form up',!convoyFormation(e)];
 if(['salvage','wreck'].includes(e.kind)){
  const clamped=e.courierPacket&&(e.stowed||s?.releaseAge<.7);
  return ['tractortarget',clamped?'Clamps engaged':'Tractor target',locked||!inTractorRange(e)||!!e.tractor||!!e.salvaged||clamped];
 }
 if(!s)return;
 if(e.courierRole==='loader'&&!s.release)return ['sensorcmd:KeyP','Request case release',locked||d>700];
 if(e.courierRelay&&s.variant===0)return ['sensorcmd:KeyO','Read counterfoil',locked||d>520];
 if(e.courierRole==='medical')return ['sensorcmd:F4','Formation',!pilotControlState('wing',e,currentManeuver()).available];
 if(e.courierRole?.startsWith('witness')){
  if(!s.heard[Number(e.courierRole.slice(-1))])return ['sensorcmd:KeyP','Request countersign',locked||d>700];
  return ['sensorcmd:seal','Transmit witness seal',!courierSealReady(e,s)];
 }
}
// The starboard receiver has its own power. Measure from the ship's nose
// even when the pilot glances aft. The rear half of the sky stays on the
// rim so a contact dead astern cannot look like one straight ahead.
function standbyBearing(delta,basis){
 const [x,y,z]=basis.map(axis=>V.dot(delta,axis)),across=Math.hypot(x,y);
 const angle=Math.atan2(across,z),deg=180/Math.PI;
 const horizontal=Math.hypot(x,z);
 const yaw=horizontal<=across*1e-7?0:Math.atan2(x,z)*deg;
 const pitch=Math.atan2(y,horizontal)*deg;
 const radius=19*Math.min(1,Math.sqrt(angle/(Math.PI/2)));
 if(across<Math.abs(z)*1e-7&&z<0)return {dx:19,dy:0,yaw:180,pitch:0,aft:true};
 return {dx:across?radius*x/across:0,dy:across?-radius*y/across:0,yaw,pitch,aft:z<0};
}
function paintStandbyBearing(cv,e){
 const {dx,dy,yaw,pitch,aft}=standbyBearing(V.sub(pilotSightFix(e),flight.pos),flight.direction);
 const hostile=isHostile(e);
 const g=cv.getContext('2d'),signal=hostile?'#ff947f':aft?'#ffaf70':'#80ffdb';
 g.setTransform(2,0,0,2,0,0);g.fillStyle='#06151b';g.fillRect(0,0,184,56);
 g.save();g.translate(28,28);g.strokeStyle='#467677';g.lineWidth=1;
 for(const r of [10,22]){g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.stroke()}
 g.beginPath();g.moveTo(-24,0);g.lineTo(24,0);g.moveTo(0,-24);g.lineTo(0,24);g.stroke();
 g.strokeStyle=signal;g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.lineTo(dx,dy);g.stroke();
 g.translate(dx,dy);g.rotate(Math.PI/4);g.fillStyle='#06151b';g.fillRect(-3,-3,6,6);g.strokeRect(-3,-3,6,6);g.restore();
 const turn=(v,minus,plus)=>Math.abs(v)<.05?'0°':(v<0?minus:plus)+' '+Math.abs(v).toFixed(Math.abs(v)<10?1:0)+'°';
 const az=turn(yaw,'LEFT','RIGHT'),el=turn(pitch,'DOWN','UP');
 deckText(g,(hostile?'HOSTILE':'STANDBY')+(aft?' · AFT':' · FWD'),60,13,12,signal);
 deckText(g,az,60,32,17,'#e5ffff');
 deckText(g,el,60,51,17,'#e5ffff');
 const label='Backup bearing from the nose · '+(hostile?'hostile · ':'')+(aft?'aft':'forward')+' · '+az+' · '+el;
 if(cv.title!==label){cv.title=label;cv.setAttribute('aria-label',label)}
}
// The radio, action list and schematic run at instrument cadence. Only
// advance the range with each frame of the projected sight.
function syncSightRange(e,fix){
 const panel=$('#sensortarget');
 if(panel?.contactId!==e.id||!panel.rangeNode)return;
 const text=displayDistance(dist(fix,flight.pos));
 if(panel.rangeNode.textContent!==text)panel.rangeNode.textContent=text;
 if(panel.dishScope)paintCollectorScope(panel.dishScope,e);
}
function updateTargetPanel(){
 const panel=$('#sensortarget'),e=target(),reading=sensorReadout();
 if(!reading){if(panel.innerHTML)panel.innerHTML='';panel.contactKey=panel.rangeNode=panel.dishScope=null;return}
 const scope=!!e.rescueDish&&flight.view==='cockpit'&&!flight.showSchematic&&p.mission?.expeditionState?.phase==='challenge'&&collectorDishPose(e).age!=null;
 const standby=!scope&&flight.view==='cockpit'&&!projectorOnline()&&!flight.showSchematic&&flight.sequence?.surfaceAge==null;
 const action=sensorAction(e,dist(e.pos,flight.pos)),key=e.id+'/'+(action?.[0]||'')+'/'+!!flight.showSchematic+'/'+scope+'/'+standby;
 if(panel.contactKey!==key){
  panel.contactKey=key;panel.contactId=e.id;
  panel.innerHTML=(flight.showSchematic?statusFrame(true)+targetFittingControls(true):'')+'<div class="sensor-reading"></div>'+(action?button(action[1],action[0],'smallBtn sensor-primary'):'')+button(flight.showSchematic?'Readout':'Schematic','hudschematic','smallBtn')+(flight.showSchematic?button('Target status','status:'+e.id,'smallBtn'):'');
 }
 const data=panel.querySelector('.sensor-reading');
 if(scope||standby){
  let cv=panel.querySelector('canvas.target-scope');
  if(!cv){
   cv=document.createElement('canvas');cv.width=368;cv.height=112;
   cv.className='target-scope '+(scope?'collector-scope':'bearing-repeater');
   if(scope)cv.setAttribute('aria-label','Upper dish · live profile');
   panel.insertBefore(cv,data);
  }
  panel.dishScope=scope?cv:null;
  if(scope)paintCollectorScope(cv,e);
  else paintStandbyBearing(cv,e);
 }else panel.dishScope=null;
 if(data._reading!==reading){
  data._reading=reading;data.innerHTML=reading;
  panel.rangeNode=data.querySelector('[data-sight-range]');
 }
 if(action){
  const control=panel.querySelector('.sensor-primary');
  if(control.textContent!==action[1])control.textContent=action[1];
  control.disabled=!!action[2];
  if(action[0]==='sensorcmd:F4')control.setAttribute('aria-pressed',String(flight.auto===e.id&&flight.autoMode==='formation'));
 }
 if(flight.showSchematic)updateLiveSchematic(panel,e);
 panel.setAttribute('data-disposition',contactDisposition(e).toLowerCase());
}

// A straight lead trails the wing on a sustained close turn. Measure the
// change between observed velocities, without reading the NPC's destination.
// The sample expires with the velocity it describes, including on reload.
let observedTurn;
// Free flight and contracts, whose targets fly the same circuits. Authored
// story battles keep the straight lead they were balanced with.
function leadsTurns(e){
 return !p.mission||p.mission.source==='job'&&e.bountyLeg!=null;
}
function observeFighterTurn(e,previous,dt){
 observedTurn=null;
 if(!previous||!(dt>0)||V.len(previous)<1||V.len(e.vel)<1)return;
 const a=V.unit(previous),b=V.unit(e.vel),axis=V.cross(a,b);
 const rate=Math.atan2(V.len(axis),V.dot(a,b))/dt;
 if(rate<.08||rate>5)return;
 observedTurn={velocity:e.vel,rate,normal:V.cross(V.unit(axis),e.vel)};
}
function fighterLead(e,speed,origin){
 const direct=intercept(e,speed,origin),turn=observedTurn;
 if(!direct||!turn||e.vel!==turn.velocity||e.id!==focusId||!leadsTurns(e))return direct;
 let t=dist(direct,origin)/speed;
 if(t>.65)return direct;
 // Integrate the observed turn over the round's flight, then recheck
 // travel time from this barrel. Longer shots keep a straight lead.
 const weight=clamp((.65-t)/.22,0,1);
 let point;
 for(let i=0;i<3;i++){
  const angle=t*turn.rate;
  const forward=t+weight*(Math.sin(angle)/turn.rate-t);
  const across=weight*(1-Math.cos(angle))/turn.rate;
  point=V.add(e.pos,V.add(V.mul(e.vel,forward),V.mul(turn.normal,across)));
  t=dist(point,origin)/speed;
 }
 return point;
}
function aimSolution(e,speed=gun().projectileSpeed||600,origin=flight.pos,instant=!!gun().beam){
 // Use the observed drift, including barren fragments. A lock must
 // never reveal the yield of an untested rock.
 if(e?.miningDrifter&&sensorVisible(e))return instant?e.pos:intercept(e,speed,origin);
 if(e?.cargoDepot)return depotAimPoint(e);
 if(e?.trackedGun!=null&&e.kind==='wreck'){
  if(!fittingSignal(e))return null;
  const fitting=wreckSelectableFittings(e).find(m=>m.key===e.trackedGun);
  if(fitting)return wreckFittingPosition(e,fitting);
 }else if(e?.trackedGun!=null){
  if((e.trackedGun==='mine'||e.trackedGun==='countermeasure')&&e.fittingHealth?.[e.trackedGun]!==0){
   const mount=npcDispenserMounts(e).find(m=>m.key===e.trackedGun);
   if(mount){const pos=npcDispenserFrame(e,mount.key,mount.spec).center;return instant?pos:intercept({pos,vel:e.vel},speed,origin)}
  }
  if(e.trackedGun==='shield'&&e.fittingHealth?.shield!==0){
   const shield=npcShieldMount(e);
   if(shield){const pos=npcShieldFrame(e,shield).center;return instant?pos:intercept({pos,vel:e.vel},speed,origin)}
  }
  const launcher=npcLauncherMounts(e).find(m=>m.key===e.trackedGun);
  if(launcher){
   const pos=npcLauncherRack(e,launcher.key).pos;
   return instant?pos:intercept({pos,vel:e.vel},speed,origin);
  }
  const mounts=npcWeaponMounts(e),mount=mounts.find(m=>m.key===e.trackedGun);
  if(mount){
   const pose=npcMountPose(e,mount,mounts),pos=pose.targetPoint||V.mix(pose.center,pose.muzzle,.55);
   return instant?pos:intercept({pos,vel:e.vel},speed,origin);
  }
 }
 const survey=customsDriveTarget(e);
 if(!survey&&!isHostile(e))return null;
 if(e.ringBattery)return e.ringBattery.origin;
 if(e.cedarGenerator)return cedarFeedSight(e);
 const pos=instant?e.pos:fighterLead(e,speed,origin);
 if(!pos||!survey)return pos;
 return V.sub(pos,V.mul(V.basis(e.yaw,e.pitch)[2],e.scale*1.5));
}
function drawLead(w,h,g=pen){
 const e=target(),pos=aimSolution(e);
 if(!pos)return;
 const lead=renderer.project(pos),center=renderer.project(e.pos);
 if(lead.z<=0||lead.x<0||lead.y<0||lead.x>1||lead.y>1)return;
 const x=w*lead.x,y=h*lead.y;
 const ore=!!e.miningDrifter;
 g.save();g.strokeStyle=ore?'#83e6dbb8':'#ffa58cbb';g.setLineDash([2,4]);
 g.beginPath();g.moveTo(center.x*w,center.y*h);g.lineTo(x,y);g.stroke();
 g.setLineDash([]);g.strokeStyle=ore?'#a1f8f1':'#ffe4a7';g.lineWidth=1.35;
 g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.stroke();
 g.beginPath();g.moveTo(x-11,y);g.lineTo(x-7,y);g.moveTo(x+7,y);g.lineTo(x+11,y);g.stroke();
 const label=targetFittingLabel(e);
 if(label){
  g.font='600 11px ui-monospace, monospace';g.textAlign='left';
  const width=g.measureText(label).width,left=x+width+20>w?x-width-16:x+14;
  g.fillStyle='#07151dd9';g.fillRect(left-3,y-20,width+6,15);
  g.fillStyle='#ffe4a7';g.fillText(label,left,y-9);
 }
 g.restore();
 return {x,y};
}
function pickUnderPointer(u=(mouse.x+1)/2,v=(mouse.y+1)/2,keepCourse=false){
 let best=null,score=Infinity;
 const scale=flight.view==='cockpit'?projectorScale(overlay.clientWidth,overlay.clientHeight):1;
 const w=overlay.clientWidth*scale,h=overlay.clientHeight*scale;
 for(const e of world){
  if(!sensorVisible(e))continue;
  const q=renderer.project(e.pos);if(q.z<1)continue;
  const rad=clamp(e.r*h/(renderer.lens[1]*q.z*2),10,55),d=Math.hypot((q.x-u)*w,(q.y-v)*h);
  if(d<=rad+12&&d<score){best=e;score=d}
 }
 if(best){focusId=best.id;if(!keepCourse)flight.auto=null;sound('select');notify(best.name,1000)}
 return best;}
function animatePort(dt){if(mode!=='station'||!portMotion)return;let c=portMotion,canvas=c.el;if(!canvas.isConnected)return;if(c.quietWindow){drawQuietWindow(c,dt);return}if(c.drawRoom){c.drawRoom(c,dt);return}c.t+=dt;let w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio||1,1.4);if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=w*d;canvas.height=h*d}const g=canvas.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);let t=c.t;const bar=lastPortTab==='bar';for(let i=0;i<(bar?2:4);i++){let period=18+i*8,ph=(t/period+c.seed+i*.239)%1,dir=i%2===0?1:-1,size=w*(bar?.024:.039)*(1+.37*(i%3)),x=dir===1?(-.08+ph*1.2)*w:(1.12-ph*1.2)*w,y=(bar?.25:.24)*h+(i%3)*.066*h+Math.sin(ph*6+i)*h*.016;let a=Art.image('art/traffic-'+(i%2?'tug':'shuttle')+'.webp');if(!a)continue;g.save();g.globalAlpha=.72;g.translate(x,y);g.scale(dir,1);g.drawImage(a,-size/2,-size*a.height/a.width/2,size,size*a.height/a.width);g.globalCompositeOperation='screen';const sz=5+size*.14;g.drawImage(Art.glow('#8fd5ff'),-size*.49-sz/2,-sz/2,sz,sz);g.restore()}
 const t0=t%6.4,beacon=Math.max(0,1-Math.abs(t0-.18)/.13)+Math.max(0,1-Math.abs(t0-.54)/.11);
 if(beacon>.02){g.globalAlpha=beacon*.78;let light=Art.glow('#ffb771');for(let i=0;i<3;i++){let x=w*(.65+i*.081),y=h*(.74-i*.018);g.drawImage(light,x-11,y-9,22,18)}g.globalAlpha=1}
}
function portOverlay(){const old=$('#portTraffic');if(old)old.remove();if(mode!=='station')return;let c=document.createElement('canvas');c.id='portTraffic';backdrop.appendChild(c);portMotion={el:c,t:0,seed:(hash(p.port)%103)/103}}
// With Track engaged, the keyboard bank has no pointing device. Use the
// selected lead as on the cockpit trigger. Right-click, touch, free aim
// and the individual gun keys keep the pilot's own sight.
function keyboardTrackSight(){
 if(!prefs.assist||!keys.has('KeyJ')||flight.autoMode!=='track'||flight.auto==null||
    flight.auto!==focusId||mouse.fire||stick.fire||touchShot||lookingBack())return null;
 const contact=target();
 return contact&&isHostile(contact)&&canTrackContact(contact)?contact:null;
}
function aimAt(frame,spec,origin){
 const b=frame.cam.basis,l=frame.lens,center=stick.active||!mouse.inside,raw=touchShot?[touchShot.x,touchShot.y]:[center?0:mouse.x,center?0:mouse.y];let x=raw[0],y=raw[1],focus=target(),solution=aimSolution(focus,spec.projectileSpeed||600,origin,!!spec.beam);
 const near=focus?frame.project(focus.pos):null,look=solution&&frame.project(solution);
 if(keyboardTrackSight()){
  if(!look||look.z<=0||dist(origin,solution)>spec.range)
   return {hit:forwardPoint(spec.range||800),x:.5,y:.5,assist:false,blind:true,outOfRange:!!look&&look.z>0};
  return {hit:solution,x:look.x,y:look.y,assist:true};
 }
 if(!touchShot&&flight.consoleSight&&focus&&(isHostile(focus)||focus.miningDrifter)&&!(look?.z>0)){
  return {hit:forwardPoint(spec.range||800),x:.5,y:.5,assist:false,blind:true};
 }
 if(!touchShot&&(flight.consoleSight||center&&flight.consoleLean>.001&&flight.view==='cockpit'&&!lookingBack())){
  const sight=flight.consoleSight&&look?.z>0?look:frame.project(forwardPoint(spec.range||800));
  if(sight.z>0){x=sight.x*2-1;y=sight.y*2-1}
 }
 const r=.057*(stick.active?1.55:1);let assist=false;if(look&&look.z>2&&look.z<spec.range&&prefs.assist&&Math.hypot((look.x*2-1-x)*l[0]/l[1],look.y*2-1-y)<r){x=look.x*2-1;y=look.y*2-1;assist=true}
 const ray=V.unit(V.add(b[2],V.add(V.mul(b[0],x*l[0]),V.mul(b[1],-y*l[1]))));const z=near&&near.z>10&&near.z<spec.range&&(Math.hypot((near.x*2-1-x)*l[0]/l[1],near.y*2-1-y)<.45||assist)?(look?.z||near.z):spec.range||800;
 const hit=V.add(frame.cam.eye,V.mul(ray,z/Math.max(.05,V.dot(ray,b[2]))));return {hit,x:(x+1)/2,y:(y+1)/2,assist}
}
function intercept(e,speed,from){const rel=V.sub(e.pos,from),v=e.vel||[0,0,0],a=V.dot(v,v)-speed*speed,b=2*V.dot(rel,v),c=V.dot(rel,rel),disc=b*b-4*a*c;if(disc<0)return null;const ts=Math.abs(a)<1e-7?[-c/(b||1)]:[(-b-Math.sqrt(disc))/(2*a),(-b+Math.sqrt(disc))/(2*a)];const t=Math.min(...ts.filter(v=>v>0));return Number.isFinite(t)&&t<4?V.add(e.pos,V.mul(v,t)):null}
function fireFrame(){if(renderer?.cam&&renderer?.project)return renderer;const b=flight.direction,eye=flight.pos,lens=[1,.6];return {cam:{eye,basis:b},lens,project(q){const d=V.sub(q,eye),z=V.dot(d,b[2]);return {x:.5+.5*V.dot(d,b[0])/(lens[0]*Math.max(z,.01)),y:.5-.5*V.dot(d,b[1])/(lens[1]*Math.max(z,.01)),z}}}}
function muzzleWorld(frame,side){return V.add(forwardPoint(4),V.mul(flight.direction[0],side))}

function approachPose(s,q){
 const f=flight,dock=s.kind==='dock';
 if(s.iceLift){
  const {ringTime,seconds}=s.iceLift,age=q*s.duration;
  if(dock?age>=ringTime:age<=seconds)return copperLiftPose(s,age);
  q=clamp((age-(dock?0:seconds))/ringTime,0,1);
 }
 const movingTime=(s.iceLift?.ringTime??s.duration)-(s.launchDelay||0)-(s.orbitClimb?.duration||0);
 if(s.orbitClimb){
  const age=q*s.duration;
  if(age>=movingTime){
   const pose=playerLanePose(s.orbitClimb,age-movingTime),axis=V.unit(pose.vel);
   Object.assign(f,pose,{yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(clamp(axis[1],-1,1)),speed:V.len(pose.vel)});
   f.direction=V.basis(f.yaw,f.pitch,f.roll);return;
  }
  q=age/movingTime;
 }
 if(s.mooring&&dock)q=Math.min(1,q*s.duration/s.berthRoute.duration);
 if(s.launchDelay)q=clamp((q*s.duration-s.launchDelay)/movingTime,0,1);
 if(s.ringEntrySpeed){
  const axis=V.unit(V.sub(s.end,s.start));
  f.speed=s.ringEntrySpeed+(s.exitSpeed-s.ringEntrySpeed)*q;
  f.pos=V.add(s.start,V.mul(axis,(s.ringEntrySpeed+f.speed)*.5*q*movingTime));
  f.vel=V.mul(axis,f.speed);f.throttle=clamp(f.speed/ship().speed,0,1);
  return;
 }
 const t=smoothStep(q);
 if(s.berthRoute){
  const age=q*s.berthRoute.duration,pose=dockingRoutePose(s.berthRoute,age),orientation=dockingAttitude(s.berthRoute,age,s.yaw,s.pitch,s.roll);
  Object.assign(f,pose,{yaw:orientation.yaw,pitch:orientation.pitch,roll:orientation.roll,direction:orientation.basis,speed:V.len(pose.vel)});
  // The docking controller owns the drive until handoff. Clear the
  // incoming throttle at the hold and when the clamp takes the load.
  f.throttle=clamp(f.speed/ship().speed,0,1);
  return;
 }
 // Preserve the real approach position; never teleport to an arbitrary animation start.
 if(dock)f.pos=V.mix(s.start,s.end,t);
 else{const delta=V.sub(s.end,s.start),endVelocity=V.mul(V.unit(delta),s.exitSpeed??35),h=q*q*q-q*q;f.pos=V.add(V.mix(s.start,s.end,t),V.mul(endVelocity,movingTime*h))}
 const turn=smoothStep(Math.min(1,q*2));
 f.yaw=s.yaw+normAngle(s.endYaw-s.yaw)*turn;
 f.pitch=s.pitch+(s.endPitch-s.pitch)*smoothStep(Math.min(1,q*2));
 f.roll=dock?s.roll*(1-smoothStep(Math.min(1,q*2))):s.roll;
 f.direction=V.basis(f.yaw,f.pitch,f.roll);
 const delta=V.sub(s.end,s.start);
 f.vel=V.mul(delta,6*q*(1-q)/movingTime);
 if(!dock)f.vel=V.add(f.vel,V.mul(V.unit(delta),(s.exitSpeed??35)*(3*q*q-2*q)));
 f.speed=V.len(f.vel);
}
function transitionCover(opacity){let cover=document.getElementById('transitionCover');if(!cover){cover=document.createElement('div');cover.id='transitionCover';cover.setAttribute('aria-hidden','true');document.getElementById('game').appendChild(cover)}cover.style.transition='none';cover.style.opacity=String(opacity);return cover}
function stationTransition(kind,port,done,selectedBay=false){if(!port||flight.sequence)return;if(kind==='dock'&&(holdRecoveryDeparture(port)||holdCustodyBerth(port)||!checkDocking(port)))return;
 if(kind==='launch')AudioDeck.stopConversation?.();
 if(port.planetRing&&!selectedBay&&kind==='dock'&&flight.auto!==port.id)nominatePlanetRing(port,flight);
 if(!selectedBay&&isFragmentDock(port)&&kind==='dock'&&flight.portRequest?.port!==port.id)assignCobaltBay(port,flight);
 if(kind==='dock'&&flight.portRequest?.port===port.id&&flight.portRequest.kind==='inbound')flight.portRequest.kind='dock';
 else if(flight.portRequest?.port!==port.id||flight.portRequest.kind!==kind)flight.portRequest={port:port.id,kind,ticket:++portQueueTicket};
 if(portCorridorBusy(port)){
  if(kind==='dock'){
   if(flight.dockingWait!==port.id)notify('Docking corridor occupied · holding for clearance');
   flight.dockingWait=port.id;flight.auto=port.id;flight.autoMode='dock';
  }else{
   // A briefing has already cleared cinema before calling its departure.
   // Keep the ticket and the mission's launch callback together, and give
   // the station loop a live room in which to advance and cancel the queue.
   flight.portRequest.done=done;
   if(mode==='cine'&&!cinema)stationPage('dispatch');
   for(const button of ui.querySelectorAll('[data-action="launch"]')){
    button.dataset.launchLabel??=button.textContent;button.textContent='Cancel launch request';
   }
   if(!showLaunchQueue())notify('Launch requested · holding for flight traffic');
  }
  return;
 }
 clearPortRequest();flight.controlBank=0;
 const f=flight,berth=hasFixedBerth(port)?berthFrame(port):null,axis=berth?berth.axis:V.len(V.sub(f.pos,port.pos))>1?V.unit(V.sub(f.pos,port.pos)):[0,0,-1],dock=kind==='dock';
 const route=dock&&berth?dockingRoute(port,f):null;
 // This short, offset transfer uses lateral jets. Keep the lock in
 // view while sliding from the waiting position to the centreline.
 if(route&&isResearchBerth(port)&&route.angle<1&&route.radius<340)
  route.faceLock=true;
 if(dock&&berth&&!route){f.auto=null;f.throttle=0;f.cruise=false;f.charge=0;notify('Hull clearance too tight · move away from the gantry and request docking again');return;}
 if(dock&&p.policeWatch?.order)clearPoliceOrder();
 if(dock&&port.wick)notify('Wick Sound · docking beacon locked');
 else if(dock&&!silentPrison(port))say(port.kind==='planet'?VoiceBank.clearance.planet:VoiceBank.clearance.station,port.name,0,null,'Lane control');
 const near=berth?berth.inside:V.add(port.pos,V.mul(axis,port.r+18)),far=berth?berth.exit:V.add(port.pos,V.mul(axis,port.r+145));
 const heading=V.mul(axis,dock?-1:1),endYaw=Math.atan2(heading[0],heading[2]),endPitch=Math.asin(clamp(heading[1],-1,1));
 const mooring=port.newgatePrison&&berth?.newgateSlot!=='A'?(ship().mooring==='large'?1:-1):isFragmentDock(port)&&externalBay(port,cobaltBaySlot(flight,port))?(ship().mooring==='large'?1:-1):guildMoor(port)?(ship().mooring==='large'?1:-1):0,camera=renderer.cam;
 if(!dock){
  // The yard has turned the ship outboard before returning the controls.
  // Keep the locking stroke and corridor reservation even at an open collar.
  radio=null;AudioDeck.stopVoice();
  f.pos=near;f.yaw=endYaw;f.pitch=endPitch;f.roll=berth?deckRoll(berth.basis):0;
  f.direction=V.basis(f.yaw,f.pitch,f.roll);f.vel=[0,0,0];f.speed=0;
  startLaunchSeat(0);
 }
 if(!dock&&step()?.kind==='returnPatrol'&&p.mission.passage?.stationOrders&&port.name==='Willard Research Station'&&sunwardFlight().phase==='crossing'&&!sunwardFlight().routeGiven){
  const s=sunwardFlight();startReturnShortcut(s,!!p.passageStatement&&!p.heardFreightReceipt);shortcutRadio(s,0);
 }
 f.sequence={kind,port,done,mooring,t:0,duration:3.8,exitSpeed:35,start:f.pos.slice(),end:dock?near:far,yaw:f.yaw,pitch:f.pitch,roll:f.roll,endYaw,endPitch,
   camera:dock?{eye:camera.eye.slice(),basis:camera.basis.map(v=>v.slice()),fov:camera.fov}:null};
 if(!dock&&p.hearthSurvey&&step()?.escapeFlight&&port.name==='Manhattan'&&!p.mission.escapeFlight){
  f.sequence.orbitClimb=hearthLaunchClimb(far,axis);f.sequence.duration+=f.sequence.orbitClimb.duration;
 }
 if(route){
  f.sequence.berthRoute=route;f.sequence.duration=route.duration;
  if(route.frame.sternFirst&&f.view==='cockpit'&&!lookingBack()){
   f.sequence.aftAt=route.duration-route.final.duration-(route.outerLeg?.duration||0);
  }
 }
 if(mooring){
  if(dock)f.sequence.duration+=freightLatchTime;
  else{f.sequence.duration=7.15+freightLatchTime;f.sequence.launchDelay=freightLatchTime}
 }
 if(!dock&&!mooring&&(hasShutters(port)||berth?.newgateSlot==='A')){f.sequence.launchDelay=(port.newgatePrison?10/3:port.planetRing?planetRingTravel:isFragmentDock(port)?fragmentShutterTime(port):shutterTravelTime)*(1-shutterOpening(port));f.sequence.duration+=f.sequence.launchDelay;}
 // Long orbital climbs, shutter movements and mooring transfers already afford
 // enough time for the projector. Keep their surveyed departure timings.
 if(!dock)f.sequence.duration=Math.max(f.sequence.duration,projectorStartupSeconds);
 if(berth&&hasCopperWorks(port))prepareCopperLift(f.sequence,berth);
 if(azurePier(port))warmAzurePier();
 const surfaceLaunch=!dock&&(hasCopperfieldLanding(port)||azurePier(port));
 if(!surfaceLaunch)reserveShutters(port,f.sequence.duration);
 mode='approach';page='';f.auto=null;f.cruise=false;f.charge=0;releaseInputs();
 if(surfaceLaunch){f.sequence.surfaceAge=0;focusId=port.id;openCopperfieldLanding(f.sequence);return}
 // showHUD populates the instruments as it mounts them. Select the
 // berth before that pass so there is no intermediate target or redraw.
 focusId=port.id;hudClock=0;
 // A launch can start on a click or on the last queue tick. Size the
 // two canvases without laying out the external HUD first. Mount the
 // controls on the glass and restore them before the browser paints.
 const display=ui.style.display;
 if(!dock)ui.style.display='none';
 try{
  if(!ui.classList.contains('flight'))showHUD();
  else updateHUD();
  ui.classList.add('approaching');
  if(!dock)renderBerthView(f.sequence,0);
 }finally{
  if(!dock)ui.style.display=display;
 }
}
function startLaunchSeat(elapsed){
 primeProjector();
 delete flight.launchFeed;
 clearWindshieldBuffer();
 Object.assign(flight,{view:'cockpit',rearLook:false,consoleLean:0,cam:null,projectorLaunchAt:simTime-elapsed});
 overlay.style.opacity=ui.style.opacity='';
 if(projectorLayer)projectorLayer.style.opacity='';
 transitionCover(0);
}
function finishApproach(){const s=flight.sequence;if(!s)return;
 if(s.kind==='launch'&&s.surfaceAge!=null){leaveCopperfieldSurface(s);return}
 // A launch skip carries Rook to the berth exit. Let ships that have
 // already cleared that exit fly the omitted seconds too. Leave the
 // shutter cycle and queued launches under port control.
 if(s.kind==='launch'&&s.port.bellStation&&s.t<s.duration){
  for(const e of world)if(e.bellDeparture&&!e.npcPort&&!e.docked&&!e.dead){
   for(let left=s.duration-s.t;left>0;left-=1/30)advanceBellDeparture(e,Math.min(left,1/30));
  }
 }
 advanceCourierClock(Math.max(0,s.duration-s.t));approachPose(s,1);releaseShutters(s.port);flight.sequence=null;
 if(s.surfaceAge!=null){
  const remaining=Math.max(0,surfacePadDuration(s)-s.surfaceAge);
  advanceCourierClock(remaining);p.quayClock=(p.quayClock||0)+remaining;
  transitionCover(0);s.done();return;
 }
 if(s.mooring){
  overlay.style.opacity='';ui.style.opacity='';if(projectorLayer)projectorLayer.style.opacity='';
  transitionCover(0);s.done();return;
 }
 if(s.kind==='dock'){
  const cover=transitionCover(1);s.done();
  // Commit the covered frame before fading the berth in. A pending animation-frame
  // callback can stall in a background tab or run after the pilot launches again.
  void cover.offsetWidth;cover.style.transition='opacity .65s ease';cover.style.opacity='0';
 }
 else {transitionCover(0);s.done()}
}
function approachFrame(dt){const s=flight.sequence;if(!s)return;
 if(s.surfaceAge!=null){tickCopperfieldLanding(s,dt);return}
 if(guildMoor(s.port)||s.port.saffronTerminal)p.walkerGasTime=(p.walkerGasTime||0)+dt;advanceCourierClock(Math.min(dt,Math.max(0,s.duration-s.t)));worldClock+=dt;simTime+=dt;updateRadio(dt);
 if(s.kind==='launch'&&p?.mission?.sunwardFlight?.air==='departure')p.mission.sunwardFlight.wait=Math.max(0,p.mission.sunwardFlight.wait-dt);
 if(step()?.ashbyHandoff&&p.mission.slateDispatch)playJuniperChannel(p.mission.transport);
 if(s.kind==='dock'&&s.port.name==='California Minor'&&copperJourney())copperComms(p.mission);
 if(s.kind==='dock'&&s.port.lanternMine)updateLanternClearance(dt);
 updateMineWatch(dt);
 for(const e of world)if(!e.dead&&e.mineWatchSlot==null){if(e.paleRepairRole&&!e.retaliating){moveRepairTraffic(e,dt);continue}
  if(e.lanternGuide){guideToLantern(e,dt);continue}
  if(e.bellDeparture&&advanceBellDeparture(e,dt))continue;
  if(e.slateConvoy){if(e.npcLane)updateNpcLane(e,dt);else updateNpcRoute(e,dt);continue}
  if(e.saffronPatrol){flySaffronPatrol(e,dt);continue}
  if(e.claimTrain||e.claimEscort){advanceParkedClaim(e,dt);continue}
  if(e.npcPort)updateNpcPort(e,dt);
  else advanceBerthTraffic(e,s.port,dt)}
 bankTraffic(dt);ageNpcCruiseDisruptions(dt);
 // A launch ends at the berth exit at full speed. Share the odd part of a
 // frame over the last half second, so the ship does not hang at the handover.
 const left=s.duration-s.t,frames=s.kind==='launch'&&left<.5?Math.max(1,Math.round(left/dt)):0;
 s.t=frames===1?s.duration:s.t+(frames?left/frames:dt);
 const q=clamp(s.t/s.duration,0,1);approachPose(s,q);
 if(s.kind==='launch'){
  // Stream the same nearby geometry and instrument readings as free flight.
  // The protected departure still defers damage and mission events.
  if(liveMining.length)updateMiningCells();
 }
 renderBerthView(s,dt);
 if(q<1&&s.kind==='dock'&&!s.mooring)prepareArrivalDeck(s.port);
 if(q>=1){
  if((s.kind==='dock'&&(hasCopperfieldLanding(s.port)||azurePier(s.port)))||greyhavenLanding(s.port,s.kind)){
   s.surfaceAge=0;releaseShutters(s.port);openCopperfieldLanding(s);
  }else finishApproach();
 }
}
// The last queue tick can change the camera. Paint that first seat view
// immediately without stepping the ship, the shutters or the traffic twice.
function renderBerthView(s,dt){
 // A return through the shelter must clear the radiation warning as well.
 // Sample the instruments without applying another damage tick.
 environment=environmentAt(flight.pos);
 const f=flight,base=V.basis(f.yaw,f.pitch,0),ideal=V.add(f.pos,V.add(V.mul(base[2],-15.2),V.mul(base[1],4.7)));
 let camera=lookAt(ideal,V.add(f.pos,V.add(V.mul(base[2],40),V.mul(base[1],.5))),1.05);
 if(s.camera)camera=blendCamera(s.camera,camera,smoothStep(Math.min(1,s.t/Math.min(1.5,s.duration*.45))));
 if(s.kind==='launch'||f.view==='cockpit'){
  // Keep the pilot’s selected seat and its instruments across the flight handoff.
  f.cam=ideal.slice();f.fov=1.05;camera=chaseCam(0);
  if(s.kind==='dock'&&s.camera)camera=blendCamera(s.camera,camera,smoothStep(Math.min(1,s.t/.45)));
 }
 let transfer=0;
 // The exterior transfer camera can sit inside the rock at a recessed
 // freight socket. Stay at the controls through the final latch stroke.
 if(s.mooring&&s.kind==='dock'&&f.view!=='cockpit'&&!s.port.lensDocks){
  transfer=smoothStep(clamp((s.t-s.berthRoute.duration+1.8)/1.8,0,1));
  camera=blendCamera(camera,s.port.newgatePrison?newgateMoorCamera(s.port):isFragmentDock(s.port)?cobaltMoorCamera(s.port):walkerTransferCamera(s.port),transfer);
  overlay.style.opacity=ui.style.opacity=String(1-transfer);
  // The projector is a child of the fading HUD.
 }
 f.cam=camera.eye.slice();renderWorld(camera,transfer>0||s.kind==='dock'&&f.view!=='cockpit');if(ui.classList.contains('flight')){
  overlayFlight();if((hudClock+=dt)>.15){hudClock=0;updateHUD()}
 }else resizeOverlay();
 // Only cover the handoff at the pad, including on a long route through the yard.
 const timeToHandoff=s.duration-s.t;
 const seatChange=s.aftAt!=null&&!s.forwardSeat?1-smoothStep(clamp(Math.abs(s.t-s.aftAt)/.18,0,1)):0;
 transitionCover(s.mooring||s.kind==='launch'||azurePier(s.port)?0:Math.max(seatChange,1-smoothStep(clamp(timeToHandoff/.8,0,1))));
}
function patrolFormationLeader(member){
 if(member.asterTrade)return asterTradeLeader(member);
 if(!member.saffronPatrol||!currentPatrolRoute(member.saffronPatrol)?.playerSlot)return;
 return world.find(q=>q.saffronPatrol===member.saffronPatrol&&q.patrolGroup===member.patrolGroup&&!q.dead&&!q.docked);
}
function releasePatrolLeader(member){
 if(flight.auto!==member.id||flight.autoMode!=='formation'||!(member.asterTrade||member.saffronPatrol&&currentPatrolRoute(member.saffronPatrol)?.playerSlot))return;
 const lead=patrolFormationLeader(member);
 flight.auto=lead&&!isHostile(lead)?lead.id:null;
 if(focusId===member.id)focusId=flight.auto;
 if(flight.auto==null)flight.autoMode=null;
}
function maneuver(kind,e=target(),keepCourse=false){
 if(e&&scannerContact(e)&&!sensorVisible(e)){notify('Contact is outside sensor range');return}
 if(!e||e.dead){notify('Select a contact first.');return}
 if(transit||flight.sequence)return;
 if(refuseVeilReturn(e))return;
 if(kind==='dock'&&refuseWrongAcademyRing(e))return;
 const hold=heldDockOrder();
 const replaced=hold&&(kind!=='dock'||e!==hold.target);
 const previous=replaced&&hold.record[hold.key];
 if(replaced)delete hold.record[hold.key];
 const accepted=engageFlightManeuver(kind,e,keepCourse);
 if(replaced){
  if(!accepted)hold.record[hold.key]=previous;
  save();
 }
}
// The long orbital turn is for ships rounding the planet or coming down
// the outer approach. An abeam arrival can go straight to the receiving
// point when both planet and ring hardware clear the entire chord.
function needOrbitalIntercept(port,craft){
 const b=berthFrame(port,craft),to=V.sub(b.exit,craft.pos);
 if(V.len(to)<=3300)return false;
 // Use the marked descent if there's room to make a shallow join.
 // On-axis arrivals are already lined up. An arrival from the side
 // shouldn't turn back to a fix that costs more lateral than forward travel.
 const join=berthInterceptCourse(port,craft,b.exit).point;
 const along=V.dot(V.sub(craft.pos,join),b.axis),cross=V.len(V.cross(to,b.axis));
 if(cross>180&&cross<along)return true;
 const clearance=fittedPilotSweep(craft.pos,craft.pos,craft).radius+18;
 return segmentGap(craft.pos,b.exit,port.pos)<port.r+clearance||
  segmentGap(craft.pos,b.exit,b.mouth)<b.bound+clearance;
}
function engageFlightManeuver(kind,e,keepCourse){
 if(kind==='dock'&&greyhavenCoastTarget(e))kind='goto';
 const track=kind==='track';
 if(track){
  if(!canTrackContact(e))return false;
  kind='goto'; // use the normal flight clearance and route cancellation
 }
 const state=p.mission?.expeditionState,dispatch=state?.vigilDeparture||state?.vigilFold;
 // Voll marks the passage before the escort has cleared it. Approach the
 // rendezvous on either command, but never queue a jump past the convoy.
 if(kind==='dock'&&state?.margravineSurvey&&state.phase==='guide'&&
    expeditionLeg()==='defectors'&&p.mission.system===p.system&&e===expeditionPortal('hole','Leeds')){
  // Repeated clearance requests must not restart the cruise drive.
  if(flight.auto===e.id&&flight.autoMode==='goto')return true;
  kind='goto';
 }
 if(outboundAshby()?.outbound)delete p.mission.outbound.filmPilot;
 if(!track&&kind==='goto'&&outerSphereActive()&&!(state.outerFlight?.dockRequested&&outerLockTarget(e))){notify('Outer wall interference · fly manually or join formation');return}
 if(kind==='dock'&&requestOuterLock(e))return true;
 if(kind==='dock'&&!checkDocking(e))return heldDockOrder()?.target===e;
 if(e.planetRing&&kind==='dock'&&flight.auto!==e.id)nominatePlanetRing(e,flight);
 if(isFragmentDock(e)&&['goto','dock'].includes(kind)&&flight.auto!==e.id)assignCobaltBay(e,flight);
 if(e.saffronTerminal&&['goto','dock'].includes(kind)&&flight.auto!==e.id)assignSaffronBay(e,flight);
 if(kind==='dock'&&!guildMoor(e)&&!['station','planet','lane','gate','hole'].includes(e.kind)){notify('Docking requires a port, trade lane, jump gate or jump hole.');return}
 if(kind==='formation'&&lanternSoloFlight()){notify('Your flight has separate jump clearances');return}
 if(kind==='formation'&&(isWalkerRig(e)||e.shelfBattery||e.companyPlatform||!['traffic','escort','racer'].includes(e.kind))){notify('Select a friendly ship to join formation.');return}
 if(kind==='formation')e=patrolFormationLeader(e)||e;
 if(kind==='formation'&&dispatch&&['kade','ward'].includes(e.expeditionRole)){notify('You lead this flight. Kade and Ward will follow you.');return}
 if(flight.portRequest&&(kind!=='dock'||flight.portRequest.port!==e.id))clearPortRequest();
 if(state?.outerFlight?.dockRequested&&!outerLockTarget(e))delete state.outerFlight.dockRequested;
 delete flight.releasedCourse;
 if(!keepCourse)flight.localCourse=null;
 flight.gateQueued=false;flight.berthQueued=false;
 // The surveyed arrival has a 2.75 km outer fix. Commit to the
 // descent only if there is room to fly it, including cruise braking.
 if(flight.auto!==e.id||flight.autoMode!==kind){
  delete flight.builtApproach;delete flight.relayApproach;delete flight.rockPass;delete flight.fleetPass;delete flight.wingOffset;
  delete flight.orbitalIntercept;
  if(e.orbitalChart?.berthOrigin&&needOrbitalIntercept(e,flight))flight.orbitalIntercept=e.id;
 }
 delete flight.followContact;
 // Attaching to a flight already on our course should not restart the
 // drive. The obstacle and braking checks still run before applying thrust.
 const match=!track&&(kind==='formation'||kind==='goto')&&canFollowContact(e)&&
  !(p.cruiseDisabled>0)&&V.dot(e.vel,flight.direction[2])>ship().speed*1.55&&
  V.dot(V.sub(e.pos,flight.pos),flight.direction[2])>0;
 if(!match){flight.cruise=false;flight.charge=0}
 flight.auto=e.id;flight.trafficHold=null;flight.autoMode=track?'track':kind;flight.engineKill=false;focusId=e.id;
 if(track&&(e.miningDrifter||outerSphereActive()))flight.throttle=0;
 if(kind==='formation'&&e.asterTrade&&e.npcLane&&catchAsterFormation(e))return true;
 if(kind==='dock'){
  // checkDocking already issued or denied clearance. An authorized berth
  // must not broadcast the system faction's refusal over a private call.
  if((e.kind==='station'||e.kind==='planet')&&!ashbyCrossing(e)&&!silentPrison(e)&&!e.beckford&&!e.wick&&
     !(radio?.time>0)){
   // Routine traffic waits its turn. It never cuts off someone mid-sentence.
   say(Voices.line({...sys(),base:e.name},'port','approach','neutral',Math.floor(simTime/5)),e.name);
  }
  // Ask for clearance before steering into a blockaded lane. Kade
  // reissues the order after release, when the ship can safely align.
  if(inInteractionRange(e,flight.pos)&&(cordonClosed(e)||!ringIntercept(e,flight))){
   flight.auto=null;
   if(e.destination||e.kind==='lane')transitStart(e);
   else stationTransition('dock',e,()=>dockAt(e),true);
   return true;
  }
 }
 const via=kind!=='formation'&&p.system==='New York'&&chartedFrostline()&&frostlineCourse(flight.pos,e.pos);
 const route=via?' · avoiding mine belt':'';
 notify((track?'Tracking':kind==='dock'?'Docking approach':kind==='formation'?'Joining formation':'Go to')+' · '+e.name+route);
 return true;
}
function manualFlight(announce=true){
 // The inspection wing turns away at combat speed. Keep the current
 // velocity, but don't leave the pilot accelerating out of the escort.
 const breakingEscort=flight.autoMode==='formation'&&collectorFormationRisk(getE(flight.auto));
 const leaving=pendingCourier();
 if(p.mailRejoin)delete p.mailRejoin;
 if(p.walkerTraffic)delete p.walkerTraffic.rejoin;
 if(Array.isArray(p.riftPackets))for(const courier of p.riftPackets)if(courier)courier.follow=false;
 if(leaving&&!transit.arrivalOrder){
  save();updateManeuverStrip();
  if(announce)notify('Courier released · manual flight after transit');
  return;
 }
 if(transit?.arrivalOrder){
  delete transit.arrivalOrder;save();updateManeuverStrip();
  if(announce)notify('Exit course cancelled · manual flight after transit');
  return;
 }
 delete flight.builtApproach;delete flight.relayApproach;
 const outer=p.mission?.expeditionState?.outerFlight;
 const cancelLock=outer?.dockRequested||outer?.lock;
 const hold=heldDockOrder();
 const state=p.mission?.expeditionState;
 if(transit?.lane&&state?.forgeConvoy){notify('Freight line coupled · manual flight at the last relay');return}
 if(transit?.lane&&state?.eisenmarkInspection){notify('Gate line coupled · controls release beyond relay 46');return}
 if(transit?.lane&&state?.eisenmarkApproach&&!state.eisenmarkApproach.cleared){notify('Receiving lane coupled · hold for the inner approach');return}
 if(transit?.lane&&state?.serpentFlight&&transit.e.laneRoute===serpentGateLine){notify('Heartwater line coupled · manual flight at the gate relay');return}
 if(wagerIsRunning()&&wagerState().regrid)wagerState().regrid.manual=true;
 if(transit?.lane&&expeditionLeg()==='homeward'&&p.mission.expeditionState?.homeFlight&&transit.e===greyhavenEscortRing(false)){notify('Planetary lane coupled · manual control at relay one');return}if(transit?.lane&&p.mission?.escapeFlight?.academyRun&&step()?.escapeFlight&&escapeRoutes.includes(transit.e.laneRoute)){notify('Escort flight coupled · manual control at the exit ring');return}if(surveyedBorder()&&passageState().phase==='border'&&transit?.e.laneRoute===passageRoute){notify('Coupled to border control · release at ring 51');return}if(transit&&!transit.lane)return;
 if(state?.azureFlight||p.yardCourse&&!p.mission)resetFlightRelayEntry(transit);
 if(hold)delete hold.record[hold.key];
 if(p.system==='Kepler'&&p.asterCrossing)delete p.asterCrossing;
 else if(p.asterCrossing?.back)delete p.asterCrossing.back;
 if(cancelLock){delete outer.dockRequested;delete outer.lock}
 delete flight.wingOffset;delete flight.rockPass;delete flight.fleetPass;flight.trafficHold=null;clearPortRequest();flight.gateQueued=false;flight.berthQueued=false;flight.dockingWait=null;flight.localCourse=null;if(transit){if(!transit.lane)return;transit=null;flight.boost=false;flight.vel=V.mul(flight.direction[2],ship().speed);say('Lane disengaged. Manual flight.','Ship computer')}flight.auto=null;flight.autoMode=null;flight.cruise=false;flight.charge=0;flight.throttle=breakingEscort?0:clamp(flight.speed/(ship().speed||90),0,1);if(cancelLock||hold)save();if(announce)notify('Manual flight')}
// Place a flight fix on the near limb. The whole segment to the fix must
// clear the surface, including when the ship starts only metres above it.
function tangentFlightPoint(center,radius,from,forward,padding,globe){
 const offset=V.sub(from,center),distance=V.len(offset),radial=V.unit(offset);
 const tangent=V.sub(forward,V.mul(radial,V.dot(forward,radial)));
 const side=V.len(tangent)>.002?V.unit(tangent):V.unit(V.cross(radial,Math.abs(radial[1])>.9?[1,0,0]:[0,1,0]));
 const safe=radius+padding,nearAngle=Math.acos(clamp(safe/distance,0,1));
 const stand=safe+(globe?Math.max(150,radius*.045):Math.min(55,12+radius*.12));
 const turn=globe?Math.min(.7,.85*(nearAngle+Math.acos(safe/stand))):Math.max(.28,nearAngle);
 const normal=V.add(V.mul(radial,Math.cos(turn)),V.mul(side,Math.sin(turn)));
 return V.add(center,V.mul(normal,stand));
}
// A capital ship's expanded slot is still the assigned seat. Its angular
// velocity matters even more than that of a fighter's shorter offset.
function clearWingSeat(seat,leader,radius){
 const relative=V.sub(seat,leader.pos);
 // Include the same eight metres used by the joining leg below, or
 // every possible approach to a marginal seat will count as blocked.
 return V.len(relative)<=radius+8?V.add(leader.pos,V.mul(V.unit(relative),radius+12)):seat;
}
// A rendezvous from ahead must pass outside the leader's hull before
// settling astern. Keep the chosen side until the ship has gone by.
function wingJoinPoint(seat,leader,craft,radius){
 const gap=V.sub(craft.pos,leader.pos);
 if(V.len(gap)>Math.max(650,5*radius))return seat;
 const heading=V.basis(leader.yaw,leader.pitch,leader.roll),along=V.dot(gap,heading[2]);
 if(segmentGap(craft.pos,seat,leader.pos)>radius+8)return seat;
 // From the opposite flank, clear the stern before crossing the wake.
 // A fix exactly at -radius can be approached forever without ever
 // passing the old depth threshold, especially on a moving capital ship.
 if(along<=-radius*.85)return V.sub(leader.pos,V.mul(heading[2],radius*1.32+22));
 const lateral=V.dot(heading[0],gap),side=Math.abs(lateral)>8?Math.sign(lateral):Math.sign(V.dot(heading[0],V.sub(seat,leader.pos)))||-1;
 return mountToWorld([side*(radius+38),0,-radius-38],leader.pos,heading,1);
}
// A slow leader can park with the requested seat inside a rock. Hold
// off its near face until the wing has moved clear, keeping the order.
function safeWingSeat(goal,leader,craft){
 if(V.len(leader.vel)>5||dist(craft.pos,goal)>1200)return goal;
 const margin=28+pilotModelRadius();
 for(const body of nearbyFlightScene(goal,margin)){
  if(body.dead||body.kind!=='rock'||dist(goal,body.pos)>=body.r+margin)continue;
  const offset=V.sub(craft.pos,body.pos);
  const radial=V.unit(V.len(offset)>1?offset:V.sub(body.pos,leader.pos));
  return V.add(body.pos,V.mul(radial,body.r+margin));
 }
 return goal;
}
// The outer wing travels farther in a turn than its leader. Measure the
// rotation of the assigned offset, independent of the leader's translation.
// A change of order, slot reassignment or a detour isn't angular velocity.
function wingSeatVelocity(f,leader,seat,dt){
 const offset=V.sub(seat,leader.pos),prev=f.wingOffset;
 f.wingOffset={id:leader.id,mode:f.autoMode,offset};
 if(!prev||prev.id!==leader.id||prev.mode!==f.autoMode||dt<=0)return leader.vel;
 const delta=V.sub(offset,prev.offset);
 if(V.len(delta)>75*dt||Math.abs(V.len(offset)-V.len(prev.offset))>.01)return leader.vel;
 const velocity=V.add(leader.vel,V.mul(delta,1/dt));
 f.wingOffset.velocity=velocity;
 if(!prev.velocity)return velocity;
 // Compensate for the drive's response lag on a curving course. Ignore
 // discontinuities (a leader stopping or entering a lane in a single tick).
 const change=V.sub(velocity,prev.velocity);
 // A matched cruise burn is a real acceleration, not a slot change.
 // Anticipate the ramp under thrust but still reject instantaneous jumps.
 if(V.len(change)>(f.cruise?220:80)*dt)return velocity;
 return V.add(velocity,V.mul(change,1/Math.expm1(dt*(f.cruise?1.7:2.4))));
}
// Check the distance the ship will actually coast under braking. The
// commanded leg can miss a hangar completely while momentum still carries
// the fitted ship through its roof. Reuse the physical surfaces so a clear
// bore doesn't get treated as a solid disc.
function helmBrakeRequired(f,drive=0){
 if(f.speed<25)return false;
 // Integrating v' = 2.4 (wish - v) until rest gives v0/2.4 plus
 // the integral of wish. Include a short powered leg before the stop
 // so counterthrust doesn't release on the very first clear frame.
 const stop=V.add(f.pos,V.mul(f.vel,1/2.4));
 const lead=Math.min(.45*drive,100);
 const reach=dist(f.pos,stop)+Math.max(0,lead)+pilotModelRadius()+5;
 const solids=nearbyFlightScene(f.pos,reach);
 const blocked=end=>sweepFlightSolids(f.pos,end,0,{craft:{...f,pos:end},solids});
 if(blocked(stop))return true;
 return lead>0&&blocked(V.add(stop,V.mul(f.direction[2],lead)));
}
// A tangent to the first boulder can pass straight through its neighbour.
// Sample a cone around the obstruction, including out-of-plane routes.
// Start after the residual drift of the drive (velocity decays at 2.4/s).
// Keep the selected side between ticks until the direct leg opens.
function rockBypass(craft,rock,forward,horizon,margin,fallback,bodies=null){
 const speed=V.len(craft.vel||[0,0,0]);
 const drift=V.mul(craft.vel||[0,0,0],1/2.4);
 const lead=Math.min(1,.55*Math.max(0,dist(craft.pos,rock.pos)-rock.r)/Math.max(1,V.len(drift)));
 const origin=V.add(craft.pos,V.mul(drift,lead));
 const rel=V.sub(rock.pos,origin),distance=V.len(rel);
 if(distance<1)return fallback;
 const axis=V.unit(rel),safe=rock.r+margin;
 const transverse=v=>V.sub(v,V.mul(axis,V.dot(axis,v)));
 const preferred=transverse(V.sub(fallback,rock.pos));
 const right=V.len(preferred)>.001?V.unit(preferred):lookAt([0,0,0],axis).basis[0];
 const up=V.cross(axis,right),held=craft.rockPass?.id===rock.id?craft.rockPass.side:null;
 const reach=Math.min(horizon,distance+safe+speed*.5+100);
 const nearby=[];
 for(const body of bodies||nearbyFlightScene(origin,reach+margin)){
  if(body.dead||body===rock||!['rock','planet','station'].includes(body.kind))continue;
  const r=body.avoidRadius||body.r,offset=V.sub(body.pos,origin);
  if(V.len(offset)>reach+r+margin)continue;
  nearby.push({offset,r});
 }
 let best=-Infinity,chosen;
 for(const extra of [0,.32,.72]){
  const angle=Math.asin(Math.min(1,safe/distance))+extra;
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,side=V.add(V.mul(right,Math.cos(a)),V.mul(up,Math.sin(a)));
   const ray=V.add(V.mul(axis,Math.cos(angle)),V.mul(side,Math.sin(angle)));
   let score=V.dot(ray,forward)+.12*V.dot(side,right)+(held ? .34*V.dot(side,held) : 0);
   for(const {offset,r} of nearby){
    const t=clamp(V.dot(offset,ray),0,reach);
    if(!t)continue;
    const clearance=V.len(V.sub(offset,V.mul(ray,t)))-r;
    if(clearance<margin)score-=Math.min(5,(margin-clearance)/margin*3);
   }
   if(score>best){chosen={side,ray};best=score}
  }
  if(best>.3)break;
 }
 if(!chosen)return fallback;
 craft.rockPass={id:rock.id,side:chosen.side};
 return V.add(craft.pos,V.mul(chosen.ray,reach));
}
// A turn away from a battleship can run into the next ship in line.
// Test a fan above and below the route against all the nearby decks.
// Include the coasting leg while the ship turns and keep the chosen side.
function fleetBypass(f,leader,forward,horizon,plain){
 const origin=V.add(f.pos,V.mul(f.vel,1/2.4));
 const range=Math.min(horizon,vesselReach(leader)+260);
 const radius=pilotModelRadius()+15;
 const hulls=[];
 for(const e of world){
  if(!e.capital||!isFlightVessel(e)||V.len(e.vel||[0,0,0])>=1||dist(e.pos,origin)>range+vesselReach(e)+radius)continue;
  visitVesselSolids(e,(mesh,pos,scale,basis)=>hulls.push({mesh,pos,scale,basis}));
 }
 function clear(ray){
  const travel=V.mul(ray,range);
  return !hulls.some(({mesh,pos,basis,scale})=>sweepHullSphere(mesh,pos,V.sub(pos,travel),basis,scale,origin,radius));
 }
 const prior=f.fleetPass;
 if(prior?.id===leader.id&&V.dot(prior.ray,forward)>.05&&clear(prior.ray))
  return V.add(origin,V.mul(prior.ray,range));
 const [right,up]=lookAt([0,0,0],forward).basis;
 for(const angle of [.35,.7,1.1,1.48]){
  for(let i=0;i<8;i++){
   const side=V.add(V.mul(up,Math.cos(i*Math.PI/4)),V.mul(right,Math.sin(i*Math.PI/4)));
   const ray=V.add(V.mul(forward,Math.cos(angle)),V.mul(side,Math.sin(angle)));
   if(!clear(ray))continue;
   f.fleetPass={id:leader.id,ray};
   return V.add(origin,V.mul(ray,range));
  }
 }
 return plain;
}
function autopilotObstacle(auto,f,goal=auto.pos){
 const held=f.trafficHold;f.trafficHold=null;f.orbitalDetour=false;f.miningDetour=false;f.avoidJets=false;
 // Keep the selected destination. Test nearby traffic and solid geometry
 // against the leg we actually intend to fly through the belt.
 const passage=auto.cedarGenerator&&f.autoMode==='goto'?cedarAttackPoint(auto,f):
  p.system==='Tau-23'?coastBearing(auto,f):
  p.system==='Alaska'?freightCutBearing(f.pos,auto,f.autoMode):
  p.system==='New York'&&chartedFrostline()&&f.autoMode!=='formation'&&frostlineCourse(f.pos,goal);
 if(passage)goal=passage;
 const delta=V.sub(goal,f.pos),d=V.len(delta),forward=V.unit(delta);
 if(step()?.sphere){const approach=sphereApproach(auto,f.pos);if(approach)return approach;}
 const chamber=chamberHelmPoint(f.pos,goal);if(chamber)return chamber;
 if(chartedNewgate()){
  const channel=newgateCourse(f.pos,goal);
  if(channel){f.orbitalDetour=dist(f.pos,newgateField.pos)>4650;return channel}
 }
 const rim=lairFeedDetour(auto,f.pos,forward,d);if(rim)return rim;
 const horizon=Math.min(d,Math.max(780,260+f.speed*3.5)),padding=Math.min(60,16+f.speed*.13);
 let first=Infinity,waypoint=null,rock=null,capital=null,nearSweep=null,crossing=null,fittedRadius;
 const plannedSpeed=Math.max(f.speed,Math.min(ship().speed,d));
 // After a course change the ship keeps drifting under the new thrust.
 // The drive sheds speed exponentially, so braking carries it up to v/2.4
 // along the old heading even when the new sightline misses a rock.
 const coast=f.speed>30&&f.vel&&V.dot(f.vel,forward)<f.speed*.98?V.unit(f.vel):null;
 let brakeAt=f.speed/2.4,brakePoint=null;
 function checkDrift(e){
  const t=raySphere(f.pos,coast,e.pos,e.r+padding);
  if(t===null||t>=brakeAt)return;
  const offset=V.sub(e.pos,f.pos);
  if(V.dot(offset,coast)<=0)return;
  // If the stopping point is inside the margin, turn outwards under
  // braking before resuming a tangent. Thrust facing the obstacle would
  // continue to tighten the turn through its surface.
  const inward=V.unit(offset),side=V.sub(forward,V.mul(inward,V.dot(forward,inward)));
  const steer=V.len(side)>.001?V.sub(V.unit(side),V.mul(inward,.35)):V.mul(inward,-1);
  brakePoint=V.add(f.pos,V.mul(steer,e.r+padding));
  brakeAt=t;
 }
 function clearanceRadius(){return fittedRadius??=fittedPilotSweep(f.pos,f.pos,f).radius}
 function fittedPath(){
  if(!nearSweep){
   const motion=V.mul(forward,Math.min(horizon,Math.max(140,f.speed*1.5)));
   const radius=clearanceRadius();
   // Allow for the ship turning during the lookahead. Flight contact uses each
   // individual part once the pilot actually moves.
   nearSweep={mesh(mesh,pos,basis,scale){return sweepHullSphere(mesh,pos,V.sub(pos,motion),basis,scale,f.pos,radius)}};
  }
  return nearSweep;
 }
 function skirt(center,radius,contact,fitted,globe=false,margin=padding){
  const fromCenter=V.sub(f.pos,center),distance=V.len(fromCenter),along=-V.dot(fromCenter,forward);
  if((along<=0&&!contact)||distance<.001)return;
  const safe=radius+margin,entry=raySphere(f.pos,forward,center,safe);
  if(entry===null||entry>(globe?d:horizon)||entry>=first)return;
  if(contact){
   const [right,up]=lookAt([0,0,0],forward).basis;
   const clearance=Math.min(9,padding*.45);
   const origins=[f.pos,...[right,up].flatMap(v=>[-1,1].map(sign=>V.add(f.pos,V.mul(v,sign*clearance))))];
   if(!origins.some(origin=>contact(origin,forward,horizon))&&!(fitted&&fitted(fittedPath())))return;
  }
  // Even a narrow obstruction needs full steering lead at cruise speed.
  waypoint=tangentFlightPoint(center,radius,f.pos,forward,padding,globe);
  rock=capital=null;first=entry;f.orbitalDetour=globe;f.miningDetour=false;f.avoidJets=false;
  return true;
 }
 // Use the active atmosphere list so secondary stars and newly surveyed
 // systems get the same protection as the primary. Some damage centres
 // are offset from the visible disc. The Furnace route runs inside its
 // warning envelope and must stay clear of the smaller lethal sphere.
 for(const zone of hazardZones){
  const sun=zone.star;
  if(!sun||zone.kind!=='stellar atmosphere')continue;
  const center=sun.lethalCenter||zone.pos;
  const radius=sun===furnaceSun?sun.lethalRadius+80:zone.r;
  skirt(center,radius,null,null,true);
 }
 for(const e of world){
  if(e.dead||e===auto&&goal===auto.pos||chartedWalker()&&(e.outerRockCell||e.walkerDrifter||e.walkerOutcrop))continue;
  if(isFlightVessel(e)&&plannedSpeed>1){
   // A moored battleship's bow can extend well past its traffic radius.
   // Use its actual hull and batteries to distinguish a clear gap between
   // ships from a course through the end of the deck.
   if(e.capital&&V.len(e.vel||[0,0,0])<1&&dist(f.pos,e.pos)<horizon+vesselReach(e)+padding){
    if(skirt(e.pos,vesselReach(e),(from,axis,limit)=>vesselSurfaceContact(e,from,axis,limit),sweep=>{
     let hit=false;
     visitVesselSolids(e,(mesh,pos,scale,basis)=>{hit||=sweep.mesh(mesh,pos,basis,scale)});
     return hit;
    }))capital=e;
   }else{
    const conflict=trafficConflict(e,f,forward,plannedSpeed,horizon,held===e.id);
    if(conflict?.yield){if(!crossing||conflict.time<crossing.time)crossing={id:e.id,time:conflict.time};}
    else if(conflict)skirt(conflict.center,conflict.radius);
   }
  }
  if(e.wardRig||e.weatherRelay){
   const surface=e.wardRig?Landmarks.ward(e.wardRig):Landmarks.freightWeatherRelay();
   skirt(e.pos,e.r+3,(from,axis,limit)=>weaponRayContact(from,axis,e,limit),
    sweep=>sweep.mesh(surface,e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale));
  }else if(e.arrayInstallation){
   skirt(e.pos,e.r+4,(from,axis,limit)=>arraySurface(e,(m,pos,basis,scale)=>orientedMeshContact(m,pos,basis,scale,from,axis,limit)),sweep=>arraySurface(e,sweep.mesh));
  }else if(e.collectorFragment){
   skirt(e.pos,e.r,(from,axis,limit)=>weaponRayContact(from,axis,e,limit),
    sweep=>collectorSurface(e,sweep.mesh));
  }else if(e.cargoDepot||e.burialSerial&&e.kind==='wreck'){
   skirt(e.pos,e.r,(from,axis,limit)=>weaponRayContact(from,axis,e,limit),
    sweep=>derelictSurface(e,sweep.mesh));
  }else if(hullWreck(e)&&!e.foundryWreck&&e!==auto){
   const hull=shipMesh(e.model);
   skirt(e.pos,contactTree(hull).radius*e.scale,(from,axis,limit)=>weaponRayContact(from,axis,e,limit),
    sweep=>sweep.mesh(hull,e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale));
  }else if(e.supplyArm){
   skirt(e.pos,3.3*e.scale,(from,axis,limit)=>weaponRayContact(from,axis,e,limit),sweep=>loadingArmContact(e,sweep.mesh));
  }else if(hasStrikeGeometry(e)){
   skirt(e.pos,strikeRadius(e),(from,axis,limit)=>weaponRayContact(from,axis,e,limit),sweep=>strikeContact(e,sweep.mesh));
  }else if(e.surveySite||e.surveyRecorder){
   skirt(e.pos,e.scale*3.5,(from,axis,limit)=>surveyRayContact(e,from,axis,limit),sweep=>surveyHardwareContact(e,sweep.mesh));
  }else if(e.wick||e.wickPart!==undefined){
   skirt(e.pos,wickHullRadius(e),(from,axis,limit)=>wickHullContact(e,(m,pos,basis,size)=>orientedMeshContact(m,pos,basis,size,from,axis,limit)),
    sweep=>wickHullContact(e,sweep.mesh));
  }else if(fracturedDigCollar(e)){
   skirt(e.pos,45,(from,axis,limit)=>digQuarterContact(e,(mesh,pos,basis,scale)=>orientedMeshContact(mesh,pos,basis,scale,from,axis,limit)),
    sweep=>digQuarterContact(e,sweep.mesh));
  }else if(e.kind==='kesselFrame'){
   skirt(e.pos,e.r+3,(from,axis,limit)=>kesselFrameContact(e,from,axis,limit),
    sweep=>sweep.mesh(kesselFrameMesh(e),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.r));
  }else if(e.cedarGenerator){
   const surface=Landmarks.cedarGenerator(),axes=V.basis(e.yaw,e.pitch,e.roll);
   skirt(e.pos,25,(from,axis,limit)=>orientedMeshContact(surface,e.pos,axes,1,from,axis,limit),sweep=>sweep.mesh(surface,e.pos,axes,1));
  }else if(e.shipyardHub){
   const basis=V.basis(e.yaw,e.pitch,e.roll),works=yardWorksCenter(e,basis);
   const hall=V.mix(e.pos,works,.5),span=dist(e.pos,works)*.5+e.scale*1.45;
   // The office and its long access tube do not share the gantry's centre.
   // A tangent around their combined bound can drive a pilot into the cranes.
   const office=(from,axis,limit)=>orientedMeshContact(Landmarks.quietLandingHub(),e.pos,basis,e.scale,from,axis,limit);
   skirt(hall,span,office,sweep=>sweep.mesh(Landmarks.quietLandingHub(),e.pos,basis,e.scale));
   const gantry={...e,pos:works,shipyardHub:false};
   skirt(works,e.scale*6.15,(from,axis,limit)=>berthSurface(gantry,from,axis,limit),sweep=>berthBodyContact(gantry,sweep.mesh));
  }else if(e.cedarRetreat&&auto.cedarGenerator&&passage){
   // The gallery planner swept the fitted ship to this waypoint. A
   // tangent around the entire mountain can point back into the ledge.
   continue;
  }else if(e.shelfBerth||e.yardGantry||e.hollowRelay||e.verdantGate||e.silverSpire||e.brassSpire||e.amberRest||e.badlandsQuay||e.cedarRetreat){
   skirt(e.pos,berthBodyRadius(e),(from,axis,limit)=>berthSurface(e,from,axis,limit),sweep=>berthBodyContact(e,sweep.mesh));
  }else if(e===auto&&e.kind==='station'&&hasFixedBerth(e)){
   skirt(e.pos,berthBodyRadius(e),(from,axis,limit)=>berthSurface(e,from,axis,limit));
  }else if(e.riftSpike){
   skirt(e.pos,riftMineTriggerRadius(e)+pilotModelRadius());
  }else if(e.plasmaCube||e.ironCube){
   skirt(e.pos,e.r,(from,axis,limit)=>orientedMeshContact(asteroidMesh(e),e.pos,e.riftAxes,e.scale,from,axis,limit),
    sweep=>sweep.mesh(asteroidMesh(e),e.pos,e.riftAxes,e.scale));
  }else if(e.texasDrifter||e.miningDrifter){
   // Short-lived scrap or ice can cross the course before we reach it. Aim around
   // its position at closest approach, allowing for the fitted hull rather
   // than the much wider braking margin of a fixed asteroid.
   const closing=V.sub(V.mul(forward,plannedSpeed),e.vel);
   const t=V.dot(V.sub(e.pos,f.pos),closing)/Math.max(1,V.dot(closing,closing));
   if(t>0&&t*plannedSpeed<=horizon&&skirt(V.add(e.pos,V.mul(e.vel,t)),e.r,null,null,false,clearanceRadius()+2)){
    f.miningDetour=!!e.miningDrifter;
    f.avoidJets=t<1/2.4;
   }
  }else if(e.carrier&&hasFixedBerth(e)){
   // A wing slot off the flank can be well inside the carrier's
   // bow-to-stern radius. Steer away only from the actual hull.
   skirt(e.pos,berthBodyRadius(e),(from,axis,limit)=>berthSurface(e,from,axis,limit),
    sweep=>berthBodyContact(e,sweep.mesh));
  }else if(e.kind==='rock'||e.kind==='station'||e.kind==='planet'){
   const radius=e.avoidRadius||(hasFixedBerth(e)?berthBodyRadius(e):e.r);
   if(coast&&e.kind==='rock'&&!e.miningCell&&!e.outerRockCell&&!e.avoidRadius)checkDrift(e);
   if(skirt(e.pos,radius,null,null,e.kind==='planet'&&(e.avoidRadius||e.r>10000))){
    f.miningDetour=!!(e.miningCell||e.outerRockCell&&chartedAster());
    if(e.kind==='rock'&&!f.miningDetour&&!e.avoidRadius)rock=e;
   }
  }
  if(hasFixedBerth(e)&&dist(f.pos,e.pos)<horizon+berthOuterRadius(e)){
   const b=berthFrame(e);if(e.planetRing)skirt(b.ringCenter,b.bound,(from,axis,limit)=>berthHardwareContact(e,b,from,axis,limit),sweep=>planetRingSurface(e,b,sweep.mesh));
   else if(b.mesh)skirt(b.mouth,b.bound,(from,axis,limit)=>berthHardwareContact(e,b,from,axis,limit),
    sweep=>sweep.mesh(b.mesh(),b.mouth,b.basis,b.scale));
  }else if(e.oreAid||e.kind==='gate'||e.kind==='lane'||e.kind==='ring'){
   skirt(e.pos,transitFrameRadius(e),(from,axis,limit)=>transitFrameContact(e,from,axis,limit),sweep=>transitPilotContact(e,sweep));
  }
 }
 if(capital)waypoint=fleetBypass(f,capital,forward,horizon,waypoint);
 else delete f.fleetPass;
 if(rock)waypoint=rockBypass(f,rock,forward,horizon,padding,waypoint);
 else delete f.rockPass;
 if(crossing){f.trafficHold=crossing.id;f.orbitalDetour=false;return waypoint||goal;}
 if(brakePoint){
  f.orbitalDetour=false;f.avoidJets=true;
  // In a cluster the closest rock on the drift line can alternate each
  // frame. Use the jets on the route checked against all the neighbours.
  // Keep the single-body escape for an otherwise clear new heading.
  return rock&&f.rockPass?.id===rock.id?waypoint:brakePoint;
 }
 if(passage&&!waypoint){f.orbitalDetour=dist(f.pos,passage)>850;return passage}
 return waypoint||(chartedWalker()?walkerPassage(auto,f,goal):null);
}
const wreckRegistry={
 'New York':[['Flintlock','Cardamine',8],['Stern Reckoning','Scrap Metal',5]],
 'Sigma-13':[['Old Imperial wreck','DIAMONDBACK',1],['Derelict gunship','ONYX',1]],
 'Omega-11':[['Derelict prospecting vessel','GOLDEN BLADE',1]],
 'Tau-37':[['Abandoned fighter','DARK BLOSSOM',1]],'Omicron Alpha':[['Outcast wreck','CERBERUS',1]],
 'Omicron Gamma':[['Lost expedition','GUARDIAN',1]],'Omicron Theta':[['Abandoned prototype','THOR\'S HAMMER',1]]
};
function spawnWrecks(){p.discovered??={};if(chartedOuterWrecks()||p.system==='Omicron Alpha'&&p.dawnBurialChart||p.system==='Omicron Gamma'&&p.crownBurialChart)return;const entries=wreckRegistry[p.system]||[],rand=seeded(p.system+' derelict');for(let [name,loot,count] of entries){const entry=p.system+'/'+name;add('wreck',name,[rand()*1800-900,rand()*340-170,-500-rand()*1500],{entry,salvaged:!!p.discovered[entry],loot:Registry.guns[loot]||loot,amount:count,scale:5.1,r:14,model:27,roll:rand()*3,yaw:rand()*5})}}
function searchWreck(e){if(p.reliefHand&&inspectCoupling(e))return;if(e.cargoDepot){coldStoreReport(e);return}if(e.havenSection){inspectHavenSection(e);return}if(e.foundryWreck){relayFoundryBeacon(e);return}if(e.alborada){inspectAlborada(e);return}if(e.recoveryLog){notify('Freighter register · use Scan to read the log');return}rememberLocation(e);if(e.burialSerial){inspectDawnWreck(e);return}if(e.veilFighter){recoverVeilFighter(e);return}if(e.collectorFragment){recoverBeckfordLog(e);return}if(e.artifact){recoverArtifact(e);return}p.discovered=p.discovered||{};p.wreckCargo=p.wreckCargo||{};if(p.discovered[e.entry]){notify('Wreck already salvaged');return}const gun=U.guns.findIndex(g=>g.name===e.loot);
 if(gun>=0){tractorEffect(e);addEquipment(gun,e.amount||1);if(e.additionalGun){const extra=U.guns.findIndex(g=>g.name===e.additionalGun);if(extra>=0){addEquipment(extra,1);log('Recovered turret · '+e.additionalGun)}}notify('Recovered '+(e.amount||1)+' × '+e.loot+' · equipment locker',5000)}else{let remaining=p.wreckCargo[e.entry]??e.amount,n=Math.min(remaining,holdSize()-load());if(n<=0){notify('Make space in your cargo hold.');return}tractorEffect(e);p.cargo[e.loot]=(p.cargo[e.loot]||0)+n;notify('Tractored '+n+' × '+e.loot,4500);p.wreckCargo[e.entry]=remaining-n;if(remaining>n){sound('tractor');save();return}}
 p.discovered[e.entry]=true;e.salvaged=true;flight.auto=null;log('Recovered salvage · '+e.name);sound('tractor');save()}

// Maneuvers use the same cruise state as manual flight: charging suppresses
// weapons and a disruptor prevents the autopilot from immediately accelerating.
const miningChargeReserve=.65;
function holdingCruiseCharge(f){
 return f.auto&&(f.miningDetour||f.rockPass||f.fleetPass)&&f.charge>0&&f.charge<=miningChargeReserve;
}
function autopilotDriveSpeed(requested,allowCruise,coast=false){
 const normal=ship().speed*1.55,cruise=565*(1+p.up.drive*.06);
 // Keep a charged drive below engagement while banking through the field.
 // Require another stretch of clear course before accelerating again.
 if(coast&&!allowCruise&&!(p.cruiseDisabled>0)&&!flight.trafficHold&&(flight.cruise||flight.charge>0)){
  flight.cruise=false;flight.charge=Math.max(flight.charge,miningChargeReserve);
  return Math.min(requested,normal);
 }
 if(!allowCruise||p.cruiseDisabled>0){flight.cruise=false;flight.charge=0;return Math.min(requested,normal)}
 if(!flight.cruise&&flight.charge<=0)flight.charge=engineCruiseChargeTime;
 const closeWing=flight.autoMode==='formation'||flight.auto!=null&&flight.followContact===flight.auto;
 return Math.min(requested,flight.cruise?cruise*(closeWing?1.2:1):normal);
}


function canCoupleFormation(leader,entry){
 return mode==='flight'&&!transit&&!warp&&!laneOffline(entry)&&!isHostile(leader)&&flight.autoMode==='formation'&&flight.auto===leader.id&&dist(flight.pos,leader.pos)<=150&&dist(flight.pos,twinLaneRelay(entry)&&leader.hudsonOrder?texasLaneBore(entry,leader.npcLane?.axis||V.sub(entry.pos,leader.pos)):entry.pos)<=200;
}
// A late F4 request can still catch the capture field. Beyond it, only
// ships already alongside at lane speed can share the ride. Never pull
// a slow pilot across the map to a departing carrier.
function catchAsterFormation(leader){
 const lane=leader.npcLane,entry=getE(lane.entry),f=flight;
 if(!entry?.gridRings||!chartedAster()||!asterCivilianFlight()||transit||warp||
    laneOffline(entry)||isHostile(leader)||lane.duration-lane.age<.7)return false;
 const offset=V.sub(f.pos,leader.pos);
 if(V.len(offset)>150||V.dot(offset,lane.axis)>0)return false;
 const capture=lane.age<=lane.gridRide.capture.duration&&canCoupleFormation(leader,entry);
 const relative=V.sub(f.vel,leader.vel);
 if(!capture&&(V.len(relative)>45||V.dot(f.vel,lane.axis)<160))return false;
 coupleFormation(leader,entry);
 // Match the arriving ship's velocity before falling in astern. Keep
 // lateral separation until the nose is past the carrier's tail.
 transit.joinDrift=relative;
 if(capture){populateAsterLaneEnd(entry,getE(lane.exit));rememberLocation(entry)}
 sound('jump',{transit:'lane'});say('Lane coupling confirmed. Maintain formation.','Lane control');
 return true;
}
function joinFormationLane(leader,entry){
 const lane=leader.npcLane;
 if(!lane||lane.age>.6||!canCoupleFormation(leader,entry))return false;
 const cedar=p.mission?.expeditionState?.cedarFlight;
 if(cedar&&expeditionState().phase==='divert'&&entry===krellLane()){
  // Kade and the scientists have the first slots. A formation pilot joins
  // the same trailing slot as a pilot who requests this coil directly.
  maneuver('dock',entry);return false;
 }
 coupleFormation(leader,entry);
 if(entry.texasRing>=12&&entry.texasRing<=19&&p.texasLaneRaidSurvey)transit.raidEntrySpeed=V.len(flight.vel);
 startBeringLaneRaid(entry,getE(lane.exit));populateAsterLaneEnd(entry,getE(lane.exit));populateHudsonLaneExit(entry,getE(lane.exit));populateIronmereLaneExit(entry,getE(lane.exit));followEscapeLane(entry);rememberLocation(entry);sound('jump',{transit:'lane'});say('Lane coupling confirmed. Maintain formation.','Lane control');return true;
}
function coupleFormation(leader,entry){
 const lane=leader.npcLane,f=flight;
 const basis=V.basis(Math.atan2(lane.axis[0],lane.axis[2]),Math.asin(clamp(lane.axis[1],-1,1)));
 // A four-pod carrier extends past the usual 54 m slot. Follow it
 // through the centre of the bore with room for the pilot's nose.
 const slot=leader.asterTrade==='transport'&&!leader.deliveryPort||vesselReach(leader)+pilotModelRadius()+5>54?
  V.mul(lane.axis,-(vesselReach(leader)+pilotModelRadius()+16)):
  V.add(V.mul(basis[0],entry.gridRings||entry.scale>1&&entry.scale<36?-9:-36),V.mul(basis[2],-54));
 transit={e:entry,lane:true,formation:leader.id,path:lane,age:lane.age,startAge:lane.age,align:0,duration:lane.duration,axis:lane.axis,offset:V.sub(f.pos,leader.pos),slot,yaw:f.yaw,pitch:f.pitch,roll:f.roll};
 // The shortest straight join can pass through the leader's hull.
 if(segmentGap(transit.offset,slot,[0,0,0])<vesselReach(leader)+pilotModelRadius()+5)transit.bypass=true;
 f.controlBank=0;
 f.auto=null;f.autoMode='formation';f.cruise=false;f.charge=0;f.engineKill=false;
}
function updateFormationLane(dt){
 const t=transit,leader=getE(t.formation),lane=t.path;
 if(!leader||!getE(lane.entry)||!getE(lane.exit)||laneOffline(t.e)||leader.npcLane!==lane&&lane.age<lane.duration){releaseDisruptedLane();return true;}
 t.age=nextLaneAge(lane,dt);const pose=npcLanePose(lane,t.age),elapsed=t.age-t.startAge,a=clamp(elapsed/.6,0,1),blend=smoothStep(a),f=flight;
 const blendRate=6*a*(1-a)/.6;
 let offset=V.mix(t.offset,t.slot,blend),drift=V.mul(V.sub(t.slot,t.offset),blendRate);
 if(t.bypass&&a<1&&V.len(t.offset)>.001){
  // Change bearing and range separately. A fixed sideways bow peaks at
  // half-time, too early when joining a long transport from far ahead.
  // Differentiate both terms to keep velocity in sync with the path.
  const start=V.len(t.offset),end=V.len(t.slot),radius=start+(end-start)*blend;
  const radial=V.unit(t.offset),along=V.dot(radial,t.slot),side=V.sub(t.slot,V.mul(radial,along));
  const tangent=V.len(side)>.00001?V.unit(side):lookAt([0,0,0],radial).basis[0];
  const angle=Math.atan2(V.len(side),along),c=Math.cos(angle*blend),s=Math.sin(angle*blend);
  const ray=V.add(V.mul(radial,c),V.mul(tangent,s)),turn=V.sub(V.mul(tangent,c),V.mul(radial,s));
  offset=V.mul(ray,radius);
  drift=V.add(V.mul(ray,(end-start)*blendRate),V.mul(turn,radius*angle*blendRate));
 }
 if(t.joinDrift&&a<1){
  const delta=V.sub(t.slot,t.offset),side=V.sub(delta,V.mul(t.axis,V.dot(delta,t.axis)));
  const delay=a*a*(1-a)*(1-a),rate=2*a*(1-a)*(1-2*a)/.6;
  offset=V.add(V.sub(offset,V.mul(side,2*delay)),V.mul(t.joinDrift,elapsed*(1-a)**2));
  drift=V.add(V.sub(drift,V.mul(side,2*rate)),V.mul(t.joinDrift,(1-a)*(1-3*a)));
 }
 f.pos=V.add(pose.pos,offset);f.vel=V.add(pose.vel,drift);f.speed=V.len(f.vel);
 // Turn toward the lane itself. The NPC's own interpolated yaw can
 // cross the opposite bearing mid-capture and flip the pilot's view.
 alignTransit({startYaw:t.yaw,startPitch:t.pitch,startRoll:t.roll},f,blend,t.axis,laneRideBank(t,getE(lane.exit)));f.boost=true;
 interruptBeringPilot(t);if(t.raidCoast)return true;
 if(t.age>=lane.duration){rememberIronmereLaneExit(t.e,getE(lane.exit));transit=null;f.boost=false;f.auto=isHostile(leader)?null:(getE(t.follow)||leader).id;f.autoMode=f.auto?'formation':null;f.throttle=clamp(f.speed/ship().speed,0,1);exitAshbyLane(t.e);finishIsarLane(t.e);exitCustodyLane(t.e);exitEscapeLane(t.e);exitExpeditionLane(t.e);exitWagerApproach(t.e);exitYardApproach(t.e,getE(lane.exit));exitBellLane(t.e);save();}
 return true;
}


function canRouteToLocalPort(){
 // Kade can hold a place at the table while Rook trades. Older pilots
 // can have the bookmark without a rank target for this chapter.
 return p.slot==='free'||p.chapter>=13||currentStoryWork()?.target!=null||
  p.slot==='classic'&&(p.chapter===2&&!!p.willardBookmark||p.chapter===3&&!!p.departureCourse);
}
function canRouteToBerth(e){
 // A lane route may finish at the same gate as a manual approach.
 // Recheck the campaign permit both here and on the final leg.
 // Register pilots can use a lane chain for the marked crossing or
 // delivery. Revalidate the objective when the final lane releases.
 const allowed=p.mission?p.slot==='register'&&p.mission.source==='story'&&e===obj()&&
  (p.system!==p.mission.system?!!e?.destination:step()?.kind==='dock'):canRouteToLocalPort();
 return !p.port&&allowed&&e&&!e.dead&&!e.mission&&
  ['station','planet','gate','hole'].includes(e.kind)&&!e.uninhabited&&!e.gasGiant&&chartContactVisible(e)&&
  (e.destination?!concordGateRestriction(e):dockingAllowed(e));
}
function releasedDestination(){
 const hold=flight.releasedCourse;
 if(!hold||hold.system!==p.system||p.port||p.mission||flight.auto||flight.localCourse||transit||warp||flight.sequence)return;
 return getE(hold.destination);
}
function releasedCourseAction(resume){
 if(mode!=='flight')return;
 const dest=releasedDestination();if(!dest)return;
 if(resume){
  if(!plotLocalCourse(dest,flight.releasedCourse.requestDock)){
   notify('Route no longer available. Check clearance on the local chart.');
   return;
  }
 }
 delete flight.releasedCourse;save();updateManeuverStrip();
}
function plotLocalCourse(destination,requestDock=false){
 if(mode!=='flight'||transit||warp||!destination||destination.dead||(!['station','planet','gate','hole','beacon','installation','wreck','waypoint'].includes(destination.kind)&&destination.warrantRole!=='lead'&&destination.arrestRole!=='watch'&&!destination.reliefShip)||!chartContactVisible(destination))return false;
 if(requestDock&&!canRouteToBerth(destination))return false;
 delete flight.releasedCourse;
 flight.localCourse={destination:destination.id,used:[],nextLane:null,itinerary:[],requestDock};return advanceLocalCourse();
}
function plottedLaneExit(entry){
 const course=flight.localCourse;
 if(course?.nextLane===entry.id)return getE(course.exits?.[0])||null;
 return yardLaneExit(entry)||wagerConnectionExit(entry);
}
function advanceLocalCourse(){
 const course=flight.localCourse;if(!course)return false;const destination=getE(course.destination);
 if(!destination){flight.localCourse=null;flight.auto=null;flight.autoMode=null;notify('Local course ended · destination unavailable');return false;}
 const plan=npcLanePlan({pos:flight.pos,routeLaneUsed:course.used},{pos:navigationPoint(destination)},true),entry=getE(plan.entries[0]);course.itinerary=plan.entries;course.exits=plan.exits;course.nextLane=entry?.id||null;
 if(!entry&&course.requestDock){
  // Hand off to the normal docking controller. Do not retain a standing
  // request after refusal, manual cancellation or a change of system.
  flight.localCourse=null;flight.auto=null;flight.autoMode=null;
  if(!canRouteToBerth(destination)){notify('Best path ended · check destination clearance');return false}
  maneuver('dock',destination);return true;
 }
 maneuver(entry?'dock':'goto',entry||destination,true);notify('Best path · '+destination.name+(entry?' · '+plan.entries.length+' lane '+(plan.entries.length===1?'leg':'legs'):''));return true;
}

// Cubic Hermite lane motion preserves velocity at coupling and normal-flight release.
function playerLanePose(t,age){
 const q=clamp(age/t.duration,0,1),q2=q*q,q3=q2*q,finishVelocity=t.finishVelocity||V.mul(t.axis,60),delta=V.sub(t.end,t.from);
 // Bound the displacement due to a fast incoming velocity during gate capture.
 // Its derivative still matches the pilot's actual velocity at the first frame.
 const decay=t.brakeTime?1/(1+q*t.duration/t.brakeTime):1;
 const tangent=t.duration*q*(1-q)*(1-q)*decay;
 const tangentRate=(3*q2-4*q+1)*decay-(t.brakeTime?tangent*decay/t.brakeTime:0);
 return {pos:V.add(V.mix(t.from,t.end,3*q2-2*q3),V.add(V.mul(t.startVelocity,tangent),V.mul(finishVelocity,t.duration*(q3-q2)))),
 vel:V.add(V.mul(delta,6*q*(1-q)/t.duration),V.add(V.mul(t.startVelocity,tangentRate),V.mul(finishVelocity,3*q2-2*q)))};
}
// Fit the coupling to the actual aperture, including the separate outbound
// and return sockets. Keep the original ride clock and match both velocities
// at the join, so neither the next relay nor the release pose moves.
function pilotLaneCapture(t){
 const leg=t.gridRide?.capture||t,axis=t.axis;
 const bore=twinLaneRelay(t.e)?texasLaneBore(t.e,axis):t.e.pos;
 const depth=V.dot(V.sub(bore,t.from),axis);
 // Already through the face: keep the existing forward path.
 if(depth<=1e-6)return null;
 const duration=Math.min(.7,leg.duration*.45);
 const along=V.dot(t.startVelocity,axis);
 const velocity=V.mul(axis,Math.min(160,1.5*depth/duration));
 const brakeTime=Math.min(.14,.42*depth/Math.max(.01,along));
 return {
  entry:{from:t.from,end:bore,startVelocity:t.startVelocity,finishVelocity:velocity,axis,duration,brakeTime},
  run:{from:bore,end:leg.end,startVelocity:velocity,finishVelocity:leg.finishVelocity,axis,duration:leg.duration-duration}
 };
}
function updatePlayerLane(dt){
 if(turnOutOfBeringLane(dt))return true;
 const t=transit,f=flight,previous=t.age;t.age=Math.min(t.duration,t.age+dt);
 if(t.coupling===undefined)t.coupling=pilotLaneCapture(t);
 const pair=t.coupling,align=pair?.entry.duration??.7;
 const pose=pair&&t.age<=align?playerLanePose(pair.entry,t.age):
  pair&&t.age<=align+pair.run.duration?playerLanePose(pair.run,t.age-align):
  t.gridRide?gridLanePose(t.gridRide,t.age):playerLanePose(t,t.age);
 const blend=smoothStep(Math.min(1,t.age/align));
 f.pos=pose.pos;f.vel=pose.vel;f.speed=V.len(f.vel);
 alignTransit(t,f,blend,t.axis,laneRideBank(t,getE(t.exitRing)));f.boost=true;
 interruptBeringPilot(t);if(t.raidCoast)return true;
 // Lane transit returns before the normal flight autosave. Record the
 // coupled pose after alignment and every eight seconds until release.
 if(t===transit&&t.age<t.duration&&!p.mission&&Math.floor((previous-.75)/8)!==Math.floor((t.age-.75)/8)&&
    (p.wagerCourse&&t.e===wagerApproachLane()||p.yardCourse&&!f.localCourse&&t.e===yardApproachLane()))save();
 if(foundryJammedAhead(t.e,t.axis,f.pos)){releaseDisruptedLane();return true}
 if(step()?.krell&&expeditionLeg()==='iceRun'&&expeditionState().phase==='divert'&&t.e===krellLane()&&cedarLaneBreak(t)){interruptKrellLane(t.e);return true}
 if(t.age>=t.duration){
  transit=null;f.boost=false;
  // Loose rock is laid out around the ship, so the far end of a lane can
  // fill in only now. Look again before leaving the drive open.
  if(!t.finishVelocity)updateEnvironment(0);
  f.throttle=t.finishVelocity||laneReleasePace(f.pos,t.axis)<laneReleaseSpeed?0:clamp(laneReleaseSpeed/ship().speed,0,1);
  if(t.e.verdantRing)rememberIronmereLaneExit(t.e,coupledExit(t.e,t.axis));
  if(exitBorderLane(t.e))return true;
  if(f.localCourse)f.localCourse.used.push(t.e.id,f.localCourse.exits?.[0]??t.e.mate);
  save();
  if(exitAshbyLane(t.e)||finishIsarLane(t.e)||exitCustodyLane(t.e)||exitEscapeLane(t.e)||exitExpeditionLane(t.e)||exitWagerApproach(t.e)||exitYardApproach(t.e,p.yardCourse&&!p.mission&&t.axis?coupledExit(t.e,t.axis):null)||exitBellLane(t.e))return true;
  if(f.localCourse)advanceLocalCourse();
  else say('Lane release confirmed. You have the controls.','Lane control');
 }
 return true;
}

function localCourseGuides(){
 const course=flight.localCourse;if(!course||!getE(course.destination))return [];
 const guides=[];let number=(course.used?.length||0)+1;
 for(const [i,id] of course.itinerary.entries()){const entry=getE(id),exit=getE(course.exits?.[i]??entry?.mate);if(!entry||!exit)continue;
  if(transit?.e?.id!==entry.id)guides.push({entity:entry,number,action:'Enter lane'});
  // The opposite ring is named for the return trip. Use its coordinates,
  // but retain the direction shown on the entry we actually boarded.
  guides.push({entity:exit,entry,number:number+1,action:'Lane exit'});number+=2;
 }
 guides.push({entity:getE(course.destination),number,action:'Destination'});return guides;
}


function jumpPresentation(){
 if(transit?.passagePhase==='launch'){
  // The distant tunnel is visible through the physical cage before it surrounds the viewer.
  const depth=1-dist(flight.pos,transit.end)/320;
  const opacity=smoothStep(clamp(Math.min(depth,transit.age/.6),0,1));
  return opacity>0?{opacity,phase:0,hole:false,surveyedTunnel:true,tunnelSeed:transit.tunnelSeed}:null;
 }
 if(transit?.passagePhase){
  const incoming=transit.passagePhase==='in',age=transit.age;
  // The tunnel effect companion is removed 0.6s before the one-second brake ends.
  const opacity=incoming?clamp(1-(age-holeTunnelIn)/(.4*holeBrake),0,1):1;
  return {opacity,phase:age+(incoming?holeJumpOut:0),hole:transit.hole,ordinaryHole:transit.hole,surveyedTunnel:true,tunnelSeed:transit.tunnelSeed};
 }
 if(transit&&!transit.lane){const age=Math.max(0,transit.age-transit.align);const threshold=transit.threshold||0;return {opacity:smoothStep(clamp((age-threshold)/((transit.duration-threshold)*.63),0,1)),phase:age,hole:transit.hole};}
 if(jumpArrival)return {opacity:1-smoothStep(clamp((jumpArrival.age-.15)/.85,0,1)),phase:jumpArrival.phase+jumpArrival.age,hole:jumpArrival.hole};
 return null;
}
// Project the same mist used by the WebGL tunnel onto a disc once for 2D browsers.
let transitCloudDisc=null;
function canvasTransitCloud(){
 if(transitCloudDisc)return transitCloudDisc;
 const material=Art.image('art/transit-filaments.webp');if(!material)return null;
 const size=640,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const g=canvas.getContext('2d');g.drawImage(material,0,0,size,size);
 const src=g.getImageData(0,0,size,size).data,dest=g.createImageData(size,size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=(x+.5-size/2)/(size/2),dy=(y+.5-size/2)/(size/2),r=Math.hypot(dx,dy);
  const depth=1/(.10+r),u=depth*.57,v=.5+Math.atan2(dy,dx)/(2*Math.PI)+depth*.055;
  const offset=4*(Math.floor((v-Math.floor(v))*size)*size+Math.floor((u%1)*size));
  const i=(y*size+x)*4;for(let channel=0;channel<3;channel++)dest.data[i+channel]=src[offset+channel];
  dest.data[i+3]=255;
 }
 g.putImageData(dest,0,0);transitCloudDisc=canvas;return canvas;
}
function drawCanvasJumpTunnel(g,w,h,state){
 const cx=w*.5,cy=h*.5,radius=Math.hypot(w,h)*.65;
 const disc=canvasTransitCloud(),phase=state.phase*.47%1;
 const opacity=disc?Art.opacity('art/transit-filaments.webp'):0;
 // Fade the finished tunnel once. Applying the same fade to all three
 // source-over draws kept the sky and the departing wing behind a veil.
 const near=opacity*.86,far=near*smoothStep(phase),top=state.opacity*far;
 const middle=state.opacity*near*(1-far),baseAlpha=state.opacity*(1-near)*(1-far);
 g.save();g.globalAlpha=baseAlpha/(1-top-middle);
 const glow=g.createRadialGradient(cx,cy,0,cx,cy,radius);
 glow.addColorStop(0,'#d2e7fa');glow.addColorStop(.09,state.hole?'#7865ae':'#507bb0');glow.addColorStop(.4,'#182440');glow.addColorStop(1,'#050a16');g.fillStyle=glow;g.fillRect(0,0,w,h);
 if(disc){
  g.save();g.translate(cx,cy);g.rotate(Math.sin(state.phase*.45)*.12);
  const base=Math.hypot(w,h)*2.05;
  g.globalAlpha=middle/(1-top);g.drawImage(disc,-base*(1+phase)/2,-base*(1+phase)/2,base*(1+phase),base*(1+phase));
  const small=base*(.5+phase*.5);g.globalAlpha=top;g.drawImage(disc,-small/2,-small/2,small,small);
  g.restore();g.globalAlpha=state.opacity*(1-.62*opacity);
 }
 for(let i=0;i<32;i++){const q=(i/32+state.phase*.55)%1,r=12+radius*q*q;g.strokeStyle='rgba(145,190,255,'+(.025+.12*q)+')';g.lineWidth=1+q*3;g.beginPath();g.ellipse(cx,cy,r,r*.78,state.phase*.08,0,Math.PI*2);g.stroke();}
 for(let i=0;i<48;i++){const angle=i*2.39996+state.phase*.035,q=(i*.317+state.phase*.65)%1,r=radius*q*q;g.strokeStyle='rgba(188,215,255,'+q*.65+')';g.lineWidth=.5+q*2;g.beginPath();g.moveTo(cx+Math.cos(angle)*r,cy+Math.sin(angle)*r*.78);g.lineTo(cx+Math.cos(angle)*(r+30*q),cy+Math.sin(angle)*(r+30*q)*.78);g.stroke();}
 g.restore();
}
