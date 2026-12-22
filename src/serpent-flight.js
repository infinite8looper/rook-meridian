'use strict';

const serpentGateLine='Shinagawa Station → gate:Honshu';
const serpentWatchPositions=[[79980,0,-1585],[79980,0,-1565],[79980,0,-1545]];
function serpentGuide(s){
 const r=s.serpentFlight;
 const order=(title,hint)=>({orders:[title,hint]});
 function course(e,title,hint,key,label){
  const guide=order(title,hint);
  if(!e||e.dead||mode!=='flight'||transit||warp||flight.sequence||flight.dockingWait||obj()!==e)return guide;
  const select=target()!==e;
  guide.control={label:select?'Select '+DisplayNames.text(e.name):label,action:'serpenthelm:'+(select?'KeyN':key)+'/'+s.phase+'/'+e.id};
  return guide;
 }
 if(transit?.hole)return order('Crossing to Heartwater.','Listen for Sumi on the night office frequency.');
 if(!r.marked)return order('Stay alongside Onda.','Wait for him to mark the Heartwater gate line.');
 if(!r.pilotOut){
  if(transit?.lane)return order('Ride the gate line with Onda.','Stay coupled to the last relay. Leave the gate to other traffic.');
  const lane=yardLane();
  if(lane&&laneOffline(lane))return order('Relay offline.','Wait for the Heartwater lane to reopen.');
  if(lane&&flight.auto===lane.id&&flight.autoMode==='dock')return order('Approaching the Heartwater gate line.','Onda and Kade will follow you into the lane.');
  return course(lane,'Enter the Heartwater gate line.','Objective (N) → Dock (F3) at the first relay.','F3','Join gate line');
 }
 if(!r.diverted)return order('Hold for Onda at the last relay.',r.ondaOut?'Wait for his new bearing. Stay clear of the gate.':'His transponder must clear the lane.');
 if(!r.met){
  const mark=serpentObjective(s);
  if(flight.auto===mark.id&&flight.autoMode==='goto')return order('Closing on the Serpents’ rendezvous.','Listen for Kaoru on the yard frequency.');
  return course(mark,'Fly to the Serpents’ rendezvous.','Bypass the gate. Objective (N) → Go To (F2) for the assembly point.','F2','Fly to rendezvous');
 }
 if(!r.holeMarked)return order('The three Serpents have joined you.','Wait for Onda to mark the old freight hole.');
 if(r.waiting)return order('Jump queued.','Hold for the wing at the freight hole. You’ll cross together.');
 const hole=yardPortal();
 if(hole&&flight.auto===hole.id&&flight.autoMode==='dock')return order('Approaching the freight hole.','Kaoru will keep watch until the last ship is through.');
 return course(hole,'Take the Heartwater freight hole.','Objective (N) → Dock (F3) to queue the crossing.','F3','Queue crossing');
}
function yardHelmControl(){
 const s=p.mission?.expeditionState;
 if(!s||!step()?.yard||p.port||p.mission.system!==p.system||mode!=='flight'||transit||warp||flight.sequence||flight.dockingWait)return;
 if(s.serpentFlight)return serpentGuide(s).control;
 const ready=yardRescueTargets(s);
 if(ready.length)return {label:ready.length===1?'Rescue '+ready[0].yardPatient:'Rescue both workers',
  action:'serpenthelm:rescue/'+s.leg+'/'+ready.map(pod=>pod.id).join('/')};
 const e=obj();
 if(!e||e.dead)return;
 const auto=flight.auto===e.id&&flight.autoMode;
 const command=(key,label)=>{
  const select=target()!==e;
  return {label:select?'Select '+DisplayNames.text(e.name):label,
   action:'serpenthelm:'+(select?'KeyN':key)+'/'+s.phase+'/'+e.id+'/'+(e.yardWatch?watchAddress(s)+(s.heartwaterFlight.firstFlash==null?'':'2'):'')};
 };
 if(s.heartwaterFlight){
  if(s.phase==='watch'&&e.yardWatch){
   const action=watchNext(s)[0];
   if(!action)return;
   if(dist(flight.pos,e.pos)<=650)return command('KeyO',action);
   if(auto!=='goto')return command('F2','Close to 650 m');
  }
  if(s.heartwaterFlight.marked&&!s.heartwaterFlight.weapons&&e===yardShip('heron')&&auto!=='goto'&&!yardNear(e,850))
   return command('F2','Approach Glass Heron');
 }
 if(s.heronEscort&&s.phase==='intercept'&&flight.autoMode==='formation'&&flight.auto!=null)
  return {label:'Break formation',action:'serpenthelm:release/'+s.phase+'/'+flight.auto};
 if((s.heronEscort||s.spireArrival?.inbound)&&e===yardShip('heron')&&auto!=='formation'&&s.phase!=='intercept')
  return command('F4','Join Glass Heron');
 if(s.heronEscort&&s.phase==='open'&&!s.heronEscort.waiting&&e===yardPortal()&&auto!=='dock')return command('F3','Cross to Brass Spire');
 if(s.spireArrival?.permit&&e===yardPort()&&auto!=='dock')return command('F3','Dock at Brass Spire');
}
function serpentHelm(key){
 if(yardHelmControl()?.action!=='serpenthelm:'+key)return;
 const cmd=key.split('/')[0];
 if(cmd==='rescue'){
  for(const pod of yardRescueTargets(expeditionState()))interact(pod);
  save();
 }else if(cmd==='release')manualFlight();
 else keyFlight(cmd,{});
}
function serpentObjective(s){
 const r=s.serpentFlight;
 if(r.holeMarked)return yardPortal();
 if(r.met)return yardShip('serpent0')||yardShip('onda');
 if(r.diverted)return expeditionMark('Serpent assembly point',yardAssemblyPoint());
 return yardLane()||yardShip('onda');
}
function serpentLaneRide(s,e){
 const r=s.serpentFlight;r.coupled=true;
 for(const role of ['onda','kade']){
  const ship=yardShip(role);if(ship&&!ship.npcLane)ship.pendingLane=escortLaneMarker(e);
 }
 if(transit?.lane&&transit.e===e){markFlightRelayExit();save()}
}
function serpentLaneExit(s){
 s.serpentFlight.pilotOut=true;s.section++;selectExpedition(target()!==obj());save();return true;
}
function moveSerpentPilot(e,s,dt){
 const r=s.serpentFlight;
 if(e.expeditionRole.startsWith('serpent')&&!r.met){e.vel=[0,0,0];return true}
 if(e.expeditionRole.startsWith('serpent')&&r.met){
  const slot=Number(e.expeditionRole.at(-1));
  followWingSlot(e,dt,[(slot-1)*85,25,-115-slot*52],yardShip('onda')||flight);return true;
 }
 return false;
}
function updateSerpentFlight(s){
 const r=s.serpentFlight,onda=yardShip('onda'),hole=yardPortal(),end=gridRing([serpentGateLine,7]);
 if(!s.serpentCheckpoint&&mode==='flight'){save();s.serpentCheckpoint=JSON.parse(JSON.stringify(p));save()}
 queueFlightOrders(r,'launch','route','clerk','clerkAnswer','clerkBook');
 if(!r.marked&&r.heard.includes('launch')){r.marked=true;selectExpedition();save()}
 if(r.coupled&&!r.ondaOut&&!onda?.npcLane&&!onda?.pendingLane&&onda&&dist(onda.pos,end.pos)<1600){
  r.ondaOut=true;queueFlightOrders(r,'detour','sideRoad','sideReply');save();
 }
 if(r.ondaOut&&r.pilotOut&&!r.diverted&&r.heard.includes('detour')){
  r.diverted=true;s.phase='assembly';selectExpedition(target()!==obj());save();
 }
 if(r.diverted&&!r.met&&onda&&dist(onda.pos,hole.pos)<9000){
  r.met=true;queueFlightOrders(r,'serpentWatch','serpentAnswer','serpentRoster','serpentHole','serpentKade','serpentFormation');
  s.phase='join';selectExpedition(target()!==obj());save();
 }
 if(r.met&&!r.holeMarked&&r.heard.includes('serpentHole')){
  r.holeMarked=true;selectExpedition(target()!==obj());
  // Retire the old wait point once Onda gives the next bearing. Leave a
  // pilot who explicitly selected it or is still flying there in control.
  const mark=world.find(e=>e.expeditionMark==='Serpent assembly point');
  if(mark&&mark!==target()&&mark.id!==flight.auto)mark.dead=true;
  save();
 }
 if(r.holeMarked&&!r.atHole&&onda&&dist(onda.pos,hole.pos)<800){r.atHole=true;queueFlightOrders(r,'serpentClear');save()}
 playFlightOrders(r,yardTalk,serpentClipSeconds);
 if(r.atHole&&!r.cleared&&r.heard.includes('serpentClear')){
  r.cleared=true;s.phase='open';selectExpedition();save();
 }
 if(r.waiting&&serpentWingAtHole()){delete r.waiting;interact(hole,true)}
}
function serpentWingAtHole(){
 const s=p.mission?.expeditionState,r=s?.serpentFlight;
 return !!r?.cleared&&['onda','kade','serpent1'].every(role=>{
  const e=yardShip(role);return e&&!e.dead&&dist(e.pos,yardPortal().pos)<1600;
 });
}
function holdSerpentHole(s,e){
 if(!inInteractionRange(e,flight.pos)||serpentWingAtHole())return false;
 flight.auto=null;flight.throttle=0;flight.cruise=false;
 if(!s.serpentFlight.waiting){s.serpentFlight.waiting=true;notify('Holding at the freight hole for the Serpent wing');save()}
 return true;
}
const serpentClipSeconds={
 launch:7.52,route:8.08,clerk:6.16,clerkAnswer:4.56,clerkBook:5.76,
 detour:8.32,sideRoad:3.52,sideReply:7.60,serpentWatch:6.96,serpentAnswer:4.48,
 serpentRoster:8.32,serpentHole:5.92,serpentKade:7.20,serpentFormation:3.84,serpentClear:5.20
};
