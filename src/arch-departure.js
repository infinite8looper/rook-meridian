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
 if(transit?.e===hole)return ['Crossing to Silent Arch.','Meet the Silver Spire flight on the far side.'];
 if(r.waiting)return ['Jump queued. Hold for Onda at the eastern aperture.','Crossing starts on clearance · Esc to cancel'];
 if(!r.marked)return ['Listen to Onda on the old yard frequency.','Wait for the eastern bearing.'];
 const range=(dist(flight.pos,hole.pos)/1000).toFixed(1)+' km · eastern rock channel';
 return [flight.auto===hole.id&&flight.autoMode==='dock'?'Approaching the passage to Silent Arch.':'Take the passage to Silent Arch. Objective (N) → Dock (F3).',range];
}
// A tap from the western approach must expire when Kade diverts the flight.
function archHelmControl(){
 const s=p.mission?.expeditionState;
 if(!s||!step()?.arch||p.port||p.mission.system!==p.system||mode!=='flight'||transit||warp||flight.sequence||flight.dockingWait)return;
 const r=s.archDeparture||s.cedarEscort||s.silverFlight;
 if(!r||r.waiting)return;
 const e=obj();
 if(!e||e.dead)return;
 function command(key,label){
  // F2 toggles tracking on moving contacts. Repeating it releases the ship.
  const active=key==='F3'?'dock':key==='F4'?'formation':key==='F2'&&canTrackContact(e)?'track':'goto';
  if(flight.auto===e.id&&flight.autoMode===active)return;
  if(target()!==e){key='KeyN';label='Select '+DisplayNames.text(e.name)}
  return {label,action:'archhelm:'+key+'/'+s.leg+'/'+s.phase+'/'+e.id};
 }
 if(s.archDeparture&&r.marked&&e===archPortal())return command('F3','Cross to Silent Arch');
 if(s.silverFlight){
  if(s.phase==='refuge'&&!r.inside&&e===laneRoutePort('Ryuku Base'))return command('F2','Approach ore lift');
  if(s.phase==='approach'&&e===archPort())return command('F2','Fly to Cedar Spire');
  if(e===expeditionShip('onda')&&(s.phase==='ridge'||s.phase==='patrol'&&r.battle?.warning))return command('F4','Join Onda');
  if(s.phase==='siege'&&s.boreLeg==null&&e.cedarGenerator){
   if(galleryFeedHidden(archPort(),e)){
    if(galleryFeedTarget(archPort())!==e)return {label:'Select exposed generator',action:'archhelm:KeyN/'+s.leg+'/'+s.phase+'/'+e.id};
    return command('F2','Climb above the rim');
   }
   if(target()!==e)return command('KeyN','Select generator');
   if(dist(flight.pos,e.pos)>gun().range)return command('F2','Approach generator');
  }
  if(s.phase==='berth'&&e===archPort())return command('F3','Dock at gallery');
 }
 if(!s.cedarEscort)return;
 if(s.leg==='archReturn'&&e===yardPort())return command('F3',s.phase==='berth'?'Dock at Brass Spire':'Request landing');
 if(s.phase==='rendezvous'&&e===expeditionShip('kade'))return command('F2','Approach Kade');
 if(s.phase==='rescue'&&e.cedarHunter){
  if(target()!==e)return command('KeyN','Select pursuer');
  if(dist(flight.pos,e.pos)>gun().range)return command('F2','Close on pursuer');
 }
 if(['west','regroup','open'].includes(s.phase)&&e===archPortal())return command('F3','Take western passage');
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
