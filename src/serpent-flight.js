'use strict';

const serpentGateLine='Shinagawa Station → gate:Honshu';
const serpentWatchPositions=[[79980,0,-1585],[79980,0,-1565],[79980,0,-1545]];
function serpentOrders(s){
 const r=s.serpentFlight;
 if(!r.marked)return ['Stay alongside Onda.','Listen for the Heartwater gate line.'];
 if(!r.pilotOut)return [transit?.lane?'Ride the gate line with Onda.':'Enter the Heartwater gate line.','The night watch is waiting beyond the final relay.'];
 if(!r.ondaOut)return ['Hold for Onda at the last relay.','His transponder must clear the lane.'];
 if(!r.met)return ['Fly toward the Serpents’ rendezvous.','Kaoru will challenge Onda on the yard frequency.'];
 if(!r.holeMarked)return ['Join the three Serpent pilots.','Listen for Onda’s bearing.'];
 return [r.cleared?'Take the Heartwater freight hole.':'Bring the wing to the freight hole.',r.cleared?'Kaoru has the tail.':'Onda will call from inside eight hundred metres.'];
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
}
function serpentLaneExit(s){
 s.serpentFlight.pilotOut=true;s.section++;selectExpedition();save();return true;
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
  r.diverted=true;s.phase='assembly';selectExpedition();save();
 }
 if(r.diverted&&!r.met&&onda&&dist(onda.pos,hole.pos)<9000){
  r.met=true;queueFlightOrders(r,'serpentWatch','serpentAnswer','serpentRoster','serpentHole','serpentKade','serpentFormation');
  s.phase='join';selectExpedition();save();
 }
 if(r.met&&!r.holeMarked&&r.heard.includes('serpentHole')){r.holeMarked=true;selectExpedition();save()}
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
