'use strict';

// The same four-ship assault patrol guards each side of the two uncharted
// crossings. The two outer systems give it a much larger operating volume.
const frontierPatrolAreas={
 'Omicron Alpha':{center:[27325,0,-7711],radius:2200,chart:'dawnBurialChart'},
 'Omicron Gamma':{center:[24406,0,-43335],radius:6000,chart:'crownBurialChart'},
 'Unknown Alpha':{center:[-66,0,69],radius:50000,chart:'deepDawnChart'},
 'Unknown Gamma':{center:[463,0,485],radius:50000,chart:'twinWorldSurvey'}
};
const choirStrikeIndex=U.guns.findIndex(g=>g.registry==='Nomad Laser D19');
function frontierArea(){
 const area=frontierPatrolAreas[p.system];
 return area&&p[area.chart]&&(p.slot==='free'||p.chapter>=13)&&!p.mission?area:null;
}
const frontierInterceptorArmor=4.1084;
const frontierHullCapacity=factor=>Math.round(4000*frontierInterceptorArmor*.15*factor);
const olderFrontierHull=new Map([.68,1,1.35].map(factor=>[Math.round(4000*4.1084*.04*factor),frontierHullCapacity(factor)]));
function buildChoirInterceptor(slot,pos){
 const gunIndex=choirStrikeIndex;
 // The interceptor is the D19 ship with the ninth armor multiplier and no shield.
 const hull=frontierHullCapacity(prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1);
 return add('enemy','Choir interceptor '+(slot+1),pos,{frontierSlot:slot,model:38,scale:3,r:9,
  faction:'Nomads',aggressed:true,health:hull,maxHealth:hull,shield:0,maxShield:0,shieldType:'No shield fitted',
  pilotLevel:19,npcHull:{...cityPatrolHull,weaponClass:10,cargo:800},guardBots:0,
  gunIndex,gunSlots:3,gunLoadout:[gunIndex,gunIndex,gunIndex],turretLoadout:[],fitClass:10,
  cmStock:0,missileStock:0,disruptorStock:0,mineStock:0,cargo:{},t0:slot*1.7,fire:1+slot*.2});
}
function visitFrontier(restore,arrival){
 if(p.system==='Unknown Alpha'&&!p.deepDawnChart&&!p.mission&&(!restore||p.port||arrival))p.deepDawnChart=1;
 if(p.system==='Unknown Alpha'&&p.deepDawnChart){
  // Leave the added world's landing fix in place. Its southern hemisphere
  // clears the surveyed fold by 615 m and the nearby traffic by at least 530 m.
  const body=laneRoutePort('Survey 01');
  if(body?.landingRing&&body.r===42000)body.pos=V.add(body.landingRing,V.mul(V.basis(65*Math.PI/180,-Math.PI/3)[2],body.r+80));
  const inbound=laneRoutePort('hole:Omicron Alpha');
  if(inbound){inbound.pos=[1075,0,20832];inbound.chartedFold=true;inbound.yaw=0;
   const known=p.localDiscoveries?.[locationKey(inbound)];if(known)known.position=inbound.pos.slice()}
 }
 const saved=p.frontierPatrol;
 if(!restore||p.port||arrival||saved?.system!==p.system||!frontierArea()){
  delete p.frontierPatrol;
  if(arrival&&frontierArea())p.frontierPatrol={system:p.system,arrival:true,wait:3};
  return;
 }
 for(const ship of saved.ships||[]){
  if(!ship.pos?.every(Number.isFinite))continue;
  const e=Object.assign(buildChoirInterceptor(ship.frontierSlot,ship.pos.slice()),ship);
  // Released saves retain their difficulty at spawn, even after a settings change.
  const capacity=olderFrontierHull.get(ship.maxHealth);
  if(capacity){
   e.health=clamp(ship.health/ship.maxHealth,0,1)*capacity;e.maxHealth=capacity;
   if(e.scanReport?.maxHull>0){
    e.scanReport.hull=clamp(e.scanReport.hull/e.scanReport.maxHull,0,1)*capacity;e.scanReport.maxHull=capacity;
   }
  }
 }
 for(const round of saved.rounds||[]){
  const shooter=world.find(e=>e.frontierSlot===round.frontierGunSlot&&e.damageId===round.damageOwner);
  bolts.push({...round,pos:round.pos.slice(),vel:round.vel.slice(),source:shooter?.id,weaponIndex:choirStrikeIndex});
 }
 for(const round of saved.cargo||[]){
  const pod=equipmentCanister(round.index,round.pos,round.wear??0);if(pod)pod.frontierPrize=true;
 }
}
function saveFrontierPatrol(){
 const state=p.frontierPatrol;if(!state||state.system!==p.system)return;
 if(p.port){delete p.frontierPatrol;return}
 state.ships=world.filter(e=>e.frontierSlot!=null&&!e.dead).map(e=>({
  frontierSlot:e.frontierSlot,pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,
  damageId:e.damageId,damageContributors:e.damageContributors,zoneExposure:e.zoneExposure,fire:e.fire,health:e.health,maxHealth:e.maxHealth,fittingHealth:e.fittingHealth,weaponBank:e.weaponBank,
  frontierGroup:e.frontierGroup,...npcDriveSnapshot(e),wanderOrder:e.wanderOrder,pass:e.pass,slow:e.slow,mountAim:e.mountAim,scanned:e.scanned,scanReport:e.scanReport,trackedGun:e.trackedGun
 }));
 state.rounds=bolts.filter(b=>b.frontierGunSlot!=null&&b.age<b.ttl).map(b=>{
  const {source,victim,...round}=b;return {...round,pos:b.pos.slice(),vel:b.vel.slice()};
 });
 state.cargo=world.filter(e=>e.frontierPrize&&!e.dead).map(e=>({index:e.equipmentIndex,pos:e.pos.slice(),wear:e.weaponWear}));
}
function spawnFrontierFormation(state,area,onEntry,random){
 const fits=point=>dist(point,area.center)<=area.radius;
 const solids=world.filter(e=>!e.dead&&['rock','sun','planet','station','gate','lane','wreck'].includes(e.kind));
 const clearance=contactTree(shipMesh(38)).radius*3;
 const course=cruiseFormationCourse(onEntry,flight,random,fits,world.filter(isFlightVessel),(from,to)=>
  solids.every(e=>segmentGap(from,to,e.pos)>e.r+clearance));
 if(!course)return false;
 const group=state.nextSlot??0,basis=V.basis(course.yaw);
 state.nextSlot=group+4;
 for(const [i,seat] of cityPatrolSeats.entries()){
  const ship=buildChoirInterceptor(group+i,mountToWorld(seat,course.at,basis,1));
  Object.assign(ship,{frontierGroup:group,yaw:course.yaw,cruise:true,vel:V.mul(basis[2],300),
   wanderOrder:{point:mountToWorld(seat,course.goal,basis,1),range:course.flyby?401:100,arrival:true}});
 }
 return true;
}
function flyFrontierPatrol(e,dt){
 // Published underway flights keep their original pass and combat state.
 if(e.frontierGroup==null)return false;
 const order=e.wanderOrder;
 if(order?.arrival){
  if(e.cruise&&dist(e.pos,order.point)>order.range){steerPatrol(e,order.point,300,dt);return true}
  e.cruise=false;delete e.wanderOrder;
 }
 const wing=world.filter(q=>!q.dead&&q.frontierGroup===e.frontierGroup);
 const leader=wing.reduce((first,q)=>q.frontierSlot<first.frontierSlot?q:first,e);
 const rivals=world.filter(q=>isFlightVessel(q)&&q.faction&&factionAccord(leader.faction,q.faction)<=-65);
 const victim=nearest([flight,...rivals],leader.pos);
 const leaderDistance=dist(leader.pos,victim.pos);
 // The 2.5 km squad gate is measured from the leader to its chosen target.
 if(!leader.wanderOrder?.arrival&&dist(e.pos,victim.pos)<5000&&(leader===e||leaderDistance<=2500)){
  e.frontierTarget=victim===flight?null:victim.id;return false;
 }
 if(e!==leader){
  const offset=V.sub(cityPatrolSeats[e.frontierSlot%4],cityPatrolSeats[leader.frontierSlot%4]);
  steerPatrol(e,mountToWorld(offset,leader.pos,V.basis(leader.yaw,leader.pitch,leader.roll),1),300,dt);
 }else{
  const area=frontierPatrolAreas[p.system];
  const point=fieldWanderPoint(e,dt,area.center,v=>dist(v,area.center)<area.radius);
  if(point)steerPatrol(e,point,U.ships[e.model].speed,dt);
 }
 return true;
}
function updateFrontierPatrol(dt,random=Math.random){
 const area=frontierArea();if(!area)return false;
 const inside=dist(area.center,flight.pos)<=area.radius;
 const state=p.frontierPatrol??={system:p.system,wait:3};
 if(state.nextSlot==null)state.nextSlot=world.reduce((next,e)=>e.frontierSlot==null?next:Math.max(next,4*(1+Math.floor(e.frontierSlot/4))),0);
 const near=world.filter(e=>isFlightVessel(e)&&isHostile(e)&&dist(e.pos,flight.pos)<=2500);
 const contacts=near.map(combatAttackerId),previous=state.contacts||[];
 if(contacts.length)state.hostiles=(state.hostiles||0)+contacts.filter(id=>!previous.includes(id)).length;
 else if(previous.length){state.hostiles=0;state.relief=35}
 state.contacts=contacts;
 if(state.arrival){
  delete state.arrival;
  if(inside&&spawnFrontierFormation(state,area,true,random))return true;
 }
 if(!previous.length)state.relief=Math.max(0,(state.relief||0)-dt);
 state.wait-=dt;if(state.wait>0)return inside;
 const beats=1+Math.floor(-state.wait/3);state.wait+=beats*3;
 if(!inside||state.hostiles>=4||state.relief>0)return inside;
 // A port's traffic apron remains clear even where a planet intersects this volume.
 if(world.some(e=>['planet','station'].includes(e.kind)&&dist(e.pos,flight.pos)<e.r+700))return true;
 const nearby=world.filter(e=>isFlightVessel(e)&&dist(e.pos,flight.pos)<=3750).length;
 for(let i=0;i<beats&&nearby<3;i++)if(random()<(3-nearby)/25&&spawnFrontierFormation(state,area,false,random))break;
 return true;
}
function releaseFrontierWeapons(e,roll=Math.random){
 // Each D19 interceptor carries one copy of each portable alien gun.
 const worth=e.salvageWorth??nearbyPilotWorth(e);
 let first=null;
 for(const [i,registry] of ['Nomad Energy Blaster','Nomad Energy Cannon'].entries()){
  const index=U.guns.findIndex(g=>g.registry===registry);
  const pod=survivingGun(index,1,worth,roll,V.add(e.pos,[i?9:-9,4,0]));
  if(pod){pod.frontierPrize=true;first??=pod}
 }
 return first;
}
