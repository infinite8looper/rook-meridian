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
 burst(V.add(lab.pos,V.mul(collectorSocket(1),lab.r*.82)),'#ffb45e',32,39);soundAt('explosion',lab.pos,{size:165});
 placeBeckfordWreck();log('Beckford went off the air. Van Esch stayed at the pressure door.');save();
}
// A severed collector has two pipe stubs. All positions are measured on
// the fitted drum, in the same local frame as its boom root.
function collectorSocket(index){
 const a=.4+index*2*Math.PI/3;
 // Just outside the copper seam on the .462 saddle face. The beam
 // crosses its centre, so the return pipe tears along the near edge.
 const x=Math.cos(a),z=Math.sin(a),edge=index===0?.074:-.074;
 return [x*.470-z*edge,.124,z*.470+x*edge];
}
function collectorRuptureLight(){
 const s=p.mission?.outlaw,u=s?.collector;
 if(!u||u.struck==null||s.leg!=='siege')return;
 const t=s.age-u.struck-15;
 if(t< -15||t>=5)return;
 const point=collectorSocket(1);
 const flash=t<0?0:Math.exp(-t*3.4);
 const pos=V.add(beckfordSite(),V.mul(point,83*.82+10));
 const pulse=.82+.12*Math.sin(t*21)+.06*Math.sin(t*57);
 return {pos,reach:(t<0?15:35+90*flash)*pulse*(1-smoothStep(clamp(t/5,0,1)))};
}
// Deterministic parcels leave the pipe along its axis. Their diameter
// grows with distance and they dilute as they expand into vacuum.
function collectorVent(r,at,axis,t,strength,seed){
 if(t<=0||strength<=0||!r.card)return;
 const normal=V.unit(axis),side=V.unit(V.cross([0,1,0],normal)),up=V.cross(normal,side);
 for(let i=0;i<14;i++){
  const phase=t*.93+i/14+seed,cycle=Math.floor(phase),age=phase-cycle;
  if(age>t*.93)continue;
  const angle=cycle*1.95+2.4*i+seed,len=age*(32+5*Math.sin(angle));
  const spread=V.add(V.mul(side,Math.cos(angle)),V.mul(up,Math.sin(angle)));
  const direction=V.add(normal,V.mul(spread,.115));
  const pos=V.add(at,V.mul(direction,len)),alpha=strength*(1-age)**2;
  if(alpha<.006)continue;
  r.card('vent-smoke/'+i%3,pos,2+len*.83,angle+age*.47,i%2?1:-1,.88*alpha);
  if(i%2===0)r.glow(pos,[alpha*.33,alpha*.43,alpha*.49],2+len*.52);
 }
}
function drawCollectorTrauma(e,r,rot,range){
 if(range>2400)return;
 const torn=e.collectorFragment,scale=torn?e.scale:e.r*.82;
 const s=p.mission?.outlaw,u=s?.collector;
 const t=torn?p.beckfordWreckAge:u?.struck!=null?s.age-u.struck-15:null;
 const point=q=>mountToWorld(q,e.pos,rot,scale);
 if(torn&&!e.salvaged)r.glow(point([0,-.342,.576]),'#ffa960',1.8+.54*Math.sin(t*3));
 if(t==null||t>11||!Number.isFinite(t))return;
 const pressure=torn?1-smoothStep(clamp(t/6,0,1)):smoothStep(clamp((t+15)/9,0,1));
 const top=point([.28,.61,-.043]);
 collectorVent(r,top,rot[0].map((x,i)=>x+.35*rot[1][i]+.36*rot[2][i]),t+15,.68*pressure,2);
 const leak=point(collectorSocket(1));
 collectorVent(r,leak,[-.89,.55,.43],t+15,pressure,4);
 if(torn){
  collectorVent(r,point([-.247,-.216,.411]),[-.8,-.42,.58],t,pressure*.88,7);
 }
 for(let k=0;k<3;k++){
  if(!torn&&k!==1)continue;
  const socket=collectorSocket(k),at=point(socket);
  const axis=V.unit(V.sub(at,e.pos)),right=V.unit(V.cross(rot[1],axis));
  // Canvas particles are additive after the opaque pass. Do not draw
  // an explosion from the far side of the drum through the windows.
  if(!r.gl&&r.cam&&V.dot(axis,V.sub(r.cam.eye,at))<0)continue;
  const main=k===1,heat=torn?1-smoothStep(clamp(t/(main?9:5),0,1)):.55*pressure;
  if(heat<.001)continue;
  const fire=heat*(.89+.075*Math.cos(19*t+k)+.035*Math.sin(52*t));
  const front=V.add(at,V.mul(axis,1.3));
  r.glow(front,[1.3*fire,.48*fire,.073*fire],main?11:6);
  r.glow(front,[1,.85,.52],(main?5.8:2.6)*fire);
  if(torn&&t<1.4&&r.card){
   const a=t/1.4;
   r.card('art/fx-detonation.webp',front,(main?35:16)*(.20+.80*(1-Math.exp(-6*a))),.74*k+.11*a,k%2?1:-1,(1-a)**2,true);
  }
  // White-hot swarf cools through amber. Streak length is the distance
  // travelled during a short exposure, not the distance from the breach.
  const total=main?(r.gl?72:32):13;
  for(let i=0;i<total;i++){
   const cycle=(t+15)*1.32+i/total+k*.21,age=cycle-Math.floor(cycle);
   if(torn?age>t*1.32:age>(t+15)*1.32||i%3)continue;
   const seed=13.9*i+2.13*Math.floor(cycle)+7*k;
   const dir=V.add(axis,V.add(V.mul(right,.68*Math.sin(seed)),V.mul(rot[1],.59*Math.cos(seed*1.43))));
   const speed=(main?54:32)*(.72+.28*Math.cos(seed*2.1))*(torn?1:.42);
   const tip=V.add(front,V.mul(dir,age*speed)),a=fire*(1-age);
   if(a<.032)continue;
   r.glow(tip,[a*1.7,a*(.87-.46*age),a*.22],.24+.43*a);
   if(i%3===0&&a>.11&&r.beam){
    const tail=V.sub(tip,V.mul(dir,speed*Math.min(age,.048)));
    r.beam(tail,tip,a>.52?'#ffd280':a>.27?'#db7830':'#743918',.07);
   }
  }
 }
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
 if(u.struck!=null&&elapsed>=7&&elapsed<19&&!u.skippedFinal)return 'final';
 if(!u.skippedOpening&&s.age<Math.min(40,(u.openingEnd??Infinity)))return 'opening';
 return '';
}
// A relay cuts between fixed tracks. Never fly a camera from Rook's
// windshield through the hull, or bind the shot to a dying cruiser.
function collectorCamera(chase,shot){
 const s=outlawState(),lab=beckfordSite(),final=shot==='final';
 const age=final?s.age-s.collector.struck-7:s.age;
 const {clientWidth:w,clientHeight:h}=renderer.canvas||{};
 const aspect=w/h||16/9,margin=Math.max(1,(final?1.51:16/9)/aspect,h?1+clamp((620-h)/1200,0,.28):1);
 const frame=(eye,at,tangent,kind)=>({...lookAt(eye,at,2*Math.atan(tangent*margin)),collectorShot:kind,closeupDetail:true});
 const front=!final&&outlawShip('inspect0');
 if(front&&age<10){
  // The inspection lead occupies the near left, with the laboratory
  // beyond the starboard wing. Hold the whole six-ship line in world space.
  const sight=V.unit(V.sub(lab,front.pos)),right=V.unit(V.cross([0,1,0],sight));
  const u=age/10,point=(x,y,z)=>mountToWorld([x,y,z],front.pos,[right,[0,1,0],sight],1);
  return frame(point(29-2*u,12-6*u,-81+20*u),point(17+6*u,0,30),.361,'inspection');
 }
 const lead=!final&&outlawShip('cruiser0');
 if(lead&&age>=10&&age<21){
  // Inquest is under way now. Pan across her bow towards her escorts.
  const bearing=V.unit(V.sub(lab,lead.pos)),right=V.unit(V.cross([0,1,0],bearing));
  const point=(x,y,z)=>mountToWorld([x,y,z],lead.pos,[right,[0,1,0],bearing],1);
  const u=(age-10)/11;
  return frame(point(-96+42*u,31-13*u,91+33*u),point(17,1,-12),.335,'inquest');
 }
 // Three dish centres, the forward pod and two drum rims from the
 // 1672 × 941 guide constrain this azimuth, height and lens. Leave a
 // margin below for subtitles and pull back as the trusses come free.
 const release=final?smoothStep(clamp((age-7.45)/4.55,0,1)):0;
 const angle=final?-.435+.008*age:-.26-.014*(age-21);
 const radius=final?3.16-.034*age+.96*release:3.9-.028*(age-21);
 const height=final?.90-.019*age+.20*release:1.22-.019*(age-21);
 const point=(x,y,z)=>V.add(lab,V.mul([x,y,z],83*.82));
 const aim=final?-.022-.04*release:-.075;
 return frame(point(radius*Math.sin(angle),height,radius*Math.cos(angle)),point(0,aim,0),final?.355:.37,final?'hull':'collar');
}
function collectorLights(linear,eye,sector){
 const colors={ambient:[.037,.046,.061],rays:[
  {axis:V.unit([-.92,.44,-.2]),rgb:[1.43,.97,.56]},
  {axis:V.unit([.65,.20,-.82]),rgb:[.50,.66,.99]},
  {axis:V.unit([.49,-.58,.64]),rgb:[.085,.069,.06]}
 ]};
 if(!linear){
  colors.ambient=colors.ambient.map(Math.sqrt);
  for(const r of colors.rays)r.rgb=r.rgb.map(x=>Math.sqrt(x)*.72);
 }
 return {sample:(pos,gl)=>dist(pos,eye)<1250?colors:sector?.sample(pos,gl)};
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
