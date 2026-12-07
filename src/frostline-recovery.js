'use strict';

const recoveryMouthName='Mouth of the cleared mine passage';
const recoveryMouthFix=[63990,-100,18337];
const recoveryCapitals=[
 ['helmstead','CNS Helmstead',[64892,125,17966],[.85,0,.35,0],36],
 ['recoveryCruiser0','CNS North Quay',[64892,-175,17966],[.9,0,.15,0],35],
 ['recoveryCruiser1','CNS Aster',[64900,-75,18166],[.95,0,.1,0],35],
 ['recoveryCruiser2','CNS Larkspur',[64892,235,18000],[.9,0,.25,0],35]
];
function recoveryWing(prefix,count,fix,heading,choir){
 const formation=surveyFormation(fix,heading),gear=selvedgeLoadout(prefix==='gateScreen'),gun=U.guns.findIndex(g=>g.name==='Ghost Current');
 for(let i=0;i<count;i++){
  const role=prefix+i;
  rescueActor(role,(choir?'Choir pursuit':'Meridian patrol')+' '+({gateScreen:'Red',homeChoir:'Blue',mouthScreen:'White',mouthChoir:'Violet'}[prefix])+' '+(i+1),
   choir?38:U.ships[gear.hullIndex].model,formation.position(badlandsSlots[i]),choir?285:330,true,
   {...(choir?{gunIndex:gun,gunSlots:3,gunLoadout:[gun,gun,gun]}:gear),shield:choir?0:125,faction:choir?'Nomads':'Liberty Navy',recoveryPursuit:true,passSlot:i,yaw:formation.yaw,pitch:formation.pitch});
 }
}
function buildFrostlineRecovery(s){
 const r=s.prisonReturn,wing=p.mission.prisonWing,gate=surveyFormation([79872,200,12570],[.7,0,-.7,0]);
 for(const [i,role] of ['cruiserEscort0','cruiserEscort1','cruiserEscort2','selvedge0','selvedge1','selvedge2','selvedge3'].entries()){
  if(!wing[role])continue;
  const heavy=i>=3,gear=selvedgeLoadout(heavy),slot=badlandsSlots[heavy?i-3:i].slice();if(heavy)slot[0]-=210;
  arrayFormationShip(role,heavy?selvedgeNames[i-3]:'Greyfin escort '+(i+1),gate,slot,heavy?450:285,{...gear,...wing[role]},{recoveryEscort:i});
 }
 recoveryWing('gateScreen',3,[79155,200,12051],[.7,0,-.7,0],false);
 recoveryWing('homeChoir',3,[78744,-92,17908],[.7,0,-.7,0],true);
 for(const [role,name,fix,heading,model] of recoveryCapitals){
  const line=surveyFormation(fix,heading),flag=role==='helmstead';
  rescueActor(role,name,model,line.position([0,0,0]),flag?6100:3100,true,
   {recoveryCapital:true,capital:true,rescueCapital:true,blockadeFoe:true,gunIndex:reliefGunIndex(true),yaw:line.yaw,pitch:line.pitch,r:flag?139:58,scale:flag?61:32});
 }
 rescueActor('returnBattery','Meridian gate platform',0,slateSurveyPoint(80070,0,12812),460,true,{recoveryBattery:true,structure:true,yardBattery:true,blockadeFoe:true,r:20,scale:10});
 if(r.mouthAt!=null)recoveryWing('mouthScreen',4,[64380,350,18835],[1,0,0,0],false);
 if(r.heard.includes('homeCapital'))recoveryWing('mouthChoir',4,[64680,250,17650],[.7,0,-.7,0],true);
 if(r.revealAt!=null)bringCarrierToMeridian();
}
function recoveryObjective(s){
 const heard=s.prisonReturn.heard;
 if(heard.includes('carrierInvitation'))return laneRoutePort(ferryName);
 if(!heard.includes('homePursuit')||heard.includes('askIvers'))return null;
 return rescueMark(recoveryMouthName,slateSurveyPoint(...recoveryMouthFix));
}
// Radio completions change the score. Thirty seconds from contact, the
// arriving carrier interrupts the battle cue even if the ships are still firing.
function recoveryScore(r){
 const cue=r.heard.includes('carrierInvitation')?'anticipation':r.revealAt!=null?'victory'
  :r.heard.includes('askIvers')?'combat':r.heard.includes('homeCapital')?'gateChallenge':'chase';
 return {chase:cue==='chase',gateChallenge:cue==='gateChallenge',combat:cue==='combat',
  combatCleared:cue!=='combat',victory:cue==='victory',anticipation:cue==='anticipation'};
}
function recoveryFlightOrders(s){
 const r=s.prisonReturn;
 if(r.heard.includes('carrierInvitation'))return ['Dock aboard Night Ferry.',s.phase==='berth'?'The carrier has opened the berth.':'Wait for Kade’s landing light.'];
 if(r.heard.includes('askIvers'))return ['Protect Kade and the president.','Hold off the ships at the mouth of the passage.'];
 if(r.heard.includes('homePursuit'))return ['Get the president out of the mine passage.',r.mouthAt!=null?'Three cruisers and a dreadnought are marked in the passage.':'Follow the white lights to the mouth of the passage.'];
 return ['Stay with the surviving escort.','Listen for Ward on the far side of the gate.'];
}
function updateFrostlineRecovery(s,dt){
 const r=s.prisonReturn;r.clock+=dt;
 if(!s.homeCheckpoint){
  snapshotExpedition();const point=JSON.parse(JSON.stringify(p));
  point.loc={pos:flight.pos.slice(),yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll||0};
  s.homeCheckpoint=point;save();
 }
 if(s.phase==='start'){queueFlightOrders(r,'homePursuit','count');rescuePhase('pursuit')}
 if(s.phase==='pursuit'&&dist(flight.pos,slateSurveyPoint(...recoveryMouthFix))<5000){
  flight.auto=null;flight.autoMode=null;flight.charge=0;flight.cruise=false;flight.boost=false;flight.throttle=0;flight.engineKill=false;
  r.mouthAt=r.clock;queueFlightOrders(r,'homeCapital','holdPresident','askIvers','answerIvers','homeCover');rescuePhase('challenge');
 }
 if(r.heard.includes('homeCapital')&&!r.secondFlight){r.secondFlight=true;buildFrostlineRecovery(s);save()}
 if(s.phase==='challenge'&&r.clock-r.mouthAt>=30){
  r.revealAt=r.clock;s.manualCamera=false;rescuePhase('reveal');
 }
 if(r.revealAt!=null&&r.clock-r.revealAt>=3){
  queueFlightOrders(r,'carrierWake','carrierInvitation','carrierBerth');
  if(r.heard.includes('carrierWake')){
   const carrier=laneRoutePort(ferryName),target=recoveryCapitals.slice(1).map(([role])=>expeditionShip(role)).find(e=>e&&r.breaches?.[e.expeditionRole]==null)||expeditionShip('helmstead');
   if(carrier&&target)updateDefenseBattery(carrier,target,dt);
  }
 }
 for(const [role,fire] of Object.entries(r.breaches||{}))if(r.clock-fire>=3&&expeditionShip(role)){losePrisonShip(s,role,132);save()}
 if(s.phase==='reveal'&&r.heard.includes('carrierBerth')){
  const port=laneRoutePort(ferryName),approach=r.waiting&&inInteractionRange(port,flight.pos);
  delete r.waiting;rescuePhase('berth');
  if(approach)maneuver('dock',port);
 }
 const transmitting=r.calls[0];
 if(!r.recall?.calls.length||radio?.orderBook!==r.recall)playFlightOrders(r,rescueTalk,recoveryCallSeconds);
 if(['homePursuit','askIvers','carrierInvitation'].includes(transmitting)&&r.heard.includes(transmitting)){
  if(transmitting==='homePursuit'){
   for(const role of ['kade','ward']){
    const officer=expeditionShip(role);if(officer)officer.health=Math.min(officer.maxHealth,officer.health+.7*officer.maxHealth);
   }
  }
  if(transmitting==='askIvers'){
   r.fightAt??=r.clock;world=world.filter(e=>e.expeditionMark!==recoveryMouthName);
  }
  selectExpedition();save();
 }
 const berth=r.heard.includes('carrierBerth'),inPassage=r.mouthAt==null&&r.heard.includes('homePursuit');
 const joined=flight.autoMode==='formation'&&getE(flight.auto)?.expeditionRole==='kade';
 updateMissionRecall(r,berth?24192:inPassage?24190:0,
  berth?laneRoutePort(ferryName):{pos:slateSurveyPoint(...recoveryMouthFix)},berth?1:2000,
  berth?'recoveryBerthRecall':'recoveryMouthRecall',joined);
}
function recoveryOpponent(e,s){
 const r=s.prisonReturn,role=e.expeditionRole,carrier=r.revealAt!=null&&r.clock-r.revealAt>=3?laneRoutePort(ferryName):null;
 if(e.recoveryCapital||e.recoveryBattery)return carrier||flight;
 if(e.recoveryEscort!=null&&r.mouthAt!=null)return expeditionShip('helmstead');
 if(!e.recoveryPursuit)return null;
 if(carrier&&(role.startsWith('gateScreen')||role.startsWith('mouthScreen')))return carrier;
 if(role.startsWith('homeChoir')&&!carrier)return flight;
 if(e.passSlot===0)return flight;
 return expeditionShip(['kade','ward','cruiserEscort0','selvedge0'][e.passSlot%4])||expeditionShip('kade');
}
// The return spawns override the position, retaining the original pilot quaternion.
function recoveryPrincipalBearing(role){
 const quaternion=role==='kade'?[-.3,0,1,.0213]:[-.3584,.0175,.9331,.0213];
 const basis=surveyFormation([0,0,0],quaternion.map(x=>x/Math.hypot(...quaternion)));
 const up=V.unit(V.sub(basis.position([0,1,0]),basis.position([0,0,0]))),level=V.basis(basis.yaw,basis.pitch);
 return {yaw:basis.yaw,pitch:basis.pitch,roll:Math.atan2(-V.dot(up,level[0]),V.dot(up,level[1]))};
}
// M11 com_0834b assigns separate coordinate lists to the two fighter_basic leaders.
const recoveryCourses=[
 {roles:['cruiserEscort0','cruiserEscort1','cruiserEscort2'],first:[79080,-100,12855],last:recoveryMouthFix},
 {roles:['selvedge0','selvedge1','selvedge2','selvedge3'],first:[79080,100,12900],last:[63990,100,18450]}
];
function coastRecoveryShip(e,dt){
 advanceNpcCruise(e,dt,false);
 const decay=Math.exp(-3*dt);
 e.pos=V.add(e.pos,V.mul(e.vel,(1-decay)/3));e.vel=V.mul(e.vel,decay);
}
function flyRecoveryGoto(e,point,radius,dt,stop=true){
 const delta=V.sub(point,e.pos),gap=V.len(delta)-radius;
 if(gap<=.001){if(stop){e.vel=[0,0,0];advanceNpcCruise(e,dt,false)}return true}
 const axis=V.unit(delta),yaw=normAngle(Math.atan2(axis[0],axis[2])-e.yaw);
 e.yaw+=clamp(yaw,-2.4*dt,2.4*dt);
 const pitch=Math.asin(clamp(axis[1],-1,1));
 e.pitch+=clamp(pitch-e.pitch,-1.9*dt,1.9*dt);
 e.roll+=(clamp(-yaw*.55,-.55,.55)-e.roll)*(1-Math.exp(-3*dt));
 const forward=V.basis(e.yaw,e.pitch)[2],alignment=Math.max(0,V.dot(axis,forward));
 advanceNpcCruise(e,dt,gap>650&&alignment>.96);
 const pace=e.cruise?patrolCruiseSpeed:U.ships[e.hullIndex??e.model].speed;
 const speed=Math.min(pace,stop?Math.sqrt(2*100*gap):pace)*alignment;
 e.vel=V.mix(e.vel,V.mul(forward,speed),1-Math.exp(-3*dt));
 const travel=V.len(e.vel)*dt,bearing=V.unit(e.vel);
 const crossing=travel>0?raySphere(e.pos,bearing,point,radius):null;
 if(crossing!==null&&crossing<=travel){
  e.pos=V.add(e.pos,V.mul(bearing,crossing));
  if(stop){e.vel=[0,0,0];advanceNpcCruise(e,dt,false)}
  return true;
 }
 e.pos=V.add(e.pos,V.mul(e.vel,dt));return false;
}
function moveRecoveryFormation(e,s,dt){
 const r=s.prisonReturn,group=recoveryCourses[e.recoveryEscort<3?0:1],role=e.expeditionRole;
 const courses=r.escortCourses??={},name=group.roles[0];
 // FormFormation enumerates live ships at creation. Keep those seat numbers
 // when a member later falls, and let the surviving lead carry the active order.
 if(!courses[name]){
  const captain=expeditionShip(name);
  if(!captain){coastRecoveryShip(e,dt);return true}
  const first=slateSurveyPoint(...group.first),last=slateSurveyPoint(...group.last);
  // A legacy airborne pilot can already be well past the first waypoint.
  courses[name]={members:group.roles.filter(expeditionShip),
   turned:V.dot(V.sub(captain.pos,first),V.unit(V.sub(last,first)))>500};
 }
 const course=courses[name],slots=course.members,leader=slots.map(expeditionShip).find(Boolean);
 const flagship=r.mouthAt!=null&&expeditionShip('helmstead');
 if(flagship&&course.onStation){
  const range=dist(e.pos,flagship.pos);
  // Turn back before a pass carries the fighter beyond the 500 m sphere.
  const brakeRoom=V.len(e.vel)*.8;
  if(range>=500-brakeRoom){e.pass=null;flyRecoveryGoto(e,flagship.pos,280,dt,false);return true}
  // Keep the attack pass clear of the dreadnought's hull. The squadron's
  // 500 m StayInRange order also applies to the newly independent followers.
  const offset=V.unit(V.sub(e.pos,flagship.pos));
  const safeRadius=flagship.r+e.r+28,passPoint=V.add(flagship.pos,V.mul(offset,safeRadius));
  if(range<safeRadius+85){
   // A normal attack pass extends beyond its aim point. On a capital ship
   // that would carry the fighter straight through the hull. Peel off along
   // this side of its surface while the gunner keeps aiming at the ship.
   const up=Math.abs(offset[1])>.9?[0,0,1]:[0,1,0];
   const side=V.mul(V.unit(V.cross(up,offset)),e.recoveryEscort%2?-170:170);
   const escape=V.add(flagship.pos,V.add(V.mul(offset,safeRadius+130),side));
   e.pass=null;flyRecoveryGoto(e,escape,15,dt,false);
  }else{
   advanceNpcCruise(e,dt,false);flyCombatPass(e,passPoint,dt,e.recoveryEscort);
  }
  prepareNpc(e);e.fire-=dt;updateNpcEquipment(e,V.unit(V.sub(flagship.pos,e.pos)),dt,flagship);
  fireCombatSalvo(e,flagship.pos,flagship,dt);return true;
 }
 if(e!==leader){
  const index=slots.indexOf(role),leadIndex=slots.indexOf(leader.expeditionRole);
  followWingSlot(e,dt,frostlineWingOffset(badlandsSlots[index],badlandsSlots[leadIndex]),leader);
  return true;
 }
 if(flagship){
  if(flyRecoveryGoto(e,flagship.pos,200,dt,false))course.onStation=true;
 }else if(!course.turned){
  if(flyRecoveryGoto(e,slateSurveyPoint(...group.first),500,dt))course.turned=true;
 }else flyRecoveryGoto(e,slateSurveyPoint(...group.last),4500,dt);
 return true;
}
function moveRecoveryShip(e,s,dt){
 const r=s.prisonReturn,role=e.expeditionRole;
 if(e.recoveryCapital||e.recoveryBattery){
  const target=rescueVictim(e)||flight;if(dist(e.pos,target.pos)<1800)updateDefenseBattery(e,target,dt);
  return true;
 }
 if(e.recoveryPursuit){
  const target=recoveryOpponent(e,s)||flight,distance=dist(e.pos,target.pos);
  if(distance>950){steerPatrol(e,target.pos,Math.min(distance*.75,625),dt);return true}
  return false;
 }
 const principal=role==='ward'||role==='kade';
 if(!principal&&e.recoveryEscort==null)return null;
 if(e.recoveryEscort!=null&&r.mouthAt!=null)return moveRecoveryFormation(e,s,dt);
 if(!r.heard.includes('homePursuit')){coastRecoveryShip(e,dt);return true}
 if(!principal)return moveRecoveryFormation(e,s,dt);
 if(r.heard.includes('askIvers')){
  // An older pilot already past the following transmission has served the delay.
  r.fightAt??=r.clock-(r.heard.includes('answerIvers')?6:0);
  if(r.clock-r.fightAt>=6&&rescueVictim(e))return false;
  coastRecoveryShip(e,dt);return true;
 }
 flyRecoveryGoto(e,slateSurveyPoint(...recoveryMouthFix),4000,dt);return true;
}
function carrierHullStrike(e,bolt,point=bolt.pos){
 const r=p.mission?.expeditionState?.prisonReturn;
 if(!r||r.revealAt==null||r.clock-r.revealAt<2||!e.recoveryCapital||e.expeditionRole==='helmstead'||getE(bolt.source)!==laneRoutePort(ferryName))return;
 r.breaches??={};
 if(r.breaches[e.expeditionRole]!=null)return;
 r.breaches[e.expeditionRole]=r.clock;effect3D('detonation',point,e.r*.45);save();
}
const recoveryCallSeconds={homePursuit:8.16,homeCapital:4.64,holdPresident:9.12,askIvers:6.24,answerIvers:8.88,homeCover:4.24,carrierWake:6.24,carrierInvitation:9.68,carrierBerth:6.0,count:4.72};
