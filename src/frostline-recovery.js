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
 if(s.phase==='reveal'&&r.heard.includes('carrierBerth'))rescuePhase('berth');
 const transmitting=r.calls[0];
 if(!r.recall?.calls.length||radio?.orderBook!==r.recall)playFlightOrders(r,rescueTalk,recoveryCallSeconds);
 if(['homePursuit','askIvers','carrierInvitation'].includes(transmitting)&&r.heard.includes(transmitting)){
  if(transmitting==='askIvers')world=world.filter(e=>e.expeditionMark!==recoveryMouthName);
  selectExpedition();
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
 const leader=e.recoveryEscort===3||e.recoveryEscort===0||role==='ward'||role==='kade';
 if(!leader&&e.recoveryEscort!=null){
  const heavy=e.recoveryEscort>=3,captain=expeditionShip(heavy?'selvedge0':'cruiserEscort0')||expeditionShip('kade');
  followWingSlot(e,dt,frostlineWingOffset(badlandsSlots[e.recoveryEscort-(heavy?3:0)]),captain);return true;
 }
 if(!leader)return null;
 if(!r.heard.includes('homePursuit')){e.vel=[0,0,0];return true}
 if(r.mouthAt!=null&&e.recoveryEscort!=null){
  const target=expeditionShip('helmstead');
  if(target&&dist(e.pos,target.pos)>600){steerPatrol(e,target.pos,460,dt);return true}
  return false;
 }
 const angles={kade:[80,50,100],ward:[-120,-30,130],cruiserEscort0:[40,180,80],selvedge0:[-180,-160,100]};
 const target=s.phase==='berth'||s.phase==='reveal'?frostlineRecovery():slateSurveyPoint(...recoveryMouthFix);
 const stop=r.mouthAt==null?3900:360,axis=V.unit(V.sub(rescueGate().pos,target));
 steerPatrol(e,V.add(V.add(target,V.mul(axis,stop)),angles[role]),480,dt);return true;
}
function carrierHullStrike(e,bolt,point=bolt.pos){
 const r=p.mission?.expeditionState?.prisonReturn;
 if(!r||r.revealAt==null||r.clock-r.revealAt<2||!e.recoveryCapital||e.expeditionRole==='helmstead'||getE(bolt.source)!==laneRoutePort(ferryName))return;
 r.breaches??={};
 if(r.breaches[e.expeditionRole]!=null)return;
 r.breaches[e.expeditionRole]=r.clock;effect3D('detonation',point,e.r*.45);save();
}
const recoveryCallSeconds={homePursuit:8.16,homeCapital:4.64,holdPresident:9.12,askIvers:6.24,answerIvers:8.88,homeCover:4.24,carrierWake:6.24,carrierInvitation:9.68,carrierBerth:6.0,count:4.72};
