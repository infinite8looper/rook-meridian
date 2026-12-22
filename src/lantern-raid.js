'use strict';

const lanternBatteryFixes=[[-18677,0,-8364],[-21584,0,-8876],[-20091,0,-11758]];
const raidWingFixes=[[-21522,2600,-11066],[-21522,2650,-11066]];
const raidLineSeconds={
 twoFixes:7.2, home:6.6, newPrice:5.7, papers:4.3, second:6.1, scramble:7, challenge:6.24, artifact:4.24,
 batteryNet:5.04, rescueDeck:4.64, refusal:4.56,
 mineHit:5.9, firstDown:4.24, secondDown:3.52, fieldClear:4.96, farewell:7.6, split:7.22, wait:3.6, promise:2.5
};
const hoistCalls=['Hoist One','Hoist Two','Hoist Three','Hoist Four','Hoist Five','Hoist Six'];

function recordLanternDeparture(branch){
 const m=p.mission,s=m?.outlaw;
 if(!s?.ice||m.lanternDeparture)return;
 snapshotOutlaws();
 const kade=s.ships.kade;
 const arrived=kade?.docked&&(s.ice.kadeDockedAt==null||s.ice.homeAge-s.ice.kadeDockedAt>=1);
 // Bell and Lantern Three stay outside. Their hulls, guns and spent flares travel with the pilot.
 const cutters=s.ice.cutterFit?Object.fromEntries(['cutter0','cutter2'].filter(role=>s.ships[role]&&!s.lost.includes(role)).map(role=>[role,s.ships[role]])):null;
 m.lanternDeparture={...(cutters?{cutters}:{}),branch:branch||(arrived?'after':'before'),incoming:kade,markedBase:s.ice.signalAt!=null};
}
function resetLanternRaid(s){
 s.raid={calls:[],heard:[],launched:0,hits:0,checkpoint:shortcutCheckpoint(),initialFire:!!p.lanternGalleryBurned,initialBatteries:{...p.lanternBatteries}};
}
function raidPort(){return laneRoutePort('Mactan Base')}
function raidShips(){return world.filter(e=>e.raidPilot&&!e.dead)}
function raidFoes(){return raidShips().filter(e=>e.outlawFoe)}
function lanternDispatch(e,port,saved){
 const b=berthFrame(port);
 e.npcPort=saved?{...saved,port:port.id}:{
  phase:'launchqueue',age:0,duration:0,axis:b.axis,berthRoute:{frame:b},port:port.id,ticket:++portQueueTicket,committed:true
 };
 portQueueTicket=Math.max(portQueueTicket,e.npcPort.ticket);
 if(!saved){e.pos=b.inside.slice();e.vel=[0,0,0];e.docked=true}
}
function raidActor(s,role,name,pos,model,health,options={}){
 if(s.lost.includes(role)||raidShips().some(e=>e.outlawRole===role))return;
 const foe=role.startsWith('wing'),launch=role==='kade'||role.startsWith('relief');
 const cutters=p.mission.lanternDeparture?.cutters;
 const fitting=cutters&&(role.startsWith('cutter')||role.startsWith('relief'))?issuedIceFitting(true):null;
 const continuing=cutters?.[role];
 const e=outlawActor(role,name,model,pos,health,foe?'Rheinland Military':role==='kade'&&p.mission.commandVariant?'fc_uk_grp':role==='kade'||role==='inbound'?'Liberty Security Force':'Lane Hackers',foe,{raidPilot:true,...fitting,...continuing,...options});
 if(!e)return;
 const saved=s.ships[role];
 if(saved?.visit||launch&&!saved)lanternDispatch(e,raidPort(),saved?.visit);
 if(saved?.drawingFire)e.returnFireUntil=simTime+saved.drawingFire;
 delete e.drawingFire;
 delete e.visit;
}
function buildLanternRaid(s){
 const u=s.raid,port=raidPort(),b=berthFrame(port),d=p.mission.lanternDeparture;
 clearIcePatrols(port.pos);
 if(d.branch==='before'&&s.age<2&&d.incoming&&!d.incoming.docked){
  const old=d.incoming;raidActor(s,'inbound','Nami Kade',old.pos,6,630,{yaw:old.yaw,pitch:old.pitch,roll:old.roll});
 }
 if(u.launchKade&&!s.departed)raidActor(s,'kade','Nami Kade',b.inside,6,630);
 for(const i of [0,2]){
  if(p.lanternMissing?.includes('cutter'+i))continue;
  const at=mountToWorld([i?-450:450,35,290],b.exit,b.basis,1);
  raidActor(s,'cutter'+i,lanternPilots[i],at,i?24:25,i?230:490,{passSlot:i});
 }
 if(u.incoming)raidWingFixes.forEach((fix,pair)=>{
  const {position,yaw,pitch}=surveyFormation(fix,[-.0987,-.3072,.7494,.5782],(x,y,z)=>[x,y,z]);
  for(let slot=0;slot<2;slot++){
   const i=pair*2+slot,role='wing'+i;
   if(s.lost.includes(role)||outlawShip(role))continue;
   raidActor(s,role,'Directorate heavy '+(i+1),position(slot?[-45,0,14]:[0,0,0]),22,195,{yaw,pitch,passSlot:i,...(u.heavyFit?issueLanternHeavy(s.ships[role]?.lanternHeavy):{gunIndex:3,fitClass:3,gunSlots:3})});
  }
 });
 for(let i=0;i<u.launched;i++)raidActor(s,'relief'+i,hoistCalls[i],b.inside,24,210,{passSlot:i});
}
function saveLanternRaid(s){
 const ships=raidShips(),port=raidPort();if(!ships.length||!port)return;
 for(const e of ships){
  s.ships[e.outlawRole]={...storyCombatCondition(e),
   ...(e.outlawRole==='wing0'?{drawingFire:Math.max(0,(e.returnFireUntil||0)-simTime)}:{}),...(e.cutterFit?iceStores(e):e.lanternHeavy?lanternHeavyStores(e):{}),pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,health:e.health,shield:e.shield,fire:e.fire,pass:e.pass,docked:!!e.docked,
   ...(e.npcPort?{visit:{...e.npcPort,port:undefined}}:{})};
 }
 if(s.raid.heavyFit)saveLanternHeavyRounds(s.raid);
 const shutter=port.shutterCycle;
 if(shutter)s.raid.shutter={start:shutter.start-worldClock,until:shutter.until-worldClock,from:shutter.from};
 if(mode==='flight'&&!transit)saveIceHelm(s.raid);
}
function armLanternRaid(s){
 const u=s.raid;if(s.engaged)return;
 s.engaged=true;u.alarmAt=s.age;u.launched=1;
 queueFlightOrders(u,'second','scramble','artifact');buildLanternRaid(s);selectOutlawObjective();save();
}
// Only the lead attacks the gallery. A nearby pilot can draw it off
// by scoring hits, but a distant shot cannot lure it out of the battle.
function drawingLanternLeader(e){
 return e?.outlawRole==='wing0'&&e.returnFireUntil>simTime&&dist(e.pos,flight.pos)<1300;
}
function raidOpponent(e,s){
 if(!s.engaged)return null;
 if(e.outlawFoe){
  const port=raidPort();
  if(!p.lanternGalleryBurned&&drawingLanternLeader(e))return flight;
  if(e.passSlot===0)return p.lanternGalleryBurned?nearest(raidShips().filter(q=>!q.outlawFoe&&!q.docked),e.pos)||port:port;
  if(e.passSlot===1)return outlawShip('kade')||port;
  return null;
 }
 return nearest(raidFoes(),e.pos);
}
function flyLanternRaid(e,s,dt){
 const port=raidPort(),u=s.raid;
 if(e.npcPort){if(e.npcPort.phase!=='docked')updateNpcPort(e,dt);return true}
 if(e.docked)return true;
 if(e.cutterFit)updateIceField(e,dt);
 if(e.outlawRole==='inbound'){steerLanternApproach(e,berthFrame(port).exit,180,dt);return true}
 if(s.open&&e.outlawRole==='kade'){
  const hole=laneRoutePort('hole:Manchester');
  holdHoleTerminal(hole,e.pos);
  if(dist(e.pos,hole.pos)<55){effect3D('jump',e.pos,30);e.docked=true;s.departed=true;save()}
  else steerPatrol(e,hole.pos,475,dt);
  return true;
 }
 const victim=raidOpponent(e,s);
 if(e.lanternHeavy)advanceLanternHeavy(e,s.engaged?victim||flight:null,dt);
 if(e.outlawFoe&&!s.engaged){
  if(s.age-u.incomingAt>=10)steerPatrol(e,port.pos,255,dt);
  return true;
 }
 if(!e.outlawFoe&&!victim){
  if(e.outlawRole==='kade')followWingSlot(e,dt,[50,20,-125]);
  else if(s.engaged){const b=berthFrame(port);if(dist(e.pos,b.exit)<100)queueNpcBerth(e,port,true);else steerLanternApproach(e,b.exit,240,dt)}
  return true;
 }
 // A hit can divert Heavy 1 before it reaches the mine. Let its normal
 // combat pass turn on Rook immediately. Steering it to the perimeter
 // here would carry it out of gun range while the HUD reports a duel.
 if(victim===flight)return false;
 const prey=victim||flight;
 const radius=e.outlawFoe?1000:e.outlawRole==='kade'?Infinity:1500;
 // A breakaway waypoint from the duel may be kilometres behind the
 // mine approach. Discard it when the leader resumes the attack run.
 if(e.pass&&victim===port&&dist(e.pos,port.pos)>radius)e.pass=null;
 if(dist(prey.pos,port.pos)>radius||dist(e.pos,port.pos)>radius){
  const delta=V.sub(prey.pos,port.pos),gap=V.len(delta);
  const point=gap>radius?V.add(port.pos,V.mul(delta,(radius-70)/gap)):prey.pos;
  if(dist(e.pos,port.pos)>radius||dist(e.pos,prey.pos)>680){steerPatrol(e,point,260,dt);return true}
 }
 if(dist(e.pos,prey.pos)>(prey===port?590:680)){steerPatrol(e,prey.pos,260,dt);return true}
 return false;
}
function lanternRaidDefender(e){
 return (e?.iceBattery!=null||e?.lanternMine)&&!!p?.mission?.outlaw?.raid&&p.system==='Magellan';
}
function lanternSoloFlight(){return !!(p.mission?.outlaw?.raid&&p.mission.outlaw.open)}
function updateLanternExit(s){
 const u=s.raid;
 if(!s.open&&u.heard.includes('split')){
  // The 1350 order tells the returning Juni_mactan to leave alone. Its repair names the retired juni.
  s.open=true;if(flight.autoMode==='formation')manualFlight();
  relayLanternReply();
  selectOutlawObjective();save();
 }
 if(!s.open||u.exitApproach&&s.departed)return;
 if(!u.exitApproach){
  if(dist(flight.pos,surveyGate('Leeds').pos)>=1000)return;
  u.exitApproach=true;notify('Greyhaven jump hole · on final approach');
 }
 // A pilot arriving first silently dismisses Kade wherever she is on her separate route.
 s.departed=true;world=world.filter(e=>!e.raidPilot||e.outlawRole!=='kade');
 delete s.ships.kade;save();
}
function finishLanternRaidOrder(u,key){
 const s=p.mission?.outlaw;if(key==='split'&&s?.raid===u)updateLanternExit(s);
}
function updateLanternRaid(s,dt){
 const u=s.raid,port=raidPort(),kade=outlawShip('kade');
 if(s.age>=2){const old=outlawShip('inbound');if(old){world=world.filter(e=>e!==old);delete s.ships.inbound}}
 if(s.age>=7&&!u.launchKade){u.launchKade=true;buildLanternRaid(s);save()}
 if(s.age>=14&&kade&&!kade.npcPort){
  queueFlightOrders(u,'twoFixes','home','newPrice','papers');
  if(u.heard.includes('papers')&&!u.incoming){u.incoming=true;u.heavyFit=true;u.incomingAt=s.age;buildLanternRaid(s);save()}
 }
 const foes=raidFoes();
 const leader=outlawShip('wing0');
 if(!s.engaged&&leader&&dist(port.pos,leader.pos)<=3000)armLanternRaid(s);
 if(u.incoming&&s.engaged){
  if(radio?.orderBook===u&&radio.flightOrder==='artifact')u.warningAt??=s.age;
  if(u.warningAt!=null){
   if(s.age-u.warningAt>=5)queueFlightOrders(u,'batteryNet');
   if(s.age-u.warningAt>=10)queueFlightOrders(u,'rescueDeck');
  }
  if(leader&&u.heard.includes('artifact'))queueFlightOrders(u,'challenge');
  if(!leader&&u.calls.includes('challenge')&&radio?.flightOrder!=='challenge')u.calls=u.calls.filter(call=>call!=='challenge');
  if(u.heard.includes('challenge'))queueFlightOrders(u,'refusal');
  const down=s.lost.filter(role=>role.startsWith('wing')).length;
  if(down>=1)queueFlightOrders(u,'firstDown');
  if(down>=2)queueFlightOrders(u,'secondDown');
  if(down===4)queueFlightOrders(u,'fieldClear');
  if(foes.length){
   const due=Math.min(6,1+Math.floor((s.age-u.alarmAt)/15));
   if(due>u.launched){u.launched=due;buildLanternRaid(s);save()}
  }else{
   queueFlightOrders(u,'farewell','split','wait','promise');
  }
 }
 updateLanternExit(s);
 // wait_for_launch arms the distance clock at 14 s, before the raiders enter.
 // Destruction of the last raider cancels it even if the departure calls are still playing.
 const separated=u.far>0;
 if(s.age>=14&&kade&&!s.open&&(!u.incoming||foes.length)){
  u.far=dist(flight.pos,kade.pos)>6000?(u.far||0)+Math.min(dt,s.age-14):0;
  if(u.far>=10){kade.health=0;destroyShip(kade,false);return}
 }else u.far=0;
 // Change the route marker without pulling the current firing lock onto Kade.
 if(separated!==(u.far>0))objectiveId=outlawObjective()?.id;
 playFlightOrders(u,wayfarerTalk,raidLineSeconds,finishLanternRaidOrder);s.cue=u.heard.length;
}
function retryLanternRaid(){
 const s=outlawState(),point=s.raid.checkpoint;
 if(radio?.orderBook===s.raid){radio=null;AudioDeck.stopVoice()}
 p.lanternGalleryBurned=s.raid.initialFire;p.lanternBatteries={...s.raid.initialBatteries};
 s.age=0;s.cue=0;s.engaged=false;s.open=false;s.departed=false;s.ships={};s.lost=[];
 restoreShortcutPilot(point);resetLanternRaid(s);p.loc=point;
 spawnLocal(true);enterFlight();restoreShortcutPilot(point);selectOutlawObjective();save();
}
function lanternGalleryHit(e,b){
 const s=p.mission?.outlaw;
 if(!s?.raid||s.raid.hits>=5||!s.engaged||!e.lanternMine||!b.lanternRaidLeader&&getE(b.source)?.outlawRole!=='wing0')return;
 if(++s.raid.hits===5){p.lanternGalleryBurned=true;queueFlightOrders(s.raid,'mineHit');save()}
}
function placeLanternBatteries(){
 if(p.system!=='Magellan'||!p.wayfarerSurvey)return;
 lanternBatteryFixes.forEach((pos,i)=>{
  const saved=p.lanternBatteries?.[i];if(saved?.down)return;
  add('traffic','Lantern battery '+(i+1),pos.slice(),{iceBattery:i,faction:'Lane Hackers',...rockEmplacementFit('ice',i+1,saved)});
 });
}
function moveLanternBattery(e,dt){
 const enemy=p.mission?.outlaw?.raid&&p.mission.outlaw.engaged?nearest(raidFoes(),e.pos):null;
 const victim=enemy||(isHostile(e)?flight:null);if(victim)updateDefenseBattery(e,victim,dt);
}
