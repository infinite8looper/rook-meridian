'use strict';

const collectorCruiserSlots=[[0,0,0],[100,0,300],[-100,0,300],[-55,50,188],[55,50,189],[-110,60,225],[110,60,225],[-165,70,263],[165,70,262]];
const collectorFighterSlots=[[0,0,0],[-45,0,14],[45,0,14],[-90,0,26],[90,0,26],[-135,0,40]];
const collectorPilotGrades={line:'mdemde',inspect:'mdmmmm',reserve:'dmm',reserve2:'dmm'};
const collectorWingNames={line:'Inquest escort',inspect:'Shear',reserve:'Tern',reserve2:'Petrel'};
const collectorFlights=[
 ['line',[-14909,0,76651],[.5503,.0271,-.8344,.0148],collectorCruiserSlots],
 ['inspect',[-10551,35,77570],[.851571,0,-.524240,0],collectorFighterSlots],
 ['reserve',[-14909,-200,76651],[.5503,.0271,-.8344,.0148],collectorFighterSlots.slice(0,3)],
 ['reserve2',[-14909,-300,76551],[.5503,.0271,-.8344,.0148],collectorFighterSlots.slice(0,3)]
];
function buildCollectorFleet(s){
 const navy='Liberty Navy';
 const station=laneRoutePort('Beckford Research Station');
 if(s.collector.fittedPatrol&&station)station.damageId=s.collector.stationDamageId??=combatAttackerId(station);
 if(!s.departed)outlawActor('kade','Nami Kade',6,slateSurveyPoint(-10257,100,77336),630,'Liberty Security Force',false,{maxShield:110});
 for(const [group,fix,heading,slots] of collectorFlights){
  const patrol=s.collector.fittedPatrol;
  const form=patrol?defenderFormation(fix,heading):surveyFormation(fix,heading);
  slots.forEach((offset,i)=>{
   const cruiser=group==='line'&&i<3,slot=group==='line'&&!cruiser?i-3:i;
   const {position,yaw,pitch,roll}=form;
   const role=cruiser?'cruiser'+i:group+slot;
   const name=cruiser?'CNS '+['Inquest','Docket','Assize'][i]:collectorWingNames[group]+' '+(slot+1);
   if(outlawShip(role)||s.lost.includes(role))return;
   const gear=cruiser?{collectorCruiser:true,maxShield:45,capital:true,blockadeFoe:true,escapeBattery:true,gunIndex:reliefGunIndex(),r:40,scale:17,vesselClass:'Naval cruiser'}:
    {...(patrol?issueCordonFighter(collectorPilotGrades[group][slot]):{}),vesselClass:'Naval heavy fighter'};
   outlawActor(role,name,cruiser?35:gear.model??6,position(offset),cruiser?1400:gear.health??136,navy,true,{yaw,pitch,roll:roll||0,collectorWing:group,passSlot:slot,...gear});
  });
 }
}
function breakBeckford(lab){
 if(p.beckfordDestroyed)return;
 p.beckfordDestroyed=true;p.beckfordWreckAge=0;lab.dead=true;
 effect3D('detonation',lab.pos,165);burst(lab.pos,'#ffb45e',55,90);soundAt('explosion',lab.pos,{size:165});
 placeBeckfordWreck();log('Beckford went off the air. Van Esch stayed at the pressure door.');save();
}
function collectorImpact(e,b,point){
 const s=p.mission?.outlaw,u=s?.collector;
 if(!u||!e.beckford||!outlawStage()||p.beckfordDestroyed)return false;
 const source=getE(b.source);
 if(source?.collectorCruiser){effect3D('detonation',point,10);soundAt('explosion',point,{size:12})}
 if(source?.outlawRole==='cruiser0'&&u.hits<2){
  u.hits++;
  if(u.hits===2){u.struck=s.age;log('Beckford · the Inquest’s second salvo breached the collector hull.')}
  save();
 }
 return true;
}
// M04 gives the player five seconds of friendly standing at the final camera,
// then neutral standing. The second fifteen-second timer starts at the fuse.
function collectorPilotVibe(s){
 if(!s?.collector?.attack)return 'Neutral';
 if(s.pursuit)return 'Hostile';
 const elapsed=s.age-s.collector.struck;
 if(s.collector.struck==null||elapsed<7)return 'Hostile';
 return elapsed<12?'Friendly':'Neutral';
}
// The projector can already be damaged leaving Hearth. Keep the warning
// and the gate queue on the physical contact display during radio calls.
function collectorFormationRisk(e){
 const s=p.mission?.outlaw;
 return e?.outlawRole==='kade'&&s?.collector?.attack&&!s.open&&s.collector.struck==null&&
  flight.auto===e.id&&flight.autoMode==='formation';
}
function collectorReturnRange(s,kade){
 if(!s.collector?.attack||s.open||!kade||kade.dead||kade.docked||p.beckfordDestroyed)return 0;
 const range=dist(flight.pos,kade.pos);
 return range>2500?range:0;
}
function collectorReadout(e){
 const s=p.mission?.outlaw;
 if(!s?.collector||p.system!==p.mission.system)return '';
 if(collectorFormationRisk(e))return '<small>UNDER FIRE · KEEP MOVING</small>';
 if(!s.open||e.kind!=='gate'||e.destination!=='Magellan')return '';
 if(s.collector.cleared)return '<small>CLEARED TO CROSS</small>';
 if(s.collector.waiting)return '<small>QUEUED · KADE FIRST</small>';
 return s.collector.atGate?'<small>KADE AT GATE</small>':'<small>LEAD KADE HERE</small>';
}
function collectorChallengeArmed(s){
 return p.beckfordDestroyed&&s.collector.struck!=null&&s.age-s.collector.struck>=30;
}
function startCollectorPursuit(s){
 if(s.pursuit||!collectorChallengeArmed(s))return false;
 s.pursuit=true;
 if(s.collector.gaveUp)s.collector.pursuitAfterRecall=true;
 return true;
}
function collectorPlayerHit(e){
 const s=p.mission?.outlaw;
 if(e?.collectorWing&&s?.collector&&startCollectorPursuit(s))save();
}
function completeCollectorOrder(u,key){
 const s=p.mission?.outlaw;
 if(key==='gate'&&s?.collector===u)startCollectorPursuit(s);
}
function collectorFighterTarget(e,s){
 const u=s.collector;if(!u.attack)return null;
 const candidates=[],kade=outlawShip('kade'),station=laneRoutePort('Beckford Research Station');
 const range=q=>q&&dist(q.pos,e.pos)<=5000;
 if(collectorPilotVibe(s)==='Hostile'&&range(flight))candidates.push(flight);
 if((!p.beckfordDestroyed||s.pursuit)&&range(kade))candidates.push(kade);
 if(!candidates.length&&!p.beckfordDestroyed&&range(station))candidates.push(station);
 return choosePatrolTarget(e,candidates,...(p.beckfordDestroyed?[6,9]:[2,3]));
}
function flyCollectorPursuit(e,s,dt){
 const u=s.collector;
 const recalled=u.gaveUp&&(e.collectorWing==='line'||e.collectorWing==='inspect');
 const assigned=e.collectorWing==='line'||e.collectorWing==='inspect'&&e.passSlot<4;
 if(recalled&&!(assigned&&u.pursuitAfterRecall)){
  flyRecoveryGoto(e,beckfordSite(),500,dt);return true;
 }
 if(collectorPilotVibe(s)!=='Hostile'){
  if(e.cordonFit&&!p.beckfordDestroyed)return false;
  coastRecoveryShip(e,dt);return true;
 }
 if(!s.pursuit||!assigned)return false;
 // The cruiser GotoShip precedes its station sphere. Fighter wings
 // receive their 700 m guard sphere before the go-to order.
 const finished=u.cruiserApproached?.includes(e.outlawRole);
 const captain=e.collectorWing==='inspect'?'cruiser0':e.passSlot<3?'cruiser1':'cruiser2';
 const center=e.collectorCruiser?(finished?beckfordSite():null):outlawShip(captain)?.pos;
 let goal=flight.pos;
 if(center){
  const radius=e.collectorCruiser?(e.passSlot+1)*1000:700,offset=V.sub(goal,center);
  if(V.len(offset)>radius)goal=V.add(center,V.mul(V.unit(offset),radius));
 }
 const pace=e.collectorCruiser?20+10*e.passSlot:70;
 const clearance=10+pilotModelRadius()+e.r;
 const reached=approachPrisonFix(e,goal,center&&goal!==flight.pos?0:clearance,pace,dt);
 if(reached&&e.collectorCruiser&&!finished)(u.cruiserApproached??=[]).push(e.outlawRole);
 if(e.collectorCruiser)updateDefenseBattery(e,flight,dt);
 else{
  e.fire=Math.max(0,e.fire-dt);prepareNpc(e);
  updateNpcEquipment(e,V.unit(V.sub(flight.pos,e.pos)),dt,flight);fireCombatSalvo(e,flight.pos,null,dt);
 }
 return true;
}
function collectorOpponent(e,s){
 const u=s.collector;if(!u.attack)return null;
 if(e.collectorCruiser)return !p.beckfordDestroyed&&u.heard.includes('final')?laneRoutePort('Beckford Research Station'):null;
 if(e.outlawRole==='kade')return null;
 if(e.cordonFit){const victim=collectorFighterTarget(e,s);return victim===flight?null:victim}
 // Two patrol leaders engage the player. The rest cover the station, the cruisers and Kade.
 if(e.collectorWing==='inspect'&&e.passSlot%3===0||s.pursuit&&e.collectorWing==='line'&&e.passSlot===0)return null;
 return outlawShip('kade');
}
function moveCollectorShip(e,s,dt){
 const u=s.collector,lab=beckfordSite(),gate=surveyGate('Magellan'),gateFix=slateSurveyPoint(-15623,0,84268);
 if(e.outlawRole==='kade'){
  if(u.leadEscape&&p.beckfordDestroyed&&!u.atGate&&!(u.waiting&&collectorChallengeArmed(s))){
   if(collectorChallengeArmed(s))followWingSlot(e,dt,[-50,0,50]);
   else{
    const firstEscort=outlawShip('line0');
    if(firstEscort)flyRecoveryGoto(e,firstEscort.pos,500,dt);else coastRecoveryShip(e,dt);
   }
   return true;
  }
  if(s.open){
   const entering=u.heard.includes('firstThrough');
   const goal=entering?gate.pos:u.atGate?navigationPoint(gate):gateFix;
   steerPatrol(e,goal,335,dt);
   if(entering&&dist(e.pos,gate.pos)<80){rememberCommandCrossing(e);effect3D('jump',e.pos,30);e.docked=true;s.departed=true;save()}
  }else if(u.onTop&&u.heard.includes('stay')&&dist(e.pos,lab)>115)steerPatrol(e,V.add(lab,[76,65,18]),70,dt);
  else{
   const rival=u.attack&&outlawGroup().find(q=>q.collectorWing==='inspect'&&dist(q.pos,e.pos)<650);
   if(rival){e.fire=Math.max(0,e.fire-dt);prepareNpc(e);updateNpcEquipment(e,V.unit(V.sub(rival.pos,e.pos)),dt,rival);fireCombatSalvo(e,rival.pos,rival,dt)}
   e.vel=[0,0,0];
  }
  return true;
 }
 if(u.struck!=null&&s.age-u.struck>=7&&flyCollectorPursuit(e,s,dt))return true;
 if(e.collectorCruiser){
  const delta=V.sub(e.pos,lab),range=V.len(delta),stationRange=[480,690,810][e.passSlot];
  if(u.advancing&&range>stationRange+1)steerPatrol(e,V.add(lab,V.mul(V.unit(delta),stationRange)),55,dt);
  else e.vel=[0,0,0];
  const victim=collectorOpponent(e,s);
  if(victim)updateDefenseBattery(e,victim,dt);
  return true;
 }
 if(!u.attack){e.vel=[0,0,0];return true}
 if(e.collectorWing==='reserve2'&&s.age<u.attackAt+15){e.vel=[0,0,0];return true}
 if(e.cordonFit&&(e.collectorWing==='reserve'||e.collectorWing==='reserve2')){
  const distance=dist(e.pos,lab);
  if(!e.cordonFit.atCollector){
   e.cordonFit.atCollector=flyRecoveryGoto(e,lab,800,dt);
   if(!e.cordonFit.atCollector)return true;
  }else if(distance>3000){flyRecoveryGoto(e,lab,3000,dt);return true}
 }
 if(e.collectorWing==='line'&&!u.close){
  const lead=outlawShip('cruiser0');
  if(lead){
   const slot=collectorCruiserSlots[e.passSlot+3],[x,y,z]=slot;
   steerPatrol(e,mountToWorld(e.cordonFit?[-x,y,-z]:slot,lead.pos,V.basis(lead.yaw,lead.pitch,lead.roll),1),120,dt);return true;
  }
 }
 const victim=e.cordonFit?collectorFighterTarget(e,s):collectorOpponent(e,s)||flight;
 if(!victim){coastRecoveryShip(e,dt);return true}
 if(dist(e.pos,victim.pos)>680){steerPatrol(e,victim.pos,245,dt);return true}
 return false;
}
function collectorCameraShot(s){
 if(!s?.collector||outlawStage()!=='siege'||p.system!==p.mission.system)return '';
 const u=s.collector,elapsed=s.age-u.struck;
 if(elapsed>=7&&elapsed<19&&!u.skippedFinal)return 'final';
 if(!u.skippedOpening&&s.age<Math.min(40,(u.openingEnd??Infinity)))return 'opening';
 return '';
}
function collectorCamera(chase,shot){
 const s=outlawState(),u=s.collector,lab=beckfordSite(),front=outlawShip('inspect0'),lead=outlawShip('cruiser0');
 const toward=V.unit(V.sub(lead?.pos||slateSurveyPoint(-14909,0,76651),lab)),side=V.unit(V.cross(toward,[0,1,0]));
 const age=shot==='final'?s.age-u.struck-7:s.age;
 const opening=shot==='opening'&&front,near=opening?front.pos:lab;
 const sight=opening?V.unit(V.sub(lab,near)):toward;
 const focus=opening?V.mix(near,lab,.44):lab;
 const eye=opening?V.add(near,V.add(V.mul(sight,-90),V.add(V.mul(V.unit(V.cross(sight,[0,1,0])),32-age*.35),[0,14,0]))):
  V.add(lab,V.add(V.mul(side,290+age*5),V.add(V.mul(toward,100),[0,80,0])));
 const blend=smoothStep(clamp(age/1.1,0,1))*(shot==='final'?smoothStep(clamp((12-age)/1.1,0,1)):smoothStep(clamp((Math.min(40,u.openingEnd??Infinity)-age)/1.1,0,1)));
 return blendCamera(chase,lookAt(eye,focus,.86),blend);
}
function rememberCollectorHelm(u){
 if(!flight.collectorHelm||p.port||transit)return;
 const lab=laneRoutePort('Beckford Research Station');
 if(lab?.collectorBattery)u.labBattery={batteries:lab.batteries,batteryReload:lab.batteryReload,batteryTube:lab.batteryTube,fire:lab.fire};
 const goal=getE(flight.auto);
 u.helm={role:goal?.outlawRole,gate:goal?.destination,mode:flight.autoMode,vel:flight.vel.slice(),throttle:flight.throttle,cruise:flight.cruise,charge:flight.charge};
}
function resumeCollectorHelm(){
 const u=p.mission?.outlaw?.collector;if(!u||outlawStage()!=='siege'||p.system!==p.mission.system)return;
 flight.collectorHelm=true;
 const h=u.helm;if(!h)return;
 const e=h.role?outlawShip(h.role):h.gate?surveyGate(h.gate):null;
 if(e)maneuver(h.mode,e);
 Object.assign(flight,{vel:h.vel.slice(),speed:V.len(h.vel),throttle:h.throttle,cruise:h.cruise,charge:h.charge});
}
function retryCollectorSiege(){
 const point=p.mission.outlaw.collector.checkpoint;
 delete p.mission.outlaw;p.beckfordDestroyed=false;delete p.beckfordWreckAge;
 radio=null;AudioDeck.stopVoice();p.loc=point;spawnLocal(true);enterFlight();restoreShortcutPilot(point);
 delete flight.collectorLost;
 flight.collectorHelm=true;outlawState().collector.checkpoint=point;selectOutlawObjective();save();notify('Beckford departure restored');
}
function updateCollectorAssault(s,dt){
 const u=s.collector,kade=outlawShip('kade'),lab=laneRoutePort('Beckford Research Station'),lead=outlawShip('cruiser0');
 if(!p.beckfordDestroyed)u.leadEscape=true;
 if(!u.checkpoint){u.checkpoint=shortcutCheckpoint();flight.collectorHelm=true;save()}
 queueFlightOrders(u,'identify','seize','manifest','claim','target','recognition','fire');
 if(!u.advancing&&(s.age>=10||s.lost.some(id=>id.startsWith('inspect')))){u.advancing=true;save()}
 if(!u.attack&&u.heard.includes('fire')){u.attack=true;u.attackAt=s.age;queueFlightOrders(u,'stay','batteries');save()}
 if(lead&&dist(lead.pos,beckfordSite())<=3000)u.close=true;
 if(u.attack&&u.close)queueFlightOrders(u,'cruisers');
 const second=outlawShip('cruiser1');
 if(second&&dist(second.pos,beckfordSite())<=1500)u.onTop=true;
 if(u.attack&&u.onTop)queueFlightOrders(u,'pickup','refuse','read','final');
 const stationAlert=u.attack&&(!u.fittedPatrol||s.age>=(u.attackAt??0)+7);
 if(lab&&stationAlert&&!lab.collectorBattery){
  Object.assign(lab,{collectorBattery:true,gunIndex:reliefGunIndex(),fire:1},u.labBattery);
 }
 if(lab&&stationAlert&&u.hits<2){
  const attackers=outlawGroup().filter(e=>e.collectorWing==='inspect');
  const rival=attackers.sort((a,b)=>dist(a.pos,lab.pos)-dist(b.pos,lab.pos))[0];
  if(rival)updateDefenseBattery(lab,rival,dt);
 }
 if(u.hits===2){
  const age=s.age-u.struck;
  if(age>=10)queueFlightOrders(u,'breach');
  if(lab){lab.reachDamage=clamp(.35+age*.042,.35,.98);if(age>=15)breakBeckford(lab)}
 }
 if(p.beckfordDestroyed){
  queueFlightOrders(u,'silent');
  if(collectorChallengeArmed(s))queueFlightOrders(u,'surrender','gate','pursuitOrder');
  if(!s.open&&(u.leadEscape||u.heard.includes('silent'))){
   if(u.leadEscape&&kade&&flight.auto===kade.id&&flight.autoMode==='formation')manualFlight();
   s.open=true;selectOutlawObjective();save();
  }
  // Older slots can hold the completed line before its mission order was applied.
  if(!s.pursuit&&u.heard.includes('gate')&&startCollectorPursuit(s))save();
  const fix=slateSurveyPoint(-15623,0,84268),distance=dist(flight.pos,fix);
  if(distance<5000&&!u.gaveUp){u.gaveUp=true;save()}
  // The chart fix can sit almost a kilometre from the physical ring.
  // A queued pilot cannot tow a wingmate the last leg to that fix.
  if(kade){
   const gate=surveyGate('Magellan');
   const remaining=Math.min(dist(kade.pos,fix),u.waiting&&gate&&collectorChallengeArmed(s)?dist(kade.pos,gate.pos):Infinity);
   if(remaining<1950)queueFlightOrders(u,'figures');
   if(remaining<800&&!u.atGate){u.atGate=true;repairWayfarerHull(kade,.7);queueFlightOrders(u,'crossing','firstThrough');save()}
  }
  if(!u.cleared&&s.departed&&u.heard.includes('firstThrough')){
   u.cleared=true;save();if(u.waiting){delete u.waiting;maneuver('dock',surveyGate('Magellan'))}
  }
 }
 const range=p.beckfordDestroyed?dist(flight.pos,slateSurveyPoint(-15623,0,84268)):kade?dist(flight.pos,kade.pos):0;
 const limit=p.beckfordDestroyed?12000:6000;
 // Hand back the cockpit before the last half-kilometre. This also
 // protects saves made mid-shot with an outbound burn still set.
 if(!p.beckfordDestroyed&&range>5500&&collectorCameraShot(s)==='final')u.skippedFinal=true;
 if(range>limit){flight.collectorLost=true;mode='dead';AudioDeck.stopVoice();deathPage();return}
 if(!p.beckfordDestroyed&&range>2500&&!u.warned){u.warned=true;notify('Return to Kade · Beckford escort range 6 km',4500)}
 if(range<2200)u.warned=false;
 playFlightOrders(u,wayfarerTalk,undefined,completeCollectorOrder);
 if(u.heard.includes('target'))u.openingEnd??=s.age+1.1;
 s.cue=u.heard.length;
}
