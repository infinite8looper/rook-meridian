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
 const r=s.gateSortie,pulse=U.guns.findIndex(g=>g.name==='Ghost Current');
 for(const [role,name,fix,type,slot] of sortieOfficers){
  spawnSphereEscort(role,name,type,juniperFix(...fix),{sortieSlot:slot});
 }
 for(const [group,[name,fix,slot]] of sortiePairs.entries()){
  const form=surveyFormation(fix,ridgeHeading,juniperFix);
  for(const [i,offset] of [[0,0,0],[-45,0,14]].entries()){
   const reserve=group===0;
   spawnSphereEscort('sortie'+group+'-'+i,(reserve?'Reserve bomber · ':'')+name+(i?' Two':' Lead'),'Anubis',form.position(offset),
    {sortieSlot:V.add(slot,offset),sortiePair:group,passSlot:i,yaw:form.yaw,pitch:form.pitch});
  }
 }
 if(r.seenAt!=null)evacHeavy('gateCapital','Choir gate battleship',juniperFix(46199,0,-10737),{cloak:1});
 if(r.ambushAt!=null){
  // Keep an old in-progress encounter intact, including its remaining hull.
  // A fresh formation uses the same interceptors as the other side of the gate.
  const fit=r.guardHull?{gatePatrol:true,npcHull:cityPatrolHull,pilotLevel:13,gunSlots:3,
   cmStock:0,mineStock:0,missileStock:0,disruptorStock:0,guardBots:4,
   shield:0,maxShield:0,shieldType:'No shield fitted'}:{};
  for(const [g,fix] of [[47064,0,-11047],[46838,0,-10387]].entries()){
   const form=surveyFormation(fix,ridgeHeading,juniperFix);
   for(const [i,offset] of sphereGuardSeats.entries()){
    rescueActor('gateRaid'+g+'-'+i,'Choir gate wing '+(g+1)+' · '+(i+1),38,form.position(offset),r.guardHull||240,true,
     {...fit,...(r.guardHull?{turretLoadout:[],cargo:{}}:{}),gateRaid:g,passSlot:i,gunIndex:pulse,gunLoadout:[pulse,pulse,pulse],cloak:1,faction:'Nomads',yaw:form.yaw,pitch:form.pitch});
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
// Four abreast in three ranks. Keep the same places in the receiving gate's
// frame, including the vacant places of lost ships. The widest corner is
// 55 m off axis and the last rank clears the receiving rim behind Rook.
const homeGateRanks=[
 ['kade','ward','otto','orrel'],
 ['sortie1-0','sortie2-0','sortie1-1','sortie2-1'],
 ['sortie3-0','sortie0-0','sortie3-1','sortie0-1']
];
function homeGateSeat(role){
 for(const [rank,roles] of homeGateRanks.entries()){
  const i=roles.indexOf(role);
  if(i!==-1)return [i%2?-44:44,i<2?32:-32,-72-72*rank];
 }
}
function closeGateWing(e,gate,dt){
 // Key the final approach to the ring. A barrel roll by the pilot must
 // not sling the wing across the line of the reserve.
 const axis=transit?.e===gate?transit.axis:gateTravelAxis(gate,V.sub(gate.pos,flight.pos),flight.direction[2]);
 const frame=V.basis(Math.atan2(axis[0],axis[2]),Math.asin(clamp(axis[1],-1,1)));
 if(!e.escortFit.gateSeat)assignGateSeats(frame);
 followWingSlot(e,dt,e.escortFit.gateSeat,flight,frame,320);
}
function assignGateSeats(frame){
 // Compute once after the fight, before anyone moves. Two straight paths
 // cannot cross at equal progress if exchanging their ends would be longer.
 // Each swap strictly decreases the sum of squared distances.
 const wing=expeditionShips().filter(e=>!e.expeditionFoe&&e.escortFit);
 const points=wing.map(e=>frame.map(v=>V.dot(v,V.sub(e.pos,flight.pos))));
 const seats=wing.map(e=>homeGateSeat(e.expeditionRole));
 let changed;
 do{
  changed=false;
  for(let i=0;i<wing.length;i++)for(let j=i+1;j<wing.length;j++){
   if(V.dot(V.sub(points[i],points[j]),V.sub(seats[i],seats[j]))>=-.001)continue;
   [seats[i],seats[j]]=[seats[j],seats[i]];
   changed=true;
  }
 }while(changed);
 wing.forEach((e,i)=>{e.escortFit.gateSeat=seats[i]});
}
function sortieVictim(e,s){
 if(s.phase!=='guard'&&s.phase!=='open')return null;
 if(e.gateRaid!=null){
  if(e.passSlot===0||e.passSlot===1&&!e.gateRaid)return flight;
  return expeditionShip(e.passSlot===2?'ward':'otto')||flight;
 }
 if(e.evacHeavy)return nearest(expeditionShips().filter(q=>!q.expeditionFoe&&!q.docked).concat(flight),e.pos);
 if(e.sortiePair===0)return null;
 const fighter=nearest(expeditionHostiles().filter(q=>!q.evacHeavy&&q.cloak<.5),e.pos);
 if(fighter)return fighter;
 // Ward promised to cover the bombers. After the interceptors break up,
 // the other pairs screen the crossing instead of all taking Rook's mark.
 // Kade can still get a wounded pilot through the last stretch.
 return e.expeditionRole==='kade'&&p.hull<.5*maxHull()?expeditionShip('gateCapital'):null;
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
 if(!e.expeditionFoe&&s.phase==='open'){
  closeGateWing(e,gate,dt);
  return true;
 }
 if(e.sortiePair===0||e.expeditionRole==='ward'&&s.phase==='guard'&&!expeditionHostiles().some(q=>q.gateRaid!=null)){
  const inward=V.unit(V.sub(juniperPass.center,gate.pos));
  const slot=e.expeditionRole==='ward'?[-180,110,-70]:e.sortieSlot;
  const hold=V.add(gate.pos,V.add(V.mul(inward,2000),slot));
  steerPatrol(e,hold,240,dt);return true;
 }
 const target=sortieVictim(e,s);
 if(e.evacHeavy){if(target)updateDefenseBattery(e,target,dt);return true}
 if(e.gatePatrol){
  updateSphereInterceptor(e,dt);
  if(flySphereCombatStation(e,target,dt))return true;
  if(target&&dist(target.pos,e.pos)>600&&dist(target.pos,e.pos)<e.weaponBank.guard.range){
   updateNpcEquipment(e,V.unit(V.sub(target.pos,e.pos)),dt,target);
   fireSphereInterceptor(e,target,dt);
  }
 }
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
 // Allow the three approach calls to finish before the 2.5 km ambush.
 // The carrier's position and the actual visual reveal stay unchanged.
 if(s.phase==='approach'&&d<10500)queueFlightOrders(r,'gateStone','gateSilence','gateLook');
 if((s.phase==='approach'||s.phase==='start'&&d<2500)&&d<6500&&r.seenAt==null){
  r.seenAt=r.clock;buildGateSortie(s);queueFlightOrders(r,'gateStone','gateSilence','gateLook');save();
 }
 if((s.phase==='approach'||s.phase==='start')&&d<2500){
  r.ambushAt=r.clock;r.guardHull=sphereInterceptorHull();
  queueFlightOrders(r,'gateHeavy','gateVolley');expeditionPhase('guard');
 }
 if(s.phase==='guard'&&r.clock-r.ambushAt>=2&&!r.marked){r.marked=true;selectExpedition();save()}
 if(s.phase==='guard'&&s.lost.includes('gateCapital')){
  repairEvacuationWing();
  queueFlightOrders(r,'gateCross');expeditionPhase('open');
 }
 if(mode==='flight')playFlightOrders(r,evacuationTalk,sortieCallSeconds);
}
