'use strict';

const veilLaunch=[-1092,488,348],veilClimb=[-1000,3000,1650],veilSounding=[7962,-100,2831];
const veilLaunchBasis=cameraBasis([.0506,.943,.1671,-.2832]);
const veilTightSlots=[[0,0,50],[0,0,-300],[100,0,-100],[-100,0,-100],[200,0,0],[-200,0,0],[0,0,350]];
// Preserve the flank of each pair as the scout peels away. Keep the
// inner pair high enough to clear the pilot's station at [-36,0,-54].
const veilAttackSlots=[[45,36,-14],[-45,36,-14],[90,0,-26],[-90,0,-26],[-135,0,-40]];
const veilStrikeNames=['Yae Kondo','Toru Abe','Chiyo Nakata','Makoto Ishii','Rei Ogawa'];

function buildVeilWing(s){
 const depart=s.leg==='kesselDepart',r=s.veilDeparture,crossing=p.mission.veilCrossing;
 const origin=depart?veilLaunch:V.add(kesselAnchor(),[-65,40,160]);
 for(let i=0;i<7;i++){
  const scout=i===1,role=i===0?'hasumi':'serpent'+(i-1);
  if(depart&&scout&&r.scoutAcross||s.veilFleet?.homeward[role])continue;
  const name=i===0?'Lord Hasumi':scout?(p.reliefLeadLost?'Kaoru Imai · relief lead':'Aki Noda · Silver lead'):veilStrikeNames[i-2];
  const model=i===0?12:scout&&!p.reliefLeadLost?44:i%2?11:12;
  const hull=i===0?860:scout?510:430;
  const pos=mountToWorld(veilTightSlots[i],origin,veilLaunchBasis,1);
  kesselActor(role,name,model,pos,hull,{veilSlot:i,passSlot:i,faction:'Blood Dragons',gunIndex:8,
   vesselClass:scout?'Forward scout':i===0?'Flight leader':'Strike fighter',hullIndex:U.ships.findIndex(h=>h.model===model),...(!depart?crossing?.[role]:{})});
 }
}

function veilDepartureOrders(s){
 const r=s.veilDeparture;
 if(transit?.e===kesselPortal())return ['Crossing to Veil-13.','Stay with Hasumi’s wing.'];
 if(r.waiting)return ['Crossing queued. Hold for Hasumi.','The scout goes first · Esc to cancel'];
 if(s.phase==='open')return ['Cross to Veil-13.','Scout clear · N → F3 · cross before the passage closes'];
 if(r.breakaway!=null)return ['Stand by at the unregistered passage.',r.scoutAcross?'Hasumi is reading back the clearance.':'Watch the scout enter below the ring.'];
 if(flight.autoMode==='formation'&&getE(flight.auto)?.veilSlot!=null){
  if(!r.formed)return ['Rendezvous with Hasumi.','Formation engaged · stay with the wing through the climb.'];
  return ['Follow Hasumi to the Veil-13 passage.','Stay in formation until the scout clears the crossing.'];
 }
 if(r.formed){
  return ['Lead the wing to the Veil-13 passage.','N → F3 · the scout will cross first'];
 }
 return ['Rendezvous with Hasumi.','Select Hasumi and join formation · N → F4'];
}

function updateVeilDeparture(s,dt){
 const r=s.veilDeparture,lead=expeditionShip('hasumi'),hole=kesselPortal();
 if(mode!=='flight'||!lead||!hole)return;
 if(!s.veilCheckpoint){
  setCampaignStandings(['Rheinland Military','Rheinland Police','Kruger Minerals','Daumann Heavy Construction','Republican Shipping'].map(f=>[f,0]),'Brass Spire border dispatch');
  save();s.veilCheckpoint=JSON.parse(JSON.stringify(p));save();
 }
 if(s.age>=5)queueFlightOrders(r,'change','path',p.reliefLeadLost?'veilRelief':'veilWing');
 if(!r.formed&&r.heard.includes('change')){r.formed=true;selectExpedition();save()}
 if(r.formed&&r.breakaway==null&&dist(lead.pos,hole.pos)<2000){
  r.breakaway=0;queueFlightOrders(r,p.reliefLeadLost?'veilReliefSounding':'veilSounding','veilHold');selectExpedition();save();
 }
 if(r.breakaway!=null&&!transit){
  r.breakaway+=dt;
  if(r.scoutAcross)queueFlightOrders(r,'veilClear');
  if(r.breakaway>=60)queueFlightOrders(r,'veilReminder');
  if(r.breakaway>=125)queueFlightOrders(r,'veilMissed');
  if(r.heard.includes('veilMissed')){
   r.failed=true;flight.auto=null;flight.throttle=0;save();mode='dead';deathPage();return;
  }
 }
 playFlightOrders(r,kesselFlightTalk);
 if(s.phase!=='open'&&r.heard.includes('veilClear')){
  s.phase='open';selectExpedition();save();
  if(r.waiting){delete r.waiting;maneuver('dock',hole)}
 }
}

function moveVeilDeparture(e,s,dt){
 const i=e.veilSlot,r=s.veilDeparture,hole=kesselPortal(),lead=expeditionShip('hasumi');
 if(i===1&&r.breakaway!=null){
  const at=r.scoutAligned?hole.pos:veilSounding;
  if(r.scoutAligned)holdHoleTerminal(hole,e.pos);
  steerPatrol(e,at,r.scoutAligned?120:370,dt);
  if(!r.scoutAligned&&dist(e.pos,at)<100)r.scoutAligned=true;
  else if(r.scoutAligned&&dist(e.pos,hole.pos)<32){
   r.scoutAcross={health:e.health,shield:e.shield};e.dead=true;delete s.ships[e.expeditionRole];
   effect3D('jump',hole.pos,45);soundAt('jump',hole.pos);save();
  }
  return true;
 }
 if(!i){
  const guiding=flight.autoMode==='formation'&&getE(flight.auto)?.veilSlot!=null;
  e.veilCharge=false;
  // A pilot who leaves formation to take the crossing is turning across
  // the front of the wing. Keep the established hold instead of chasing
  // a new slot behind that rotating ship through its cockpit.
  if(r.breakaway!=null&&dist(e.pos,V.add(hole.pos,[-85,25,120]))<1){
   e.vel=[0,0,0];return true;
  }
  if(s.age>=3&&(!r.formed||guiding)){
   const at=r.climbed?V.add(hole.pos,[-85,25,120]):veilClimb;
   if(!r.climbed&&dist(e.pos,veilClimb)<500)r.climbed=true;
   // After the turn out of the climb, let the pilot finish charging.
   // Switching repeatedly between 110 and 460 at a fixed distance used
   // to strand the last ship over a kilometre behind the wing.
   const remaining=dist(e.pos,at);
   e.veilCharge=r.climbed&&guiding&&flight.auto===e.id&&remaining>150;
   let pace=460;
   if(e.veilCharge)pace=flight.cruise?Math.min(460,V.len(e.vel)+110*dt):110;
   const speed=pace-(pace-110)*smoothStep(clamp((dist(e.pos,flight.pos)-650)/900,0,1));
   steerPatrol(e,at,r.climbed?Math.min(speed,Math.max(35,remaining)):130,dt);
  }else if(r.formed)followWingSlot(e,dt,r.breakaway==null?[100,0,-300]:[0,0,-100]);
  return true;
 }
 if(r.breakaway!=null){if(lead&&i>=2)followWingSlot(e,dt,veilAttackSlots[i-2],lead);return true}
 if(!r.formed||flight.autoMode==='formation'&&getE(flight.auto)?.veilSlot!=null){
  if(lead)followWingSlot(e,dt,V.sub(veilTightSlots[i],veilTightSlots[0]),lead);
 }else{
  // After Hasumi’s first call the original slots are assigned to two strikers,
  // Hasumi, the scout, and the remaining three strikers, around the pilot.
  const position=i===1?3:i<=3?i-2:i;
  followWingSlot(e,dt,V.sub(veilTightSlots[position],[0,0,200]));
 }
 return true;
}

function holdVeilDeparture(s,e){
 if(e!==kesselPortal())return null;
 if(s.phase==='open'||!inInteractionRange(e,flight.pos))return false;
 flight.auto=null;flight.throttle=0;flight.cruise=false;flight.charge=0;
 const run=s.veilDeparture||s.veilFleet;
 if(!run.waiting){run.waiting=true;notify('Hold for Hasumi and the scout’s clearance.');save()}
 return true;
}

function rememberVeilWing(s){
 const wing=Object.fromEntries(expeditionShips().filter(e=>e.veilSlot!=null).map(e=>[e.expeditionRole,{health:e.health,shield:e.shield}]));
 if(s.veilDeparture.scoutAcross)wing.serpent0={...s.veilDeparture.scoutAcross};
 p.mission.veilCrossing=wing;p.veilSurvey=1;
}
