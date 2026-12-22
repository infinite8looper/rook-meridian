'use strict';
let portQueueTicket=0;
function npcUsesExternalMoor(port,e){
 return ironmereMoorShip(port,e)||freightPatrolMoor(port)||isFragmentDock(port)&&externalBay(port,cobaltBaySlot(e,port))||port.newgatePrison&&newgateSlot(e)!=='A';
}
// The navigation fix doubles as the end of the outgoing rail. Waiting
// until the 48 m capture sphere to join the queue can put a braking pilot
// directly in the path of a launch. Keep the existing order of tickets.
function finalBerthTraffic(port,exit,distance){
 if(distance>360||!hasFixedBerth(port)||isFragmentDock(port)||guildMoor(port)||
    port.newgatePrison||port.asterFreeport||freightPatrolMoor(port))return null;
 const slot=port.planetRing?planetRingSlot(port):port.saffronTerminal?saffronBaySlot(port):null;
 // Bond carriers use their own transfer clock. Reserve even an empty
 // rail before braking, or a new transfer can start under the pilot.
 if(port.saffronTerminal&&!flight.portRequest)flight.portRequest={port:port.id,kind:'inbound',ticket:++portQueueTicket};
 return world.find(e=>{
  if(port.saffronTerminal&&!e.dead&&e.claimArmored&&e.claimVisit?.port===port.name&&e.claimVisit.slot===slot)return true;
  const s=e.npcPort;
  if(!s||s.port!==port.id||e.dead||slot!=null&&e.harborBay!==slot)return false;
  if(!flight.portRequest)flight.portRequest={port:port.id,kind:'inbound',ticket:++portQueueTicket};
  if(s.phase==='launchqueue')return s.ticket<flight.portRequest.ticket;
  return s.phase==='launch'&&dist(s.end,exit)<trafficClearance(e)+pilotModelRadius()+40;
 });
}
function portCorridorBusy(port,ship=null){
 if(ironmereMoorShip(port,ship)){
  const ticket=ship.npcPort?.ticket??Infinity;
  return world.some(other=>other!==ship&&!other.dead&&other.npcPort?.port===port.id&&other.hudsonOrder?.moor===ship.hudsonOrder.moor&&
   (other.npcPort.phase!=='queue'||ship.npcPort?.phase!=='launchqueue'&&other.npcPort.ticket<ticket));
 }
 if(freightPatrolMoor(port))return cedarCouplingBusy(port,ship);
 if(isFragmentDock(port))return cobaltCorridorBusy(port,ship);
 if(port.asterFreeport&&asterPortHasVisitor(port,'A'))return true;
 if(!ship&&guildMoor(port)&&pilotMoorOccupied(port))return true;
 const slot=port.newgatePrison?newgateSlot(ship||flight):port.planetRing?planetRingSlot(port,ship||flight):port.saffronTerminal?saffronBaySlot(port,ship||flight):null;
 const pilotSlot=port.newgatePrison?newgateSlot(flight):port.planetRing?planetRingSlot(port):port.saffronTerminal?saffronBaySlot(port):null;
 // An exterior moor remains occupied throughout service. Its owner has
 // to be able to leave even when a later arrival already waits for that post.
 if(port.newgatePrison&&slot!=='A'){
  const owner=ship?['docked','launchqueue'].includes(ship.npcPort?.phase):p.port===port.name;
  if(owner)return false;
  if(ship&&p.port===port.name&&pilotSlot===slot)return true;
  if(world.some(e=>e!==ship&&!e.dead&&e.npcPort?.port===port.id&&newgateSlot(e)===slot&&['docked','launchqueue'].includes(e.npcPort.phase)))return true;
 }
 if(port.saffronTerminal&&world.some(e=>e!==ship&&!e.dead&&e.claimArmored&&e.claimVisit?.port===port.name&&e.claimVisit.slot===slot))return true;
 if(flight.sequence?.port?.id===port.id&&(slot==null||pilotSlot===slot))return true;
 const request=flight.portRequest?.port===port.id?flight.portRequest:null;
 const ticket=ship?.npcPort?.ticket??request?.ticket??Infinity;
 if(ship&&request&&(slot==null||slot===pilotSlot)&&request.ticket<ticket)return true;
 return world.some(other=>other!==ship&&aheadInCorridor(port,other,slot,ticket));
}
function aheadInCorridor(port,other,slot,ticket){
 const s=other.npcPort;
 if(!s||s.port!==port.id||other.dead||ironmereMoorShip(port,other))return false;
 if(slot!=null&&(port.newgatePrison?newgateSlot(other):other.harborBay)!==slot)return false;
 return s.phase==='approach'||s.phase==='launch'||(s.phase==='queue'||s.phase==='launchqueue')&&s.ticket<ticket;
}
function pilotBerthQueue(){
 const request=flight.portRequest,out=request?.kind==='launch',port=getE(out?request.port:flight.dockingWait);
 if(!port||(!out&&request?.kind!=='dock')||request.port!==port.id)return;
 // Private moorings schedule their own visitors independently.
 if(freightPatrolMoor(port)||isFragmentDock(port)||guildMoor(port)||port.newgatePrison||port.asterFreeport)return;
 const slot=port.planetRing?planetRingSlot(port):port.saffronTerminal?saffronBaySlot(port):null;
 const ahead=world.filter(other=>aheadInCorridor(port,other,slot,request.ticket));
 if(!ahead.length)return;
 const active=ahead.find(e=>['approach','launch'].includes(e.npcPort.phase));
 const s=active?.npcPort;
 const action=s?.phase==='launch'?'departing':'docking';
 const remaining=s?Math.ceil(s.duration-s.age):0;
 return {
  status:(out?'LAUNCH':'BERTH')+' · '+ahead.length+' AHEAD',
  ahead:ahead.length,ship:active?.name,action:active?action:null,
  remaining:Math.max(0,remaining),progress:s?.duration>0?clamp(s.age/s.duration,0,1):0,
  text:active?active.name+' '+action:'Waiting for the corridor.',
  hint:(remaining>0?remaining+' s on this transit · ':'')+(out?'Automatic launch on clearance.':'Docking resumes automatically.')
 };
}
// Keep the room mounted during the wait so cancelling restores the same
// counter and scroll position. The time belongs to the current transit.
function showLaunchQueue(){
 const header=ui.querySelectorAll('.viewhead')[0];
 if(!header)return;
 const q=pilotBerthQueue();
 let card=header.querySelector('.launch-order');
 if(!card){
  card=document.createElement('div');card.className='launch-order';
  card.innerHTML='<strong role="status"></strong><span></span><i></i>';
  if((lastPortTab==='concourse'||dockVista?.canteen)&&dockVista?.camera.interiorPort)card.classList.add('window-order');
  header.appendChild(card);
  if(card.classList.contains('window-order'))header.querySelector('[data-action="launch"]')?.focus({preventScroll:true});
 }
 const text=q?DisplayNames.text(q.status+' · '+q.text):'Launch · Waiting for the berth';
 const title=card.querySelector('strong'),hint=card.querySelector('span');
 if(title.textContent!==text)title.textContent=text;
 const line=q?.hint||'Automatic launch on clearance.';
 if(hint.textContent!==line)hint.textContent=line;
 card.style.setProperty('--cleared',String(q?.progress||0));
 return true;
}
function pilotMoorOccupied(port){return ship().mooring==='medium'&&!!claimMoorOwner(port,0)}
function clearPortRequest(){
 flight.portRequest=null;flight.dockingWait=null;
 for(const card of ui.querySelectorAll('.launch-order'))card.remove();
 for(const button of ui.querySelectorAll('[data-launch-label]')){
  button.textContent=button.dataset.launchLabel;delete button.dataset.launchLabel;
 }
}
// The same window also sees ships crossing on other routes. Keep their
// existing controllers ticking through clearance and both rail sequences.
// Restored freight can know its destination before it gets a local ID.
function advanceBerthTraffic(e,port,dt){
 if(e.kind!=='traffic'||e.mission||e.structure||e.docked||e.npcPort||e.dead)return false;
 if(!e.tern&&!e.longhand&&e.routePrevious==null&&e.routeDestination==null&&!e.npcLane&&e.slateQueue==null&&e.deliveryPort!==port.name)return false;
 if(updateNpcLane(e,dt))return true;
 if(e.tern)flyTern(e,dt);
 else if(e.longhand)flyLonghand(e,dt);
 else if(e.asterTrade)flyAsterTrade(e,dt);
 else if(e.walkerPacket)flyWalkerPacket(e,dt);
 else if(e.shelfRole)sailShelfPilot(e,dt);
 else updateNpcRoute(e,dt);
 return true;
}
function updatePortDeparture(dt){
 const request=flight.portRequest?.kind==='launch'?flight.portRequest:null;
 const mine=p.port==='Bellwether Mine'&&(bellLeg()==='convoy'||p.mission?.mineWatch&&p.mission.mineWatch.phase!=='landed'||lastPortTab.startsWith('bellWindow-'));
 const relief=p.paleRepairs&&p.system==='California'&&p.port==='Willard Research Station';
 const silver=surveyedSilentArch()&&p.port==='Ryuku Base';
 const spire=chartedBrassSpire()&&p.port==='Kyoto Base';
 const ring=p.port&&world.find(e=>(e.planetRing||e.newgatePrison||freightPatrolMoor(e))&&e.name===p.port);
 const receiving=p.chairRun?.phase==='flight'&&chairDestination();
 if(!request&&!mine&&!relief&&!spire&&!silver&&!ring&&!receiving)return;
 const port=request?getE(request.port):ring||(receiving?laneRoutePort(p.port):relief?defenseStation():silver?laneRoutePort('Ryuku Base'):spire?yardPort():bellPort());
 if(!port||port.name!==p.port){clearPortRequest();return;}
 worldClock+=dt;updateMineWatch(dt);
 // Advancing this clock suppresses the vista's usual traffic update.
 // The pilot may already be inside when Windfall clears the far gate.
 if(receiving){
  ageAsterDispatches(dt);
  if(Math.floor(worldClock*4)!==Math.floor((worldClock-dt)*4))updateChairBoard();
 }
 const incoming=receiving&&chairShip();
 for(const npc of world){
  if(npc.dead||npc.mineWatchSlot!=null)continue;
  if(npc===incoming){
   if(!updateNpcLane(npc,dt)&&!updateNpcPort(npc,dt))flyAsterDelivery(npc,dt);
   if(npc.dead){save();if(lastPortTab==='concourse')refreshStation()}
   continue;
  }
  if(npc.spireFreighter){unloadSpireFreighter(npc,dt);continue}
  if(npc.asterLeg==='port-inbound'){flyAsterPortVisit(npc,dt);continue}
  if(npc.saffronPatrol){flySaffronPatrol(npc,dt);continue}
  if(npc.claimTrain||npc.claimEscort){advanceParkedClaim(npc,dt);continue}
  if(npc.paleRepairRole&&!npc.retaliating){moveRepairTraffic(npc,dt);continue}
  if(npc.bellDeparture&&advanceBellDeparture(npc,dt))continue;
  if(npc.npcPort&&(npc.npcPort.port===port.id||npc.kind==='traffic'&&!npc.mission&&!npc.docked))updateNpcPort(npc,dt);
  else if(!advanceBerthTraffic(npc,port,dt)&&(mine||spire||silver)&&npc.kind==='traffic'&&!npc.mission&&!npc.structure&&!updateNpcLane(npc,dt))updateNpcRoute(npc,dt);
 }
 ageNpcCruiseDisruptions(dt);
 if(request&&!portCorridorBusy(port))stationTransition('launch',port,request.done||finishLaunch);
 else if(request&&Math.floor(worldClock*5)!==Math.floor((worldClock-dt)*5))showLaunchQueue();
}
function setNpcBerthRoute(e,port,s){
 if(!hasFixedBerth(port))return true;
 const route=dockingRoute(port,e);
 if(!route){e.npcPort=null;e.routePrevious=port.id;e.routeDestination=null;e.routeWait=0;return false;}
 reserveShutters(port,route.duration,route.frame.slot);
 Object.assign(s,{berthRoute:route,axis:route.frame.axis,start:e.pos.slice(),end:route.frame.inside,duration:route.duration+((freightPatrolMoor(port)||isFragmentDock(port)&&externalBay(port,route.frame.slot)||port.newgatePrison&&route.frame.slot!=='A')?freightLatchTime:0)});return true;
}
function savedNpcBerth(e){
 const visit=e.npcPort;if(!visit)return null;
 const hub=getE(visit.port),cycle=(hub?.newgatePrison||hub?.riftPier)&&hub.shutterCycle;
 return {...visit,port:undefined,...(cycle?{cycle:{from:cycle.from,start:cycle.start-worldClock,until:cycle.until-worldClock}}:{}),berthRoute:visit.berthRoute?{...visit.berthRoute,frame:undefined}:undefined};
}
function restoreNpcBerth(e,hub,port){
 e.npcPort={...port,port:hub.id};portQueueTicket=Math.max(portQueueTicket,port.ticket||0);
 if(port.berthRoute)e.npcPort.berthRoute={...port.berthRoute,frame:berthFrame(hub,e)};
 // Saves from before the ore locks closed ended at the last metre of flight.
 if(freightPatrolMoor(hub)&&port.phase==='approach'&&port.berthRoute)e.npcPort.duration=port.berthRoute.duration+freightLatchTime;
 if((hub.newgatePrison||hub.riftPier)&&port.cycle){const c=port.cycle;hub.shutterCycle={from:c.from,start:worldClock+c.start,until:worldClock+c.until}}
 else if(port.phase==='approach'||port.phase==='launch')reserveShutters(hub,Math.max(0,port.duration-port.age),hub.newgatePrison?newgateSlot(e):e.harborBay);
 e.docked=!npcUsesExternalMoor(hub,e)&&['docked','launchqueue'].includes(port.phase);
}
function startNpcPortVisit(e,port,dt=0){
 if(e.patrol||e.mission&&!e.lanternGuide||!['station','planet'].includes(port.kind))return false;
 return queueNpcBerth(e,port,false,dt);
}
function queueNpcBerth(e,port,committed=false,dt=0){
 if(port.bellStation&&bellLeg()==='station')return false;
 const axis=V.unit(V.sub(e.pos,port.pos));if(V.len(axis)<.1)return false;
 if(isGasRefinery(port)&&!veil19MinerAdmits(port,e.mooring))return false;
 if(isFragmentDock(port)){if(e.mooring==='large'&&!port.rift5Docks&&!port.winterRig)return false;assignCobaltBay(port,e)}
 if(ironmereMoorShip(port,e))e.hudsonOrder.moor=ironmereMoorSlot(port,e);
 if(port.planetRing&&e.harborDestination!==port.id)nominatePlanetRing(port,e);
 if(port.saffronTerminal)assignSaffronBay(port,e);
 const berthSlot=port.newgatePrison?{newgateSlot:newgateSlot(e)}:{};
 e.npcPort={...berthSlot,ticket:++portQueueTicket,port:port.id,committed,phase:'approach',age:0,duration:3.5,axis,start:e.pos.slice(),end:V.add(port.pos,V.mul(axis,port.r*.25)),velocity:(e.vel||[0,0,0]).slice(),yaw:e.yaw||0,pitch:e.pitch||0,roll:e.roll||0};
 if(portCorridorBusy(port,e))e.npcPort.phase='queue';else if(!setNpcBerthRoute(e,port,e.npcPort))return false;
 if(flight.auto===e.id&&flight.autoMode==='formation'){manualFlight();flight.throttle=0;notify(e.boardHauler||e.boardTender?'Convoy docking · stay outside and cover the approach':'Formation leader docking · request your own clearance');}
 delete e.berthYawRate;delete e.berthPitchRate;
 e.routeWait=6;e.cruise=false;e.cruiseCharge=0;
 // Pass the unused route step to the harbour controller. Otherwise a
 // moving hull freezes for one frame just as the braking curve begins.
 if(dt>0)updateNpcPort(e,dt);
 return true;
}
// Continue the launch track in an arc past the pressure gallery. Keep
// the outgoing ship on the port ticket until it is abeam of the inbound
// pilot. Use distance along the original track to preserve launch speed.
function lanternDeparturePose(s,pose){
 const {mouth,basis,axis,exit}=s.berthRoute.frame;
 const run=V.dot(V.sub(pose.pos,mouth),axis),straight=28;
 if(run<=straight)return pose;
 const radius=(dist(mouth,exit)-straight)*2/Math.PI;
 const angle=(run-straight)/radius,side=V.mul(basis[0],-1);
 const heading=V.add(V.mul(axis,Math.cos(angle)),V.mul(side,Math.sin(angle)));
 const offset=V.add(V.mul(axis,straight+radius*Math.sin(angle)),V.mul(side,radius*(1-Math.cos(angle))));
 return {pos:V.add(mouth,offset),vel:V.mul(heading,V.dot(pose.vel,axis)),heading};
}
function npcPortPose(s,age){
 const duration=s.duration-(s.launchDelay||0),q=clamp((age-(s.launchDelay||0))/duration,0,1),q2=q*q,q3=q2*q,exit=s.phase==='launch'?V.mul(s.axis,35):[0,0,0];
 const pose={pos:V.add(V.mix(s.start,s.end,3*q2-2*q3),V.add(V.mul(s.velocity,duration*(q3-2*q2+q)),V.mul(exit,duration*(q3-q2)))),vel:V.add(V.mul(V.sub(s.end,s.start),6*q*(1-q)/duration),V.add(V.mul(s.velocity,3*q2-4*q+1),V.mul(exit,3*q2-2*q)))};
 return s.hoistTurn?lanternDeparturePose(s,pose):pose;
}
function updateNpcPort(e,dt){
 const s=e.npcPort;if(!s)return false;if(e.paleRepairRole==='kade'&&s.phase==='docked')return true;const port=getE(s.port);
 if(!port||(!s.committed&&!e.docked&&(e.retaliating||e.aggressed))){e.npcPort=null;e.docked=false;e.routeWait=0;e.routeDestination=null;return false;}
 // Keep the booked departure available while a pilot reads the desk.
 // The timer has to stay still too, including on Continue.
 if(s.phase==='docked'&&e.cedarHaul?.shift&&p.port===port.name&&shiftWaitsAtDesk(e,port))return true;
 // These crews have to unload, sign for the freight and speak to Rook.
 // Keep their ships off the outbound rail until Rook leaves with Kade.
 if(e.paleArrivalRole&&['lead','wing','kade'].includes(e.paleArrivalRole)&&
    (s.phase==='docked'||s.phase==='launchqueue')&&isResearchBerth(port)&&
    (step()?.convoyStop||p.port===port.name||flight.sequence?.port===port)){
  s.phase='docked';s.age=0;return true;
 }
 if((s.phase==='docked'||s.phase==='launchqueue')&&reachTrafficClosed()&&reachLocalTraffic(e)&&port===watchPort())return true;
 if(s.phase==='queue'){
  const decay=Math.exp(-dt*5),travel=V.mul(e.vel||[0,0,0],(1-decay)/5);e.pos=V.add(e.pos,travel);e.vel=V.mul(e.vel||[0,0,0],decay);
   if(portCorridorBusy(port,e))return true;
  Object.assign(s,{phase:'approach',age:0,start:e.pos.slice(),velocity:e.vel.slice(),yaw:e.yaw||0,pitch:e.pitch||0,roll:e.roll||0});return setNpcBerthRoute(e,port,s);
 }
 // At 60 Hz the last step on a three-second rail ends a few femtoseconds
 // short. Release on that frame instead of repeating the exit pose.
 const next=s.age+dt;
 s.age=next>=s.duration-1e-9?s.duration:next;
 if(s.phase==='docked'&&(s.holdDocked||e.lanternGuide||e.raidPilot))return true;
 if(s.phase==='docked'||s.phase==='launchqueue'){
  if(s.phase==='docked'){if(s.age<s.duration)return true;s.phase='launchqueue';s.ticket=++portQueueTicket;}
  if(portCorridorBusy(port,e))return true;
  e.cargo=null;e.cargoAge={};e.cargoReleased=false;e.routeLeg=(e.routeLeg||0)+1;
  if(e.deliveryPort)loadAsterReturn(e,port);
  else if(e.riftLine)loadRiftFreight(e);
  else if(e.newgateDuty)e.cargo={};
  else if(worksCarrier(e))loadWorksCarrier(e);
  else if(e.cedarHaul)launchCedarFreight(e);
  else if(e.aldrinOrder)launchAldrinTrader(e);
  else if(e.hudsonOrder)hudsonFreightLaunch(e);
  else if(e.thetaJob)thetaTradeLaunch(e);
  else if(e.driftRun)loadDriftWorker(e);
  else if(e.gikkaTrade)gikkaPortFreight(e);
  else if(e.asterCobalt){loadAsterHoleFreight(e);e.asterDestination='Colorado'}
  else if(e.walkerPacket){
   delete e.packetSeal;
   e.cargo=walkerPacketManifest(e.packetSlot,true,packetRoute(e));
  }
  else if(e.shelfRole==='trader')e.cargo=shelfFreight(e.shelfSlot,U.ships[e.hullIndex].cargo,true);
  else npcCargo(e);
  if(port.lanternMine&&s.berthRoute)s.hoistTurn=true;
  const berth=s.berthRoute?.frame,start=berth?berth.inside:V.add(port.pos,V.mul(s.axis,port.r*.25));Object.assign(s,{phase:'launch',age:0,duration:s.hoistTurn?4.4:3,start,end:berth?berth.exit:V.add(port.pos,V.mul(s.axis,port.r+145)),velocity:[0,0,0],yaw:Math.atan2(s.axis[0],s.axis[2]),pitch:Math.asin(s.axis[1]),roll:berth?deckRoll(berth.basis):0});if(hasShutters(port)||berth?.newgateSlot==='A'){s.launchDelay=(port.newgatePrison?10/3:port.planetRing?planetRingTravel:isFragmentDock(port)?fragmentShutterTime(port):shutterTravelTime)*(1-shutterOpening(port,berth?.slot));s.duration+=s.launchDelay;reserveShutters(port,s.duration,berth?.slot);}
  if(npcUsesExternalMoor(port,e)){s.duration=7.15+freightLatchTime;s.yaw+=Math.PI;s.pitch=-s.pitch;s.roll=-s.roll}
  e.pos=start;e.yaw=s.yaw;e.pitch=s.pitch;e.roll=s.roll;e.docked=false;return true;
 }
 if(s.phase==='launch'&&npcUsesExternalMoor(port,e)){
  const b=s.berthRoute.frame,q=clamp((s.age-freightLatchTime)/(s.duration-freightLatchTime),0,1),turn=smoothStep(clamp((q-.36)/.5,0,1));
  e.pos=V.mix(s.start,s.end,smoothStep(q));e.vel=V.mul(V.sub(s.end,s.start),6*q*(1-q)/(s.duration-freightLatchTime));
  e.yaw=Math.atan2(-b.axis[0],-b.axis[2])+Math.PI*turn;e.pitch=Math.asin(b.axis[1])*(2*turn-1);e.roll=(2*turn-1)*deckRoll(b.basis);
 }else if(s.berthRoute&&s.phase==='approach'){
  const pose=dockingRoutePose(s.berthRoute,s.age),att=dockingAttitude(s.berthRoute,s.age,s.yaw,s.pitch,s.roll);
  Object.assign(e,pose,{yaw:att.yaw,pitch:att.pitch,roll:att.roll});
 }else{
 const pose=npcPortPose(s,s.age),heading=pose.heading||V.mul(s.axis,s.phase==='approach'?-1:1),blend=smoothStep(Math.min(1,s.age/1.5));
 e.pos=pose.pos;e.vel=pose.vel;e.yaw=s.yaw+normAngle(Math.atan2(heading[0],heading[2])-s.yaw)*blend;e.pitch=s.pitch+(Math.asin(clamp(heading[1],-1,1))-s.pitch)*blend;e.roll=s.phase==='launch'?s.roll:s.roll*(1-blend);
 }
 if(e.packetHome&&s.phase==='approach'&&s.age>=s.duration)confirmCourierBerth(e,port);
 if(s.age>=s.duration){if(s.phase==='approach'){s.phase='docked';s.age=0;s.duration=e.thetaJob||e.hudsonOrder?.gate==='Bering'||e.hudsonOrder?.stops||e.cedarHaul?20+Math.floor(Math.random()*11):e.gikkaTrade?.dwell??6;e.docked=!npcUsesExternalMoor(port,e);e.vel=[0,0,0];if(focusId===e.id)focusId=null;if(flight.auto===e.id)manualFlight();}else{e.npcPort=null;e.routeWait=0;e.routePrevious=port.id;e.routeDestination=null;e.routeLaneUsed=[];}}
 if(e.driftRun&&s.phase==='docked')receiveDriftWorker(e,port);
 if(worksCarrier(e)&&s.phase==='docked')receiveWorksCarrier(e,port);
 if(e.deliveryPort&&s.phase==='docked'){
  s.duration=24;
  unloadAsterDelivery(e,port.name);
 }
 return true;
}
