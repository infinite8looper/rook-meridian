'use strict';

// The four warrant pairs and both Lantern pairs start at separate surveyed fixes.
const iceWings=[
 [-681,50,-4175],[-681,0,-4175],[-681,25,-4150],[-681,25,-4200],
 [2179,30,-28],[2179,15,-28]
];
// Caption-only flights leave time for the recorded line and the channel handoff.
const iceLineSeconds={
 wake:4.5,bound:6,shadows:4.4,bounty:6.8,answerWrit:6.7,driveOrder:5.9,beware:4.8,shelter:8.3,
 decline:5.04,join:5.4,receipt:6.58,clearWrit:1.2,hiddenShaft:8.32,invite:7.8,owe:3.6,lanternChart:9.3,mineLight:4.8,mineClear:7.5
};
const writNames=['Writ Seven','Writ Three','Writ Eight','Writ Nine','Writ Four','Writ Six','Writ Two','Writ Five'];
const lanternPilots=['Mair Bell','Lantern Two','Lantern Three','Lantern Four'];
function clearIcePatrols(fix){
 // System traffic is suspended within the twenty-kilometre mission bubble.
 world=world.filter(e=>e.mission||e.iceBattery!==undefined||!['traffic','enemy'].includes(e.kind)||dist(e.pos,fix)>=20000);
}
// All eight named ships use MSN04_Bounty_Hunter_Medium. The unused difficult
// template carries the same weapons but selects another pilot personality.
function issuedIceFitting(cutter=false){
 const hull=U.ships.find(h=>h.registry===(cutter?'Dagger':'Piranha')),difficulty=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
 const guns=(cutter?['Hellflurry Mk I','Hellflurry Mk I','Hellflurry Mk I','Hellflurry Mk II']:
  ['Winchester Mk I','Gunslinger Mk II','Gunslinger Mk I']).map(name=>U.guns.findIndex(g=>g.registry===name));
 const shield=821*.15*difficulty,health=1800*.15*difficulty;
 return {model:hull.model,hullIndex:U.ships.indexOf(hull),npcHull:{...hull,powerPlant:texasNpcPower},
  health,maxHealth:health,shield,maxShield:shield,shieldType:cutter?'graviton':'molecular',pilotLevel:4,
  gunIndex:guns[0],gunSlots:guns.length,gunLoadout:guns,launcherIndex:null,missileStock:0,cmStock:20,cargo:{},
  ...(cutter?{cutterFit:true,cutterShield:{},turretLoadout:[U.guns.findIndex(g=>g.registry==='Hellflurry Mk I Turret')],disruptorStock:0}:
   {writFit:true,writShield:{},turretLoadout:[],disruptorIndex:U.secondaries.findIndex(w=>w.registry==='Wasp'),disruptorStock:5,mineStock:5})};
}
function iceStores(e){
 return {...(e.cutterFit?{cutterShield:e.cutterShield}:{writShield:e.writShield,disruptorStock:e.disruptorStock,mineStock:e.mineStock,mineDelay:e.mineDelay}),
  cmStock:e.cmStock,cmCooldown:e.cmCooldown};
}
function updateIceField(e,dt){
 const state=e.writShield||e.cutterShield;
 if(state){collapseNpcField(e,state);rechargeNpcField(e,state,.15,dt)}
}
function iceDispenser(e,type,spec=npcDispenserSpec(e,type)){
 return ordnanceRack(type,{pos:e.pos,direction:V.basis(e.yaw,e.pitch,e.roll),mineFeed:(e.lanternHeavy||e.commandFit||patrolDefenderFit(e)?20:5)-e.mineStock,countermeasureFeed:20-e.cmStock},spec,e.model,e.scale,vesselHullMesh(e),e.commandFit||patrolDefenderFit(e)?commandSeat(e,type):e.lanternHeavy?lanternSeat(e,type):undefined);
}
function flyWritMine(e,target,dt){
 e.mineDelay=Math.max(0,(e.mineDelay||0)-dt);
 if(!e.mineStock||e.fittingHealth?.mine===0||e.mineDelay||!pursuerInMineCone(e,target))return;
 const rack=iceDispenser(e,'mine'),spec=rack.spec;
 add('mine',spec.cartridge,rack.outlet,{owner:'npc',ownerId:e.id,damageOwner:combatAttackerId(e),mineSpec:spec,
  vel:V.add(e.vel,V.mul(rack.aft,spec.ejection)),armedAt:simTime,safeUntil:simTime+spec.ownerSafe,life:spec.lifetime,r:1.2,scale:.65});
 e.mineStock--;e.mineDelay=10;soundAt('mine',e.pos);
}
function buildIceInterception(s){
 const u=s.ice;clearIcePatrols(laneRoutePort('gate:New York').pos);
 outlawActor('kade','Nami Kade',6,[-8401,5,-10870],icePilotHull('kade'),'Liberty Security Force',false,{icePilot:true});
 if(!u.muster)return;
 iceWings.forEach((fix,pair)=>{
  const hunter=pair<4,heading=hunter?[.9452,.0022,.3264,.002]:[.9126,.0165,.4085,-.0094];
  const {position,yaw,pitch}=surveyFormation(fix,heading,(x,y,z)=>[x,y,z]);
  for(let slot=0;slot<2;slot++){
   const index=(hunter?pair:pair-4)*2+slot;
   const fitting=hunter?(u.warrantFit?issuedIceFitting():{gunIndex:2,gunSlots:2,turretSlots:0,fitClass:2}):u.cutterFit?issuedIceFitting(true):{};
   const role=(hunter?'wing':'cutter')+index;
   outlawActor(role,hunter?writNames[index]:lanternPilots[index],hunter?18:index?24:25,
    position(slot?[-45,0,14]:[0,0,0]),icePilotHull(role),hunter?'Bounty Hunters Guild':'Lane Hackers',hunter,
    {yaw,pitch,icePilot:true,icePair:pair,passSlot:index,...fitting});
  }
 });
}
function icePilotHull(role){
 if(role==='kade')return 630;
 if(role==='cutter0')return 490;
 return role.startsWith('cutter')?230:130;
}
function iceProtectedFraction(e){
 const u=p.mission?.outlaw?.ice,role=e.outlawRole||e.lanternGuide;
 if(!u||!role)return 0;
 let fraction=0;
 if(u.firstShot){
  // A pilot who challenges the warrant can already lose cutters in the battle.
  if(e.icePilot&&(role==='kade'||role==='cutter0'||!e.outlawFoe&&!u.joined))fraction=.1;
 }else if(role==='kade'||role.startsWith('cutter')&&!u.heard.includes('mineClear'))fraction=.1;
 else if(role==='wing0'&&u.sent&&!u.hail)fraction=.01;
 return fraction;
}
function storyFittingFloor(e,player){
 if(e.escortFit)return sphereDispenserFloor(e,player);
 if(e.commandFit){
  const s=p.mission?.outlaw;
  if(s?.collector&&p.beckfordDestroyed)return 1;
  return .1;
 }
 if(e.larchFit)return larchProtectedFraction(e);
 if(e.icePilot||e.lanternGuide)return iceProtectedFraction(e);
 return 0;
}
function protectIceHull(e,previousHull){
 const fraction=iceProtectedFraction(e);
 // Original SetInvincible caps hull loss. It never repairs pre-existing damage.
 if(fraction)e.health=Math.max(e.health,Math.min(previousHull,e.maxHealth*fraction));
}
function iceOpponent(e,s){
 const u=s.ice;if(!u.battle)return null;
 const ships=outlawGroup(),kade=outlawShip('kade');
 if(e.outlawFoe){
  // Three warrant pilots cover Rook, the other flights split between Kade and the cutters.
  if([0,1,4].includes(e.passSlot))return null;
  const answered=u.heard.includes('receipt')||u.joined&&s.lost.includes('wing0')&&!u.calls.includes('receipt');
  if(answered&&[3,6,7].includes(e.passSlot))return nearest(ships.filter(q=>q.outlawRole.startsWith('cutter')),e.pos)||kade;
  return kade;
 }
 if(e.outlawRole!=='kade'&&!u.joined)return null;
 return nearest(ships.filter(q=>q.outlawFoe),e.pos);
}
// The four formation leaders get separate Follow orders. The donor hulls
// face local -Z; Rook's +Z nose also reverses their local X axis.
const iceFollowSeats=[[75,15,1000],[-75,0,1000],[75,0,-500],[-75,15,-500]];
function followIceSeat(e,leader,seat,dt){
 const axes=leader.direction||V.basis(leader.yaw,leader.pitch,leader.roll);
 const point=mountToWorld(seat,leader.pos,axes,1);
 steerPatrol(e,point,Math.max(305,V.len(leader.vel)+140),dt);
}
function approachIcePilot(e,u,dt,cruise){
 const arrivals=u.arrivals??={};
 if(arrivals[e.icePair]||dist(e.pos,flight.pos)<2000){
  arrivals[e.icePair]=true;e.vel=[0,0,0];advanceNpcCruise(e,dt,false);return;
 }
 advanceNpcCruise(e,dt,cruise);
 steerPatrol(e,flight.pos,e.cruise?410:305,dt);
}
function flyIceInterception(e,s,dt){
 const u=s.ice,kade=outlawShip('kade');
 updateIceField(e,dt);
 if(u.departure){guideSurveyedLantern(e,laneRoutePort('Mactan Base'),dt);return true}
 if(e.outlawRole==='kade'&&!u.battle){
  if(flight.auto===e.id&&flight.autoMode==='formation')steerPatrol(e,navigationPoint(laneRoutePort('Freeport 4')),u.hail?85:330,dt);
  else followWingSlot(e,dt,[-50,0,100]);
  return true;
 }
 if(e.outlawRole==='kade'&&u.battle&&dist(e.pos,flight.pos)>1250){steerPatrol(e,flight.pos,335,dt);return true}
 if((e.outlawFoe&&!u.battle)||(!e.outlawFoe&&e.outlawRole!=='kade'&&!u.joined)){
  const active=e.outlawFoe?u.sent:u.hail;
  if(!active){e.vel=[0,0,0];return true}
  const captain=e.passSlot%2&&outlawShip((e.outlawFoe?'wing':'cutter')+(e.passSlot-1));
  if(captain){
   advanceNpcCruise(e,dt,!!(captain.cruise||captain.cruiseCharge));
   followIceSeat(e,captain,[45,0,-14],dt);
  }else if(e.outlawFoe&&u.hail){
   followIceSeat(e,e.icePair%2&&kade?kade:flight,iceFollowSeats[e.icePair],dt);
  }else approachIcePilot(e,u,dt,!e.outlawFoe);
  return true;
 }
 const victim=iceOpponent(e,s)||(e.outlawFoe?flight:null);
 if(e.writFit&&u.battle&&victim)flyWritMine(e,victim,dt);
 if(!victim){followWingSlot(e,dt,[55+55*(e.passSlot||0),20,-100]);return true}
 if(dist(e.pos,victim.pos)>690){steerPatrol(e,victim.pos,Math.max(265,e.outlawFoe?flight.speed+30:285),dt);return true}
 return false;
}
function iceContactRef(e){
 if(e?.outlawRole||e?.lanternGuide)return {role:e.outlawRole||e.lanternGuide};
 if(e?.kind==='lane')return {lane:escortLaneMarker(e)};
 if(e&&['hole','gate'].includes(e.kind))return {port:e.kind+':'+e.destination};
 if(e&&['station','planet'].includes(e.kind))return {port:e.name};
}
function resolveIceContact(ref,home){
 if(ref?.role)return home?world.find(e=>e.lanternGuide===ref.role&&!e.docked&&!e.dead):outlawShip(ref.role);
 if(ref?.lane)return resolveEscortLane(ref.lane);
 if(ref?.port)return laneRoutePort(ref.port);
}
function saveIceHelm(u){
 if(!u.checkpoint&&u!==greyhavenApproach()||mode!=='flight'||p.port||transit)return;
 const locked=target();
 u.helm={...iceContactRef(getE(flight.auto)),focus:locked?iceContactRef(locked):null,mode:flight.autoMode,vel:flight.vel.slice(),
  throttle:flight.throttle,charge:flight.charge,cruise:flight.cruise};
}
function resumeIceHelm(){
 const state=p.mission?.outlaw,grey=greyhavenApproach(),u=grey||state?.ice||state?.raid,h=u?.helm;
 const home=step()?.refugeRoom==='lantern';
 if(!h||!grey&&((!home&&!state?.raid&&outlawStage()!=='hunters')||p.system!=='Magellan'))return;
 const course=resolveIceContact(h,home);
 if(course)maneuver(h.mode,course);
 if(h.focus===null)focusId=null;
 else {const locked=resolveIceContact(h.focus,home);if(locked)focusId=locked.id}
 Object.assign(flight,{vel:h.vel.slice(),speed:V.len(h.vel),throttle:h.throttle,charge:h.charge,cruise:h.cruise});
}
function challengeIceWing(e){
 const s=p.mission?.outlaw,u=s?.ice;if(!u||!e.outlawFoe||u.battle)return;
 u.sent=u.hail=u.battle=s.engaged=true;u.battleAt=s.age;u.firstShot=true;
 queueFlightOrders(u,'shadows','bounty','answerWrit');
 if(flight.auto===laneRoutePort('Freeport 4').id)manualFlight();
 selectOutlawObjective();save();
}
function loseIceWing(reason){
 if(mode==='dead')return;
 flight.iceFailure=reason;mode='dead';AudioDeck.stopVoice();deathPage();
}
function retryIceInterception(){
 const point=outlawState().ice.checkpoint;
 delete p.mission.outlaw;radio=null;AudioDeck.stopVoice();p.loc=point;
 spawnLocal(true);enterFlight();restoreShortcutPilot(point);
 outlawState().ice.checkpoint=point;selectOutlawObjective();save();
}
function beginIceDeparture(s){
 const u=s.ice;
 if(u.departure)return;
 u.departure=true;u.departureAt=s.age;u.homeAge=0;
 repairWayfarerHull(outlawShip('kade'),.7);
 // The victory trigger does not cancel transmissions already sent.
 queueFlightOrders(u,'clearWrit','invite','owe','lanternChart');
 p.lanternFour=true;p.lanternMissing=s.lost.filter(role=>role.startsWith('cutter'));
 save();
}
// 1030 arms the four-kilometre sighting and the five-second warrant order
// separately. Later speakers are requested only after the previous call ends.
function updateIceBattleCalls(u,age,mair){
 if(!u.battle)return;
 // Seven can fall between Bell's challenge and his reply, or before
 // the first demand if Rook opened fire. Let a transmission already on
 // the air finish (including a saved recording), but never start another.
 const sevenLost=p.mission.outlaw.lost.includes('wing0');
 if(sevenLost){
  const playing=radio?.orderBook===u?radio.flightOrder:u.orderRecording?.key;
  for(let i=u.calls.length-1;i>=0;i--){
   const key=u.calls[i];
   if(key!==playing&&wayfarerTalk[key]?.[0]==='Writ Seven')u.calls.splice(i,1);
  }
 }
 if(!u.departure&&!u.aidContact&&mair&&dist(flight.pos,mair.pos)<4000){
  u.aidContact=true;queueFlightOrders(u,'shelter');
 }
 if(!sevenLost&&age-u.battleAt>=5)queueFlightOrders(u,'driveOrder');
 if(!sevenLost&&u.heard.includes('shelter'))queueFlightOrders(u,'decline');
 if(u.heard.includes('decline')||sevenLost&&u.heard.includes('shelter')&&!u.calls.includes('decline'))queueFlightOrders(u,'join');
 if(u.heard.includes('join')){u.joined=true;if(!sevenLost)queueFlightOrders(u,'receipt')}
}
function finishIceOrder(u,key){
 if(key==='lanternChart'&&u.heard.includes('clearWrit'))u.chartEndedAt=u.homeAge;
}
function playIceOrders(u){
 if(u.chartEndedAt!=null&&u.homeAge-u.chartEndedAt>=5)queueFlightOrders(u,'hiddenShaft');
 playFlightOrders(u,wayfarerTalk,iceLineSeconds,finishIceOrder);
}
function updateIceInterception(s,dt){
 const u=s.ice,kade=outlawShip('kade'),gate=laneRoutePort('gate:New York');
 if(!u.checkpoint)u.checkpoint=shortcutCheckpoint();
 if(!kade)return;
 if(!u.met&&dist(flight.pos,kade.pos)<2000){u.met=true;u.metAt=s.age;save()}
 if(!u.met||s.age-u.metAt<3)return;
 if(!u.muster){u.cutterFit=true;u.warrantFit=true;u.muster=true;buildIceInterception(s);queueFlightOrders(u,'wake','bound');save()}
 if(!u.sent&&dist(flight.pos,gate.pos)>1000){u.sent=true;save()}
 const hunters=outlawGroup().filter(e=>e.outlawFoe),lead=outlawShip('wing0'),mair=outlawShip('cutter0');
 if(!hunters.length){
  updateIceBattleCalls(u,s.age,mair);
  beginIceDeparture(s);u.homeAge+=dt;
  playIceOrders(u);
  if(u.heard.includes('invite')){snapshotOutlaws();progressStage()}
  return;
 }
 if(u.sent&&!u.hail&&lead&&dist(flight.pos,lead.pos)<2000){
  u.hail=true;queueFlightOrders(u,'shadows','bounty','answerWrit');
  if(flight.auto)manualFlight();
  objectiveId=lead.id;if(!target())focusId=lead.id;save();
 }
 if(!u.battle&&u.heard.includes('answerWrit')){
  u.battle=true;u.battleAt=s.age;s.engaged=true;selectOutlawObjective();save();
 }
 updateIceBattleCalls(u,s.age,mair);if(u.joined)s.aided=true;
 if(u.hail){
  const range=dist(flight.pos,kade.pos);
  u.separated=range>3000?(u.separated||0)+dt:0;
  u.far=u.battle&&range>6000?(u.far||0)+dt:0;
  const warnings=Math.min(2,Math.floor(u.separated/30));
  if(warnings>(u.warnings||0))notify('Return to Kade · warrant ships on your wing',4500);
  u.warnings=warnings;
  if(u.separated>=90||u.far>=10){loseIceWing('Lost contact with Kade in the ice field');return}
 }
 playIceOrders(u);s.cue=u.heard.length;
}

function steerLanternApproach(e,goal,speed,dt){
 const delta=V.sub(goal,e.pos),range=V.len(delta);
 if(range>1){
  const direction=V.mul(delta,1/range),conflict=trafficConflict(flight,e,direction,speed,Math.min(range,320),false,45);
  if(conflict){
   if(conflict.yield){e.vel=[0,0,0];return}
   const offset=V.sub(conflict.center,e.pos),closest=V.add(e.pos,V.mul(direction,V.dot(offset,direction)));
   const lateral=V.sub(closest,conflict.center),side=V.len(lateral)>1?V.unit(lateral):V.basis(e.yaw,e.pitch)[0];
   goal=V.add(conflict.center,V.mul(side,conflict.radius+65));speed=Math.min(speed,160);
  }
 }
 steerPatrol(e,goal,speed,dt);
}
function guideSurveyedLantern(e,port,dt){
 const u=p.mission.outlaw.ice,role=e.lanternGuide||e.outlawRole;
 const lead=outlawShip('cutter0')||world.find(q=>q.lanternGuide==='cutter0'&&!q.dead&&!q.docked);
 if(!u.berthOpen&&lead&&lead!==e&&role!=='kade'){
  const captain=role==='cutter3'&&(outlawShip('cutter2')||world.find(q=>q.lanternGuide==='cutter2'&&!q.dead&&!q.docked));
  const seat=role==='cutter1'||captain?[45,0,-14]:[-100,0,0];
  followIceSeat(e,captain||lead,seat,dt);return;
 }
 const kadeWaiting=role==='kade'&&u.kadeDockOrderAt!=null&&u.homeAge-u.kadeDockOrderAt<30;
 if(u.homeAge<7||kadeWaiting){e.vel=V.mul(e.vel,Math.exp(-dt));e.pos=V.add(e.pos,V.mul(e.vel,dt));return}
 const frame=berthFrame(port),gap=dist(e.pos,frame.exit);
 if(u.berthOpen&&['cutter0','cutter2'].includes(e.lanternGuide)){
  const side=e.lanternGuide==='cutter0'?1:-1;
  const guard=V.add(frame.exit,V.add(V.mul(frame.axis,260),V.mul(frame.basis[0],side*450)));
  if(dist(e.pos,guard)<45){e.vel=V.mul(e.vel,Math.exp(-dt));return}
  steerLanternApproach(e,guard,Math.min(215,dist(e.pos,guard)),dt);return;
 }
 // Keep the arrival corridor clear for a pilot already holding at the approach light.
 const playerInbound=u.waiting||flight.auto===port.id&&flight.autoMode==='dock'||flight.sequence?.kind==='dock'&&flight.sequence.port===port;
 if(playerInbound&&gap<950&&dist(flight.pos,frame.exit)<650){
  const slot=e.guideSlot,hold=mountToWorld([slot%2?240:-240,100+slot*28,330+slot*80],frame.exit,frame.basis,1);
  steerLanternApproach(e,hold,Math.min(170,dist(e.pos,hold)),dt);return;
 }
 if(u.berthOpen&&gap<110){startNpcPortVisit(e,port);return}
 const goal=frame.exit,relative=V.sub(goal,e.pos),toward=V.unit(relative);
 const tether=role==='cutter0'?(outlawShip('kade')||world.find(q=>q.lanternGuide==='kade')||flight):flight;
 const behind=V.dot(V.sub(tether.pos,e.pos),toward)<0&&dist(e.pos,tether.pos)>4000;
 if(!u.berthOpen&&behind){e.vel=[0,0,0];return}
 const delta=V.sub(goal,e.pos),range=V.len(delta);
 const detour=range>1&&npcSceneryDetour(e,null,V.unit(delta),range);
 const speed=detour?110:u.berthOpen?Math.min(350,90+gap*.25):lead===e?330:390;
 steerLanternApproach(e,detour?V.add(e.pos,V.mul(detour,250)):goal,speed,dt);
}
function lanternPilotCleared(u){
 // Before the two proximity triggers were split, signalAt recorded Kade’s arrival.
 return u.pilotBerthOpen??(u.signalAt!=null||!!u.berthOpen);
}
function updateLanternClearance(dt){
 const u=p.mission?.outlaw?.ice;
 if(!u||step()?.refugeRoom!=='lantern'||p.port)return;
 u.homeAge=(u.homeAge||0)+dt;
 const port=laneRoutePort('Mactan Base'),kade=world.find(e=>e.lanternGuide==='kade'&&!e.dead);
 if(!port||!kade)return;
 // An already armed approach or EtherComm can finish after the invitation.
 if(u.departureAt!=null)updateIceBattleCalls(u,u.departureAt+u.homeAge,world.find(e=>e.lanternGuide==='cutter0'&&!e.dead&&!e.docked));
 if(kade.docked&&u.berthOpen){
  if(u.kadeDockedAt==null){u.kadeDockedAt=u.homeAge;save()}
  // One second switches the landing trigger; another 65 expires the berth offer.
  if(mode!=='approach'&&u.homeAge-u.kadeDockedAt>=66){
   recordLanternDeparture('outside');clearPortRequest();radio=null;AudioDeck.stopVoice();
   notify('Kade preparing to launch · Lantern collar reserved');progressStage();return;
  }
 }
 u.pilotBerthOpen=lanternPilotCleared(u);
 let changed=false;
 if(!u.pilotBerthOpen&&dist(kade.pos,port.pos)<3000){u.pilotBerthOpen=true;changed=true}
 if(u.pilotBerthOpen&&u.waiting){delete u.waiting;maneuver('dock',port);changed=true}
 if(u.signalAt==null&&dist(flight.pos,port.pos)<2000){
  u.signalAt=u.homeAge;queueFlightOrders(u,'mineLight','mineClear');changed=true;
 }
 playIceOrders(u);
 // Give Rook first refusal. If Bell has asked for one flash and Rook
 // stays silent, Kade answers for the wing before Bell confirms the count.
 if(radio?.orderBook===u&&radio.flightOrder==='mineClear')u.flashRequestAt??=u.homeAge;
 if(u.replyAt==null&&u.guideFlashAt==null&&u.homeAge-u.flashRequestAt>=1.55){
  u.guideFlashAt=u.homeAge;changed=true;
  log('Lantern lookout · Kade flashed the hoist lamp for our flight.');
 }
 kade.signalFlash=u.homeAge-u.guideFlashAt<.8;
 if(!u.berthOpen&&u.heard.includes('mineClear')){
  u.berthOpen=true;u.kadeDockOrderAt=u.homeAge;changed=true;
 }
 if(changed)save();
}
function holdLanternBerth(port){
 const u=p.mission?.outlaw?.ice;
 if(!u||step()?.refugeRoom!=='lantern'||port?.name!=='Mactan Base')return false;
 if(lanternPilotCleared(u))return false;
 if(dist(flight.pos,navigationPoint(port))>130&&dist(flight.pos,port.pos)>fieldRange(port))return false;
 u.waiting=true;flight.auto=null;flight.autoMode=null;flight.cruise=false;flight.charge=0;flight.throttle=0;
 notify('Lantern has your request · waiting for Kade to reach the mine');return true;
}
