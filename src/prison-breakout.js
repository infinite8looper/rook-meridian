'use strict';

// Formation offsets use the ships' local axes on the original Frostline chart.
const prisonRally=[64935,226,27866];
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
  rescueActor('block'+i,i?'CNS October':'CNS Old Republic',36,pos.slice(),6100,true,{faction:'Liberty Navy',capital:true,rescueCapital:true,prisonBlockship:true,blockadeFoe:true,yaw:heading.yaw,r:139,scale:61,gunIndex:reliefGunIndex(true)});
 }
 if(r.warnedAt!=null)rescueActor('prisonGunboat','Directorate gunboat Absalom',35,[64700,0,33945],2800,true,
  {prisonGunboat:true,capital:true,gunboat:true,blockadeFoe:true,r:45,scale:24,gunIndex:reliefGunIndex(true),faction:'Rheinland Military'});
 if(r.uncloakedAt!=null){
  const shape=prisonFormation(r.contacts,[.7,0,-.7,0]),gun=U.guns.findIndex(g=>g.name==='Ghost Current');
  for(let i=0;i<5;i++)rescueActor('choirPursuit'+i,'Choir pursuit '+(i+1),38,shape.position(badlandsSlots[i]),280,true,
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
 s.prisonCheckpoint=point;save();
}
function updatePrisonBreakout(s,dt){
 const r=s.prisonEscape;r.clock+=dt;
 if(s.phase!=='start'&&s.phase!=='run')return false;
 if(s.phase==='start'){queueFlightOrders(r,'wardOutbound','wakeLights');rescuePhase('run')}
 const cruiser=expeditionShip('strider'),range=dist(cruiser.pos,prisonGatePosition());
 if(range<=15000&&r.warnedAt==null){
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
 if(range<=8000&&r.heard.includes('holdWakes')){
  r.blockedAt=r.clock;rescuePhase('blockade','net');return true;
 }
 playFlightOrders(r,rescueTalk,prisonEscapeTimes);return true;
}
function prisonPursuitTarget(e){return e.prisonPursuit==='strider'?expeditionShip('strider'):null}
function movePrisonBreakout(e,s,dt){
 const r=s.prisonEscape,role=e.expeditionRole,lead=expeditionShip('strider');
 if(e.prisonPursuit){
  if(e.prisonHold&&r.blockedAt==null||e.cloak>=.99){e.vel=[0,0,0];return true}
  const target=prisonPursuitTarget(e)||flight,range=dist(e.pos,target.pos);
  if(range>(target===flight?800:1500)){steerPatrol(e,target.pos,range>2200?595:370,dt);return true}
  return false;
 }
 if(e.prisonWatch||e.prisonBlockship||e.prisonGunboat){
  if(e.prisonGunboat&&r.blockedAt!=null&&lead&&dist(e.pos,lead.pos)>1500)steerPatrol(e,lead.pos,265,dt);
  const victim=rescueVictim(e)||flight;if(dist(victim.pos,e.pos)<1800)updateDefenseBattery(e,victim,dt);
  return true;
 }
 if(!['start','run'].includes(s.phase)){
  if(e.escortSlot!=null||e.watchSlot!=null){if(rescueVictim(e))return false;followWingSlot(e,dt,[-45+(e.escortSlot??e.watchSlot)*45,45,-75],lead||expeditionShip('kade'));return true}
  return null;
 }
 if(r.clock<3){e.vel=[0,0,0];return true}
 if(e===lead||role==='kade'||role==='selvedge0'){
  const v=V.unit(V.sub(prisonPosition(),prisonRally)),offset=role==='strider'?[0,0,0]:role==='kade'?[95,-35,145]:[-170,75,-100];
  const goal=V.add(V.add(prisonRally,V.mul(v,460)),offset);
  steerPatrol(e,goal,Math.min(485,115+(r.clock-3)*20),dt);return true;
 }
 if(role==='ward')followWingSlot(e,dt,[45,0,-14],expeditionShip('kade'));
 else if(e.watchSlot!=null)followWingSlot(e,dt,badlandsSlots[e.watchSlot].map((n,i)=>i===2?-n:n),expeditionShip('selvedge0')||lead);
 else if(role==='tender'||e.escortSlot!=null)followWingSlot(e,dt,role==='tender'?[200,0,0]:[[-55,50,-188],[55,50,-189],[-110,60,-225]][e.escortSlot],lead);
 else return null;
 return true;
}
const prisonEscapeTimes={wardOutbound:8.08,wakeLights:7.84,wardGunboat:6.4,wardContact:4.72,blue:7.28,insideScreen:5.12,holdWakes:8.72};
