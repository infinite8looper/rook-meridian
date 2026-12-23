'use strict';

const cedarEscortRoster=[
 ['hasumi','Lord Hasumi',12,820],['cedarWing1','Nao Sakai',11,310],['cedarWing2','Hana Mori',12,330],['cedarWing3','Ken Ueda',11,310],
 ['kade','Nami Kade',6,720],['kadeWing1','Mei Hoshino',11,310],['kadeWing2','Itsuki Ono',12,330]
];
const cedarContactCalls=['cedarSignal','cedarBearing','cedarIdentify','cedarGunners','cedarMyLight','cedarOnWay','cedarRoom'];
const cedarMemorialCalls=['where','cedarAgain','cedarHeld','cedarTellMe','road','hosts'];
const cedarHomeCalls=['before','cedarTwoMonths','expedition','isar'];
const cedarLandingCalls=['clearance','cedarReadback','cedarRequest','received'];
const cedarRoofFlight=[-38114,3050,20413];
const cedarPatrolTracks=[
 [[2044,100,516],[-198,100,-1598],[-1879,100,533],[13,100,2446]],
 [[2044,0,516],[13,0,2446],[-1879,0,533],[-198,0,-1598]]
];
function buildCedarEscort(s){
 const r=s.cedarEscort,home=s.leg==='archReturn';
 for(const [index,[role,name,model,hull]] of cedarEscortRoster.entries()){
  const other=index>=4,slot=other?index-4:index;
  if(!home&&other&&!r.meeting||home&&!p.mission.cedarCrossing?.[role])continue;
  const origin=home?(other?[15500,0,100]:[15575,0,100]):other?r.meeting.kade:cedarRoofFlight;
  const stored=p.mission.cedarCrossing?.[role];
  const pos=V.add(origin,cedarScreenSlots[slot]);
  archActor(role,name,model,pos,hull,{cedarPilot:true,cedarSlot:slot,kadeWing:other,...stored});
 }
 if(!home&&r.meeting){
  for(let i=0;i<2;i++){
   const at=r.meeting.groups[i];
   for(let j=0;j<3;j++){
    const gunboat=j===0,role='directorate'+i+'-'+j;
    archActor(role,gunboat?'Directorate gunboat '+(i?'Schiefer':'Morgenrot'):'Directorate escort '+(2*i+j),gunboat?35:15,V.add(at,cedarScreenSlots[j]),gunboat?820:210,
     {foe:true,cedarHunter:true,faction:'Rheinland Military',passSlot:j,gunboat,capital:gunboat,blockadeFoe:gunboat,
      scale:gunboat?13:3,r:gunboat?28:8,gunIndex:gunboat?reliefGunIndex(true):7});
   }
  }
 }
}
function cedarMeetingSite(){
 const bearing=(angle,range)=>{
  const a=angle*Math.PI/180;
  return V.add(flight.pos,V.mul(V.add(V.mul(flight.direction[2],Math.cos(a)),V.mul(flight.direction[0],Math.sin(a))),range));
 };
 return {kade:bearing(90,8300),groups:[bearing(110,8400),bearing(70,8400)]};
}
function drawCedarLandingLights(e,r,basis,range,clock){
 const s=p.mission?.expeditionState;
 if(!e.kadeWing||!s?.cedarEscort||s.leg!=='archEscape'||!['contact','rendezvous','rescue'].includes(s.phase))return;
 // Kade leaves the whites on for Rook. Mei's loose contact drops out in
 // short, uneven intervals. Both lamps move with their actual fittings.
 const mei=e.expeditionRole==='kadeWing1';
 if(!mei&&e.expeditionRole!=='kade')return;
 const beat=clock%3.7;
 if(mei&&(beat<.28||beat>1.04&&beat<1.19||beat>1.33&&beat<1.74||beat>2.86&&beat<2.95))return;
 const size=clamp(range*.0038,e.scale*.74,29);
 for(const lamp of hullSignalSockets(shipMesh(e.model,skinFor(e))))
  r.glow(mountToWorld(lamp.pos,e.pos,basis,e.scale),'#fff2ca',size);
}
function cedarEscortObjective(s){
 if(s.leg==='archReturn')return yardPort();
 if(s.phase==='start')return expeditionShip('hasumi');
 // The western passage is no longer the objective once the call breaks
 // in. Show the bearing during the call, including on a mid-call reload.
 if(s.phase==='contact'||s.phase==='rendezvous')return expeditionShip('kade');
 if(s.phase==='rescue'){
  // Another casualty can refresh the objective mid-pass. Honour the
  // pilot's live lock before choosing a new contact by distance.
  const lock=target();
  return lock?.cedarHunter?lock:nearest(archActors('directorate'))||expeditionShip('kade');
 }
 return archPortal();
}
function cedarEscortOrders(s){
 const r=s.cedarEscort,port=yardPort(),hole=archPortal();
 if(s.leg==='archReturn'){
  if(r.waiting)return ['Landing queued. Hold for Sumi at Brass Spire.','Docking starts on clearance · Esc to cancel'];
  if(s.phase==='berth')return ['Dock at Brass Spire with the Folio.','Sumi has opened the receiving lock · N → F3'];
  if(r.tracks)return ['Listen to the receiving mast.','The two escort flights are circling above the port.'];
  return ['Return to Brass Spire with Hasumi.',(dist(flight.pos,contactFix(port))/1000).toFixed(1)+' km · receiving mast · N → F3'];
 }
 if(s.phase==='start')return ['Listen to Hasumi’s launch report.','The roof watch is forming on your ship.'];
 if(s.phase==='contact')return ['Hold for Kade’s signal.','Watch the marked ship. Wait for her steady landing light before closing.'];
 if(s.phase==='rendezvous')return ['Reach Kade’s flight.',(dist(flight.pos,expeditionShip('kade').pos)/1000).toFixed(1)+' km · approach within 2.5 km · N → F2'];
 if(s.phase==='rescue'){
  const ships=archActors('directorate'),count=ships.length;
  const marked=obj(),selected=target()===marked;
  const closing=flight.auto===marked?.id&&['track','goto'].includes(flight.autoMode);
  let hint='';
  if(count&&marked?.cedarHunter){
   if(!selected)hint='Select the marked ship · N';
   else if(dist(flight.pos,marked.pos)>gun().range)hint=closing?'Closing on target':'Close on target · F2';
   else hint=closing&&flight.autoMode==='track'&&prefs.assist&&!phoneDisplay()
    ?'In range · Hold J to fire with target lead':'In range · Aim at the lead marker and fire';
  }
  return ['Drive the Directorate ships off Kade’s wing.',count+(count===1?' ship':' ships')+' remaining'+(hint?' · '+hint:'')];
 }
 if(transit?.e===hole)return ['Crossing to Brass Spire.','Stay with Hasumi and Kade.'];
 if(r.waiting)return ['Jump queued. Hold at the western aperture.',cedarLateShips().map(e=>e.name).join(' · ')||'Waiting for Hasumi’s clearance.'];
 if(s.phase==='open')return ['Take the western passage to Brass Spire.','Hasumi has cleared the wing to cross · N → F3'];
 return [s.phase==='regroup'?'Rejoin Hasumi for the western passage.':'Fly to the western passage with the roof watch.',(dist(flight.pos,hole.pos)/1000).toFixed(1)+' km · western jump hole · N → F3'];
}
function updateCedarEscort(s){
 const r=s.cedarEscort,hasumi=expeditionShip('hasumi');
 if(s.leg==='archReturn'){
  // Radio ahead during the 15 km crossing. Keep any transmission
  // already under way in an older save and carry unfinished conversation
  // to the recording at Kade's table.
  queueFlightOrders(r,...cedarLandingCalls);
  if(p.mission.cedarAccountDue)queueFlightOrders(r,'ranks');
  queueFlightOrders(r,...cedarHomeCalls,'witness','doubt','answer');
  if(!r.tracks&&dist(flight.pos,yardPort().pos)<2500){
   r.tracks=[0,0];if(flight.autoMode==='formation'&&getE(flight.auto)===hasumi)manualFlight();
   queueFlightOrders(r,'back');selectExpedition();save();
  }
  if(r.tracks&&r.heard.includes('received')&&s.phase!=='berth'){
   archPhase('berth');
   if(r.waiting){delete r.waiting;maneuver('dock',yardPort())}
  }
  playFlightOrders(r,archTalk);return;
 }
 if(!s.cedarEscapeCheckpoint&&mode==='flight'){
  save();s.cedarEscapeCheckpoint=JSON.parse(JSON.stringify(p));save();
 }
 queueFlightOrders(r,'slipAway');
 if(s.phase==='start'&&r.heard.includes('slipAway'))archPhase('west');
 if(s.phase==='west'&&!r.meeting&&dist(flight.pos,archPortal().pos)<17000){
  // Following the western course at cruise would take the flight another
  // 14 km away while Kade gives her bearing. Leave manual pilots alone.
  const helm=getE(flight.auto);
  if(helm===archPortal()||helm&&helm===hasumi&&flight.autoMode==='formation'){
   manualFlight(false);flight.throttle=0;
   notify('Distress call · western course disengaged');
  }
  r.meeting=cedarMeetingSite();queueFlightOrders(r,...cedarContactCalls);archPhase('contact');
 }
 if(s.phase==='contact'&&r.heard.includes('cedarMyLight'))archPhase('rendezvous');
 const kade=expeditionShip('kade');
 if(s.phase==='rendezvous'&&kade&&dist(flight.pos,kade.pos)<2500)archPhase('rescue');
 if(s.phase==='rescue'&&target()?.cedarHunter)objectiveId=focusId;
 if(s.phase==='rescue'&&!archActors('directorate').length){
  for(const lead of [hasumi,kade])lead.health=Math.max(lead.health,lead.maxHealth*.75);
  queueFlightOrders(r,...cedarMemorialCalls);archPhase('regroup');
 }
 // Begin the call on final. The wing still has to assemble inside
 // 1 km before the passage can take the pilot. Defer the longer account
 // until the far side so a waiting ship never blocks the aperture for it.
 if(s.phase==='regroup'&&r.heard.includes('hosts')&&dist(hasumi.pos,archPortal().pos)<3200)queueFlightOrders(r,'cedarCrossNow');
 if(s.phase==='regroup'&&r.heard.includes('cedarCrossNow')){
  archPhase('open');
 }
 if(s.phase==='open'&&r.waiting&&!cedarLateShips().length){delete r.waiting;maneuver('dock',archPortal())}
 playFlightOrders(r,archTalk);
}
function moveCedarEscort(e,s,dt){
 const r=s.cedarEscort,kade=expeditionShip('kade'),hasumi=expeditionShip('hasumi'),home=s.leg==='archReturn';
 if(e.cedarHunter){
  if(!kade)return false;
  const at=kade.pos,gap=dist(e.pos,at);
  if(gap>1200&&(e.capital||gap>1750||!archVictim(e))){
   steerPatrol(e,at,e.capital?155:300,dt);
   if(!e.capital)return true;
  }else if(e.capital){
   // The battery holds position here. Its approach velocity would put
   // the lead marker a ship length past the stopped hull at close range.
   e.vel=[0,0,0];
  }
  if(!e.capital)return false;
  const victim=dist(e.pos,flight.pos)<dist(e.pos,at)?flight:kade;
  updateDefenseBattery(e,victim,dt);return true;
 }
 if(!e.cedarPilot)return false;
 if(home&&r.tracks&&!e.cedarSlot){
  const wing=e.kadeWing?1:0,track=cedarPatrolTracks[wing],i=r.tracks[wing],fix=track[i];
  if(dist(e.pos,fix)<(i===track.length-1?350:200))r.tracks[wing]=(i+1)%track.length;
  steerPatrol(e,track[r.tracks[wing]],40,dt);return true;
 }
 const fight=!home&&r.meeting&&!['regroup','open'].includes(s.phase);
 if(fight&&s.phase==='rescue'&&kade&&dist(e.pos,kade.pos)>1750){steerPatrol(e,kade.pos,365,dt);return true}
 if(fight&&archVictim(e))return false;
 const leader=e.kadeWing?kade:hasumi;
 if(e.cedarSlot){if(leader)followWingSlot(e,dt,cedarScreenSlots[e.cedarSlot],leader);return true}
 if(fight&&e===kade){steerPatrol(e,r.meeting.kade,150,dt);return true}
 if(e===kade){followWingSlot(e,dt,[160,30,-150],hasumi);return true}
 if(fight&&s.phase==='rescue'){steerPatrol(e,V.add(r.meeting.kade,[-300,90,-500]),355,dt);return true}
 // These wings form on the player. A pilot can also explicitly yield the lead to Hasumi.
 if(flight.autoMode!=='formation'||getE(flight.auto)!==hasumi){
  followWingSlot(e,dt,[-78,30,-92]);return true;
 }
 const destination=home?yardPort():archPortal(),fix=home?V.add(destination.pos,[150,100,220]):V.add(destination.pos,[45,25,110]);
 const trailing=dist(flight.pos,e.pos);
 steerPatrol(e,fix,trailing>1800?75:trailing>700?240:490,dt);return true;
}
function rememberCedarCrossing(){
 // Older flights may have heard the appointment-book account already.
 p.mission.cedarAccountDue=!p.mission.expeditionState.cedarEscort.heard.includes('ranks');
 p.mission.cedarCrossing=Object.fromEntries(expeditionShips().filter(e=>e.cedarPilot).map(e=>[e.expeditionRole,{health:e.health,shield:e.shield}]));
}

function holdCedarEscort(s,e){
 const home=s.leg==='archReturn',goal=home?yardPort():archPortal();
 if(e!==goal)return null;
 if(home?s.phase==='berth':s.phase==='open'&&!cedarLateShips().length)return false;
 if(!inInteractionRange(goal,flight.pos))return false;
 flight.auto=null;flight.throttle=0;flight.cruise=false;flight.charge=0;
 if(!s.cedarEscort.waiting){s.cedarEscort.waiting=true;notify(home?'Holding for Sumi’s landing clearance.':'Holding for Hasumi’s western passage clearance.');save()}
 return true;
}
function cedarLateShips(){
 const hole=archPortal();
 return expeditionShips().filter(e=>e.cedarPilot&&dist(e.pos,hole.pos)>1000);
}
