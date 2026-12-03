'use strict';

// The four warrant pairs and both Lantern pairs start at separate surveyed fixes.
const iceWings=[
 [-681,50,-4175],[-681,0,-4175],[-681,25,-4150],[-681,25,-4200],
 [2179,30,-28],[2179,15,-28]
];
// Caption-only flights leave time for the recorded line and the channel handoff.
const iceLineSeconds={
 wake:4.5,bound:6,shadows:4.4,bounty:6.8,answerWrit:6.7,driveOrder:5.9,beware:4.8,shelter:8.3,
 decline:5.6,join:5.4,receipt:7,invite:7.8,owe:3.6,lanternChart:9.3,mineLight:4.8,mineClear:7.5
};
const writNames=['Writ Seven','Writ Three','Writ Eight','Writ Nine','Writ Four','Writ Six','Writ Two','Writ Five'];
const lanternPilots=['Mair Bell','Lantern Two','Lantern Three','Lantern Four'];
function clearIcePatrols(fix){
 // System traffic is suspended within the twenty-kilometre mission bubble.
 world=world.filter(e=>e.mission||e.iceBattery!==undefined||!['traffic','enemy'].includes(e.kind)||dist(e.pos,fix)>=20000);
}
function buildIceInterception(s){
 const u=s.ice;clearIcePatrols(laneRoutePort('gate:New York').pos);
 outlawActor('kade','Nami Kade',6,[-8401,5,-10870],630,'Liberty Security Force',false,{icePilot:true});
 if(!u.muster)return;
 iceWings.forEach((fix,pair)=>{
  const hunter=pair<4,heading=hunter?[.9452,.0022,.3264,.002]:[.9126,.0165,.4085,-.0094];
  const {position,yaw,pitch}=surveyFormation(fix,heading,(x,y,z)=>[x,y,z]);
  for(let slot=0;slot<2;slot++){
   const index=(hunter?pair:pair-4)*2+slot;
   outlawActor((hunter?'wing':'cutter')+index,hunter?writNames[index]:lanternPilots[index],hunter?18:index?24:25,
    position(slot?[-45,0,14]:[0,0,0]),hunter?130:index?230:490,hunter?'Bounty Hunters Guild':'Lane Hackers',hunter,
    {yaw,pitch,icePilot:true,icePair:pair,passSlot:index,...(hunter?{gunIndex:2,gunSlots:2,turretSlots:0,fitClass:2}:{})});
  }
 });
}
function iceOpponent(e,s){
 const u=s.ice;if(!u.battle)return null;
 const ships=outlawGroup(),kade=outlawShip('kade');
 if(e.outlawFoe){
  // Three warrant pilots cover Rook, the other flights split between Kade and the cutters.
  if([0,1,4].includes(e.passSlot))return null;
  if(u.joined&&[3,6,7].includes(e.passSlot))return nearest(ships.filter(q=>q.outlawRole.startsWith('cutter')),e.pos)||kade;
  return kade;
 }
 if(e.outlawRole!=='kade'&&!u.joined)return null;
 return nearest(ships.filter(q=>q.outlawFoe),e.pos);
}
function flyIceInterception(e,s,dt){
 const u=s.ice,kade=outlawShip('kade');
 if(e.outlawRole==='kade'&&!u.battle){
  if(flight.auto===e.id&&flight.autoMode==='formation')steerPatrol(e,navigationPoint(laneRoutePort('Freeport 4')),u.hail?85:330,dt);
  else followWingSlot(e,dt,[50,0,-100]);
  return true;
 }
 if(e.outlawRole==='kade'&&u.battle&&dist(e.pos,flight.pos)>1250){steerPatrol(e,flight.pos,335,dt);return true}
 if(e.outlawFoe&&!u.battle){
  if(!u.sent){e.vel=[0,0,0];return true}
  const leader=e.icePair%2&&kade?kade:flight,basis=V.basis(leader.yaw,leader.pitch,leader.roll);
  const behind=e.icePair<2?-1000:500;
  const offset=u.hail?[e.icePair%2?75:-75,e.icePair<2?15:0,behind]:[0,0,-125];
  if(e.passSlot%2){offset[0]-=45;offset[2]+=14}
  steerPatrol(e,mountToWorld(offset,leader.pos,basis,1),Math.max(305,flight.speed+140),dt);return true;
 }
 if(!e.outlawFoe&&e.outlawRole!=='kade'&&!u.joined){
  if(!u.hail){e.vel=[0,0,0];return true}
  const offset=[(e.passSlot-1.5)*51,55,-290+e.passSlot%2*35];
  steerPatrol(e,mountToWorld(offset,flight.pos,flight.direction,1),Math.max(410,flight.speed+170),dt);return true;
 }
 const victim=iceOpponent(e,s)||(e.outlawFoe?flight:null);
 if(!victim){followWingSlot(e,dt,[55+55*(e.passSlot||0),20,-100]);return true}
 if(dist(e.pos,victim.pos)>690){steerPatrol(e,victim.pos,Math.max(265,e.outlawFoe?flight.speed+30:285),dt);return true}
 return false;
}
function saveIceHelm(u){
 if(!u.checkpoint&&u!==greyhavenApproach()||mode!=='flight'||p.port||transit)return;
 const target=getE(flight.auto);
 u.helm={role:target?.outlawRole||target?.lanternGuide,lane:target?.kind==='lane'?escortLaneMarker(target):null,port:['hole','gate'].includes(target?.kind)?target.kind+':'+target.destination:['station','planet'].includes(target?.kind)?target.name:null,mode:flight.autoMode,vel:flight.vel.slice(),
  throttle:flight.throttle,charge:flight.charge,cruise:flight.cruise};
}
function resumeIceHelm(){
 const state=p.mission?.outlaw,grey=greyhavenApproach(),u=grey||state?.ice||state?.raid,h=u?.helm;
 const home=step()?.refugeRoom==='lantern';
 if(!h||!grey&&((!home&&!state?.raid&&outlawStage()!=='hunters')||p.system!=='Magellan'))return;
 const target=h.lane?resolveEscortLane(h.lane):h.role?(home?world.find(e=>e.lanternGuide===h.role&&!e.docked):outlawShip(h.role)):h.port?laneRoutePort(h.port):null;
 if(target)maneuver(h.mode,target);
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
function updateIceInterception(s,dt){
 const u=s.ice,kade=outlawShip('kade'),gate=laneRoutePort('gate:New York');
 if(!u.checkpoint)u.checkpoint=shortcutCheckpoint();
 if(!kade)return;
 if(!u.met&&dist(flight.pos,kade.pos)<=2000){u.met=true;u.metAt=s.age;save()}
 if(!u.met||s.age-u.metAt<3)return;
 if(!u.muster){u.muster=true;buildIceInterception(s);queueFlightOrders(u,'wake','bound');save()}
 if(!u.sent&&dist(flight.pos,gate.pos)>1000){u.sent=true;save()}
 const hunters=outlawGroup().filter(e=>e.outlawFoe),lead=hunters[0],mair=outlawShip('cutter0');
 if(u.sent&&!u.hail&&lead&&dist(flight.pos,lead.pos)<=2000){
  u.hail=true;queueFlightOrders(u,'shadows','bounty','answerWrit');
  if(flight.auto===laneRoutePort('Freeport 4').id)manualFlight();
  focusId=lead.id;objectiveId=lead.id;save();
 }
 if(!u.battle&&u.heard.includes('answerWrit')){
  u.battle=true;u.battleAt=s.age;s.engaged=true;selectOutlawObjective();save();
 }
 if(u.battle&&hunters.length){
  if(s.age-u.battleAt>=5)queueFlightOrders(u,'driveOrder','beware');
  if(u.heard.includes('driveOrder')&&mair&&dist(flight.pos,mair.pos)<=4000){u.aidContact=true;queueFlightOrders(u,'shelter','decline','join','receipt')}
 }
 if(u.heard.includes('join')){u.joined=true;s.aided=true}
 if(u.hail&&hunters.length){
  const range=dist(flight.pos,kade.pos);
  u.separated=range>3000?(u.separated||0)+dt:0;
  u.far=u.battle&&range>6000?(u.far||0)+dt:0;
  const warnings=Math.min(2,Math.floor(u.separated/30));
  if(warnings>(u.warnings||0))notify('Return to Kade · warrant ships on your wing',4500);
  u.warnings=warnings;
  if(u.separated>=90||u.far>=10){loseIceWing('Lost contact with Kade in the ice field');return}
 }
 if(u.hail&&!hunters.length){
  // The survivors still have to meet the cutters if the player wins before they arrive.
  if(!u.joined&&mair&&dist(flight.pos,mair.pos)<4000){u.joined=true;s.aided=true}
  if(u.joined){
   queueFlightOrders(u,'invite','owe','lanternChart');
   if(u.heard.includes('lanternChart')){
    u.homeAge=0;p.lanternFour=true;p.lanternMissing=s.lost.filter(role=>role.startsWith('cutter'));
    snapshotOutlaws();progressStage();return;
   }
  }
 }
 playFlightOrders(u,wayfarerTalk,iceLineSeconds);s.cue=u.heard.length;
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
 const u=p.mission.outlaw.ice;if(u.homeAge<7){e.vel=V.mul(e.vel,Math.exp(-dt));e.pos=V.add(e.pos,V.mul(e.vel,dt));return}
 const frame=berthFrame(port),gap=dist(e.pos,frame.exit);
 if(u.berthOpen&&['cutter0','cutter2'].includes(e.lanternGuide)){
  const side=e.lanternGuide==='cutter0'?1:-1;
  const guard=V.add(frame.exit,V.add(V.mul(frame.axis,260),V.mul(frame.basis[0],side*450)));
  if(dist(e.pos,guard)<45){e.vel=V.mul(e.vel,Math.exp(-dt));return}
  steerLanternApproach(e,guard,Math.min(215,dist(e.pos,guard)),dt);return;
 }
 // Keep the arrival corridor clear for a pilot already holding at the approach light.
 const playerInbound=u.waiting||flight.auto===port.id&&flight.autoMode==='dock';
 if(playerInbound&&gap<950&&dist(flight.pos,frame.exit)<650){
  const slot=e.guideSlot,hold=mountToWorld([slot%2?240:-240,100+slot*28,330+slot*80],frame.exit,frame.basis,1);
  steerLanternApproach(e,hold,Math.min(170,dist(e.pos,hold)),dt);return;
 }
 if(u.berthOpen&&gap<110){startNpcPortVisit(e,port);return}
 const lead=world.find(q=>q.lanternGuide==='cutter0'&&!q.dead&&!q.docked);
 const relative=V.sub(frame.exit,e.pos),toward=V.unit(relative);
 const behind=V.dot(V.sub(flight.pos,e.pos),toward)<0&&dist(e.pos,flight.pos)>4000;
 if(!u.berthOpen&&behind){e.vel=[0,0,0];return}
 let goal=frame.exit;
 if(!u.berthOpen&&lead&&lead!==e){
  goal=mountToWorld([e.guideSlot*52,12,-90-e.guideSlot*50],lead.pos,V.basis(lead.yaw,lead.pitch,lead.roll),1);
 }
 const delta=V.sub(goal,e.pos),range=V.len(delta);
 const detour=range>1&&npcSceneryDetour(e,null,V.unit(delta),range);
 const speed=detour?110:u.berthOpen?Math.min(350,90+gap*.25):lead===e?330:390;
 steerLanternApproach(e,detour?V.add(e.pos,V.mul(detour,250)):goal,speed,dt);
}
function updateLanternClearance(dt){
 const u=p.mission?.outlaw?.ice;
 if(!u||step()?.refugeRoom!=='lantern'||p.port)return;
 u.homeAge=(u.homeAge||0)+dt;
 const port=laneRoutePort('Mactan Base'),kade=world.find(e=>e.lanternGuide==='kade'&&!e.dead);
 if(!port||!kade)return;
 if(kade.docked&&u.berthOpen){
  if(u.kadeDockedAt==null){u.kadeDockedAt=u.homeAge;save()}
  // One second switches the landing trigger; another 65 expires the berth offer.
  if(u.homeAge-u.kadeDockedAt>=66){
   recordLanternDeparture('outside');clearPortRequest();radio=null;AudioDeck.stopVoice();
   notify('Kade preparing to launch · Lantern collar reserved');progressStage();return;
  }
 }
 if(dist(kade.pos,port.pos)<3000){u.signalAt??=u.homeAge;queueFlightOrders(u,'mineLight','mineClear')}
 playFlightOrders(u,wayfarerTalk,iceLineSeconds);
 if(!u.berthOpen&&u.heard.includes('mineClear')){
  u.berthOpen=true;save();
  if(u.waiting){delete u.waiting;maneuver('dock',port)}
 }
}
function holdLanternBerth(port){
 const u=p.mission?.outlaw?.ice;
 if(!u||u.berthOpen||step()?.refugeRoom!=='lantern'||port?.name!=='Mactan Base')return false;
 if(dist(flight.pos,navigationPoint(port))>130&&dist(flight.pos,port.pos)>fieldRange(port))return false;
 u.waiting=true;flight.auto=null;flight.autoMode=null;flight.cruise=false;flight.charge=0;flight.throttle=0;
 notify('Lantern has your request · waiting for Kade and the returning cutters');return true;
}
