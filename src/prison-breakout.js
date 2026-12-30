'use strict';

// Formation offsets use the ships' local axes on the original Frostline chart.
const prisonRally=[64935,226,27866];
const prisonReservePositions=[[68986,135,32596],[68954,135,32511],[68922,135,32426],[68890,135,32361],[68868,135,32280]];
const prisonFlights=[
 ['picket','Ward patrol',[62470,200,13390],[-.35,0,.85,0],5,false,'strider'],
 ['chaser','Ward pursuit',[66280,300,19100],[1,0,.05,0],3,false,'player'],
 ['outer','West gate watch',[55520,0,34495],[.7,0,-.7,0],2,false,'player'],
 ['north','North gate watch',[64300,200,32300],[.7,0,.7,0],3,true,'player'],
 ['high','High gate watch',[67060,1500,31310],[.85,0,.35,0],3,true,'strider']
];
function prisonFormation(fix,heading){return surveyFormation(fix,heading,(x,y,z)=>[x,y,z])}
function buildPrisonBlockade(s){
 const r=s.prisonEscape,light=selvedgeLoadout(false),heavy=selvedgeLoadout(true);
 for(const [prefix,name,fix,heading,count,armoured,assignment] of prisonFlights){
  const formation=prisonFormation(fix,heading),gear=armoured?heavy:light;
  for(let i=0;i<count;i++)rescueActor(prefix+i,name+' '+(i+1),U.ships[gear.hullIndex].model,formation.position(badlandsSlots[i]),armoured?350:245,true,
   {...gear,yaw:formation.yaw,pitch:formation.pitch,prisonPursuit:assignment,prisonHold:['outer','north','high'].includes(prefix),passSlot:i});
 }
 const heading=tidehavenBearing([.8,0,.6,0]);
 for(const [i,pos] of [[65480,-150,33800],[65225,150,34045]].entries()){
  rescueActor('block'+i,i?'CNS October':'CNS Old Republic',36,pos.slice(),6100,true,{faction:'Liberty Navy',vesselClass:'Blockade ship',capital:true,rescueCapital:true,prisonBlockship:true,blockadeFoe:true,yaw:heading.yaw,r:139,scale:61,gunIndex:reliefGunIndex(true)});
 }
 if(r.warnedAt!=null)rescueActor('prisonGunboat','Directorate gunboat Absalom',35,[64700,0,33945],2800,true,
  {vesselClass:'Directorate gunboat',prisonGunboat:true,capital:true,gunboat:true,blockadeFoe:true,r:45,scale:24,gunIndex:reliefGunIndex(true),faction:'Rheinland Military'});
 if(r.uncloakedAt!=null){
  const shape=prisonFormation(r.contacts,[.7,0,-.7,0]),gun=U.guns.findIndex(g=>g.name==='Ghost Current');
  for(let i=0;i<5;i++)rescueActor('choirPursuit'+i,'Choir pursuit '+(i+1),38,r.pursuitWaves?prisonReservePositions[i].slice():shape.position(badlandsSlots[i]),280,true,
   {prisonPursuit:'player',prisonContact:i,passSlot:i,gunIndex:gun,gunSlots:3,gunLoadout:[gun,gun,gun],faction:'Nomads',cloak:i%2&&r.clock-r.uncloakedAt<1?1:0});
 }
}
function recordPrisonDeparture(){
 const s=expeditionState();if(!s.prisonEscape||s.prisonCheckpoint)return;
 // Retry starts 335 metres beyond the ward. A normal save keeps the live launch trajectory.
 snapshotExpedition();
 const point=JSON.parse(JSON.stringify(p)),formation=prisonFormation([65165,0,15065],[.0401,.0177,.9966,-.0693]);
 const up=V.unit(V.sub(formation.position([0,1,0]),formation.position([0,0,0]))),axes=V.basis(formation.yaw,formation.pitch);
 point.loc={pos:formation.position([0,0,0]),yaw:formation.yaw,pitch:formation.pitch,roll:Math.atan2(-V.dot(up,axes[0]),V.dot(up,axes[1])),controlBank:0};
 point.mission.expeditionState.prisonEscape.helm={vel:[0,0,0],throttle:0,charge:0,cruise:false};
 s.prisonCheckpoint=point;savePrisonLaunchRecord(point);save();
}
// The blockade and the open gate are ten minutes past the launch. Keep a
// second retry there, with the launch still on offer behind it.
function recordPrisonGate(s){
 if(!s.prisonCheckpoint)return;
 save();
 const launch=s.prisonCheckpoint;
 const point=JSON.parse(JSON.stringify(p,(key,value)=>key==='prisonCheckpoint'||key==='prisonGateCheckpoint'?undefined:value));
 const r=point.mission.expeditionState.prisonEscape;
 delete r.recall;delete r.recallFailed;
 // A pilot who arrived nearly dead still gets a ship that can finish the run.
 point.hull=maxHull();point.shield=maxShield();
 for(const stock of ['bots','bats','missiles'])if(launch[stock]>=0)point[stock]=Math.max(point[stock]||0,launch[stock]);
 s.prisonGateCheckpoint=point;save();
}
function retryPrisonGate(){
 const launch=p.mission.expeditionState.prisonCheckpoint;
 retryExpeditionFlight('prisonGateCheckpoint');
 p.mission.expeditionState.prisonCheckpoint=launch;save();
}
function updatePrisonBreakout(s,dt){
 const r=s.prisonEscape;r.clock+=dt;
 if(r.secondPair&&!expeditionShips().some(e=>e.prisonContact!=null)){
  // The captured gate keeps scrambling a fresh flight until the convoy leaves the system.
  const roles=Array.from({length:5},(_,i)=>'choirPursuit'+i);
  s.lost=s.lost.filter(role=>!roles.includes(role));
  for(const role of roles){delete s.ships[role];if(p.mission.expeditionHull)delete p.mission.expeditionHull[role]}
  r.pursuitWaves=(r.pursuitWaves||0)+1;buildPrisonBlockade(s);save();
 }
 if(s.phase!=='start'&&s.phase!=='run'){updatePrisonGateBattle(s);return true}
 if(s.phase==='start'){queueFlightOrders(r,'wardOutbound','wakeLights');rescuePhase('run')}
 const cruiser=expeditionShip('strider'),range=dist(cruiser.pos,prisonGatePosition());
 if(range<15000&&r.warnedAt==null){
  r.warnedAt=r.clock;queueFlightOrders(r,'wardGunboat');buildPrisonBlockade(s);save();
 }
 if(r.heard.includes('wardGunboat')){
  r.warningEnded??=r.clock;
  if(r.clock-r.warningEnded>=4&&r.uncloakedAt==null){
   r.uncloakedAt=r.clock;r.contacts=V.add(cruiser.pos,V.mul(V.basis(cruiser.yaw)[0],2000));buildPrisonBlockade(s);save();
  }
 }
 if(r.uncloakedAt!=null&&r.clock-r.uncloakedAt>=1&&!r.secondPair){
  r.secondPair=true;
  for(const e of expeditionShips())if(e.prisonContact!=null)e.cloak=0;
  queueFlightOrders(r,'wardContact','blue','insideScreen','holdWakes');save();
 }
 if(range<8000&&r.heard.includes('holdWakes')){
  r.blockedAt=r.clock;queueFlightOrders(r,'gateSilhouette','downriverBridge','guardDownriver','gateCrossfire');rescuePhase('blockade');recordPrisonGate(s);return true;
 }
 playPrisonEscapeOrders(r);return true;
}
function playPrisonEscapeOrders(r){
 if(r.calls[0]==='gateRecall'||r.recall?.calls.length&&radio?.orderBook===r.recall)return;
 playFlightOrders(r,rescueTalk,prisonEscapeTimes,finishPrisonEscapeOrder);
}
function finishPrisonEscapeOrder(run,key){
 if(run===p.mission?.expeditionState?.prisonEscape&&(key==='wakeLights'||key==='guardDownriver'))selectExpedition();
}
function updatePrisonEscapeRecall(s){
 const r=s.prisonEscape;if(r.recallFailed)return;
 const heard=key=>r.heard.includes(key);
 const reason=heard('gatePassage')?24187
  :heard('guardDownriver')&&!heard('manualHelm')?24197
  :heard('wakeLights')&&r.blockedAt==null?24185:0;
 if(reason&&!s.prisonCheckpoint){
  // A migrated airborne pilot can retry the flight they actually had.
  save();const previous=JSON.parse(JSON.stringify(p));
  delete previous.mission.expeditionState.prisonEscape.recall;
  s.prisonCheckpoint=previous;
 }
 // Older flights queued one Greyfin warning in the main dialogue. Transfer
 // a recording already in progress and count a completed one only once.
 if(r.calls.includes('gateRecall')||heard('gateRecall')){
  if(reason===24197&&!r.recall){
   r.recall={reason,calls:r.calls.filter(key=>key==='gateRecall'),heard:r.heard.filter(key=>key==='gateRecall')};
   if(r.orderRecording?.key==='gateRecall')r.recall.orderRecording=r.orderRecording;
  }
  if(r.orderRecording?.key==='gateRecall')delete r.orderRecording;
  if(radio?.orderBook===r&&radio.flightOrder==='gateRecall'){
   if(reason===24197)radio.orderBook=r.recall;
   else{AudioDeck.stopVoice();radio=null}
  }
  r.calls=r.calls.filter(key=>key!=='gateRecall');r.heard=r.heard.filter(key=>key!=='gateRecall');
 }
 const gate=reason!==24197,speaker=reason===24187?'ward':'kade',leader=getE(flight.auto)?.expeditionRole;
 // Juni and King form one wing outbound, then both explicitly break it during com_0812.
 const joined=flight.autoMode==='formation'&&(leader===speaker||reason===24185&&leader==='ward');
 const key=reason===24185?'prisonReturnCourseRecall':gate?'prisonReturnExitRecall':'gateRecall';
 updateMissionRecall(r,reason,gate?rescueGate():expeditionShip('strider'),reason===24185?8000:gate?1:6000,key,joined);
}
function prisonPursuitTarget(e){
 const r=p.mission.expeditionState.prisonEscape;
 if(r.lostAt!=null&&!r.heard.includes('gap'))return expeditionShip('strider')||expeditionShip('selvedge0');
 // Two of the five interceptors peel off to pin the cruiser and its
 // screen. Ace keeps the concentrated attack on the pilot.
 if(r.lostAt==null&&e.prisonContact%2===1&&prefs.difficulty!=='Ace'){
  const cover=expeditionShip(e.prisonContact===1?'strider':'selvedge0');
  if(cover)return cover;
 }
 if(r.blockedAt!=null&&e.prisonHold&&e.passSlot%2===0)return expeditionShip('tender')||expeditionShip('kade');
 return e.prisonPursuit==='strider'?expeditionShip('strider'):null;
}
// All three launches use the Frostline side of the return gate. Put
// each one on its own chord before crossing the last stretch of ice.
function steerPrisonBoat(e,dt){
 const slot=rescueGateOffset([(e.rescueBoat-1)*24,0,0]);
 if(slot[2]-e.pos[2]>165.1){
  // Spend only the travel time to the alignment point. The boat keeps
  // moving on the final leg even if both legs fit in the same tick.
  const entry=V.add(slot,[0,0,-165]),time=dist(entry,e.pos)/165;
  if(!steerPatrol(e,entry,165,dt)||dt<=time)return false;
  dt-=time;
 }
 return steerPatrol(e,slot,165,dt);
}
function enterPrisonGate(e,dt){
 const gate=rescueGate();if(!gate)return false;
 const offset=V.sub(gate.pos,flight.pos);
 if(transit?.e!==gate&&(flight.auto!==gate.id||flight.autoMode!=='dock'||V.len(offset)>1400))return false;
 // Project the pilot's run onto the gate normal. The escorts lead in
 // staggered seats so they can change sides before reaching the rim.
 const axis=transit?.axis||gateTravelAxis(gate,offset,flight.direction[2]);
 const guide={id:'pilot',pos:V.sub(gate.pos,V.mul(axis,V.dot(offset,axis))),vel:V.mul(axis,V.dot(flight.vel,axis)),
  direction:V.basis(Math.atan2(axis[0],axis[2]),Math.asin(axis[1]))};
 const start=e.pos;
 followWingSlot(e,dt,e.expeditionRole==='kade'?[-18,0,130]:[18,0,70],guide);
 clearFoldWing(e,start,dt);
 return true;
}
function movePrisonBreakout(e,s,dt){
 if(s.phase==='open'&&(e.expeditionRole==='kade'||e.expeditionRole==='ward')&&enterPrisonGate(e,dt))return true;
 const start=e.pos,moved=steerPrisonBreakout(e,s,dt);
 // The patrols converge on a common victim from beyond weapons range.
 // Keep spacing during that approach as well as the close combat pass.
 // Greyfin's final run and the lifeboat routes have their own clearances.
 if(moved&&e.pos!==start&&!e.structure&&!e.capital&&e.rescueBoat==null)clearFoldWing(e,start,dt,rescueGate());
 return moved;
}
function steerPrisonBreakout(e,s,dt){
 const r=s.prisonEscape,role=e.expeditionRole,lead=expeditionShip('strider');
 if(e.prisonPursuit){
  if(e.prisonHold&&r.blockedAt==null||e.cloak>=.99){e.vel=[0,0,0];return true}
  const target=prisonPursuitTarget(e)||flight,range=dist(e.pos,target.pos);
  if(range>(target===flight?800:1500)){steerPatrol(e,target.pos,range>2200?595:370,dt);return true}
  return false;
 }
 if(e.prisonWatch||e.prisonBlockship||e.prisonGunboat){
  if(role==='block0'&&r.blockedAt!=null&&dist(e.pos,[65000,-150,33591])>300)steerPatrol(e,[65000,-150,33591],65,dt);
  else if(e.prisonGunboat&&r.blockedAt!=null&&lead&&dist(e.pos,lead.pos)>1500){
   // Absalom stops at firing range while Greyfin keeps advancing.
   // Approach on the near flank so the cruiser can pass its bow.
   const flank=e.pos[0]<lead.pos[0]?-620:620;
   steerPatrol(e,V.add(lead.pos,[flank,0,0]),265,dt);
  }
  else e.vel=[0,0,0];
  const victim=e.prisonBlockship&&r.blockedAt!=null?(r.ramAt!=null?lead:expeditionShip('tender'))||flight:rescueVictim(e)||flight;if(dist(victim.pos,e.pos)<1800)updateDefenseBattery(e,victim,dt);
  return true;
 }
 if(!['start','run'].includes(s.phase)){
  if(e.rescueCapital){
   const victim=rescueVictim(e);if(victim)updateDefenseBattery(e,victim,dt);
   const target=expeditionShip('block1');
   if(role==='strider'&&r.ramAt!=null&&target){
    const range=dist(e.pos,target.pos);
    if(range<1000&&r.ramAxis){
     closeGreyfin(e,target,r,dt);
    }else steerPatrol(e,target.pos,r.heard.includes('turnAway')?125:48,dt);
    return true;
   }
   if(role==='tender'&&r.finalAt!=null){e.vel=V.mul(e.vel,Math.exp(-dt*.9));e.pos=V.add(e.pos,V.mul(e.vel,dt));return true}
   steerPatrol(e,rescueGateOffset(role==='strider'?[-240,100,-3950]:[340,120,-1250]),role==='strider'?150:185,dt);return true;
  }
  if(e.escortSlot!=null||e.watchSlot!=null){
   if(rescueVictim(e))return false;
   // The watch and cruiser escorts have independent seat numbers.
   const slot=e.watchSlot!=null?[(e.watchSlot-1.5)*58,-95,-180]:[(e.escortSlot-1)*58,95,-210];
   followWingSlot(e,dt,slot,lead||expeditionShip('kade'));return true;
  }
  return null;
 }
 if(r.clock<3){e.vel=[0,0,0];return true}
 if(e===lead||role==='kade'||role==='selvedge0'){
  const v=V.unit(V.sub(prisonPosition(),prisonRally)),offset=role==='strider'?[0,0,0]:role==='kade'?[95,-35,145]:[-170,75,-100];
  const goal=V.add(V.add(prisonRally,V.mul(v,460)),offset);
  steerPatrol(e,goal,Math.min(485,115+(r.clock-3)*20),dt);return true;
 }
 if(role==='ward')followWingSlot(e,dt,[45,0,-14],expeditionShip('kade'));
 else if(e.watchSlot!=null)followWingSlot(e,dt,frostlineEscortOffset(e),expeditionShip('selvedge0')||lead);
 else if(role==='tender'||e.escortSlot!=null)followWingSlot(e,dt,frostlineEscortOffset(e),lead);
 else return null;
 return true;
}
function prisonHullHit(e,s){
 const r=s.prisonEscape;
 if(r.blockedAt==null||e.expeditionRole!=='tender')return;
 e.health=Math.max(1,e.health);
 if(r.finalAt!=null)return;
 r.tenderHits=(r.tenderHits||0)+1;
 if(r.tenderHits===3){r.fireAt=r.clock;queueFlightOrders(r,'downriverHit');save()}
}
function losePrisonShip(s,role,size,blast=size){
 const e=expeditionShip(role);if(!e)return;
 effect3D('detonation',e.pos,blast);burst(e.pos,'#ffc588',38,size*.7);soundAt('explosion',e.pos,{size});
 e.dead=true;delete s.ships[role];if(!s.lost.includes(role))s.lost.push(role);
}
// The after compartment feeds the second launch's radio. Until there
// is evidence of a hit, all three boats can use their ordinary courses.
// Once launched the boat relies on its own optics, not the tender.
function linnetRequest(s){
 const run=s?.prisonEscape,light=run?.linnet;
 return light&&!light.outcome&&run.clock<light.until&&expeditionShip('boat1')?light:null;
}
// Pilot and Cadet key the ship's lamp once. The sequencer sends the
// second pulse, waits for the launch and confirms after the reply fades.
// Keep Ace and partially signalled older saves on the manual protocol.
function linnetSequence(light){
 return light.autoAt!=null||prefs.difficulty!=='Ace'&&!light.count&&light.replyAt==null;
}
function confirmLinnet(run){
 run.linnet.outcome='guided';
 queueFlightOrders(run,'linnetFound');
 log('Linnet answered my lamp. She’s turning back towards the gate.');
}
function answerLinnet(s){
 const light=linnetRequest(s);if(!light)return;
 const run=s.prisonEscape;
 if(light.autoAt!=null)return;
 if(linnetSequence(light)){
  light.autoAt=run.clock;light.count=1;
  // A request accepted at the end of optical range still gets its reply.
  light.until=Math.max(light.until,run.clock+4.5);
 }else if(light.replyAt!=null){
  if(run.clock<light.replyAt)return;
  confirmLinnet(run);
 }else if(++light.count===2)light.replyAt=run.clock+2.1;
 save();
}
function updateLinnet(s){
 const run=s.prisonEscape,light=run.linnet;
 if(!light||light.outcome)return;
 const boat=expeditionShip('boat1');
 if(!boat)return;
 if(light.autoAt!=null){
  const age=run.clock-light.autoAt;
  if(age>=1.25&&light.count===1){
   light.count=2;light.replyAt=light.autoAt+3.35;
  }
  // Restore any remaining portion of a flash after Continue. Use the
  // mission clock, which also stops during a pause or a menu.
  const pulse=age>=1.25?age-1.25:age;
  if(pulse<.8)flight.signalUntil=simTime+.8-pulse;
  if(age>=4.35){
   flight.signalUntil=simTime+.8;boat.signalFlash=false;
   confirmLinnet(run);
   save();return;
  }
 }
 boat.signalFlash=light.replyAt!=null&&run.clock>=light.replyAt&&run.clock<light.replyAt+.85;
 if(run.clock<light.until)return;
 // Out of optical range in the ice. Leave a last fix for Ward. This
 // is a missing launch, not an explosion or a confirmed casualty.
 light.outcome='missing';light.fix=boat.pos.slice();light.drift=boat.vel.slice();
 boat.dead=true;delete s.ships.boat1;s.lost.push('boat1');
 queueFlightOrders(run,'linnetGone');
 log('Linnet disappeared into the ice. I sent Ward the last position I had.');
 save();
}
// Sustained hits can jam the aft reel. Give the boat the loose length of
// cable, then hold it there. The receiver only handles one request at a time.
function littleMayRequest(s){
 const may=s?.prisonEscape?.may;
 return may?.until!=null&&!may.outcome&&expeditionShip('boat2')?may:null;
}
function towLittleMay(s,approach=false){
 const may=littleMayRequest(s);if(!may)return false;
 const boat=expeditionShip('boat2'),r=s.prisonEscape;
 if(dist(tractorOrigin(),boat.pos)>tractorReach){
  if(!approach)return false;
  // Little May is registered as traffic. A formation order would follow
  // her all the way to the gate after the cable breaks.
  if(flight.auto!==boat.id||flight.autoMode!=='goto')maneuver('goto',boat);
  return true;
 }
 if(may.fired!=null||r.clock>=may.until)return true;
 focusId=boat.id;may.fired=r.clock;may.reach=dist(tractorOrigin(),boat.pos)/tractorReachSpeed;
 sound('tractor');save();return true;
}
function littleMayPull(r){
 const m=r.may;
 return m.fired==null?0:clamp((r.clock-m.fired-m.reach)/2.4,0,1);
}
function holdLittleMay(e,r,dt){
 const m=r.may,delta=V.sub(tractorOrigin(),m.stop),pull=littleMayPull(r);
 const point=V.add(m.stop,V.mul(V.unit(delta),Math.min(68,V.len(delta)*.6)*pull*pull));
 steerPatrol(e,point,88,dt);
}
function drawLittleMay(r,s){
 const run=s?.prisonEscape,m=run?.may;
 if(!m||m.outcome)return;
 const boat=expeditionShip('boat2'),ship=expeditionShip('tender');
 if(!boat||!ship)return;
 const a=V.add(ship.pos,[22,-20,54]),b=boat.pos;
 const bend=Math.min(12,Math.max(0,dist(a,m.stop)-dist(a,b))*.27);
 let prev=a;
 for(let i=1;i<=10;i++){
  const q=V.mix(a,b,i/10);
  q[1]-=Math.sin(i*Math.PI/10)*bend;
  r.beam(prev,q,'#db8b49',.55);prev=q;
 }
 r.glow(b,'#ffb05c',5+2*Math.sin(run.clock*6));
 if(m.fired==null)return;
 const socket=tractorOrigin(),gap=dist(socket,b);
 const tip=V.mix(socket,b,Math.min(1,(run.clock-m.fired)*tractorReachSpeed/Math.max(.01,gap)));
 r.beam(socket,tip,tractorColor,5,{owner:flight,loot:boat});
}
function updateLittleMay(s){
 const r=s.prisonEscape,m=r.may;
 if(!m||m.outcome)return;
 const boat=expeditionShip('boat2');
 if(!boat){m.outcome='lost';return}
 if(!r.heard.includes('downriverLast')||linnetRequest(s))return;
 if(m.until==null){
  queueFlightOrders(r,'mayCaught');
  if(radio?.orderBook!==r||radio.flightOrder!=='mayCaught')return;
  m.until=r.clock+22;save();
 }
 if(m.fired!=null&&dist(tractorOrigin(),boat.pos)>tractorReach){
  delete m.fired;delete m.reach;notify('Little May · beam lost. Move closer and retry.');save();
 }
 const clear=littleMayPull(r)>=1&&m.fired+m.reach+2.4<=m.until;
 if((clear||r.clock>=m.until)&&flight.auto===boat.id&&flight.autoMode==='goto'){
  flight.auto=null;flight.autoMode=null;flight.throttle=0;flight.cruise=false;flight.charge=0;
 }
 if(clear){
  m.outcome='free';m.clearAt=r.clock+1.5;
  queueFlightOrders(r,'mayClear');log('The tractor tore Little May’s cable loose.');save();
 }else if(r.clock>=m.until){
  m.outcome='lost';losePrisonShip(s,'boat2',13);
  queueFlightOrders(r,'mayLost');log('Little May broke up alongside Downriver. Watch for a raft.');save();
 }
}
function updatePrisonGateBattle(s){
 const r=s.prisonEscape,lead=expeditionShip('strider'),tender=expeditionShip('tender');
 // A disrupted cruise can put Rook kilometres behind the evacuation.
 // Offer the moving tender before asking the pilot to track a pursuer.
 if(s.phase==='blockade'&&r.heard.includes('guardDownriver')&&(obj()||null)!==downriverApproach(s))selectExpedition(true);
 const elapsed=r.clock-r.blockedAt;
 if(r.finalAt==null){
  if(elapsed>=35||tender&&tender.health<=tender.maxHealth*.6)queueFlightOrders(r,'downriverHelp');
  if(elapsed>=55||!tender||tender.health<=tender.maxHealth*.2){
   r.finalAt=r.clock;queueFlightOrders(r,'downriverHelp','downriverLast');save();
  }
 }
 // A busy channel can delay Rusk's call by several seconds. Launch the first
 // boat as she asks for light, the second when she finishes and the third
 // on "cast off". Preserve boats already in flight across a saved transmission.
 const speaking=radio?.orderBook===r&&radio.flightOrder;
 const away=r.heard.includes('downriverLast')||speaking==='downriverLast'?3:
  r.heard.includes('downriverHelp')?2:speaking==='downriverHelp'?1:0;
 if(away>(r.boatsAway||0)){
  const launch=away>=2&&(r.boatsAway||0)<2;
  const last=away===3;
  r.boatsAway=away;buildEvacuationBoats();
  if(last&&r.tenderHits>=40&&tender&&expeditionShip('boat2')){
   r.may={stop:V.add(tender.pos,[56,-32,194])};
  }
  if(launch&&r.fireAt!=null&&expeditionShip('boat1')&&!r.linnet){
   r.linnet={count:0,until:r.clock+29};
   queueFlightOrders(r,'linnetLight');
  }
  save();
 }
 updateLinnet(s);
 updateLittleMay(s);
 const clear=!r.may||r.may.outcome==='lost'||r.clock>=r.may.clearAt;
 if(clear&&r.heard.includes('downriverLast')&&r.lostAt==null){
  r.lostAt=r.clock;losePrisonShip(s,'tender',137);p.mission.rescueTenderLost=true;log('CNS Downriver lost at the Frostline gate.');save();
 }
 if(r.lostAt!=null&&r.clock-r.lostAt>=2&&s.phase==='blockade'){
  queueFlightOrders(r,s.evacuated?.includes(2)?'noCarrier':'watchBoats','emptyChannel','takeBridge','askCourse','ramCourse','askHelm','manualHelm','hearBoats','wheelTurns','promiseLetter','keepNames');
  rescuePhase('evacuate');
 }
 if(r.heard.includes('keepNames')&&!r.boatReply&&!linnetRequest(s)){
  const surviving=3-s.lost.filter(role=>/^boat[0-2]$/.test(role)).length;
  r.boatReply=['boatsNone','boatsOne','boatsTwo','boatsThree'][surviving];
  queueFlightOrders(r,r.boatReply,'turnAway','goodbye');save();
 }
 const target=expeditionShip('block1');
 if(r.heard.includes('ramCourse')&&r.ramAt==null&&target&&lead){r.ramAt=r.clock;s.impact=target.pos.slice();r.ramAxis=V.unit(V.sub(target.pos,lead.pos));save()}
 if(r.heard.includes('manualHelm')&&s.phase==='evacuate'){s.manualCamera=false;rescuePhase('sacrifice')}
 if(r.ramAt!=null&&r.closeAt==null&&lead&&target&&dist(lead.pos,target.pos)<=1000){r.closeAt=r.clock;save()}
 if(r.closeAt!=null&&r.clock-r.closeAt>=1&&r.fuseAt==null){
  // The first deck fire stays attached to the blockship. Greyfin
  // still has hundreds of metres to travel before physical contact.
  r.fuseAt=r.clock;
  const vent=target&&prisonHullSeats(target)[2];
  if(vent)effect3D('detonation',mountToWorld(vent,target.pos,V.basis(target.yaw,target.pitch,target.roll),target.scale),34);
  queueFlightOrders(r,'strikeFlash');save();
 }
 if(r.fuseAt!=null&&r.clock-r.fuseAt>=3&&!p.striderFell){
  const record=e=>({pos:e.pos.slice(),basis:V.basis(e.yaw,e.pitch,e.roll),scale:e.scale});
  if(lead&&target)r.wreck={lead:record(lead),target:record(target)};
  losePrisonShip(s,'strider',190,76);
  losePrisonShip(s,'block1',230,108);
  losePrisonShip(s,'block0',230);
  p.striderFell=true;log('Frostline gate · Captain Strider stayed aboard the Greyfin.');save();
 }
 if(r.fuseAt!=null&&r.clock-r.fuseAt>=21)queueFlightOrders(r,'gap','gatePassage');
 if(s.phase!=='open'&&r.heard.includes('gatePassage')){rescuePhase('open');recordPrisonGate(s)}
 playPrisonEscapeOrders(r);
}
// Both pilots and the remote channel see the same strike. Determine it
// from the two hulls, not the one-second warning at a kilometre out.
function greyfinCollision(lead,target,axis){
 const bow=shipMesh(lead.model),hull=shipMesh(target.model);
 const a=V.basis(lead.yaw,lead.pitch,lead.roll),b=V.basis(target.yaw,target.pitch,target.roll);
 const back=V.mul(axis,-1);
 let gap=0,pos;
 for(let x=-9;x<=9;x+=3)for(let y=-5;y<=7;y+=2){
  const origin=mountToWorld([x,y,0],target.pos,a,1);
  const nose=orientedMeshContact(bow,target.pos,a,lead.scale,V.add(origin,V.mul(axis,100)),back);
  if(!nose)continue;
  const start=V.add(origin,V.mul(back,200));
  const side=orientedMeshContact(hull,target.pos,b,target.scale,start,axis);
  if(!side)continue;
  const span=300-nose.distance-side.distance;
  if(span<=gap)continue;
  gap=span;pos=V.add(start,V.mul(axis,side.distance));
 }
 return {gap:gap||lead.scale*2+target.scale,pos:pos||V.sub(target.pos,V.mul(axis,target.scale))};
}
function closeGreyfin(lead,target,r,dt){
 if(!r.strikePoint){
  const hit=greyfinCollision(lead,target,r.ramAxis);
  r.contactGap??=hit.gap;r.strikePoint=hit.pos;
 }
 const berth=V.sub(target.pos,V.mul(r.ramAxis,r.contactGap));
 const remaining=dist(lead.pos,berth);
 if(!steerPatrol(lead,berth,300,dt)||r.strikeAt!=null)return;
 // Backdate to the fraction of this simulation step where the bow hit.
 r.strikeAt=r.clock-Math.max(0,dt-remaining/300);
 soundAt('explosion',r.strikePoint,{size:78});
}
function greyfinStrike(s,eye){
 const r=s?.prisonEscape;
 if(r?.strikeAt==null||!r.strikePoint||!r.ramAxis)return;
 const age=r.clock-r.strikeAt,point=r.strikePoint;
 if(age<0||age>3.2||dist(eye,point)>3500)return;
 const side=V.unit(V.cross([0,1,0],r.ramAxis)),up=V.cross(r.ramAxis,side);
 const pos=V.add(point,V.mul(side,10));
 const reach=148*Math.exp(-age*1.82)+56*(1-smoothStep(clamp(age/2,0,1)));
 return {age,point,side,up,axis:r.ramAxis,light:{pos,reach}};
}
// Hot fragments escape along the sides of the bow. Hold each particle's
// birth time, direction, mass and velocity fixed over the entire take.
function drawGreyfinStrike(renderer,hit){
 const {age,point,axis,side,up}=hit;
 const roll=seeded('Greyfin shear');
 const heat=Math.exp(-age*1.35);
 for(const sign of [-1,1]){
  const source=V.add(point,V.mul(side,sign*11));
  const flare=heat*(1+.16*Math.sin(41*age+sign));
  renderer.glow(source,'#ff7323',76*flare);
  renderer.glow(source,'#fff1a5',23*flare);
  for(let i=0;i<110;i++){
   const t=age-roll()**3*.83,life=.25+roll()**2*1.65;
   const size=.11+.48*roll()**3,theta=roll()*Math.PI*2;
   const speed=23+121*roll(),blast=roll()*58;
   if(t<0||t>life)continue;
   const lateral=V.add(V.mul(up,Math.sin(theta)*speed),V.mul(side,sign*(blast+Math.abs(Math.cos(theta))*speed)));
   const v=V.add(lateral,V.mul(axis,-.48*speed+Math.cos(theta)*18));
   const tip=V.add(source,V.mul(v,t)),f=1-t/life;
   const tail=V.add(source,V.mul(v,Math.max(0,t-.072*f)));
   const color=f>.94?'#ffe891':f>.64?'#ff9027':'#ce4118';
   renderer.beam(tip,tail,color,size*f);
   if(i%3===0)renderer.glow(tip,color,(size*8+1)*f);
   if(i%9===0)renderer.mesh('greyfin-plate',()=>Models.greyfinRemnant(false),tip,
    size*2.2*smoothStep(Math.min(1,f*6)),V.basis(theta+2*t,sign*4*t,theta+t));
  }
 }
}
// Separated sections rotate about their own centres rather than orbiting
// the detonation. Velocities and angular rates are in ship coordinates.
const frostlineSections=[
 [35,0,-1.8,[0,3,-22],[.105,.058,-.153]],
 [35,1,-.315,[-3,-4,-8],[.047,.042,.072]],
 [35,2,1.425,[-6,9,0],[-.119,-.12,.155]],
 [36,0,-1.595,[10,-4,-24],[.071,-.071,.11]],
 [36,1,-.35,[15,4,-2],[.038,-.046,-.065]],
 [36,2,1.24,[13,-1,19],[-.115,.06,.115]]
];
function frostlineSectionPose(wreck,piece,age){
 const [model,group,z,drift,spin]=piece,source=model===35?wreck.lead:wreck.target;
 const {pos,basis,scale}=source;
 const pivot=mountToWorld([0,0,z],pos,basis,scale);
 const center=mountToWorld(drift,pivot,basis,age);
 const axes=V.basis(...V.mul(spin,age)).map(v=>mountToWorld(v,[0,0,0],basis,1));
 return {pos:mountToWorld([0,0,-z],center,axes,scale),basis:axes,scale,model,group};
}
function drawFrostlineSections(renderer,wreck,age){
 const heat=Math.exp(-age*.75);
 for(const piece of frostlineSections){
  const {pos,basis,scale,model,group}=frostlineSectionPose(wreck,piece,age);
  const stern=model===35&&!group;
  renderer.mesh(stern?'greyfin-stern':'frostline-'+model+'-'+group,()=>Models.frostlineWreck(model,group),pos,scale,basis);
  if(heat<.012)continue;
  const cuts=model===35?[-1.49,.86]:[-1.19,.49];
  for(const dir of [-1,1]){
   const z=cuts[dir<0?group-1:group];
   if(z==null)continue;
   for(let i=-3;i<=3;i++){
    const source=mountToWorld([i*.217,.08*Math.cos(i),z+.058*dir],pos,basis,scale);
    const width=(.7+.22*Math.sin(16*age+i*3))*scale*heat;
    renderer.glow(source,'#ff6324',width);
    renderer.glow(source,'#fff0ab',width*.39);
   }
  }
 }
}
// Jets start along the two parting seams. Only their roots move with the
// ships. Ejecta keep the velocity they had at release.
function drawFrostlineVents(renderer,wreck,age){
 if(age>=3.6||!renderer.beam)return;
 const rand=seeded('October manifold');
 for(const [index,x,y,z] of [[4,-.74,.09,-1.19],[4,.48,.31,-1.19],[4,-.56,.11,.49],[1,.44,.16,.86],[1,-.44,.16,-1.49]]){
  const piece=frostlineSections[index];
  const center=frostlineSectionPose(wreck,piece,age),sign=Math.sign(x);
  const nozzle=mountToWorld([x,y,z],center.pos,center.basis,center.scale);
  const power=Math.exp(-age*1.65);
  renderer.glow(nozzle,'#ff8328',power*center.scale*1.72);
  for(let j=0;j<48;j++){
   const birth=rand()**2*1.12,t=age-birth,life=.33+rand()**2*1.7;
   const speed=42+rand()*128,tilt=.26+rand()*.7,spread=(rand()-.5)*.44;
   const size=.08+.37*rand()**3;
   if(t<0||t>=life)continue;
   const origin=frostlineSectionPose(wreck,piece,birth);
   const from=mountToWorld([x,y,z],origin.pos,origin.basis,origin.scale);
   const velocity=mountToWorld([sign,tilt,spread], [0,0,0],origin.basis,speed);
   const tip=V.add(from,V.mul(velocity,t)),strength=1-t/life;
   const tail=V.add(from,V.mul(velocity,Math.max(0,t-.094*strength)));
   renderer.beam(tip,tail,strength>.77?'#ffe5a0':'#ff722d',size*strength);
   if(j%3===1)renderer.glow(tip,'#ff953e',6*strength);
   if(j%7===0&&t<.62){
    const f=t/.62;
    renderer.card?.('art/fx-detonation.webp',tip,9+f*19,j+t*.55,sign,.46*(1-f)**2,true);
   }
  }
 }
}
function greyfinSternPosition(s,age){
 const wreck=s.prisonEscape.wreck;
 if(wreck){
  const pose=frostlineSectionPose(wreck,frostlineSections[0],age);
  return mountToWorld([0,0,-1.8],pose.pos,pose.basis,pose.scale);
 }
 const forward=s.prisonEscape.ramAxis;
 const gap=(s.prisonEscape.contactGap??129)+1.8*32;
 return V.add(V.sub(s.impact,V.mul(forward,gap+age*3.2)),[0,age*1.5,0]);
}
// Debris has the same clock as the transmission, including after Continue.
function drawGreyfinWake(renderer,s){
 const r=s?.prisonEscape;
 // Distribute the six cuts across separate approach frames. A save
 // restored on the cut can still build a missing section on demand.
 if(r?.ramAt!=null&&r.fuseAt==null&&s.phase==='sacrifice'){
  const part=frostlineSections[Math.floor(s.age*2)];
  if(part)Models.frostlineWreck(part[0],part[1]);
 }
 if(r?.fuseAt==null||!r.ramAxis||!s.impact)return;
 const age=r.clock-r.fuseAt-3;
 if(age<0||age>90||dist(renderer.cam.eye,s.impact)>3500)return;
 const stern=greyfinSternPosition(s,age),heading=Math.atan2(r.ramAxis[0],r.ramAxis[2]);
 const basis=r.wreck?frostlineSectionPose(r.wreck,frostlineSections[0],age).basis:V.basis(heading+.128*age,.03*age,-.18*age);
 if(r.wreck){
  drawFrostlineSections(renderer,r.wreck,age);
  drawFrostlineVents(renderer,r.wreck,age);
 }else renderer.mesh('greyfin-legacy-stern',()=>Models.greyfinRemnant(true),stern,32,basis);
 const start=r.wreck?greyfinSternPosition(s,0):stern;
 const heat=Math.exp(-age*.15);
 for(let i=-2;i<=2;i++){
  const seat=mountToWorld([i*.19,.08*Math.sin(i),.37],stern,basis,32);
  renderer.glow(seat,'#ff9845',(9+3*Math.sin(age*6+i))*heat);
 }
 for(let i=0;i<60;i++){
  const a=i*2.4,b=Math.sin(i*7.1),v=V.unit([Math.cos(a),b,Math.sin(a)]);
  const origin=V.mix(s.impact,start,(i%7)/7);
  const pos=V.add(origin,V.mul(v,25+(3+i%17)*age));
  const size=.5+(i%9)**2*.102;
  renderer.mesh('greyfin-plate',()=>Models.greyfinRemnant(false),pos,size,V.basis(a+age*b,age*.35+i,age*.23));
  if(i%3!==1)renderer.glow(pos,i%2?'#eb6023':'#ffbd77',(.8+size*.65)*Math.sqrt(heat));
 }
}
function prisonRamCamera(s){
 const r=s.prisonEscape,lead=expeditionShip('strider'),end=s.impact;
 const canvas=renderer.canvas,aspect=(canvas.clientWidth||canvas.width||16)/(canvas.clientHeight||canvas.height||9);
 const distance=Math.max(1,1.32/aspect);
 const aim=(eye,at,fov)=>lookAt(V.add(at,V.mul(V.sub(eye,at),distance)),at,fov);
 let shot;
 if(r.closeAt==null&&lead){
  const basis=V.basis(lead.yaw,lead.pitch,lead.roll);
  // Stay on the same side of the ship as the wide shot. Ease down from
  // the bow to the bridge while the crew reads out the names.
  const pass=smoothStep(clamp(s.age/32,0,1));
  const eye=mountToWorld([144-21*pass,54-35*pass,191-170*pass],lead.pos,basis,1);
  const at=mountToWorld([0,3+6*pass,7-15*pass],lead.pos,basis,1);
  shot=aim(eye,at,.86-.06*pass);
 }else{
  // Stay broadside so the captain and October remain separately visible as the gap closes.
  const forward=r.ramAxis||[0,0,1],side=V.unit(V.cross([0,1,0],forward));
  const last=lead?.pos||V.sub(end,V.mul(forward,r.contactGap??129));
  const focus=V.mix(end,last,.48),span=dist(last,end);
  const eye=V.add(focus,V.add(V.mul(side,182+span*.75),[0,76+span*.16,0]));
  const age=r.fuseAt==null?-1:r.clock-r.fuseAt-3;
  if(age>=0&&r.ramAxis){
   const pan=smoothStep(clamp(age/12,0,1)),stern=greyfinSternPosition(s,age);
   const near=V.add(stern,V.add(V.mul(side,118),[0,31,0]));
   shot=aim(V.mix(eye,near,pan),V.mix(focus,stern,pan),.90);
  }else shot=aim(eye,focus,.90);
 }
 // The remote channel cuts to its own camera. Interpolating from Rook
 // would fly the eye through kilometres of unrelated traffic.
 return shot;
}
function prisonHullSeats(e){
 const mesh=shipMesh(e.model);
 if(!mesh.gateBreachSeats){
  const bounds=contactTree(mesh),height=bounds.hi[1]+1,span=bounds.hi[2]-bounds.lo[2];
  mesh.gateBreachSeats=[.14,.31,.50,.66,.81].map((fraction,i)=>{
   const z=bounds.lo[2]+span*fraction,x=(i%2?1:-1)*.085,hit=meshContact(mesh,[x,height,z],[0,-1,0]);
   return hit?[x,height-hit.distance+.012,z]:null;
  });
 }
 return mesh.gateBreachSeats;
}
// Seat the leaks on triangles of the same hull that the pilot sees.
function drawPrisonHullFires(e,renderer,basis,time){
 const state=p.mission?.expeditionState,escape=state?.prisonEscape,returnFire=state?.prisonReturn?.breaches?.[e.expeditionRole]!=null;
 if(!escape&&!returnFire)return;
 const downriver=!!escape&&e.expeditionRole==='tender',damaged=downriver&&(escape.fireAt!=null||escape.finalAt!=null);
 const breaking=returnFire||(downriver?escape.finalAt!=null:escape?.fuseAt!=null&&(e.prisonBlockship||e.expeditionRole==='strider'));
 if(!damaged&&!breaking)return;
 const seats=prisonHullSeats(e);
 for(const [i,seat] of seats.entries()){
  if(!seat||i>=2&&!breaking)continue;
  drawHullFire(renderer,seat,i,e.pos,basis,e.scale,time);
 }
}
// One seat of burning gas. Hull is the ship's scale when the fire has its own size.
function drawHullFire(renderer,seat,i,pos,basis,scale,time,hull=scale){
 const flash=.8+.2*Math.sin(time*14+i*2.1),size=scale/hull;
 renderer.glow(mountToWorld(seat,pos,basis,hull),'#ffad53',scale*.22*flash);
 for(let j=0;j<6;j++){
  const age=(time*(.9+i*.07)+j/6)%1,point=[seat[0]+(i%2?1:-1)*age*.17*size,seat[1]+age*.65*size,seat[2]-age*age*.3*size];
  renderer.glow(mountToWorld(point,pos,basis,hull),j%3?'#db6945':'#ffcc8b',scale*.11*(1-age)*flash);
 }
}
const prisonEscapeTimes={linnetLight:9.76,linnetFound:5.04,linnetGone:5.52,mayCaught:8.64,mayClear:4.72,mayLost:5.6,
 wardOutbound:8.08,wakeLights:7.84,wardGunboat:6.4,wardContact:4.72,blue:7.28,insideScreen:5.12,holdWakes:8.72,
 watchBoats:5.04,boatsThree:6.48,boatsTwo:7.36,boatsOne:3.92,boatsNone:5.28,
 gateSilhouette:6.4,downriverBridge:8.16,guardDownriver:4.96,gateCrossfire:7.04,downriverHit:6.32,downriverHelp:7.6,downriverLast:6.32,noCarrier:4.88,emptyChannel:5.6,takeBridge:6.32,askCourse:2.96,ramCourse:7.92,askHelm:3.52,manualHelm:7.68,hearBoats:3.52,wheelTurns:5.2,promiseLetter:2.72,keepNames:4.96,turnAway:3.44,strikeFlash:1.76,gatePassage:5.36,gateRecall:4.96,goodbye:8.0,gap:8.32};
