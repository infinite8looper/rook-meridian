'use strict';

// St01 carrier launch. Each pair occupies its own flight slot behind the guide.
const sortiePairs=[
 ['Cinder',[25170,0,-20050],[-105,40,-140]],['Kiln',[25070,0,-20050],[160,95,-205]],
 ['Lantern',[25470,0,-20050],[-205,-110,-290]],['Amber',[25670,0,-20050],[250,-45,-340]]
];
const sortieOfficers=[
 ['orrel','Orrel · flight commander',[24961,0,-20300],'Anubis',[0,0,0]],
 ['kade','Nami Kade',[25210,0,-20090],'Defender',[75,32,-55]],
 ['ward','Ellis Ward',[25220,0,-20100],'Anubis',[-70,35,-75]],
 ['otto','Otto von Kessel',[25230,0,-20100],'Valkyrie',[35,-38,-95]]
];
const sortieCallSeconds={form:8,ferryGone:6,gateBearing:8.32,gateFeint:8.4,gateWager:7.28,gateStake:9.36,gateStone:8.32,gateSilence:6.88,gateLook:4.24,gateHeavy:5.04,gateVolley:7.44,gateCross:7.28};
function buildGateSortie(s){
 const r=s.gateSortie,gun=U.guns.findIndex(g=>g.name==='Lucero Mk II'),pulse=U.guns.findIndex(g=>g.name==='Ghost Current');
 for(const [role,name,fix,type,slot] of sortieOfficers){
  rescueActor(role,name,Models.shipIndex(type),juniperFix(...fix),990,false,{sortieSlot:slot,gunIndex:gun,gunLoadout:[gun,gun,gun]});
 }
 for(const [group,[name,fix,slot]] of sortiePairs.entries()){
  const form=surveyFormation(fix,ridgeHeading,juniperFix);
  for(const [i,offset] of [[0,0,0],[-45,0,14]].entries()){
   const reserve=group===0;
   rescueActor('sortie'+group+'-'+i,(reserve?'Reserve bomber · ':'')+name+(i?' Two':' Lead'),Models.shipIndex('Anubis'),form.position(offset),reserve?970:680,false,
    {sortieSlot:V.add(slot,offset),sortiePair:group,passSlot:i,yaw:form.yaw,pitch:form.pitch,gunIndex:gun,gunLoadout:[gun,gun,gun],
    ...(reserve?{launcherIndex:U.secondaries.findIndex(w=>w.kind==='torpedo'),torpedoStock:4,missileStock:0}:{})});
  }
 }
 if(r.seenAt!=null)evacHeavy('gateCapital','Choir gate battleship',juniperFix(46199,0,-10737),{cloak:1});
 if(r.ambushAt!=null){
  for(const [g,fix] of [[47064,0,-11047],[46838,0,-10387]].entries()){
   const form=surveyFormation(fix,ridgeHeading,juniperFix);
   for(const [i,offset] of [[-25,0,0],[25,0,0],[0,25,0]].entries()){
    rescueActor('gateRaid'+g+'-'+i,'Choir gate wing '+(g+1)+' · '+(i+1),38,form.position(offset),240,true,
     {gateRaid:g,passSlot:i,gunIndex:pulse,gunLoadout:[pulse,pulse,pulse],cloak:1,faction:'Nomads',yaw:form.yaw,pitch:form.pitch});
   }
  }
 }
 return sortieObjective(s);
}
function sortieObjective(s){
 if(s.phase==='open')return evacGate();
 if(s.phase==='guard'&&s.gateSortie.marked)return expeditionShip('gateCapital')||evacGate();
 return expeditionShip('orrel');
}
function sortieVictim(e,s){
 if(s.phase!=='guard'&&s.phase!=='open')return null;
 if(e.gateRaid!=null){
  if(e.passSlot===0||e.passSlot===1&&!e.gateRaid)return flight;
  return expeditionShip(e.passSlot===2?'ward':'otto')||flight;
 }
 if(e.evacHeavy)return nearest(expeditionShips().filter(q=>!q.expeditionFoe&&!q.docked).concat(flight),e.pos);
 if(e.sortiePair===0)return null;
 return nearest(expeditionHostiles().filter(q=>!q.evacHeavy&&q.cloak<.5),e.pos)||expeditionShip('gateCapital');
}
function moveSortieShip(e,s,dt){
 const r=s.gateSortie,gate=evacGate(),leader=expeditionShip('orrel');
 if(e.expeditionFoe){
  if(r.ambushAt==null)return true;
  e.cloak=clamp(1-(r.clock-r.ambushAt)/2,0,1);if(e.cloak>.85)return true;
 }
 if(s.phase==='start')return true;
 if(s.phase==='approach'){
  if(e===leader){
   const delta=V.sub(gate.pos,e.pos),d=V.len(delta);
   if(d<=2100){e.vel=[0,0,0];return true}
   const escortGap=dist(e.pos,flight.pos);
   const pace=escortGap>1000?80:escortGap>500?190:310;
   const axis=V.unit(delta),dir=npcSceneryDetour(e,gate,axis,d)||axis;
   steerPatrol(e,V.add(e.pos,V.mul(dir,d-2100)),pace,dt);
  }else if(leader)followWingSlot(e,dt,e.sortieSlot,leader);
  return true;
 }
 if(e.sortiePair===0){
  const inward=V.unit(V.sub(juniperPass.center,gate.pos));
  const hold=V.add(gate.pos,V.add(V.mul(inward,2000),e.sortieSlot));
  steerPatrol(e,hold,240,dt);return true;
 }
 const target=sortieVictim(e,s);
 if(e.evacHeavy){if(target)updateDefenseBattery(e,target,dt);return true}
 if(target&&dist(target.pos,e.pos)>600){steerPatrol(e,target.pos,e.expeditionFoe?285:335,dt);return true}
 if(target)return false;
 if(!e.expeditionFoe)followWingSlot(e,dt,e===leader?[-100,30,-140]:e.sortieSlot);
 return true;
}
function updateGateSortie(s,dt){
 const r=s.gateSortie,gate=evacGate(),leader=expeditionShip('orrel');
 r.clock+=dt;
 if(!s.sortieCheckpoint&&mode==='flight'){save();s.sortieCheckpoint=JSON.parse(JSON.stringify(p));save()}
 if(s.phase==='start'&&leader&&dist(leader.pos,flight.pos)<320){
  r.departAt=r.clock;queueFlightOrders(r,'form','ferryGone');expeditionPhase('approach');
 }
 if(r.departAt!=null){
  if(r.clock-r.departAt>=15)queueFlightOrders(r,'gateBearing');
  if(r.clock-r.departAt>=25)queueFlightOrders(r,'gateFeint','gateWager','gateStake');
 }
 const d=dist(flight.pos,gate.pos);
 if((s.phase==='approach'||s.phase==='start'&&d<2500)&&d<6500&&r.seenAt==null){
  r.seenAt=r.clock;buildGateSortie(s);queueFlightOrders(r,'gateStone','gateSilence','gateLook');save();
 }
 if((s.phase==='approach'||s.phase==='start')&&d<2500){
  r.ambushAt=r.clock;queueFlightOrders(r,'gateHeavy','gateVolley');expeditionPhase('guard');
 }
 if(s.phase==='guard'&&r.clock-r.ambushAt>=2&&!r.marked){r.marked=true;selectExpedition();save()}
 if(s.phase==='guard'&&s.lost.includes('gateCapital')){
  for(const ally of expeditionShips().filter(e=>!e.expeditionFoe))ally.health=Math.max(ally.health,ally.maxHealth*.75);
  queueFlightOrders(r,'gateCross');expeditionPhase('open');
 }
 if(mode==='flight')playFlightOrders(r,evacuationTalk,sortieCallSeconds);
}
