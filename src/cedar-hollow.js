'use strict';

// Drift-31 flight survey. Only four of the eight southbound construction
// relays have functioning coils. The northern frame is a landmark for Tobin.
const cedarPorts=[
 ['Harris',-34081,-2321,-178],['Holman Outpost',16112,24540,120],
 ['gate:Leeds',-33077,35201,-75],['gate:Tau-29',45443,-7899,145],
 ['gate:Tau-23',16419,-36835,180],['hole:Tau-29',22000,-13750,145],
 ['hole:Edinburgh',-51336,13715,-70]
];
const cedarLanes=[
 {from:'gate:Leeds',to:'Holman Outpost',rings:[[-30149,34536],[-22855,32790],[-15562,31043],[-8268,29297],[-974,27550],[6320,25804],[13614,24057]]},
 {from:'Holman Outpost',to:'gate:Tau-29',rings:[[22944,16142],[28095,10691],[33246,5239],[38397,-212],[43548,-5664]]},
 {from:'Holman Outpost',to:'gate:Tau-23',rings:[[16236,10733],[16265,3233],[16294,-4267],[16324,-11767]]}
];
function placeCedarSurvey(){
 placeSurveyPorts(cedarPorts);
 const planet=laneRoutePort('Harris');
 planet.r=planet.scale=2000;planet.texture='desert';planet.landingRing=[-33884,0,-170];
 placeChartedPlanet(planet,35000,.63,-.19);
 const frames=[
  ['A8',16207,18233],['A3',16324,-19267],['A2',16382,-26767],['A1',16411,-34267],
  ['B1',-32530,32443],['B2',-32771,25143],['B3',-33074,17499],['B4',-33314,10167],['B5',-33586,3117]
 ];
 for(const [label,x,z] of frames){
  add('waypoint','Unfinished relay '+label,[x,0,z],{constructionFrame:label,constructionStage:label==='A8'?'wired':label[0]==='B'?'gantry':'spine',oreAid:true,scale:20,r:48,yaw:label[0]==='A'?Math.PI:Math.PI/60});
 }
 const beacons=[[-33878,2675],[-33756,5672],[-33634,8670],[-33512,11667],[-33390,14665],
  [-33268,17662],[-33146,20660],[-33025,23658],[-32903,26655],[-32781,29653],[-32659,32650]];
 for(const [i,[x,z]] of beacons.entries())add('waypoint','Terraforming channel light '+(i+2),[x,0,z],{oreAid:true,channelLamp:true,scale:9,r:18});
}
function placeCedarIce(zone){
 const clearings=[[-34098,-2304,9000],[0,0,13000],[-32561,35057,2000],[44921,-7117,2000],[16419,-36267,2000],
  [16187,23263,2000],[22042,-13724,500],[-50985,12716,1500],[-9378,23441,400],[-22235,44694,600],
  [21325,12,600],[28249,29133,600],[35661,-18638,600],[-22110,20712,600]];
 Object.assign(zone,{pos:[174,0,-118],r:100000,clearIce:true,exclusions:clearings.map(([x,z,r])=>({pos:[x,0,z],r}))});
 populateCedarIce(zone);
}
function cedarRallyPoint(){
 return p.cedarSurvey?expeditionPortal('hole','Tau-29').pos:krellIceRally;
}
function cedarLaneBreak(t){
 if(!p.cedarSurvey)return t.age>=t.duration*.49;
 // The convoy loses coupling at A5, one relay before the dead coil at A4.
 const release=gridRing([t.e.laneRoute,2]);
 return V.dot(V.sub(flight.pos,release.pos),t.axis)>=0;
}

const cedarFlagFix=[22584,0,16518],cedarPatrolFix=[15737,-350,-8586];
const cedarLeadRoles=['kade','quill','senet'];
function cedarWingAhead(entry){
 const next=gridRing([entry.laneRoute,1]),axis=V.unit(V.sub(next.pos,entry.pos));
 return cedarLeadRoles.every(role=>{
  const e=expeditionShip(role);return e&&V.dot(V.sub(e.pos,entry.pos),axis)>850;
 });
}
function holdCedarRing(entry){
 const s=expeditionState(),run=s.cedarFlight;
 if(s.phase!=='divert'||entry!==krellLane()||!inInteractionRange(entry,flight.pos)||cedarWingAhead(entry))return false;
 flight.auto=null;flight.throttle=0;flight.cruise=false;
 if(!run.waiting){run.waiting=true;notify('Coupling queued · the science transports go ahead');save()}
 return true;
}
function buildCedarFleet(s){
 const run=s.cedarFlight;
 const flag=krellHeavy('wall','IDS Fallow',cedarFlagFix,'flag');
 if(flag&&!s.ships.wall)flag.yaw=surveyFormation(cedarFlagFix,[-.039383,-.002138,.999208,.005350],(x,y,z)=>[x,y,z]).yaw;
 for(const [i,pos] of [[22833,150,16719],[22358,150,16234]].entries())krellHeavy('wallGun'+i,'Fallow picket '+(i+1),pos,'gunboat');
 const wing=surveyFormation([22326,-150,16680],[.293520,-.016404,.954519,.049698],(x,y,z)=>[x,y,z]);
 for(const [i,offset] of [[0,0,0],[-45,0,14],[45,0,14],[-90,0,28],[90,0,28]].entries()){
  krellActor('wallWing'+i,'Fallow interceptor '+(i+1),15,wing.position(offset),[0,0,0],138,true,{cloak:1,passSlot:i,yaw:wing.yaw});
 }
 if(run.inspected)for(let i=0;i<2;i++)krellHeavy('rearGun'+i,'Construction lane gunboat '+(i+1),V.add(cedarPatrolFix,[i*-50,0,i*45]),'gunboat');
 for(const e of expeditionHostiles()){
  e.cedarFleet=true;
  if(e.expeditionRole.startsWith('rearGun'))e.cloak=0;
 }
}
// At the pump watch the Drift-29 *gate* is the decoy route. A8 has no
// coil. Move the Dock control to A7 only when Tobin finishes identifying it.
function cedarOrders(s,e,auto,order,lane){
 const run=s.cedarFlight;
 const go=(title,hint,label)=>auto==='goto'?order(title,'Autopilot · '+hint):order(title,'Objective (N) → Go To (F2).','F2',label);
 switch(s.phase){
 case 'start':
  return run.laneOpen?lane('Cedar Hollow'):order('Stay with the convoy.','Kade is clearing the first relay to Cedar Hollow.');
 case 'approach':
  if(!run.outbound)return order('Wait for the pump watch.',run.pumpWatch?'Tobin is calling Cedar Hollow on the tow frequency.':'Give Sunday Best room to clear the last relay.');
  return go('Check the Drift-29 gate approach.',run.hailAge!=null?'Listen for an answer on the gate line.':'Watch the navigation lights ahead.','Check gate line');
 case 'divert':
  if(transit?.lane)return order('Stay coupled behind the scientists.','Watch the work lights for the end of the powered section.');
  if(run.waiting)return order('Coupling queued at A7.','Let Kade and both transports go first.');
  if(!run.constructionOpen){
   if(run.inspected)return order('Hold at the bare frame.','Tobin is identifying the first working coil.');
   return go('Leave the gate line. Head to frame A8.','Follow the work lights to the unfinished lane.','Go to A8');
  }
  if(laneOffline(e))return order('A7 is offline.','Wait for the relay to recover.');
  if(auto==='dock')return order('Approaching coil A7.','The science transports get the first coupling.');
  return order('Take coil A7 on the construction line.','Objective (N) → Dock (F3). Follow the transports.','F3','Join at A7');
 case 'rearguard':{
  const guns=Number(!!expeditionShip('rearGun0'))+Number(!!expeditionShip('rearGun1'));
  if(!guns)return order('Stay with Sunday Best.','Both gunboats are down. Wait for Quill to call you clear.');
  return order('Cover the escape with Tobin.',(guns===2?'Two gunboats astern.':'One gunboat left.')+' Select with N. Hold until the scientists are clear.');
 }
 case 'rally':
  if(krellArrived(cedarRallyPoint(),1000))return order('Hold at the ice rendezvous.','Stay close for roll call and the crossing order.');
  if(dist(flight.pos,cedarRallyPoint())<1000)return order('Hold at the ice rendezvous.','Wait for both science transports to arrive.');
  return go('Rejoin Quill and Senet in the ice.','Leave the patrol behind.','Rejoin convoy');
 case 'open':
  if(auto==='dock')return order('Approaching the Drift-29 hole.','Keep both transports close.');
  return order('Take the Drift-29 hole.','Objective (N) → Dock (F3) to cross with the convoy.','F3','Take jump hole');
 }
}
function cedarObjective(s){
 const run=s.cedarFlight;
 if(s.phase==='start'&&!run.laneOpen||s.phase==='approach'&&!run.outbound)return expeditionShip('tobin');
 if(s.phase==='divert'&&!run.constructionOpen)return world.find(e=>e.constructionFrame==='A8');
 return null;
}
function updateCedarFlight(s,dt){
 const run=s.cedarFlight;
 if(s.phase==='start'){
  queueFlightOrders(run,'cedarWake','cold','cedarPassenger','cedarWater','cedarLane');
  if(!run.laneOpen&&run.heard.includes('cedarLane')){run.laneOpen=true;selectExpedition();save()}
 }
 if(s.phase==='approach'){
  const tobin=expeditionShip('tobin'),exit=gridRing([krellLanes.iceRun[0],6]);
  if(!run.pumpWatch&&tobin&&!tobin.npcLane&&!tobin.pendingLane&&dist(tobin.pos,exit.pos)<3000){
   run.pumpWatch=true;queueFlightOrders(run,'cedarWatch','quiet');
  }
  if(!run.outbound&&run.heard.includes('quiet')){run.outbound=true;selectExpedition();save()}
  const range=dist(flight.pos,cedarFlagFix);
  if(run.outbound&&range<=4500&&run.hailAge==null){run.hailAge=0;queueFlightOrders(run,'cedarHail');save()}
  if(run.hailAge!=null){
   run.hailAge+=dt;
   if(run.hailAge>=3){
    queueFlightOrders(run,'cedarSilence');
    if(range<=3000){run.revealed=true;queueFlightOrders(run,'wall','works','cedarTugs');krellPhase('divert',cedarFlagFix)}
   }
  }
 }
 if(s.phase==='divert'){
  if(run.waiting&&!transit){
   const entry=krellLane();
   if(flight.auto&&flight.auto!==entry?.id)delete run.waiting;
   else if(entry&&cedarWingAhead(entry)){delete run.waiting;maneuver('dock',entry)}
  }
  const frame=world.find(e=>e.constructionFrame==='A8');
  if(!run.inspected&&dist(flight.pos,frame.pos)<=1750){
   run.inspected=true;repairKrellConvoy();queueFlightOrders(run,'cedarFrames');buildCedarFleet(s);
   save();s.cedarCheckpoint=JSON.parse(JSON.stringify(p));save();
  }
  if(!run.constructionOpen&&run.heard.includes('cedarFrames')){run.constructionOpen=true;selectExpedition();save()}
 }
 if(run.calls.length&&(s.phase==='rearguard'||s.phase==='rally'||s.phase==='open')){
  const lost=Number(s.lost.includes('rearGun0'))+Number(s.lost.includes('rearGun1'));
  if(lost||s.phase!=='rearguard'){
   const active=radio?.orderBook===run?radio.flightOrder:run.orderRecording?.key;
   const obsolete=key=>key!==active&&(key==='cedarGuns'||key==='cedarFar'||
    (lost===2||s.phase!=='rearguard')&&['guard','cedarKill'].includes(key));
   if(run.calls.some(obsolete))run.calls=run.calls.filter(key=>!obsolete(key));
  }
 }
 if(s.phase==='rearguard'){
  const kade=expeditionShip('kade');
  if(!run.warned&&dist(flight.pos,cedarPatrolFix)>6000&&expeditionShip('rearGun0')&&expeditionShip('rearGun1')){
   run.warned=true;queueFlightOrders(run,'cedarFar');
  }
  if(run.heard.includes('cedarRefuse')&&(kade&&dist(kade.pos,cedarRallyPoint())<500||s.lost.filter(role=>role.startsWith('rearGun')).length>=2)){
   queueFlightOrders(run,'away');krellPhase('rally');
  }
 }else if(s.phase==='rally'){
  const range=dist(flight.pos,cedarRallyPoint());
  if(!run.debrief&&range<=2600){
   run.debrief=true;repairKrellConvoy();
   queueFlightOrders(run,'cedarClear',(run.gunHits||0)>=30?'proud':'cedarScold');save();
  }
  if(run.debrief&&krellArrived(cedarRallyPoint(),1000)){
   queueFlightOrders(run,'cedarRoll','cedarHome');if(run.heard.includes('cedarHome'))krellPhase('open');
  }
 }
 playFlightOrders(run,krellTalk,cedarClipSeconds);
}
function moveCedarShip(e,s,dt){
 const run=s.cedarFlight,role=e.expeditionRole;
 if(e.cedarFleet){
  if(role.startsWith('rearGun')){
   if(s.phase==='divert'){e.vel=[0,0,0];return true}
   const victim=cedarVictim(e)||flight;
   if(s.phase==='rearguard'&&dist(e.pos,victim.pos)>600){steerPatrol(e,victim.pos,340,dt);return true}
   if(['rally','open'].includes(s.phase)&&dist(e.pos,cedarPatrolFix)>4000){steerPatrol(e,cedarPatrolFix,180,dt);return true}
   return false;
  }
  if(!run.revealed)return true;
  e.cloak=Math.max(0,e.cloak-dt*.65);
  if(role==='wall'){
   const victim=cedarVictim(e)||flight;if(dist(e.pos,victim.pos)<3200)updateDefenseBattery(e,victim,dt);
   return true;
  }
  if(!role.startsWith('wallWing')&&dist(e.pos,cedarFlagFix)>1750){steerPatrol(e,cedarFlagFix,220,dt);return true}
  return false;
 }
 if(run.revealed&&role.startsWith('tug')){
  const enemy=cedarVictim(e);
  if(enemy&&dist(e.pos,enemy.pos)<800)return false;
  steerPatrol(e,enemy?.pos||cedarFlagFix,400,dt);return true;
 }
 if(s.phase==='approach'&&!run.pumpWatch&&role==='tobin'){
  steerPatrol(e,gridRing([krellLanes.iceRun[0],6]).pos,430,dt);return true;
 }
 if(s.phase==='divert'&&run.constructionOpen&&cedarLeadRoles.includes(role)){
  const entry=krellLane(),exit=getE(entry.mate),axis=V.unit(V.sub(exit.pos,entry.pos));
  if(V.dot(V.sub(e.pos,entry.pos),axis)<1000){
   if(dist(e.pos,entry.pos)>90)steerPatrol(e,entry.pos,420,dt);else startNpcLane(e,entry,exit);
  }else{const slot=cedarLeadRoles.indexOf(role);steerPatrol(e,V.add(exit.pos,[(slot-1)*95,slot*24,-220]),420,dt)}
  return true;
 }
 if(['rearguard','rally','open'].includes(s.phase)&&cedarLeadRoles.includes(role)){
  if(s.phase==='rearguard'&&!run.heard.includes('cedarRefuse')){e.vel=[0,0,0];return true}
  const axis=V.unit(V.sub(cedarPatrolFix,cedarRallyPoint()));
  const offset=role==='quill'?[-90,35,0]:role==='senet'?[90,-15,0]:[0,0,0];
  const berth=V.add(V.add(cedarRallyPoint(),V.mul(axis,280)),offset);
  if(dist(e.pos,berth)>65)steerPatrol(e,berth,390,dt);else e.vel=[0,0,0];
  return true;
 }
 return false;
}
function cedarVictim(e){
 const s=expeditionState(),role=e.expeditionRole;
 if(!s.cedarFlight.revealed)return null;
 if(role==='wall'||role.startsWith('wallGun'))return expeditionShips().find(q=>q.expeditionRole.startsWith('tug'));
 if(role.startsWith('tug'))return expeditionShip('wall')||expeditionShip('wallGun0')||expeditionShip('wallGun1');
 if(role.startsWith('rearGun'))return role==='rearGun0'?null:expeditionShip('tobin');
 if(role.startsWith('wallWing'))return e.passSlot%2?expeditionShip('tug'+(e.passSlot%3)):null;
 if(!e.expeditionFoe)return expeditionHostiles().find(q=>isHostile(q)&&dist(q.pos,e.pos)<800);
 return null;
}
const cedarClipSeconds={
 cedarWake:7.68,cedarPassenger:5.68,cedarWater:5.36,cedarLane:4.80,cedarFitters:5.52,cedarBook:6.16,
 cedarNames:5.20,cedarWatch:5.36,cedarHail:5.76,cedarSilence:6.00,cedarTugs:5.04,cedarFrames:5.92,
 cedarWire:3.36,cedarLoad:4.64,cedarRead:6.96,cedarBreak:4.16,cedarGuns:4.64,cedarEscort:5.52,
 cedarRefuse:4.96,cedarKill:3.76,cedarFar:4.48,cedarClear:4.72,cedarScold:4.32,cedarRoll:4.80,
 cedarHome:5.60,cold:5.44,quiet:6.64,course:9.60,wall:5.68,works:5.60,
 split:5.20,guard:5.52,away:8.72,proud:6.40
};
