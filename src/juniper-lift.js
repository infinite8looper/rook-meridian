'use strict';

const surveyEscortOffset=[-32,18,-86];

// The last pair holds in the plasma bank. The other six pairs cover the launch.
const liftFlights=[
 ['Cinder',[2608,0,-2803]],['Amber',ridgeStations[0]],['Kiln',ridgeStations[1]],
 ['Bell',[2986,0,-2385]],['Glass',[2886,0,-2185]],['Lantern',[3086,0,-2185]],
 ['Slate',[11146,0,-9037]]
];
// In the bank Quill can see several fragments ahead. Sail a clear chord
// around the group instead of dropping the drive at each near edge. The
// short-range helm still checks the actual bearing on every frame.
const liftLeadSpeed=208;
const liftBearings=new WeakMap();
function liftGlassCourse(e,forward,distance){
 const horizon=Math.min(940,distance);
 if(horizon<420)return forward;
 const last=liftBearings.get(e),held=last&&V.dot(last.axis,forward)>.995;
 if(held&&dist(last.pos,e.pos)<38)return last.course;
 const origin=V.add(e.pos,V.mul(e.vel||[0,0,0],.42)),rocks=[];
 for(const body of world){
  if(!body.juniperCell||body.dead)continue;
  const delta=V.sub(body.pos,origin),along=V.dot(delta,forward);
  const radius=body.r+e.r+64;
  if(along<0||along>horizon+radius||V.dot(delta,delta)-along*along>(radius+along*.68)**2)continue;
  rocks.push({delta,radius,range:V.dot(delta,delta)});
 }
 // Project the coasting distance first. A late reversal cannot clear a
 // rock which the hull is already passing on its current velocity.
 function clear(axis){
  return rocks.every(({delta,radius,range})=>{
   const d=V.dot(delta,axis);
   return d<=0||range-d*d>=radius*radius;
  });
 }
 let course=forward;
 if(!clear(forward)){
  const previous=held?last.course:forward;
  const right=V.unit(V.cross(Math.abs(forward[1])>.9?[1,0,0]:[0,1,0],forward));
  const up=V.cross(forward,right);
  let best=-Infinity;
  // Prefer holding the existing turn over zigzagging between two
  // equivalent gaps. Still let a much straighter track win.
  if(held&&clear(previous)){course=previous;best=V.dot(course,forward)+.84}
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,side=V.add(V.mul(right,Math.cos(a)),V.mul(up,Math.sin(a)));
   for(let j=1;j<=7;j++){
    const axis=V.unit(V.add(forward,V.mul(side,.09*j)));
    if(!clear(axis))continue;
    const score=V.dot(axis,forward)+.82*V.dot(axis,previous);
    if(score>best){best=score;course=axis}
    break;
   }
  }
 }
 liftBearings.set(e,{pos:e.pos.slice(),axis:forward,course});
 return course;
}
const liftCallSeconds={liftCommand:7.84,liftWing:7.12,flank:7,climb:7,liftBreak:5.68,pikaJoin:9.04,pikaQuery:3.12,
 pikaCount:8.56,pikaAnswer:3.52,liftRecall:10.64,quiet:7,reply:8,carrier:6,liftFinal:7.84,liftGate:5.44,received:7};
function buildJuniperLift(s){
 const r=s.liftRun,gun=U.guns.findIndex(g=>g.name==='Lucero Mk II'),pulse=U.guns.findIndex(g=>g.name==='Ghost Current');
 for(const [group,[name,fix]] of liftFlights.entries()){
  const form=surveyFormation(fix,group===6?[.900743,-.008430,-.434240,-.005055]:ridgeHeading,juniperFix);
  for(const [i,slot] of [[0,0,0],[-45,0,14]].entries()){
   const role=group===1&&!i?'ward':'escort'+group+'-'+i;
   rescueActor(role,name+(i?' Two':group===1?' Lead · Ellis Ward':' Lead'),Models.shipIndex('Anubis'),form.position(slot),i?630:930,false,
    {liftWing:group,passSlot:i,gunIndex:gun,gunLoadout:[gun,gun,gun],yaw:form.yaw,pitch:form.pitch});
  }
 }
 for(const [g,fix] of [ridgeAttacks[0],ridgeAttacks[1],[1835,0,-2192]].entries()){
  const form=surveyFormation(fix,ridgeHeading,juniperFix);
  for(const [i,slot] of [[-25,0,0],[25,0,0],[0,25,0]].entries()){
   rescueActor('raid'+g+'-'+i,'Choir interception '+(g+1)+' · '+(i+1),38,form.position(slot),240,true,
    {liftRaid:g,passSlot:i,gunIndex:pulse,gunLoadout:[pulse,pulse,pulse],cloak:1,faction:'Nomads',yaw:form.yaw,pitch:form.pitch});
  }
 }
 rescueActor('kade','Nami Kade',6,juniperFix(2647,0,-2404),990,false,{gunIndex:gun,gunLoadout:[gun,gun,gun]});
 if(!r.commandAboard)rescueActor('orrel','Orrel · command flight',Models.shipIndex('Anubis'),juniperFix(-13000,0,-13000),1000);
 const ferry=laneRoutePort(ferryName);
 if(r.shutters&&!ferry.shutterCycle){const c=r.shutters;ferry.shutterCycle={from:c.from,start:worldClock-c.elapsed,until:worldClock+c.remaining}}
 if(!s.lightDocked){
  const turret=U.guns.findIndex(g=>g.turret&&g.kind==='laser'&&g.tier===3);
  const e=rescueActor('lighter','Survey lighter · Quill and Senet',Models.shipIndex('Armored Transport'),juniperFix(1999,0,-1727),950,false,{r:19,scale:8,evacTransport:true,gunSlots:0,turretLoadout:Array(9).fill(turret)});
  if(e&&r.berth&&!e.npcPort){e.npcPort={...r.berth,port:ferry.id,ticket:++portQueueTicket};e.docked=r.berth.phase==='docked'}
 }
 evacHeavy('diversion','Choir siege ship',juniperFix(8050,-50,-5180),{cloak:1});
 return liftObjective(s);
}
function liftObjective(s){
 return s.phase==='berth'||s.lightDocked?laneRoutePort(ferryName):expeditionShip('lighter');
}
function liftVictim(e){
 if(e.liftRaid!=null){
  if(e.liftRaid===2){const lighter=expeditionShip('lighter');if(lighter&&!lighter.docked&&dist(lighter.pos,cellColony)<5000)return lighter}
  if(!e.passSlot&&dist(flight.pos,cellColony)<5000)return flight;
  return nearest(expeditionShips().filter(q=>q.liftWing<6&&!q.docked&&dist(q.pos,cellColony)<5000),e.pos);
 }
 if(e.evacHeavy)return nearest(expeditionShips().filter(q=>q.liftWing<6),e.pos);
 if(e.liftWing>0&&e.liftWing<6)return nearest(expeditionHostiles(),e.pos);
 return null;
}
function moveLiftShip(e,s,dt){
 const r=s.liftRun,lighter=expeditionShip('lighter'),ferry=laneRoutePort(ferryName);
 if(e.expeditionFoe){e.cloak=clamp(1-(r.clock-1)/2,0,1);if(e.cloak>.85)return true}
 if(e.evacTransport){
  const gap=dist(e.pos,flight.pos);
  if(gap>800)r.waitForEscort=true;
  if(gap<350)r.waitForEscort=false;
  if(s.phase==='start'||r.waitForEscort)e.cruiseDisabled=1;
  else e.cruiseDisabled=Math.max(0,(e.cruiseDisabled||0)-dt);
  updateNpcRoute(e,dt,ferry);
  if(e.npcPort){e.npcPort.holdDocked=true;return true}
  if(!e.cruise&&dist(e.pos,cellColony)<5500){
   const threat=nearest(expeditionHostiles().filter(q=>q.liftRaid===2&&q.cloak<.15),e.pos);
   if(threat){
    const aim=V.unit(V.sub(threat.pos,e.pos));updateNpcEquipment(e,aim,dt,threat);
    fireNpcGuns(e,aim,threat,true,threat.pos,dt);
   }
  }
  return true;
 }
 if(e.expeditionRole==='kade'){followWingSlot(e,dt,[-100,50,-200]);return true}
 if(e.expeditionRole==='orrel'){steerPatrol(e,navigationPoint(ferry),410,dt);return true}
 if(e.liftWing===6){
  if(r.relief)followWingSlot(e,dt,e.passSlot?[-155,70,-255]:[-100,50,-200],expeditionShip('kade'));
  return true;
 }
 if(e.liftWing===0&&s.phase!=='start'){
  if(lighter&&!lighter.npcPort)followWingSlot(e,dt,[e.passSlot?-100:100,40,-145],lighter);
  return true;
 }
 const victim=liftVictim(e);
 if(e.evacHeavy){if(victim)updateDefenseBattery(e,victim,dt);return true}
 if(e.liftRaid!=null&&dist(e.pos,cellColony)>5200){steerPatrol(e,juniperFix(...ridgeAttacks[e.liftRaid]),300,dt);return true}
 if(victim&&dist(e.pos,victim.pos)>600){steerPatrol(e,victim.pos,e.expeditionFoe?285:335,dt);return true}
 return !victim;
}
function saveLiftCheckpoint(s){
 delete s.liftCheckpoint;save();s.liftCheckpoint=JSON.parse(JSON.stringify(p));save();
}
function updateJuniperLift(s,dt){
 const r=s.liftRun,lighter=expeditionShip('lighter'),kade=expeditionShip('kade'),slate=expeditionShip('escort6-0'),ferry=laneRoutePort(ferryName);
 r.clock+=dt;
 if(!s.liftCheckpoint&&mode==='flight')saveLiftCheckpoint(s);
 queueFlightOrders(r,'liftCommand','liftWing','flank','climb');
 if(s.phase==='start'&&lighter&&dist(flight.pos,lighter.pos)<300)expeditionPhase('run');
 if(!r.relief&&slate&&kade&&dist(kade.pos,slate.pos)<1500){
  r.relief=true;repairEvacuationWing();
  queueFlightOrders(r,'liftBreak','pikaJoin','pikaQuery','pikaCount','pikaAnswer','liftRecall');save();
 }
 if(lighter&&slate&&dist(lighter.pos,slate.pos)<1500)r.watchDistance=true;
 if(r.watchDistance&&!r.arrival&&lighter&&dist(lighter.pos,flight.pos)>1000&&r.clock>(r.warnAfter||0)){
  notify('Quill is outside escort range · close to 1,000 m');r.warnAfter=r.clock+28;
 }
 if(r.relief&&lighter&&dist(lighter.pos,ferry.pos)<12000)queueFlightOrders(r,'quiet','reply');
 if(!r.commandAboard&&r.heard.includes('liftRecall')){
  r.commandAboard=true;const commander=expeditionShip('orrel');if(commander)commander.dead=true;delete s.ships.orrel;save();
 }
 if(lighter&&dist(lighter.pos,ferry.pos)<3000)queueFlightOrders(r,'carrier');
 // Arriving alone must leave the formation control and the previous
 // checkpoint intact. Reopen the escort on older premature arrivals.
 const atBay=s.lightDocked||lighter&&(lighter.npcPort||dist(lighter.pos,ferry.pos)<1000||
  (dist(lighter.pos,ferry.pos)<1800&&dist(flight.pos,lighter.pos)<=800));
 if(r.arrival&&!atBay)r.arrival=false;
 if(!r.arrival&&atBay&&dist(flight.pos,ferry.pos)<1000){
  // Release the escort before the lighter turns into the carrier's bay.
  if(lighter&&flight.auto===lighter.id){manualFlight(false);flight.throttle=0}
  r.arrival=true;queueFlightOrders(r,'liftFinal','liftGate');saveLiftCheckpoint(s);
 }
 if(!s.lightDocked&&lighter?.docked){s.lightDocked=true;lighter.dead=true;delete s.ships.lighter;delete r.berth;queueFlightOrders(r,'received');selectExpedition();save()}
 if(r.arrival&&s.lightDocked&&s.phase!=='berth')expeditionPhase('berth');
 if(mode==='flight')playFlightOrders(r,evacuationTalk,liftCallSeconds);
}
