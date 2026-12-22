'use strict';

// Original interchange patrol fixes, including the separate relief launch for each flight.
const academyWings=[
 ['Red',[-37274,-19,28871],[-33209,2000,24601],[0.9184,-0.0245,-0.3949,-0.0052],[0.2903,-0.0101,0.9565,0.0275]],
 ['Blue',[-34630,115,27571],[-39170,-2000,26030],[0.0606,-0.0015,0.9979,0.0224],[-0.4745,-0.0086,0.8801,-0.0156]],
 ['Gold',[-36320,87,27768],[-31464,2000,29897],[-0.3979,-0.0078,0.9173,-0.0143],[0.8148,-0.0705,0.5737,0.0451]],
 ['Kite',[-34523,305,26597],[-37329,-2000,32155],[0.2432,-0.0249,0.966,0.0841],[0.9762,-0.086,-0.198,-0.0196]]
];
const academySlots={kade:[-45,10,-40],ward:[45,10,-40],flank0:[90,-10,-20],flank1:[-90,-10,-20]};
// Freelancer's local -Z nose and quaternion are rotated into the Meridian survey frame.
function surveyFormation(fix,heading,project=slateSurveyPoint){
 const [w,...axis]=heading;
 const position=local=>{
  const turn=V.mul(V.cross(axis,local),2);
  return project(...V.add(fix,V.add(local,V.add(V.mul(turn,w),V.cross(axis,turn)))));
 };
 const forward=V.unit(V.sub(position([0,0,-1]),position([0,0,0])));
 return {position,yaw:Math.atan2(forward[0],forward[2]),pitch:Math.asin(clamp(forward[1],-1,1))};
}
function buildAcademyWings(s){
 const run=s.academyRun;
 for(const [wing,first,reserve,heading,reserveHeading] of academyWings){
  for(const wave of run.reserves.includes(wing)?[0,1]:[0]){
   if(run.patrolLives?.departed.includes(wing+wave))continue;
   const origin=wave?reserve:first,q=wave?reserveHeading:heading;
   const form=run.fittedPatrol?defenderFormation(origin,q):surveyFormation(origin,q);
   for(let i=0;i<3;i++){
    const role='academy-'+wing+'-'+wave+'-'+i;
    if(s.lost.includes(role)||escapeShip(role))continue;
    const gear=run.fittedPatrol?issueAcademyFighter(wave,i):{};
    if(wave&&run.patrolLives)gear.cordonFit.life={maximum:10,remaining:10};
    escapeActor(role,'Academy '+wing+(wave?' reserve ':' ')+(i+1),gear.model??6,form.position(cordonSeats[i]),gear.health??135,
     {yaw:form.yaw,pitch:form.pitch,roll:form.roll||0,academyWing:wing,academyReserve:!!wave,blockadeFoe:true,passSlot:i,vesselClass:'Naval heavy fighter',...gear});
   }
  }
 }
}
function musterAcademyPatrol(run){
 if(run.muster)return;
 run.fittedPatrol=true;run.muster=true;run.patrolLives={beat:0,departed:[]};
}
function setAcademyLife(seconds){
 for(const e of escapeShips())if(e.academyWing&&e.cordonFit)e.cordonFit.life={maximum:seconds,remaining:seconds};
}
function surveyShipLifeRate(e){
 if(e.npcLane)return -1;
 const delta=V.sub(e.pos,flight.pos),distance=V.len(delta);
 if(distance<=2500)return -1;
 const forward=V.basis(flight.yaw,flight.pitch,flight.roll)[2];
 if(distance<=4000&&V.dot(delta,forward)>=distance*Math.cos(35*Math.PI/180))return -1;
 if(transit?.lane){
  const entry=transit.e,end=coupledExit(entry,transit.axis);
  if(end&&(dist(e.pos,end.pos)<=4000||segmentGap(entry.pos,end.pos,e.pos)<=2500))return -1;
 }
 return Math.min(15,1+(distance-2500)*.01);
}
function updateAcademyLives(s,dt){
 const a=s.academyRun,clock=a.patrolLives;if(!clock||!a.engagementLosses)return;
 let changed=false;clock.beat+=dt;
 while(clock.beat>=1){
  clock.beat-=1;
  const flights=new Map();
  for(const e of escapeShips())if(e.academyWing&&e.cordonFit?.life){
   const key=e.academyWing+Number(e.academyReserve);
   if(!flights.has(key))flights.set(key,[]);
   flights.get(key).push(e);
  }
  for(const [key,members] of flights){
   const lead=members.reduce((a,b)=>a.passSlot<b.passSlot?a:b),life=lead.cordonFit.life,rate=surveyShipLifeRate(lead);
   if(rate<0){life.remaining=life.maximum;continue}
   life.remaining-=rate;
   if(life.remaining>=0)continue;
   life.remaining=0;
   if(members.includes(target()))continue;
   clock.departed.push(key);
   for(const e of members){e.dead=true;delete s.ships[e.escapeRole]}
   // An unqualified Cnd_Destroyed counts a silent departure while the
   // player is in space. It supplies no credit, loot or combat kill.
   for(const e of members)academyWingLost(e,s);
   changed=true;
  }
 }
 if(changed)save();
}
function issueAcademyFighter(reserve,slot){
 if(!reserve||slot)return issueCordonFighter(reserve||slot===0?'d':'m');
 // li_heavy_elite_m04 actually names King's escort archetype. The ten
 // additional nanobots and batteries are MsnShip cargo for Lambda, not
 // parts of this shared loadout.
 const {larchFit,...gear}=issueLarchFighter(false);
 return {...gear,cordonFit:{grade:'ace',field:larchFit.field,rail:larchFit.rail}};
}
function academyFighterTarget(e,s){
 const a=s.academyRun,ace=e.cordonFit.grade==='ace';
 const ships=[];
 if(!ace&&dist(flight.pos,e.pos)<=5000)ships.push(flight);
 for(const role of ['flank0','flank1','kade','ward']){
  if(role.startsWith('flank')&&a.safe.includes(role==='flank0'?0:1))continue;
  if((role==='kade'||role==='ward')&&(e.academyReserve||a.engagementLosses)&&a.flank<2)continue;
  const craft=escapeShip(role);if(craft&&dist(e.pos,craft.pos)<=5000)ships.push(craft);
 }
 const clamps=a.reserves.length?[8,12]:a.engagementLosses?[1,4]:[2,3];
 return choosePatrolTarget(e,ships,...clamps);
}
function queueFlightOrders(run,...keys){
 for(const key of keys)if(!run.heard.includes(key)&&!run.calls.includes(key))run.calls.push(key);
}
function rememberFlightOrderRecording(){
 const run=radio?.orderBook,key=radio?.flightOrder;
 if(!key||run?.calls?.[0]!==key)return;
 if(!radio.orderVoiced){
  run.orderRecording={key,remaining:Math.max(0,radio.time)};
  return;
 }
 const voice=VoiceBank.key(radio.line,radio.speaker),time=AudioDeck.recordedTime?.(voice);
 if(Number.isFinite(time)&&time>0)run.orderRecording={key,voice,time};
}
function finishFlightOrder(run){
 const key=radio?.flightOrder;
 if(!key||radio.orderBook!==run||run.calls[0]!==key)return;
 if(radio.orderVoiced?AudioDeck.isSpeaking():radio.time>0)return;
 radio.time=0;delete run.orderRecording;run.heard.push(run.calls.shift());
 // The mission effect and its completed transmission belong to the same save.
 radio.onOrderComplete?.(run,key);
 save();
}
function playFlightOrders(run,bank,seconds,onOrderComplete){
 const key=run.calls[0];if(!key)return;
 if(radio?.orderBook===run&&radio.flightOrder===key){
  finishFlightOrder(run);
  if(run.calls[0]===key)return;
 }
 if(!run.calls.length||radio?.time>0&&radio.priority>=1)return;
 const next=run.calls[0],[speaker,line]=bank[next];
 if(run.orderRecording?.key!==next)delete run.orderRecording;
 say(line,speaker,2,run.orderRecording);radio.orderBook=run;radio.flightOrder=next;radio.orderVoiced=AudioDeck.isSpeaking();
 radio.onOrderComplete=onOrderComplete;
 if(!radio.orderVoiced){
  if(seconds?.[next])radio.time=Math.max(3.1,seconds[next]+.35);
  if(Number.isFinite(run.orderRecording?.remaining))radio.time=clamp(run.orderRecording.remaining,0,radio.time);
 }
}
function academyPatrolVictim(e,s){
 const run=s.academyRun;
 if(e.cordonFit){const victim=academyFighterTarget(e,s);return victim===flight?null:victim}
 // Each lead can engage Rook. The remaining pairs press Four, then Five.
 const onRook=e.academyReserve?4+run.reserves.indexOf(e.academyWing)*3+e.passSlot<12:e.passSlot===0;
 if(onRook&&!run.secondRide)return null;
 return escapeShip('flank'+run.flank)||escapeShip('ward');
}
function moveAcademyShip(e,s,dt){
 const run=s.academyRun;
 if(e.academyWing){
  if(s.phase==='academy'){e.vel=[0,0,0];return true}
  if(e.cordonFit&&!e.academyReserve&&run.engagementLosses&&run.flank<2){
   const cover=escapeShip('flank'+run.flank);
   if(cover&&e.cordonFit.reachedCover!==cover.escapeRole){
    if(dist(e.pos,cover.pos)>1000){steerPatrol(e,cover.pos,295,dt);return true}
    e.cordonFit.reachedCover=cover.escapeRole;
   }
  }
  const victim=e.cordonFit?academyFighterTarget(e,s):academyPatrolVictim(e,s)||flight;
  if(!victim||dist(victim.pos,slateSurveyPoint(-34904,0,29594))>6500){
   e.vel=[0,0,0];return true;
  }
  if(dist(victim.pos,e.pos)>650){steerPatrol(e,victim.pos,295,dt);return true}
  return false;
 }
 if(e.escapeRole==='cruiser0'&&s.phase==='academy'&&s.age>=5){
  steerPatrol(e,slateSurveyPoint(-33266,-100,-26292),95,dt);return true;
 }
 if(!Object.hasOwn(academySlots,e.escapeRole))return false;
 if((s.phase==='relay'||s.phase==='dust')&&e.escapeRole.startsWith('flank')){
  const i=e.passSlot;
  if(run.safe.includes(i)){steerPatrol(e,laneRoutePort('Detroit Munitions').pos,430,dt);return true}
  const decoy=slateSurveyPoint(-34904,0,29594);
  if(i===run.flank)steerPatrol(e,decoy,245,dt);
  else steerPatrol(e,V.add(decoy,[75,50,-180]),225,dt);
  return true;
 }
 const guiding=e.escapeRole==='kade'&&flight.auto===e.id&&flight.autoMode==='formation';
 if(guiding&&((s.phase==='academy'&&s.age>=7&&!run.firstRide)||(s.phase==='relay'&&run.open&&!run.secondRide))){
  const entry=escapeLane(escapeRoutes[s.phase==='academy'?0:1]);
  if(dist(e.pos,entry.pos)>55)steerPatrol(e,entry.pos,150,dt);
  else if(canCoupleFormation(e,entry))startNpcLane(e,entry);
  else e.vel=[0,0,0];
  return true;
 }
 if(s.phase==='dust'&&guiding){
  const goal=escapeObjective(),lab=laneRoutePort('Beckford Research Station');
  const aim=goal.beckfordFix?V.add(goal.pos,V.mul(V.unit(V.sub(lab.pos,goal.pos)),175)):navigationPoint(lab);
  steerPatrol(e,aim,185,dt);return true;
 }
 if(s.phase==='relay'&&e.escapeRole==='kade'&&!run.secondRide){
  steerPatrol(e,escapeLane(escapeRoutes[1]).pos,310,dt);return true;
 }
 if(s.phase==='dust'&&e.escapeRole==='ward'&&s.wardAway)return false;
 if(s.phase==='academy'&&s.age<7){e.vel=[0,0,0];return true}
 followWingSlot(e,dt,academySlots[e.escapeRole]);return true;
}
function boardAcademyRoute(s,entry){
 const a=s.academyRun,first=entry.laneRoute===escapeRoutes[0],key=first?'firstRide':'secondRide';
 if(a[key])return;
 a[key]=true;a.tether=0;delete a.pendingDock;
 if(!first&&a.patrolLives)setAcademyLife(3);
 if(entry===escapeLane(escapeRoutes[first?0:1])){
  for(const role of ['kade','ward'])repairWayfarerHull(escapeShip(role),first?.5:.7);
 }
 if(first)queueFlightOrders(a,'answer','lanePlan','laneDust','laneFlanks');
}
function academyWingLost(e,s){
 const a=s.academyRun,wing=e.academyWing;
 if(wing&&!e.academyReserve&&!a.reserves.includes(wing)){
  const losses=a.fittedPatrol?(a.engagementLosses?(a.engagementLosses[wing]=(a.engagementLosses[wing]||0)+1):0):
   s.lost.filter(id=>id.startsWith('academy-'+wing+'-0-')).length;
  if(losses>=2){
   a.reserves.push(wing);buildAcademyWings(s);
  }
 }
 if(e.escapeRole==='flank0'||e.escapeRole==='flank1'){
  queueFlightOrders(a,e.passSlot?'fiveDown':'fourDown');
 }
}
function updateAcademyCover(s,dt){
 const a=s.academyRun;
 while(a.flank<2&&s.lost.includes('flank'+a.flank)){a.flank++;a.exposed=0;a.coverTime=0}
 if(a.flank>=2||!a.open)return;
 const escort=escapeShip('flank'+a.flank);if(!escort||escort.npcLane||escort.departureRing)return;
 const down=s.paid.filter(id=>id.startsWith('academy-')&&s.lost.includes(id)).length;
 const ships=escapeShips().filter(e=>e.academyWing);
 const drawingFire=dist(flight.pos,escort.pos)<1300&&ships.some(e=>e.returnFireUntil>simTime&&dist(e.pos,escort.pos)<1100);
 if(drawingFire){if(!a.coverTime)queueFlightOrders(a,'cover');a.coverTime=(a.coverTime||0)+dt;a.exposed=Math.max(0,a.exposed-dt)}
 // A pilot can break the screen or hold its fire long enough for a wingmate to disengage.
 if(down>=(a.coverKills||0)+2||a.coverTime>=5){
  a.coverKills=down;a.coverTime=0;queueFlightOrders(a,a.flank?'fiveClear':'fourClear');a.safe.push(a.flank++);a.exposed=0;
  log(escort.name+' broke contact and cleared the approach for the yards.');save();return;
 }
 if(drawingFire)return;
 const pursuit=ships.some(e=>e.passSlot&&dist(e.pos,escort.pos)<670);
 if(!pursuit&&!a.patrolLives)return;
 a.exposed+=dt;
 if(a.exposed>=(a.flank?4:3)){
  a.exposed=0;escort.exposedToPursuit=true;hurt(escort,escort.maxHealth+escort.shield+10,undefined,undefined,false);
 }
}
// Radio traffic can lag the fight by several calls, especially after
// Continue. Do not put a lost pilot back on the air or call a dead wingmate.
function checkAcademyCalls(s){
 const a=s.academyRun;
 while(a.calls.length){
  const key=a.calls[0],four=s.lost.includes('flank0'),five=s.lost.includes('flank1');
  const stale=(four||five)&&['fourCover','fiveCover','cover','laneFlanks'].includes(key)
   ||four&&key==='fourClear'||five&&['fiveClear','fourDown'].includes(key)
   ||a.heard.includes('part')&&['survived','lost','bothLost'].includes(key);
  if(!stale)break;
  if(radio?.orderBook===a&&radio.flightOrder===key){
   // Ward can finish a warning he started before the second ship fell.
   if(!(four&&radio.speaker==='Larch Four'||five&&radio.speaker==='Larch Five'))break;
   AudioDeck.stopVoice();radio.time=0;
  }
  a.calls.shift();delete a.orderRecording;
 }
}
function updateAcademyRun(s,dt){
 const a=s.academyRun,kade=escapeShip('kade');let coverDt=dt;
 if(s.phase==='academy'){
  if(s.age>=7)queueFlightOrders(a,'answer');
  if(!a.muster&&dist(flight.pos,slateSurveyPoint(-33270,0,-33039))>20000){
   musterAcademyPatrol(a);
   world=world.filter(e=>!e.escapeRole||Object.hasOwn(academySlots,e.escapeRole));
   buildAcademyWings(s);save();
  }
 }
 if(a.muster&&kade&&dist(kade.pos,slateSurveyPoint(-35542,0,26621))<7000)queueFlightOrders(a,'contact','relay');
 if(s.phase==='relay'){
  // west_point_init arms four Cnd_Destroyed counters two seconds after
  // leaving the first lane. Earlier losses don't count toward replacement.
  if(a.fittedPatrol&&!a.engagementLosses&&s.age>=2){
   a.engagementLosses={};if(a.patrolLives)setAcademyLife(2);
   coverDt=Math.min(dt,s.age-2);
  }
  updateAcademyLives(s,coverDt);
  if(!a.open&&(!a.patrolLives||a.engagementLosses)&&kade&&dist(kade.pos,slateSurveyPoint(-34904,0,29594))<=3000){
   a.open=true;queueFlightOrders(a,'contact','relay','fourCover','fiveCover');save();
   if(a.pendingDock){delete a.pendingDock;maneuver('dock',escapeLane(escapeRoutes[1]))}
  }
  const nearSecond=escapeLane(escapeRoutes[1]);
  if(a.secondRide&&!a.farewell&&dist(flight.pos,getE(nearSecond.gridRings[1]).pos)<7000){
   a.farewell=true;save();
  }
 }
 if(s.phase==='relay'||s.phase==='dust'){
  if(s.phase==='dust')updateAcademyLives(s,dt);
  updateAcademyCover(s,coverDt);
  if(a.farewell&&a.flank>=2){
   const report=a.safe.length===2?'survived':a.safe.length?'lost':'bothLost';
   if(!a.heard.includes('part'))queueFlightOrders(a,report);
   if(s.phase==='dust'){
    queueFlightOrders(a,'quiet','warrant','rookWarrant','wardReply','thanks','part','mist','lab');
    if(!a.retired){
     const keep=['kade','ward'];
     if(a.patrolLives)for(const e of escapeShips())if(e.academyWing)keep.push(e.escapeRole);
     releaseEscapeGroup(keep);a.retired=true;save();
    }
   }
  }
 }
 checkAcademyTether(s,dt);checkAcademyCalls(s);if(mode==='flight')playFlightOrders(a,escapeRadio);
}
function markAcademyCheckpoint(s){
 snapshotEscape();
 const {academyCheckpoint,...state}=s;
 s.academyCheckpoint={state:JSON.parse(JSON.stringify(state)),pilot:cordonPilotRecord()};
}
function retryAcademy(){
 const {academyCheckpoint:point,paid}=escapeState();
 const state=p.mission.escapeFlight=JSON.parse(JSON.stringify(point.state));
 state.academyCheckpoint=point;state.paid=[...new Set([...state.paid,...paid])];
 restoreCordonFlight(point.pilot);
 notify(state.phase==='academy'?'Academy departure restored':'Academy interchange restored');
}
function checkAcademyTether(s,dt){
 const a=s.academyRun,first=s.phase==='academy',second=s.phase==='relay';
 if(!first&&!second||first&&(s.age<7||a.firstRide)||second&&a.secondRide)return;
 const radius=dist(flight.pos,escapeLane(escapeRoutes[first?0:1]).pos);
 if(second&&radius>11000){flight.leftAcademy=true;mode='dead';AudioDeck.stopVoice();deathPage();return}
 if(second&&!a.open)return;
 // Rook can recover boats or cover the rearguard while keeping within the ring perimeter.
 if(radius<=1000){a.tether=0;return}
 const before=a.tether||0;a.tether=before+dt;
 if(a.tether>=90){flight.leftAcademy=true;mode='dead';AudioDeck.stopVoice();deathPage();return}
 if(Math.floor(before/30)!==Math.floor(a.tether/30)){
  if(!radio?.time||radio.priority<1)escapeCall(a.tether>=60?(first?'firstFinal':'secondFinal'):(first?'firstTether':'secondTether'));
  notify('Return within 1 km of the coupling ring · '+(90-Math.floor(a.tether/30)*30)+' seconds remaining',5500);
 }
}
