'use strict';

const heronSidingExit=[-33911,0,-26344];
function heronEscortObjective(s){
 if(s.phase==='open')return yardPortal();
 if(s.phase==='intercept')return expeditionHostiles().find(e=>e.heronPursuer)||yardShip('heron');
 return yardShip('heron');
}
function heronEscortOrders(s){
 if(transit?.hole)return ['Crossing to Brass Spire.','Sumi has the helm of Glass Heron. Listen for the port watch.'];
 const r=s.heronEscort,ship=yardShip('heron'),hole=yardPortal();
 const distance=ship&&hole?(dist(ship.pos,hole.pos)/1000).toFixed(1)+' km to the western hole':'';
 const health=ship?'Glass Heron · '+Math.ceil(100*ship.health/ship.maxHealth)+'% hull':'';
 const pods=yardPodOrders();
 if(pods&&ship){
  const margin=Math.ceil(yardRescueMargin(ship));
  return [margin>0?'Tractor the workers’ pods before Glass Heron leaves · '+margin+' m left.':'Keep the tractor on the pods.',pods];
 }
 if(s.phase==='intercept'){
  const n=expeditionHostiles().filter(e=>e.heronPursuer).length;
  return [flight.autoMode==='formation'&&flight.auto!=null?'Break formation (F4) and defend Glass Heron.':'Defend Glass Heron. Objective (N) → Track (F2).',
   n+(n===1?' pursuing fighter':' pursuing fighters')+' · '+health];
 }
 if(s.phase==='open')return ['Cross to Brass Spire with Onda, Kade and Glass Heron.',r.waiting?'Holding for the convoy to reach the aperture.':'Objective (N) → Dock (F3) · '+health];
 if(ship&&(flight.auto!==ship.id||flight.autoMode!=='formation'))
  return ['Stay with Glass Heron. Objective (N) → Formation (F4).',distance+' · '+health];
 return [r.siding?'Escort Glass Heron through the outer cloud.':'Stay with Glass Heron as Sumi rounds the siding.',distance+' · '+health];
}
function buildHeronPursuit(s){
 const r=s.heronEscort;if(!r.contacts)return;
 for(const [i,pos] of r.contacts.entries()){
  yardActor('pursuit'+i,'Directorate pursuit '+(i+1),i===0||i===3?16:15,pos.slice(),235,{
   foe:true,faction:'Rheinland Military',heronPursuer:true,passSlot:i,gunIndex:7,cloak:1
  });
 }
}
function moveHeronConvoy(e,s,dt){
 const r=s.heronEscort,role=e.expeditionRole,ship=yardShip('heron'),hole=yardPortal();
 if(role==='heron'){
  if(s.phase==='intercept'){e.vel=V.mul(e.vel,Math.exp(-dt*1.6));e.pos=V.add(e.pos,V.mul(e.vel,dt));return true}
  const dest=r.siding?V.add(hole.pos,[0,35,45]):heronSidingExit;
  const speed=r.siding?Math.min(365,50+dist(e.pos,heronSidingExit)*.24):98;
  steerPatrol(e,dest,speed,dt);return true;
 }
 if(e.heronPursuer){e.cloak=Math.max(0,e.cloak-.70*dt);return false}
 if(!ship||!hole)return false;
 if(s.phase==='intercept'&&expeditionVictim(e))return false;
 const offset=role==='onda'?[94,33,120]:role==='kade'?[-84,42,58]:[(Number(role.at(-1))-1)*118,64,-120-72*Number(role.at(-1))];
 followWingSlot(e,dt,offset,ship);return true;
}
function checkHeronDamage(s){
 const ship=yardShip('heron');if(!ship||ship.dead)return;
 const r=s.heronEscort||s.heartwaterFlight;
 const reported=p.mission.heronDamageCalls??=[];
 for(const [fraction,key] of [[.5,'heronHalf'],[.2,'heronLow']]){
  if(ship.health>ship.maxHealth*fraction||reported.includes(key))continue;
  reported.push(key);queueFlightOrders(r,key);
 }
}
function heronWingAtHole(){
 const s=p.mission?.expeditionState,hole=yardPortal();
 return !!s?.heronEscort?.cleared&&!!hole&&['onda','kade','heron'].every(role=>{
  const ship=yardShip(role);return ship&&!ship.dead&&dist(ship.pos,hole.pos)<850;
 });
}
function holdHeronHole(s,e){
 if(!inInteractionRange(e,flight.pos)||heronWingAtHole())return false;
 flight.auto=null;flight.throttle=0;flight.cruise=false;flight.charge=0;
 if(!s.heronEscort.waiting){s.heronEscort.waiting=true;notify('Holding at the western aperture for Glass Heron');save()}
 return true;
}
function updateHeronConvoy(s){
 const r=s.heronEscort,heron=yardShip('heron'),onda=yardShip('onda'),hole=yardPortal();
 if(!heron||!onda||!hole)return;
 if(!s.heartwaterCheckpoint&&mode==='flight')recordHeartwaterCheckpoint(s);
 queueFlightOrders(r,'heronOutbound','heronManifest','heronMarks','heronGather');
 checkHeronDamage(s);
 if(!r.siding&&dist(heron.pos,heronSidingExit)<500){
  r.siding=true;queueFlightOrders(r,'search','sealed');yardCheckpoint('escort');
 }
 const gap=dist(onda.pos,hole.pos);
 if(r.siding&&!r.contacts&&gap<18000){
  const course=V.unit(V.sub(hole.pos,heron.pos)),basis=lookAt(flight.pos,V.add(flight.pos,course)).basis;
  // Two pairs approach the convoy from the bow, at their four individual ranges from Rook.
  r.contacts=[[-.13,.08,1],[-.065,.04,1],[.07,-.045,1],[.14,-.08,1]].map((axis,i)=>
   mountToWorld(V.unit(axis),flight.pos,basis,2500-25*i));
  queueFlightOrders(r,'aftContact','aftOrder','aftCover');yardCheckpoint('intercept');recordHeartwaterCheckpoint(s);
 }
 if(r.contacts&&!r.fought&&s.lost.filter(role=>/^pursuit[0-3]$/.test(role)).length===4){
  r.fought=true;queueFlightOrders(r,'aftClear');yardCheckpoint('run');
 }
 if(r.fought&&!r.atHole&&gap<800){r.atHole=true;queueFlightOrders(r,'aftPermission');save()}
 playFlightOrders(r,yardTalk,heronEscortClipSeconds);
 if(r.atHole&&!r.cleared&&r.heard.includes('aftPermission')){r.cleared=true;yardCheckpoint('open')}
 if(r.waiting&&heronWingAtHole()){delete r.waiting;interact(hole,true)}
}
const heronEscortClipSeconds={
 yardGuardOne:7.04,yardGuardTwo:7.28,yardGuardThree:5.60,yardWingOne:6.56,yardWingTwo:6.72,
 yardWingThree:7.28,yardWingFour:6.88,heronHalf:6.56,heronLow:8.08,heronOutbound:7.76,
 heronManifest:6.96,heronMarks:7.92,heronGather:9.68,aftContact:5.84,aftOrder:5.68,
 aftCover:4.08,aftClear:6.40,aftPermission:8.08,search:5.68,
 sealed:8.00
};
const heartwaterRaidClipSeconds={...heartwaterClipSeconds,...heronEscortClipSeconds};
