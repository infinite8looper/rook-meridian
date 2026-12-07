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
 const formation=surveyFormation(fix,heading.map(v=>v/Math.hypot(...heading))),gear=selvedgeLoadout(prefix==='gateScreen'),gun=U.guns.findIndex(g=>g.name==='Ghost Current');
 for(let i=0;i<count;i++){
  const role=prefix+i;
  // The unarmed ny2/sye_nyagain debug entries supplied the old gate patrol.
  // chaserwing3's fourth member has no MsnShip definition. Keep either only
  // when a previous Meridian save actually contains that particular actor.
  if((prefix==='gateScreen'||prefix==='mouthScreen'&&i===3)&&!expeditionState().ships[role])continue;
  rescueActor(role,(choir?'Choir pursuit':'Meridian patrol')+' '+({gateScreen:'Red',homeChoir:'Blue',mouthScreen:'White',mouthChoir:'Violet'}[prefix])+' '+(i+1),
   choir?38:U.ships[gear.hullIndex].model,formation.position((choir?recoveryNomadSeats:badlandsSlots)[i]),choir?285:330,true,
   {...(choir?{gunIndex:gun,gunSlots:3,gunLoadout:[gun,gun,gun],missileStock:0,disruptorStock:0,cmStock:0,mineStock:0}:gear),shield:choir?0:125,faction:choir?'Nomads':'Liberty Navy',recoveryPursuit:prefix,passSlot:i,yaw:formation.yaw,pitch:formation.pitch});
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
  const flag=role==='helmstead',line=surveyFormation(fix,heading.map(v=>v/Math.hypot(...heading)));
  rescueActor(role,name,model,line.position([0,0,0]),flag?6100:3100,true,
   {recoveryCapital:true,capital:true,rescueCapital:true,shield:0,maxShield:0,blockadeFoe:true,gunIndex:reliefGunIndex(true),yaw:line.yaw,pitch:line.pitch,r:flag?270:58,scale:flag?1:32,...(flag?{helmstead:true,vesselClass:'Liberty dreadnought'}:{})});
 }
 rescueActor('returnBattery','Meridian gate platform',0,slateSurveyPoint(80070,0,12812),460,true,{recoveryBattery:true,structure:true,yardBattery:true,blockadeFoe:true,r:20,scale:10});
 if(r.mouthAt!=null)recoveryWing('mouthScreen',4,[64380,350,18835],[1,0,0,0],false);
 if(r.heard.includes('homeCapital'))recoveryWing('mouthChoir',4,[64680,250,17650],[.7,0,-.7,0],true);
 if(r.revealAt!=null){
  const carrier=bringCarrierToMeridian();
  if(!carrier.tidalGuns)fitTidalGuns(carrier,r);
 }
 syncRecoveryDebris(s);restoreRecoveryGunRounds(r);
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
  if(r.clock-dt<r.revealAt+3)soundAt('carrier-cloak',frostlineRecovery());
  queueFlightOrders(r,'carrierWake','carrierInvitation','carrierBerth');
  if(r.heard.includes('carrierWake')){
   const carrier=laneRoutePort(ferryName),cruisers=recoveryCapitals.slice(1).map(([role])=>expeditionShip(role)).filter(e=>e&&r.breaches?.[e.expeditionRole]==null);
   const targets=cruisers.length?cruisers:[expeditionShip('helmstead')].filter(Boolean);
   if(carrier)updateCedarGunBattery(carrier,targets.length>0,dt,targets);
  }
 }
 syncRecoveryDebris(s);
 for(const [role,fire] of Object.entries(r.breaches||{})){
  const cruiser=expeditionShip(role);if(cruiser)updateRecoveryBreach(s,cruiser,r.clock-fire,dt);
 }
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
 return e.recoveryPursuit?recoveryPursuitTarget(e,r):null;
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
// Formation rows in formations.ini use the donor's -Z nose.
const recoveryNomadSeats=[[-25,0,0],[25,0,0],[0,25,0],[0,-25,0]];
function samePursuitFlight(e){return world.filter(q=>!q.dead&&q.recoveryPursuit===e.recoveryPursuit)}
function recoveryPursuitHostile(e,q,r){
 if(q===flight)return p.hull>0;
 if(!q||q.dead||q.docked||q===e||q.cloak>=.95)return false;
 const gateNomad=e.recoveryPursuit==='homeChoir';
 if(q===laneRoutePort(ferryName))return r.revealAt!=null&&r.clock>=r.revealAt+3&&
  (!gateNomad||factionAccord(e.faction,'The Order')<=-60);
 if(!q.expeditionRole)return false;
 if(!q.expeditionFoe)return gateNomad||r.mouthAt!=null;
 // ny2_nomads has its own label. The second Nomad flight shares lsfers
 // with the Navy and the dreadnought, and receives the group's friendship.
 if(gateNomad||q.recoveryPursuit==='homeChoir')return factionAccord(e.faction,q.faction)<=-60;
 return false;
}
function recoveryPursuitTarget(e,r){
 const bank=npcWeaponBank(e),watch=bank.targetWatch??={next:r.clock+Math.random(),role:null};
 const carrier=laneRoutePort(ferryName);
 const resolve=role=>role==='pilot'?flight:role==='carrier'?carrier:role?expeditionShip(role):null;
 const old=resolve(watch.role),valid=q=>q&&recoveryPursuitHostile(e,q,r)&&dist(e.pos,q.pos)<5000;
 if(r.clock<=watch.next)return valid(old)?old:null;
 watch.next+=1+Math.floor(r.clock-watch.next);
 const contacts=[flight,...world.filter(q=>q.expeditionRole||q===carrier)].filter(valid);
 const targeting=world.filter(q=>!q.dead&&q.recoveryPursuit&&q.weaponBank?.targetWatch?.role==='pilot').length;
 let selected=selectClampedPilotTarget(contacts,old,targeting,5,5);
 const leader=samePursuitFlight(e).find(q=>!q.cruise);
 const ordered=resolve(leader?.weaponBank?.targetWatch?.role);
 if(leader&&leader!==e&&valid(ordered))selected=ordered;
 watch.role=selected===flight?'pilot':selected&&selected===carrier?'carrier':selected?.expeditionRole||null;
 return selected;
}
function recoveryGateSkirt(e,gate,goal,dt){
 const delta=V.sub(e.pos,gate.pos),distance=V.len(delta);
 const toGoal=V.sub(goal,e.pos),axis=V.unit(toGoal),margin=30+V.len(e.vel)*.5;
 if(distance<1000+margin){
  const outward=distance>.001?V.unit(delta):V.basis(gate.yaw,gate.pitch,gate.roll)[2];
  if(distance<1000||V.dot(axis,outward)<0){
   const point=distance<1000?V.add(gate.pos,V.mul(outward,1050+margin)):tangentFlightPoint(gate.pos,1000,e.pos,axis,margin,false);
   flyRecoveryGoto(e,point,5,dt,false);return true;
  }
 }
 const hit=raySphere(e.pos,axis,gate.pos,1000+margin);
 if(hit!=null&&hit>0&&hit<Math.min(V.len(toGoal),Math.max(400,V.len(e.vel)*2))){
  flyRecoveryGoto(e,tangentFlightPoint(gate.pos,1000,e.pos,axis,margin,false),5,dt,false);return true;
 }
 return false;
}
function moveRecoveryPursuit(e,s,dt){
 const r=s.prisonReturn,wing=e.recoveryPursuit,group=samePursuitFlight(e),leader=group[0];
 const course=(r.pursuitOrders??={})[wing]??={arrived:false};
 const gate=wing==='gateScreen'&&rescueGate(),nomads=wing==='homeChoir';
 const target=recoveryPursuitTarget(e,r);
 const radius=nomads?200:gate?700:1200;
 // GoToShip supplies a destination, not a perpetual order to shoot the player.
 // Only ny2_nomads receives the additional moving 500 m StayInRange zone.
 if(!course.arrived){
  if(e!==leader){
   const seats=nomads||wing==='mouthChoir'?recoveryNomadSeats:badlandsSlots;
   const offset=frostlineWingOffset(seats[e.passSlot],seats[leader.passSlot]);
   const pos=mountToWorld(offset,leader.pos,V.basis(leader.yaw,leader.pitch,leader.roll),1);
   if(gate&&recoveryGateSkirt(e,gate,pos,dt))return true;
   followWingSlot(e,dt,offset,leader);return true;
  }
  if(gate&&recoveryGateSkirt(e,gate,flight.pos,dt))return true;
  if(flyRecoveryGoto(e,flight.pos,radius,dt,!nomads))course.arrived=true;
  return true;
 }
 const playerRange=dist(e.pos,flight.pos);
 if(gate&&recoveryGateSkirt(e,gate,target?.pos||flight.pos,dt))return true;
 if(nomads&&playerRange>=500-V.len(e.vel)*.6){
  e.pass=null;flyRecoveryGoto(e,flight.pos,200,dt,false);return true;
 }
 if(!target){coastRecoveryShip(e,dt);return true}
 // Use the watched opponent for both helm and rounds, including a same-side
 // mission actor whose native faction is hostile to the unaligned Nomads.
 const aim=target.pos;
 if(!nomads&&dist(e.pos,aim)>1200){flyRecoveryGoto(e,aim,900,dt,false);return true}
 advanceNpcCruise(e,dt,false);prepareNpc(e);e.fire-=dt;flyCombatPass(e,aim,dt,e.passSlot);
 updateNpcEquipment(e,V.unit(V.sub(aim,e.pos)),dt,target);
 fireCombatSalvo(e,aim,target===flight?null:target,dt);return true;
}
function moveRecoveryShip(e,s,dt){
 const r=s.prisonReturn,role=e.expeditionRole;
 if(e.recoveryCapital||e.recoveryBattery){
  const target=rescueVictim(e)||flight;
  if(cedarGunLayout(e))updateRecoveryCapitalGuns(e,target,dt);
  else if(dist(e.pos,target.pos)<1800)updateDefenseBattery(e,target,dt);
  return true;
 }
 if(e.recoveryPursuit)return moveRecoveryPursuit(e,s,dt);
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
// The released cruiser body fuse runs for five seconds. Sectional blasts
// at .20/.30/.50/.80 and the turret bursts near .90 are fractions of that life.
const recoverySectionSounds=[[1,0,86],[1.5,0,57],[2.5,2,89],[4,3,57]];
const recoveryTurretBursts=[
 [4.5,0,5,35],[4.5,15,0,-30],[4.55,-15,0,40],[4.6,0,-20,40],[4.6,-15,0,40],
 [4.65,-15,0,20],[4.7,15,0,20],[4.75,0,5,0],[4.8,0,-20,0],[4.85,-15,0,-30]
];
function updateRecoveryBreach(s,ship,age,dt){
 const before=age-dt,basis=V.basis(ship.yaw,ship.pitch,ship.roll);
 const crossed=t=>before<t&&age>=t;
 const seats=prisonHullSeats(ship);
 const point=i=>mountToWorld(seats[i]||[0,0,0],ship.pos,basis,ship.scale);
 if(crossed(.05)){
  effect3D('detonation',point(0),20);soundAt('explosion',point(0),{size:60,kind:'engine'});
 }
 for(const [time,i,size] of recoverySectionSounds){
  if(!crossed(time))continue;
  const origin=point(i);soundAt('explosion',origin,{size,kind:'section'});
  if(time===1)effect3D('detonation',origin,ship.r*.84);
 }
 for(const [time,x,y,z] of recoveryTurretBursts){
  if(!crossed(time))continue;
  const offset=V.add(V.mul(basis[0],x),V.add(V.mul(basis[1],y),V.mul(basis[2],-z)));
  const pos=V.add(point(3),offset);effect3D('detonation',pos,12);burst(pos,'#ffb27c',6,31);
 }
 if(crossed(4.95))effect3D('detonation',point(4),26);
 if(age>=5){losePrisonShip(s,ship.expeditionRole,132);save()}
}
function carrierHullStrike(e,bolt,point=bolt.pos){
 const r=p.mission?.expeditionState?.prisonReturn;
 if(!r||r.revealAt==null||r.clock-r.revealAt<2||!e.recoveryCapital||e.expeditionRole==='helmstead'||getE(bolt.source)!==laneRoutePort(ferryName))return;
 r.breaches??={};
 if(r.breaches[e.expeditionRole]!=null)return;
 r.breaches[e.expeditionRole]=r.clock;effect3D('detonation',point,e.r*.45);save();
}
const recoveryCallSeconds={homePursuit:8.16,homeCapital:4.64,holdPresident:9.12,askIvers:6.24,answerIvers:8.88,homeCover:4.24,carrierWake:6.24,carrierInvitation:9.68,carrierBerth:6.0,count:4.72};

// The Osiris shot shows a blue-white travelling rim with a diffuse violet
// afterimage over the hull it has just exposed. Trace the ring in ship space
// so a pilot who releases the camera can fly around the field.
function drawRecoveryCloak(ship,r,basis,hull,cut,fraction){
 const box=contactTree(hull),depth=box.hi[2]-box.lo[2],inv=1/ship.scale;
 const strength=Math.min(1,Math.sin(Math.PI*fraction)*4),time=(1-fraction)*8;
 const center=[(box.lo[0]+box.hi[0])*.5,(box.lo[1]+box.hi[1])*.5];
 const zStep=depth/40,level=(cut-box.lo[2])/zStep,lower=Math.floor(level);
 const low=sundialCloakBand(hull,box.lo[2]+lower*zStep);
 const high=sundialCloakBand(hull,box.lo[2]+Math.min(40,lower+1)*zStep),blend=level-lower;
 function radius(ring,i){
  if(ring[i])return ring[i].radius;
  for(let d=1;d<ring.length/2;d++){
   const left=ring[(i-d+ring.length)%ring.length],right=ring[(i+d)%ring.length];
   if(left||right)return ((left||right).radius+(right||left).radius)/2;
  }
  return 0;
 }
 for(let i=0;i<low.length;i++){
  const angle=(i+.5)*2*Math.PI/low.length-Math.PI;
  const surface=radius(low,i)*(1-blend)+radius(high,i)*blend;
  if(surface<=0)continue;
  const wave=.5+.5*Math.sin(angle*7+time*2.7+.6*Math.sin(angle*3-time));
  const root=surface+inv*(3+5*wave),cos=Math.cos(angle),sin=Math.sin(angle);
  const point=(offset,ahead,twist=0)=>mountToWorld([
   center[0]+(root+offset*inv)*(twist?Math.cos(angle+twist):cos),
   center[1]+(root+offset*inv)*(twist?Math.sin(angle+twist):sin),cut+ahead*inv
  ],ship.pos,basis,ship.scale);
  const hot=point(2,3);
  r.glow(hot,'#7479f1',(5+10*wave)*strength);
  r.glow(point(7,5),'#272776',(18+15*wave)*strength);
  if(wave>.68)r.glow(point(1,-1),'#d4d9ff',(4+5*wave)*strength);
  // Each wisp lags on the exposed (+Z) side. Let it die at the actual bow.
  const extent=Math.min((box.hi[2]-cut)*ship.scale,38+90*wave);
  for(let j=1;j<=3;j++){
   const u=j/3;
   if(extent<12||wave<.16)break;
   r.glow(point(9+8*u,extent*u,.12*u*Math.sin(angle*3+time)),
    j===1?'#38378e':j===2?'#2e2e76':'#1a235d',(27+13*wave)*(1-.22*u)*strength);
  }
 }
}
