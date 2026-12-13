'use strict';

const silverApproachCalls=['archWhere','archPatrolChannel','archAnswerBack','archReason','archIsarNews','archPower','archFollow'];
function archDepartureObjective(s){
 return s.archDeparture.marked?archPortal():expeditionShip('onda');
}
// The pencil mark on the compass is the fixed course from Onda's sheet.
// The contact bracket still tracks the actual aperture from the ship.
function copiedChannelCourse(){
 const m=p?.mission;
 if(!m?.ondaCopied||!m.expeditionState?.archDeparture||!chartedBrassSpire())return null;
 const fixes=p.notebook?.[ondaBookKey]?.ondaChart;
 if(!Array.isArray(fixes)||fixes.length!==2||!fixes.every(waypointPositionValid))return null;
 const [a,b]=fixes;
 if(a[0]===b[0]&&a[2]===b[2])return null;
 return Math.atan2(b[0]-a[0],b[2]-a[2]);
}
function archDepartureOrders(s){
 const r=s.archDeparture,hole=archPortal();
 if(s.phase==='open')return ['Take the passage to Silent Arch with Onda.',r.waiting?'Holding the aperture for Onda.':'Silver Spire flight is on the far side.'];
 if(r.marked)return ['Fly to the Silent Arch passage with Onda.',(dist(flight.pos,hole.pos)/1000).toFixed(1)+' km · eastern rock channel'];
 return ['Launch and establish contact with Onda.','Brass Spire · old yard frequency'];
}
function archDepartureReady(){
 const s=p.mission?.expeditionState,onda=expeditionShip('onda'),hole=archPortal();
 return !!s?.archDeparture&&s.phase==='open'&&!!onda&&!onda.dead&&!!hole&&dist(onda.pos,hole.pos)<=900;
}
function holdArchDeparture(e){
 const s=expeditionState(),r=s.archDeparture;
 if(e!==archPortal()||!inInteractionRange(e,flight.pos)||archDepartureReady())return false;
 flight.auto=null;flight.throttle=0;flight.cruise=false;flight.charge=0;
 if(!r.waiting){r.waiting=true;notify('Holding at the eastern aperture for Onda’s clearance');save()}
 return true;
}
function updateArchDeparture(s){
 const r=s.archDeparture,hole=archPortal(),gap=dist(flight.pos,hole.pos);
 if(!s.archLaunchCheckpoint&&mode==='flight'){
  save();s.archLaunchCheckpoint=JSON.parse(JSON.stringify(p));save();
 }
 queueFlightOrders(r,'archPassage');
 if(!r.called&&gap<14000){
  r.called=true;queueFlightOrders(r,...silverApproachCalls);save();
 }
 playFlightOrders(r,archTalk,archDepartureClipSeconds);
 if(!r.marked&&r.heard.includes('archPassage')){r.marked=true;selectExpedition();save()}
 if(!r.near&&r.heard.includes('archPower')&&gap<3000){
  r.near=true;queueFlightOrders(r,'archQuietApproach');save();
 }
 if(r.near&&!r.aperture&&gap<1000){
  r.aperture=true;queueFlightOrders(r,'hole');save();
 }
 if(r.aperture&&s.phase!=='open'&&r.heard.includes('hole'))archPhase('open');
 if(r.waiting&&archDepartureReady()){delete r.waiting;interact(hole,true)}
}
const archDepartureClipSeconds={
 archPassage:9.28,archWhere:7.2,archPatrolChannel:7.76,archAnswerBack:5.2,archReason:8.16,
 archIsarNews:5.84,archPower:8.8,archFollow:5.28,archQuietApproach:8.96,hole:4.64
};
