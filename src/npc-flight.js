'use strict';
function disruptNpcCruise(e){e.cruise=false;e.cruiseCharge=0;e.cruiseDisabled=5}
// The simulation ages lockouts after movement, so a frame crossing the restart
// boundary contributes only its unblocked portion to the new charge.
function advanceNpcCruise(e,dt,requested){
 const available=Math.max(0,dt-(e.cruiseDisabled||0));
 if(!requested||e.cruiseDisabled>0&&available<=0){e.cruise=false;e.cruiseCharge=0;return}
 if(e.cruise||dt<=0)return;
 e.cruiseCharge=(e.cruiseCharge||0)+available;
 if(e.cruiseCharge>=engineCruiseChargeTime){e.cruise=true;e.cruiseCharge=0}
}
// Drives take seconds to take up load and seconds to shed it. Each ramp is
// centred on the instant the cruise switches: a ship starts to gather way in
// the last of its charge, and eases off before the leg runs out. It gives
// back what it gained, so a leg takes as long as it did when the speed
// changed in one step. `left` is the distance to the cut. A drive which
// is cut without warning, by a disruptor or an obstacle, still drops out.
const npcCruiseRamp=4;
function npcCruisePace(e,low,high,dt,left=Infinity){
 // A ship which enters the scene under cruise is already at full drive.
 let p=e.cruiseSpool??(e.cruise?1:0);
 const charge=e.cruise?engineCruiseChargeTime:e.cruiseCharge||0;
 if(!p&&charge&&!e.cruise){
  // A short leg gets a shorter ramp, or it would brake before it has sped up.
  const wait=engineCruiseChargeTime-charge;
  e.cruiseRamp=clamp((left-low*wait)/high,.6,npcCruiseRamp);
 }
 const ramp=e.cruiseRamp||npcCruiseRamp;
 if(e.cruise){
  // Ease off with the distance run, not the clock. A ship held up by the
  // traffic ahead would otherwise shed its speed far short of the cut.
  const shed=1-p,needed=ramp*(high*shed-(high-low)*shed**3*(1-shed/2));
  p=clamp(p+(high*ramp/2-left>needed?-dt:dt)/ramp,0,1);
 }else if(charge>0)p=Math.max(p-dt/ramp,.5-(engineCruiseChargeTime-charge)/ramp,0);
 else p=p>.6?0:Math.max(0,p-dt/ramp);
 e.cruiseSpool=p;
 return low+(high-low)*smoothStep(p);
}
function ageNpcCruiseDisruptions(dt){
 for(const e of world){
  if(e.cruiseDisabled>0&&!e.warrantRole&&!e.arrestRole&&!e.evacTransport)
   e.cruiseDisabled=Math.max(0,e.cruiseDisabled-dt);
 }
}
function updateNpcEscape(e,dt){
 if(!['enemy','traffic'].includes(e.kind)||e.dead||e.structure||e.capital)return false;
 // Scripted encounters retain their authored objective and escape rules.
 if(e.mission||e.frontierSlot!=null)return false;
 if(!e.fleeing){
  if(!(e.health>0))return false;
  const job=e.newgateDuty||e.thetaJob||(e.gikkaTrade?'trader_job':e.saffronPatrol==='bw07/sigma17/defend'?'defend_job':e.asterTrade&&asterPilotJob(e));
  if(job){
   if(!(e.newgateDuty?newgateDisarmed(e):e.thetaJob?thetaDamageBreakoff(e):asterDamageBreakoff(e,job)))return false;
   const captain=e.ironmereAssault&&ironmereWatchCaptain(e);
   if(captain?.fleeing)e.asterRetreatBearing=captain.asterRetreatBearing?.slice()||V.unit(V.sub(captain.pos,flight.pos));
   else{
    const threat=asterRetreatThreat(e);if(!threat)return false;
    if(threat!==flight)e.asterRetreatBearing=V.unit(V.sub(e.pos,threat.pos));
   }
  }else if(!(e.health<e.maxHealth*.3&&(isHostile(e)||e.retaliating)))return false;
  e.fleeing=true;e.cruiseCharge=0;say('Breaking off. Emergency cruise sequence.',e.name,0,null,'Fleeing pilot');
 }
 let away=e.asterRetreatBearing||V.unit(V.sub(e.pos,flight.pos));if(V.len(away)<.01)away=[0,0,1];
 const obstacle=world.find(o=>!o.dead&&['station','planet','rock'].includes(o.kind)&&dist(e.pos,o.pos)<o.r+180&&V.dot(away,V.sub(o.pos,e.pos))>0);
 if(obstacle){away=V.unit(V.add(away,V.mul(V.unit(V.sub(e.pos,obstacle.pos)),3)));e.cruise=false;e.cruiseCharge=0}
 const desired=Math.atan2(away[0],away[2]);e.yaw=normAngle(e.yaw+clamp(normAngle(desired-e.yaw),-dt*1.7,dt*1.7));const pitch=Math.atan2(away[1],Math.hypot(away[0],away[2]));e.pitch=(e.pitch||0)+(pitch-(e.pitch||0))*(1-Math.exp(-dt*2));e.roll*=Math.exp(-dt*3);
 advanceNpcCruise(e,dt,!obstacle);
 const pace=npcCruisePace(e,90,565,dt);e.vel=V.mix(e.vel||[0,0,0],V.mul(V.basis(e.yaw,e.pitch)[2],pace),1-Math.exp(-dt*2.4));e.pos=V.add(e.pos,V.mul(e.vel,dt));
 if(dist(e.pos,flight.pos)>6000){e.dead=true;if(focusId===e.id)focusId=null;notify(e.name+' escaped sensor range')}
 return true;
}

// The patrol guide covers the final metres to the dockable object after its
// 500 m path fix. Pass the destination itself to obstacle avoidance.
function flyPatrolTerminal(e,target,dt){
 const hole=target.kind==='hole',distance=dist(target.pos,e.pos);
 if(hole)holdHoleTerminal(target,e.pos);
 const goal=hole?holeDockMount(target):target.pos,delta=V.sub(goal,e.pos),gap=V.len(delta);
 if(hole&&gap<holeDockSphereRadius){e.dead=true;releasePatrolLeader(e);return}
 if(!hole&&distance<target.r+160&&startNpcPortVisit(e,target))return;
 const avoid=npcSceneryDetour(e,target,V.unit(delta),gap);
 advanceNpcCruise(e,dt,!avoid&&distance>850);
 steerPatrol(e,avoid?V.add(e.pos,V.mul(avoid,180)):goal,npcCruisePace(e,90,565,dt,avoid?Infinity:distance-850),dt);
}

function npcSceneryDetour(e,destination,direction,distance){
 let obstacle=null,nearest=Infinity;
 const padding=(e.r||6)+35;e.orbitalDetour=false;
 const primary=frontierPrimary();
 for(const sun of primary?[primary]:p.system==='Omega-3'&&p.riftSurvey?[riftSun]:chartedFurnace()?[furnaceSun]:chartedDawnWorlds()?[dawnSun]:chartedTidehaven()?[tidehavenSun]:chartedForge()?[forgeSun]:chartedEisenmark()?[eisenmarkSun]:chartedVeil()?veilSuns:[]){
  const center=sun.lethalCenter||sun.pos;
  const radius=sun===furnaceSun?sun.lethalRadius+80:sun.atmosphere;
  const hit=raySphere(e.pos,direction,center,radius+padding);
  if(hit!==null&&hit<distance&&V.dot(V.sub(center,e.pos),direction)>0){
   e.orbitalDetour=true;return V.unit(V.sub(tangentFlightPoint(center,radius,e.pos,direction,padding,true),e.pos));
  }
 }
 const rockHorizon=Math.min(distance,e.cruise?650:220);
 for(const body of nearbyFlightScene(e.pos,rockHorizon+padding)){
  if(body===destination&&!body.landingRing&&!isFerryBerth(body)||body.dead||!isWalkerRig(body)&&!body.cargoDepot&&!body.supplyArm&&!body.shelfBattery&&!isStationRemnant(body)&&!body.veilPart&&!body.veilFighter&&!['station','planet','rock'].includes(body.kind))continue;
  const radius=body.avoidRadius||(body.bellStation?berthBodyRadius(body):body.r);
  const along=V.dot(V.sub(body.pos,e.pos),direction);
  if(along<=0)continue;
  const hit=raySphere(e.pos,direction,body.pos,radius+padding);
  const horizon=body.kind==='planet'&&(body.avoidRadius||radius>10000)?distance:rockHorizon;
  // Freight skippers can use the space between a terminal's radial arms.
  // Reject the enclosing sphere when the fitted hull clears the approach.
  if(body.newgatePrison&&(e.cedarHaul||e.newgateDuty)&&hit!==null&&hit<horizon){
   const path=V.mul(direction,horizon),radius=e.r||6;
   if(!berthBodyContact(body,(mesh,pos,basis,size)=>sweepHullSphere(mesh,pos,V.sub(pos,path),basis,size,e.pos,radius)))continue;
  }
  if(body.saffronTerminal&&e.claimTrain&&hit!==null&&hit<horizon){
   const end=V.add(e.pos,V.mul(direction,horizon)),pose={...e,pos:end};
   const sweep=fittedShipSweep(e.pos,end,part=>visitVesselSolids(pose,part));
   if(!berthBodyContact(body,sweep.mesh))continue;
  }
  if(hit!==null&&hit<horizon&&hit<nearest){nearest=hit;obstacle=body}
 }
 if(obstacle?.kind==='planet'&&(obstacle.avoidRadius||obstacle.r>10000)){
  e.orbitalDetour=true;
  const fix=tangentFlightPoint(obstacle.pos,obstacle.avoidRadius||obstacle.r,e.pos,direction,padding,true);
  return V.unit(V.sub(fix,e.pos));
 }
 // Turn around the near limb of the fragment. A fixed right turn sent
 // Quill back across the escort on every left-hand near miss.
 if(obstacle?.kind==='rock'&&e.evacTransport){
  const fix=tangentFlightPoint(obstacle.pos,obstacle.r,e.pos,direction,padding,false);
  return V.unit(V.sub(fix,e.pos));
 }
 if(obstacle){let away=V.unit(V.sub(e.pos,obstacle.pos)),side=V.cross(direction,[0,1,0]);if(V.len(side)<.1)side=[1,0,0];return V.unit(V.add(V.mul(side,1.5),V.add(away,[0,.35,0])));}
 return null;
}
// A through flight can cross another port's departure lane at cruise.
// Measure from the nearest occupied station's perimeter, even when the
// next waypoint is a gate. Leave long-range travel and booked rails alone.
function stationTrafficClearance(e,ports){
 let gap=Infinity;
 for(const port of ports)if(port.kind==='station'&&!port.uninhabited&&!port.dead){
  gap=Math.min(gap,dist(e.pos,port.pos)-port.r);
 }
 return gap;
}
function terminalTrafficSpeed(e,ports,pace,clearance=stationTrafficClearance(e,ports)){
 if(clearance>=950||pace<=52)return pace;
 const blend=clamp((clearance-450)/500,0,1);
 return 52+(pace-52)*smoothStep(blend);
}
// A change of right of way can flip the requested bearing in a single
// frame. Slew the helm through neutral first. On a long hull a full-speed
// reversal otherwise kicks the stern sideways by several metres.
function berthHelm(e,error,dt,vertical=false){
 const key=vertical?'berthPitchRate':'berthYawRate';
 const heavy=e.r>=30,rate=heavy?.82:1.3,acceleration=heavy?2.8:6;
 const target=clamp(error*(vertical?2:3),-rate,rate),before=e[key]||0;
 const after=e[key]=before+clamp(target-before,-acceleration*dt,acceleration*dt);
 return (before+after)*.5*dt;
}
function coastAtWaypoint(e,destination,dt){
 e.routeWait=Math.max(0,e.routeWait-dt);
 e.cruise=false;e.cruiseCharge=0;
 e.vel=V.mul(e.vel||[0,0,0],Math.exp(-dt*5));
 e.pos=V.add(e.pos,V.mul(e.vel,dt));
 if(!e.routeWait){e.routePrevious=destination.id;e.routeDestination=null;e.routeLeg=(e.routeLeg||0)+1}
 return true;
}
function updateNpcRoute(e,dt,assignedPort=null){
 if(e.npcPort&&updateNpcPort(e,dt))return true;
 if((!assignedPort&&(e.kind!=='traffic'||e.mission))||e.dead||e.fleeing)return false;
 if(e.slateQueue!=null&&!assignedPort&&flySlateQueue(e,dt))return true;
 if(e.recoveryWait>0){
   e.recoveryWait=Math.max(0,e.recoveryWait-dt);e.vel=V.mul(e.vel,Math.exp(-dt));e.pos=V.add(e.pos,V.mul(e.vel,dt));
   if(!e.recoveryWait){e.driveOut=false;e.name='Merrit Fenn · recovery clearance'}
   return true;
 }
 const ports=flightActors().filter(o=>(o.kind==='station'||o.kind==='planet'||o.kind==='gate')&&!o.dead&&(!isGasRefinery(o)||veil19MinerAdmits(o,e.mooring))&&!o.uninhabited&&!o.gasGiant);
 if(!assignedPort&&ports.length<2)return false;
 let destination=assignedPort||getE(e.routeDestination);
 if(!destination&&e.riftLine){
  destination=riftDestination(e);
  if(destination){e.routeDestination=destination.id;e.routeLaneUsed=[]}
 }
 if(!destination){const choices=ports.filter(o=>o.id!==e.routePrevious);destination=choices[(hash(e.name)+(e.routeLeg||0))%choices.length];e.routeDestination=destination.id;e.routeLaneUsed=[];}
 if(e.routeWait>0)return coastAtWaypoint(e,destination,dt);
 // Keep the assigned itinerary intact while the freight controller has
 // traffic on a temporary holding fix. Rejoin it when the apron reopens.
 const hold=!assignedPort&&reachWaitingPoint(e);
 if(hold)assignedPort=destination=hold;
 let entry=hold?null:getE(e.routeLane);
 if(entry&&(laneOffline(entry)||!getE(entry.mate)))e.routeLane=null,entry=null;
 if(isGasRefinery(destination)&&e.harborDestination!==destination.id){assignCobaltBay(destination,e);e.harborDestination=destination.id}
 if(destination.planetRing&&e.harborDestination!==destination.id){nominatePlanetRing(destination,e);e.harborDestination=destination.id}
 if(destination.saffronTerminal&&e.harborDestination!==destination.id){assignSaffronBay(destination,e);e.harborDestination=destination.id}
 if(!entry&&!destination.offLane){entry=npcRouteLane(e,destination);if(entry)e.routeLane=entry.id;}
 if(entry&&!assignedPort&&chartedAster()){
  const wait=asterLaneHoldingPoint(e,entry);
  if(wait){destination=wait;entry=null}
 }
 const packetBerth=destination.planetRing||isGasRefinery(destination)||e.walkerPacket&&hasFixedBerth(destination);
 const orbitalEntry=!entry&&(packetBerth||destination.saffronTerminal||destination.landingRing||destination.shelfBerth||isFerryBerth(destination));
 const lineUp=entry&&e.riftLine&&riftLaneApproach(e,entry);
 // Approaching the centre traps lateral arrivals on the outside of the
 // frame. Line up on the same entry face as the pilot before engaging.
 const exit=entry&&(e.plannedLane?.entry===entry.id&&e.plannedLane.destination===destination.id?getE(e.plannedLane.exit):null);
 const align=entry&&!lineUp&&!twinLaneRelay(entry)&&!e.riftLine&&entry.scale>1&&dist(entry.pos,e.pos)>24&&
  ringIntercept(entry,e,exit||coupledExit(entry,V.sub(entry.pos,e.pos)));
 if(align)e.relayApproach=align;
 else delete e.relayApproach;
 const waypoint=lineUp||align?.point||entry?.pos||(packetBerth||destination.saffronTerminal?berthFrame(destination,e).exit:orbitalEntry?navigationPoint(destination):destination.pos);
 const delta=V.sub(waypoint,e.pos),distance=V.len(delta),clearance=distance-(entry||orbitalEntry||destination.offLane?0:destination.r+90);
 const atEntry=entry&&!align?.bypass&&clearance<(align?10:24);
 if(assignedPort&&atEntry&&!canCoupleFormation(e,entry)){
  e.waitingForSlot=true;e.vel=[0,0,0];e.cruise=false;e.cruiseCharge=0;return true;
 }
 e.waitingForSlot=false;
 if(!lineUp&&(entry?atEntry:clearance<20)){
  // The route has not moved the ship this tick. Transfer that interval
  // to the new controller so a moving hull never repeats the entry pose.
  if(entry){
   delete e.relayApproach;
   if(startNpcLane(e,entry,exit)&&transit?.formation!==e.id)updateNpcLane(e,dt);
   return true;
  }
  if(destination.escortCheckpoint){advanceNpcCruise(e,dt,false);e.vel=[0,0,0];return true}
  if(assignedPort?queueNpcBerth(e,destination,true,dt):startNpcPortVisit(e,destination,dt))return true;
  e.routeWait=e.patrol?2:6;
  return coastAtWaypoint(e,destination,dt);
 }
 let direction=V.unit(delta);
 const inGlass=e.evacTransport&&chartedJuniper()&&p.mission?.expeditionState?.liftRun?.relief;
 if(inGlass)direction=liftGlassCourse(e,direction,distance);
 const obstacle=npcSceneryDetour(e,destination,direction,distance);
 if(obstacle)direction=obstacle;
 const normal=npcFlightHull(e).speed;
 const detour=civilianTrafficCourse(e,direction,Math.max(normal,V.len(e.vel)),clearance);
 if(detour)direction=detour;
 const yaw=Math.atan2(direction[0],direction[2]),pitch=Math.atan2(direction[1],Math.hypot(direction[0],direction[2])),error=normAngle(yaw-e.yaw);
 const stationGap=assignedPort?Infinity:stationTrafficClearance(e,ports);
 const nearPort=stationGap<950;
 if(!nearPort&&e.berthYawRate!=null){delete e.berthYawRate;delete e.berthPitchRate}
 const turn=nearPort?berthHelm(e,error,dt):clamp(error,-dt*1.3,dt*1.3);
 e.yaw=normAngle(e.yaw+turn);
 const rise=pitch-(e.pitch||0);
 e.pitch=(e.pitch||0)+(nearPort?berthHelm(e,rise,dt,true):rise*(1-Math.exp(-dt*2)));
 const bank=nearPort?-e.berthYawRate*.25:clamp(-error*.3,-.5,.5);
 e.roll=(e.roll||0)+(bank-(e.roll||0))*(1-Math.exp(-dt*3));
 const slowTurn=obstacle&&!e.orbitalDetour;
 const forming=(e.boardHauler||e.shelfRole==='trader'||e.walkerPacket||e.claimTrain||e.saffronPatrol||e.deliveryPort||e.riftLine)&&flight.autoMode==='formation'&&flight.auto===e.id;
 const escortGap=forming?dist(e.pos,flight.pos):0;
 let cruiseRange=clearance>(e.cruise?500:800);
 if(!assignedPort){
  // Go To evaluates the range once, even when the helm must first turn or
  // wait for an obstruction. A different lane entrance starts a new leg.
  const goal=npcCruiseGoalKey(entry||destination);
  if(e.cruiseGoal!==goal){
   e.longCruiseLeg=clearance>1750||e.cruiseGoal==null&&(e.cruise||e.cruiseCharge>0);
   e.cruiseGoal=goal;
  }
  cruiseRange=e.longCruiseLeg&&clearance>500;
 }
 const canCruise=!(e.cedarHaul?.window&&!e.cedarHaul.entered)&&cruiseRange&&(!forming||flight.cruise||escortGap<160)&&(!forming||escortGap<360)&&!slowTurn&&!detour&&Math.abs(error)<.2&&Math.abs(pitch-e.pitch)<.2;
 advanceNpcCruise(e,dt,canCruise);
 const drive=npcCruisePace(e,normal,inGlass?liftLeadSpeed:565,dt,clearance-500);
 let pace=forming&&escortGap>230?normal*.45:drive;
 if(nearPort)pace=terminalTrafficSpeed(e,ports,pace,stationGap);
 const speed=e.trafficHold?0:Math.min(clearance*.8,pace)*((slowTurn||detour) ? .6 : clamp(1-Math.abs(error)*.4,.15,1));
 const from=e.pos,backing=e.rockExit;
 if(backing&&(backing.left-=dt)<=0)delete e.rockExit;
 e.vel=backing?V.mix(e.vel||[0,0,0],backing.vel,1-Math.exp(-dt*4)):V.mix(e.vel||[0,0,0],V.mul(V.basis(e.yaw,e.pitch)[2],speed),1-Math.exp(-dt*2.4));e.pos=V.add(e.pos,V.mul(e.vel,dt));
 // Test the whole integration step, including inertial drift after a
 // cruise abort. Only collect hull and weapon meshes near an obstruction.
 const travel=dist(from,e.pos);
 if(travel>1e-6){
  const radius=vesselReach(e),solids=nearbyFlightScene(from,travel+radius).filter(q=>!backing||q.id!==backing.id);
  const hit=sweepFlightSolids(from,e.pos,0,{solids,craft:e,radius,route:true});
  if(hit){
   e.pos=V.mix(from,e.pos,Math.max(0,(hit.distance-.1)/travel));
   e.vel=[0,0,0];e.cruise=false;e.cruiseCharge=0;
   // A hull resting against a rock has no clear way ahead, and used to
   // stay there for good. Back off it and work round before resuming.
   const rock=hit.distance<.25&&solids.filter(q=>q.kind==='rock'&&!q.dead).sort((a,b)=>dist(a.pos,e.pos)-a.r-dist(b.pos,e.pos)+b.r)[0];
   if(rock&&dist(rock.pos,e.pos)<rock.r+radius+4){
    const out=V.unit(V.sub(e.pos,rock.pos));
    let along=V.sub(direction,V.mul(out,V.dot(direction,out)));
    if(V.len(along)<.05)along=V.cross(out,Math.abs(out[1])<.9?[0,1,0]:[1,0,0]);
    e.rockExit={id:rock.id,left:1.5,vel:V.mul(V.unit(V.add(out,V.unit(along))),20)};
   }
  }
 }
 return true;
}


// Local entity IDs change on Continue. Lane keys also distinguish opposite
// entrances that share a commercial route name.
function npcCruiseGoalKey(goal){
 return goal.driveRouteKey??=JSON.stringify([goal.kind,goal.kind==='lane'?escortLaneKey(goal):goal.name]);
}
function npcDriveSnapshot(e){
 const drive={};
 for(const key of ['fleeing','cruise','cruiseCharge','cruiseDisabled','cruiseSpool','cruiseRamp','cruiseGoal','longCruiseLeg','berthYawRate','berthPitchRate']){
  if(e[key]!==undefined)drive[key]=e[key];
 }
 return drive;
}
// The planner measures time in equivalent metres of cruising. A lane
// must save this much before a pilot accepts the coupling.
const laneSaving=300,directFlights=new WeakMap();
function npcLanePlan(e,destination,bothWays=false,rememberDirect=false){
 const lanes=world.filter(o=>o.kind==='lane'&&!o.dead&&getE(o.mate)&&!laneOffline(o)&&!(e.routeLaneUsed||[]).includes(o.id));
 const start=contactFix(e),end=contactFix(destination);
 const nodes=[{pos:start},{pos:end},...lanes],cost=nodes.map(()=>Infinity),previous=nodes.map(()=>null),visited=new Set();cost[0]=0;
 const index=new Map(lanes.map((o,i)=>[o.id,i+2]));
 for(let step=0;step<nodes.length;step++){
  let current=-1;for(let i=0;i<nodes.length;i++)if(!visited.has(i)&&(current<0||cost[i]<cost[current]))current=i;
  if(current<0||!Number.isFinite(cost[current])||current===1)break;visited.add(current);
  for(let next=1;next<nodes.length;next++){if(next===current||visited.has(next))continue;
   const source=nodes[current],distance=dist(source.pos,nodes[next].pos);
   // Pilots with a recorded exit can take either bore at a relay.
   // Other consumers only know how to follow the default mate.
   const lane=current>=2&&(index.get(source.mate)===next||bothWays&&source.throughRelay&&
    (index.get(source.gridRings[0])===next||index.get(source.gridRings.at(-1))===next));
   // Equivalent cruise-distance cost, including coupling overhead. All edges
   // are positive, so a shortest route cannot loop back through a lane pair.
   const estimate=cost[current]+(lane?distance*.12+150:distance);
   if(estimate<cost[next]){cost[next]=estimate;previous[next]={from:current,lane};}
  }
 }
 const entries=[],exits=[];
 for(let at=1;previous[at];){
  const edge=previous[at];
  if(edge.lane){entries.unshift(nodes[edge.from].id);if(bothWays)exits.unshift(nodes[at].id)}
  at=edge.from;
 }
 const direct=dist(start,end),couple=cost[1]<direct-laneSaving;
 if(rememberDirect&&!couple){
  const rings=new Map();
  for(const ring of lanes)rings.set(ring.id,{pos:ring.pos.slice(),mate:ring.mate});
  directFlights.set(e,{start:start.slice(),end:end.slice(),best:cost[1],rings});
 }
 if(bothWays)return couple?{entries,exits,cost:cost[1]}:{entries:[],exits:[],cost:direct};
 return couple?{entries,cost:cost[1]}:{entries:[],cost:direct};
}
function directFlightStillBest(e,start,end,direct,last){
 // Any new path was possible on the old graph if no entry opened or
 // moved. Its cost can drop by at most the two endpoint displacements.
 // Use the unrounded optimum, including lanes that only just lost, and
 // leave borderline decisions to the full planner.
 if(last.best-dist(last.start,start)-dist(last.end,end)<=direct-laneSaving+1e-6)return false;
 for(const ring of world){
  if(ring.kind!=='lane'||ring.dead||e.routeLaneUsed?.includes(ring.id))continue;
  const before=last.rings.get(ring.id);
  if(before){
   const a=before.pos,b=ring.pos;
   if(before.mate!==ring.mate||a[0]!==b[0]||a[1]!==b[1]||a[2]!==b[2])return false;
  }else if(getE(ring.mate)&&!laneOffline(ring))return false;
 }
 return true;
}
function npcRouteLane(e,destination){
 const start=contactFix(e),end=contactFix(destination),direct=dist(start,end),last=directFlights.get(e);
 if(direct<=laneSaving||last&&directFlightStillBest(e,start,end,direct,last)){
  if(!e.routeItinerary||e.routeItinerary.length)e.routeItinerary=[];
  return null;
 }
 // On a through relay, the arrival bearing need not point at the
 // lower-cost exit. Retain the actual bore chosen by the planner.
 const plan=npcLanePlan(e,destination,true,true);
 e.plannedLane=plan.entries.length?{entry:plan.entries[0],exit:plan.exits[0],destination:destination.id}:null;
 e.routeItinerary=plan.entries;
 return plan.entries.length?getE(plan.entries[0]):null;
}
function startNpcLane(e,entry,assignedExit=null){
 const exit=assignedExit||coupledExit(entry,V.sub(entry.pos,e.pos));if(!exit||laneOffline(entry))return false;
 e.npcLane=npcLaneFromEntry(e,entry,exit);
 e.routeLaneUsed=[...(e.routeLaneUsed||[]),entry.id,exit.id];e.routeLane=null;e.plannedLane=null;e.cruise=false;e.cruiseCharge=0;joinFormationLane(e,entry);return true;
}
function npcLaneFromEntry(e,entry,exit){
 const axis=V.unit(V.sub(exit.pos,entry.pos));
 const slot=entry.texasRing&&p.mission?.expeditionState?.vigilDeparture&&['kade','ward'].includes(e.expeditionRole)
  ?V.mul([axis[2],0,-axis[0]],e.expeditionRole==='kade'?-45:45):greyhavenLaneSlot(e,entry,axis);
 let end=V.add(twinLaneRelay(entry)?texasLaneBore(exit,axis):exit.pos,V.mul(axis,70));
 if(slot)end=V.add(end,slot);
 const length=dist(e.pos,end);
 const lane={entry:entry.id,exit:exit.id,start:e.pos.slice(),end,axis,age:0,duration:1+length/1200,startYaw:e.yaw||0,startPitch:e.pitch||0,startSpeed:clamp(V.dot(e.vel||[0,0,0],axis),0,90)};
 if(entry.texasRing>=12&&entry.texasRing<=19&&p.texasLaneRaidSurvey)lane.raidEntrySpeed=V.len(e.vel||[0,0,0]);
 if(entry.gridRings){
  if(e.expeditionRole==='marta'&&transit?.e===entry&&fitMartaLane(e,entry,lane,transit))return lane;
  const ride=gridLaneRide(entry,e.pos,e.vel||[0,0,0],end,axis,90,slot);lane.gridRide=ride;lane.duration=ride.duration;
 }
 return lane;
}
// The relay throat takes one hull at a time. Tin Kettle is already ahead
// when Rook couples. Stay in front and finish capture on the same tick:
// even a single frame of lag becomes an overtake at 2,500 m/s.
function fitMartaLane(e,entry,lane,pilot){
 if(!pilot?.gridRide)return false;
 const remaining=pilot.gridRide.capture.duration-pilot.age;
 if(remaining<.16||V.dot(V.sub(e.pos,entry.pos),lane.axis)<0)return false;
 // A save made partway through capture leaves less time to take the
 // lead. Allow a shorter run, still clear of the pilot's 95 m release.
 const lead=V.mul(lane.axis,clamp(remaining*180,60,95));
 lane.end=V.add(lane.end,lead);
 const ride=gridLaneRide(entry,e.pos,e.vel,lane.end,lane.axis,90,lead);
 ride.duration+=remaining-ride.capture.duration;
 ride.capture.duration=remaining;
 Object.assign(lane,{gridRide:ride,age:0,duration:ride.duration,start:e.pos.slice(),startYaw:e.yaw,startPitch:e.pitch});
 return true;
}
function releaseNpcLane(e){
 const axis=e.npcLane.axis;
 if(e.hudsonOrder)e.hudsonOrder.lane=false;
 e.npcLane=null;e.cruise=false;e.cruiseCharge=0;e.vel=V.mul(axis,90);
 return true;
}
// The player samples this same lane before its leader advances. Snap both
// clocks together even if the last addition lands a few ulps short.
function nextLaneAge(lane,dt){
 const next=lane.age+dt;
 return next>=lane.duration-1e-9?lane.duration:next;
}
// A regional ship may already be riding the line when the pilot couples.
// Keep the pilot's path through the single bore, with opposing traffic
// above it and overtaking traffic below. Preserve the lane clock and use
// the same smooth displacement as an escort spreading out after Continue.
function separateLaneTraffic(e,entry,lane){
 if(!lane.gridRide||lane.spread||e.regionalSlot==null||e.mission||twinLaneRelay(entry)||!(entry.scale>1))return;
 const axis=lane.axis;
 let oncoming=true;
 if(transit){
  if(!transit.lane||!transit.axis||transit.formation===e.id||!transit.e?.gridRings?.includes(entry.id))return;
  oncoming=V.dot(axis,transit.axis)<0;
 }else{
  // Clear the exit before a docking pilot reaches its near face. At that
  // point there may be less than one tick until the two bows meet.
  if(lane.duration-lane.age>2||dist(flight.pos,lane.end)>1200)return;
  if(flight.autoMode!=='dock'||flight.auto!==lane.exit){
   // An aligned hand-flown approach can engage the relay immediately.
   // Reserve space before the pilot presses Dock, just as on autopilot.
   const mouth=getE(lane.exit),rel=V.sub(flight.pos,mouth.pos);
   const depth=V.dot(rel,axis);
   if(depth<0||depth>400||V.dot(flight.vel,axis)>-10||
      V.dot(flight.direction[2],axis)>-.95||V.len(V.sub(rel,V.mul(axis,depth)))>20)return;
  }
 }
 const along=V.dot(V.sub(flight.pos,e.pos),axis);
 if(oncoming&&along<0)return;
 const up=V.basis(Math.atan2(axis[0],axis[2]),Math.asin(clamp(axis[1],-1,1)))[1];
 const slot=V.mul(up,(oncoming?1:-1)*Math.min(12,entry.scale*.75));
 // Late couplings have less room. Bound the lateral speed at 120 m/s
 // instead of snapping a freighter to the far side of the aperture.
 const closing=V.len(e.vel)+Math.max(250,V.len(flight.vel));
 const duration=clamp((Math.abs(along)-vesselReach(e)-pilotModelRadius())/closing,.15,.8);
 lane.spread={start:lane.age,slot,duration};
 lane.end=V.add(lane.end,slot);
}
function updateNpcLane(e,dt){
 const lane=e.npcLane;if(!lane)return false;
 const entry=getE(lane.entry),exit=getE(lane.exit);
 if(lane.raidCoast){
  if(stepBeringCoast(e,lane,dt)){e.npcLane=null;if(e.hudsonOrder)e.hudsonOrder.lane=false}
  return true;
 }
 const freight=e.asterTrade&&(e.asterLeg==='south'||e.asterLeg==='north');
 if(!entry||!exit||laneOffline(entry)||foundryJammedAhead(entry,lane.axis,e.pos)||
    freight&&asterLaneOccupied(e,exit,lane.axis,2500*(.35+dt)+160))return freight?releaseAsterTrain(e,dt):releaseNpcLane(e);
 separateLaneTraffic(e,entry,lane);
 lane.age=nextLaneAge(lane,dt);
 const pose=npcLanePose(lane,lane.age);
 if(laneBlockedByPilot(e,pose,dt))return freight?releaseAsterTrain(e,dt):releaseNpcLane(e);
 e.pos=pose.pos;e.vel=pose.vel;e.yaw=pose.yaw;e.pitch=pose.pitch;e.roll=(e.roll||0)*Math.exp(-dt*3);
 if(beringExitHere(entry,lane.axis,e.pos)){beginBeringCoast(e,lane,lane.raidEntrySpeed??lane.startSpeed);return true}
 if(lane.age>=lane.duration){rememberIronmereLaneExit(entry,exit);e.npcLane=null}return true;
}
function npcLanePose(lane,age){
 if(lane.gridRide){
  const pose=gridLanePose(lane.gridRide,age),a=smoothStep(Math.min(1,age/.6));
  if(lane.spread){
   const {start,slot,duration=.8}=lane.spread,t=clamp((age-start)/duration,0,1);
   pose.pos=V.add(pose.pos,V.mul(slot,smoothStep(t)));
   pose.vel=V.add(pose.vel,V.mul(slot,6*t*(1-t)/duration));
  }
  return {...pose,yaw:lane.startYaw+normAngle(Math.atan2(lane.axis[0],lane.axis[2])-lane.startYaw)*a,pitch:lane.startPitch+(Math.asin(clamp(lane.axis[1],-1,1))-lane.startPitch)*a};
 }
 const q=clamp(age/lane.duration,0,1),q2=q*q,q3=q2*q,delta=V.sub(lane.end,lane.start),alignment=smoothStep(Math.min(1,age/.6));
 return {
  pos:V.add(V.mix(lane.start,lane.end,3*q2-2*q3),V.mul(lane.axis,lane.duration*(lane.startSpeed*(q3-2*q2+q)+90*(q3-q2)))),
  vel:V.add(V.mul(delta,6*q*(1-q)/lane.duration),V.mul(lane.axis,lane.startSpeed*(3*q2-4*q+1)+90*(3*q2-2*q))),
  yaw:lane.startYaw+normAngle(Math.atan2(lane.axis[0],lane.axis[2])-lane.startYaw)*alignment,
  pitch:lane.startPitch+(Math.atan2(lane.axis[1],Math.hypot(lane.axis[0],lane.axis[2]))-lane.startPitch)*alignment
 };
}

// On a close attack run, two allies can end up tracking the same fighter
// from the same line. Skirt the pilot's projected position on the nearer
// side, keeping the gun solution and the ordinary turn limit intact.
function friendlyPassYaw(e,yaw,pace,turn){
 const course=V.basis(yaw,e.pitch)[2];
 const conflict=trafficConflict(flight,e,course,pace,pace+V.len(flight.vel));
 if(!conflict?.center||conflict.time>1)return yaw;
 const delta=V.sub(conflict.center,e.pos),bearing=Math.atan2(delta[0],delta[2]);
 const side=normAngle(e.yaw-bearing)<0?-1:1;
 const angle=Math.asin(Math.min(1,conflict.radius/Math.hypot(delta[0],delta[2])));
 return normAngle(e.yaw+clamp(normAngle(bearing+side*angle-e.yaw),-turn,turn));
}

// The formation controller tracks a moving seat, so its approach vector
// includes the leader's velocity. Limit lookahead to one steering manoeuvre
// and collect only rocks close enough to touch during this step.
function wingRockCourse(ship,slot,desired,dt,power,leaderSpeed){
  const speed=V.len(desired),pace=Math.max(speed,V.len(ship.vel));
  if(pace<.001||dt<=0)return null;
  const travel=pace*dt,radius=vesselReach(ship);
  const horizon=Math.max(travel,Math.min(1000,pace*1.35+40,dist(ship.pos,slot)+leaderSpeed*1.35));
  const padding=Math.max(ship.r||0,2.5*ship.scale)+3+Math.min(20,pace*.04);
  let first=Infinity,rock=null,solids=null,nearby=null;
  const forward=speed>.001?V.mul(desired,1/speed):V.unit(ship.vel);
  for(const e of nearbyFlightScene(ship.pos,horizon+radius+padding)){
    if(e.kind!=='rock'||e.dead)continue;
    const reach=Math.max(e.r,e.scale*4),limit=horizon+reach+radius+padding;
    const x=e.pos[0]-ship.pos[0],y=e.pos[1]-ship.pos[1],z=e.pos[2]-ship.pos[2];
    const d=x*x+y*y+z*z;
    if(d>limit*limit)continue;
    if(d<=(travel+reach+radius)**2)(solids??=[]).push(e);
    const along=x*forward[0]+y*forward[1]+z*forward[2],safe=e.r+padding;
    if(along>-safe&&d<(horizon+safe)**2)(nearby??=[]).push(e);
    if(along<=0||along>horizon+safe||d-along*along>safe*safe)continue;
    const entry=along-Math.sqrt(Math.max(0,safe*safe-d+along*along));
    if(entry<first){first=entry;rock=e}
  }
  if(!rock)return solids?{desired,solids,radius}:null;
  const distance=dist(ship.pos,rock.pos),clear=rock.r+padding;
  if(leaderSpeed<1&&dist(slot,rock.pos)<clear){
    // A stopped leader can leave the assigned spot inside a boulder.
    // Hold outside its near face until the slot opens up again.
    const radial=V.unit(V.sub(rock.pos,ship.pos));
    desired=V.mul(radial,clamp((distance-clear)*1.3,-speed,speed));
  }else{
    // Account for the remaining forward drift while applying lateral thrust.
    const coast=Math.min(1/(3.2*power),.55*Math.max(0,distance-clear)/pace);
    const origin=V.add(ship.pos,V.mul(ship.vel,coast));
    const point=tangentFlightPoint(rock.pos,rock.r,origin,forward,padding,false);
    if(nearby?.length>1&&nearby.some(e=>e!==rock&&segmentGap(origin,point,e.pos)<e.r+padding)){
      // Only score alternate bearings for a blocked tangent. Limit the
      // cone search, never the list of actual swept contacts.
      const cluster=nearby.length<=12?nearby:nearby.sort((a,b)=>dist(a.pos,rock.pos)-dist(b.pos,rock.pos)).slice(0,12);
      const pass=rockBypass(ship,rock,forward,horizon,padding,point,cluster);
      desired=V.mul(V.unit(V.sub(pass,ship.pos)),speed);
    }else desired=V.mul(V.unit(V.sub(point,origin)),speed);
  }
  return {desired,solids,radius};
}
function followWingSlot(ship,dt,offset=[-65,0,-75],leader=flight,frame=null,closingSpeed=180,power=1,clearance=0) {
  ship.slotLeader=leader===flight?'pilot':leader.id;ship.slotTime=simTime;
  const basis=frame||leader.direction||V.basis(leader.yaw,leader.pitch,leader.roll);
  const slot=mountToWorld(offset,leader.pos,basis,1);
  const delta=V.sub(slot,ship.pos),gap=V.len(delta);
  const correction=V.mul(delta,Math.min(1.3,closingSpeed/Math.max(1,gap)));
  const desired=V.add(leader.vel,correction),from=ship.pos;
  const course=wingRockCourse(ship,slot,desired,dt,power,V.len(leader.vel));
  ship.vel=V.mix(ship.vel,course?.desired||desired,1-Math.exp(-dt*3.2*power));
  ship.pos=V.add(ship.pos,V.mul(ship.vel,dt));
  if(clearance){
    // Compare both ships at the start of the tick. The pilot already
    // moved, sometimes by a full wingspan at cruise. Brake inward drift
    // after a rock detour before sweeping the corrected path for rocks.
    const previous={pos:V.sub(leader.pos,V.mul(leader.vel,dt)),vel:leader.vel};
    limitTrafficClosure(ship,from,previous,dt,clearance,54);
  }
  alignWingSlot(ship,dt*power,gap,basis);
  if(course?.solids){
    const hit=sweepFlightSolids(from,ship.pos,0,{solids:course.solids,craft:ship,radius:course.radius,route:true});
    if(hit){
      ship.pos=V.mix(from,ship.pos,Math.max(0,(hit.distance-.1)/dist(from,ship.pos)));
      ship.vel=V.sub(ship.vel,V.mul(hit.normal,Math.min(0,V.dot(hit.normal,ship.vel))));
    }
  }
}
function alignWingSlot(ship,dt,gap,basis){
  // At the formation slot, look along the leader's nose. Chasing the last
  // few centimeters of error used to flip a stopped wingman through 180°.
  const moving=V.len(ship.vel)>1?V.unit(ship.vel):basis[2];
  const heading=V.mix(basis[2],moving,clamp((gap-12)/65,0,1));
  if(V.len(heading)<.001)return;
  const turn=normAngle(Math.atan2(heading[0],heading[2])-ship.yaw);
  ship.yaw+=clamp(turn,-dt*2.4,dt*2.4);
  const pitch=Math.atan2(heading[1],Math.hypot(heading[0],heading[2]));
  ship.pitch+=clamp(pitch-ship.pitch,-dt*1.9,dt*1.9);
  // Share the leader's bank in the slot, and lean into a turn to reach it.
  // A caller holding only a course passes the nose alone and has no bank.
  const level=V.basis(Math.atan2(basis[2][0],basis[2][2]),Math.asin(clamp(basis[2][1],-1,1)));
  const shared=ship.capital||!basis[0]?0:clamp(Math.atan2(V.dot(basis[0],level[1]),V.dot(basis[0],level[0])),-.45,.45);
  ship.roll+=(clamp(shared*(1-clamp((gap-30)/90,0,1))-turn*.55,-.55,.55)-ship.roll)*(1-Math.exp(-dt*3));
}
