'use strict';

const dallasScouts={
 rogue:{
  3:{hull:'Bloodhound',frame:1900,armor:1,shield:821,type:'Molecular',guns:[['Drail',2]],turret:'Zaphiel Turret',launcher:'Javelin',noDisruptor:true},
  4:{hull:'Bloodhound',frame:1900,armor:1.601613,shield:1124,type:'Molecular',guns:[['Raphael',2],['Usiel',1]],turret:'Badariel Turret',noDisruptor:true}
 },
 xeno:{4:{hull:'Startracker',frame:1800,armor:1.601613,shield:821,type:'Molecular',guns:[['Scorpion',2],['Adv. Scorpion',1]],noDisruptor:true}}
};
const dallasSalvageHull={registry:'CSV',name:'Cargo salvage vehicle',role:'Salvage ship',model:Models.names.indexOf('CSV'),cargo:1000000,mounts:2,turrets:1,weaponClass:5};
const dallasScavengers={
 3:{utilityHull:dallasSalvageHull,frame:1900,armor:1,shield:600,type:'Graviton',guns:[['Barrager Mk I',2]],turret:'Barrager Mk I Turret',noDisruptor:true},
 4:{utilityHull:dallasSalvageHull,frame:1900,armor:1.601613,shield:1124,type:'Graviton',guns:[['Barrager Mk II',1]],turret:'Barrager Mk III Turret',launcher:'Slingshot',noDisruptor:true}
};
// Each field's encounter and faction weights come from its own Li04 zone.
// The two Negra clouds have no field encounter table.
const dallasPopulations=[
 ['North',3,[['scout',30,[['rogue',100]]],['hunterAssault',4,[['hunter',100]]],['scavenger',44,[['junker',100]]]]],
 ['South',4,[['scout',59,[['rogue',33],['xeno',67]]],['hunterAssault',5,[['hunter',100]]]]],
 ['East',3,[['hunterAssault',40,[['hunter',100]]]]],
 ['West',4,[['scout',43,[['rogue',44],['xeno',56]]],['hunterAssault',3,[['hunter',100]]],['scavenger',29,[['junker',100]]]]]
].map(([name,level,encounters])=>{
 const field={...texasDebrisFields.find(f=>f.field.startsWith(name+' Dallas')),cos:1,sin:0};
 const entries=encounters.map(([kind,weight,factions])=>({weight,factions:factions.map(([fleet,weight])=>{
  const hunter=fleet==='hunter',junker=fleet==='junker';
  const fitting=hunter?(level===4?texasGuildLead:texasGuildScout):{...(junker?dallasScavengers[level]:dallasScouts[fleet][level]),powerPlant:texasNpcPower};
  const key='li04/'+name.toLowerCase()+'-dallas/'+(hunter?'assault':fleet+'-'+kind);
  const route={key,kind,fleet,level,fitting,field,area:{label:field.field},flat:!hunter,
   name:name+' Dallas '+(hunter?'warrant sweep':junker?'salvager':fleet==='rogue'?'Rogue scout':'Xeno scout'),
   leaderLevel:junker&&level===3?2:level,wingFitting:hunter?texasGuildScout:fitting,wander:dallasWander,
   playerSlot:junker?[24,5,-70]:[0,-50,-105],wingOffsets:[[0,0,0],[-45,0,-14],[45,0,-14]]};
  frontierPatrolSurveys.get('Texas').byKey.set(key,route);return {weight,route};
 })}));
 return {field,entries};
});
function dallasWeighted(entries){
 if(entries.length===1)return entries[0];
 let roll=Math.random()*entries.reduce((s,e)=>s+e.weight,0);
 for(const entry of entries)if((roll-=entry.weight)<=0)return entry;
 return entries.at(-1);
}
function spawnDallasEncounter(pop,state,exclusions=[],origin=flight.pos){
 const pool=pop.entries.slice();
 while(pool.length){
  const encounter=dallasWeighted(pool),route=dallasWeighted(encounter.factions).route;
  const count=route.kind==='scout'?(Math.random()<3/7?1:2):route.kind==='scavenger'?1:2+Math.floor(Math.random()*2);
  if(spawnDallasWing(route,state,count,exclusions,origin))return true;
  pool.splice(pool.indexOf(encounter),1);
 }
 return false;
}
// Freight stays in its physical case until the CSV finishes drawing it in.
// Patrols respect a player's active tractor and goods already offered to an inspector.
function updateDallasScavengers(dt){
 if(!chartedTexasFields())return;
 if(!texasCivilianFlight()){
  for(const q of world)if(q.dallasTow)delete q.dallasTow;
  return;
 }
 const salvagers=world.filter(e=>!e.dead&&!e.docked&&e.patrolFleet==='junker');
 const parcels=world.filter(e=>ordinarySalvage(e)&&!e.dead&&e.good&&e.amount>0);
 if(!parcels.length)return;
 const order=p.policeWatch?.order;
 for(const parcel of parcels){
  if(parcel.dallasTow&&!salvagers.some(e=>e.patrolSlot===parcel.dallasTow.slot))delete parcel.dallasTow;
 }
 for(const e of salvagers){
  let parcel=parcels.find(q=>q.dallasTow?.slot===e.patrolSlot);
  if(e.fleeing||e.retaliating||flight.inspector===e||(isHostile(e)&&dist(e.pos,flight.pos)<1500)||npcOpponent(e)){
   if(parcel)delete parcel.dallasTow;
   continue;
  }
  const socket=mountToWorld(fixedSocket(e.model,0,'tractor').surface,e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale);
  if(!parcel){
   const free=parcels.filter(q=>!q.dead&&!q.tractor&&!q.dallasTow&&!q.frontierPrize&&!q.furnaceVein&&q.name!==order?.canister&&!order?.parcels?.includes(q.name));
   parcel=nearest(free,socket);
   if(!parcel||dist(socket,parcel.pos)>tractorReach||!demandHoldSpace(e))continue;
   parcel.dallasTow={slot:e.patrolSlot,reach:0,haul:null};
  }
  advanceScavengerTow(e,parcel,socket,dt,takeDemandParcel);
 }
}
function advanceScavengerTow(e,parcel,socket,dt,transfer){
 const pull=parcel.dallasTow,gap=dist(socket,parcel.pos);
 if(gap>tractorReach||parcel.tractor){delete parcel.dallasTow;return}
 let time=dt;
 if(pull.haul===null){
  const reachTime=Math.max(0,gap-pull.reach)/tractorReachSpeed;
  if(reachTime>time){pull.reach+=time*tractorReachSpeed;return}
  time-=reachTime;pull.haul=1;
 }
 const step=Math.min(time,pull.haul);
 parcel.pos=V.mix(parcel.pos,socket,pull.haul?step/pull.haul:1);pull.haul-=step;
 if(pull.haul<=1e-9){transfer(e,parcel);delete parcel.dallasTow;save()}
}
function drawDallasTractor(e,r){
 if(!e.dallasTow)return;
 const {slot,route}=e.dallasTow;
 const owner=world.find(q=>q.patrolSlot===slot&&(route?q.saffronPatrol===route:q.patrolFleet==='junker')&&!q.dead);
 if(!owner)return;
 const socket=mountToWorld(fixedSocket(owner.model,0,'tractor').surface,owner.pos,V.basis(owner.yaw,owner.pitch,owner.roll),owner.scale);
 const pull=e.dallasTow,gap=dist(socket,e.pos);
 if(gap>.01)r.beam(socket,pull.haul===null?V.mix(socket,e.pos,Math.min(1,pull.reach/gap)):e.pos,tractorColor,5,{owner,loot:e});
}
function dallasObstacles(){
 return world.filter(q=>!q.dead&&['rock','planet','station','gate','lane','sun'].includes(q.kind));
}
function dallasClear(from,to,bodies){
 return bodies.every(q=>segmentGap(from,to,q.pos)>=(q.r||0)+(q.kind==='planet'||q.kind==='sun'?600:0));
}
// The wander guide draws sixteen horizontal ring points at y=500, then tests them
// without replacement. Failed rounds halve their radii after half a second.
function dallasWander(e,dt){
 const route=currentPatrolRoute(e.saffronPatrol),field=route.field;
 return fieldWanderPoint(e,dt,field.pos,point=>insideMining(field,point),{planeY:field.pos[1]+500});
}
function fieldWanderPoint(e,dt,center,contains,{guide=e,clear,obstacles=dallasObstacles,planeY=500}={}){
 const order=guide.wanderOrder;
 if(order?.point&&dist(e.pos,order.point)>=order.range)return order.point;
 if(order?.delay>0){
  order.delay=Math.max(0,order.delay-dt);
  if(order.delay>0){e.vel=[0,0,0];e.cruise=false;return null}
 }
 const bodies=obstacles();
 const close=bodies.filter(q=>dist(e.pos,q.pos)<(q.r||0)+75+(q.kind==='planet'||q.kind==='sun'?400:0));
 let point,range=500;
 if(close.length){
  const center=V.mul(close.reduce((sum,q)=>V.add(sum,q.pos),[0,0,0]),1/close.length);
  let away=V.unit(V.sub(e.pos,center));if(!V.len(away))away=V.basis(e.yaw||0)[2];
  point=V.add(e.pos,V.mul(away,200));range=100;
 }else{
  const min=order?.min??1500;
  const points=Array.from({length:16},(_,i)=>{
   const radius=min*(1+Math.random()),a=i*Math.PI/8;
   return [e.pos[0]+Math.cos(a)*radius,planeY,e.pos[2]+Math.sin(a)*radius];
  });
  for(let i=0;i<16&&!point;i++){
   let pick=Math.floor(Math.random()*16);while(!points[pick])pick=(pick+1)%16;
   const candidate=points[pick];points[pick]=null;
   if(contains(candidate)&&(clear?clear(candidate):dallasClear(e.pos,candidate,bodies)))point=candidate;
  }
  if(!point&&min>100){guide.wanderOrder={min:min/2,delay:.5};e.vel=[0,0,0];e.cruise=false;return null}
  if(!point){
   const gap=dist(e.pos,center);
   point=gap>1000?V.mix(e.pos,center,1000/gap):center.slice();range=250;
  }
 }
 if(clear&&range!==500&&!clear(point)){guide.wanderOrder={delay:.5};e.vel=[0,0,0];e.cruise=false;return null}
 guide.wanderOrder={point,range};return point;
}
// The original placement table is a 16 by 16 sphere, with its polar axis along Z.
const dallasSpawnDirections=Array.from({length:256},(_,i)=>{
 const polar=(i%16)*Math.PI/16,azimuth=Math.floor(i/16)*Math.PI/8;
 return [Math.sin(polar)*Math.cos(azimuth),Math.sin(polar)*Math.sin(azimuth),Math.cos(polar)];
});
function dallasArrival(field,buzz,exclusions,origin=flight.pos,initial=false){
 const vel=!initial&&origin===flight.pos&&flight.vel||[0,0,0],speed=V.len(vel),direction=speed?V.mul(vel,1/speed):[0,0,0];
 let center=V.add(origin,V.mul(vel,5)),look=V.add(origin,V.mul(vel,7)),radius=initial&&!buzz?100+1775*Math.random():2500+50*Math.random();
 const halfHeight=buzz?25:250,cylinder=buzz?50:2000;
 if(buzz){
  center=origin;look=origin;
  if(speed>5){
   look=V.sub(origin,V.mul(direction,5000));
   const right=V.unit(V.cross([0,1,0],direction));
   if(V.len(right)){
    center=V.add(V.add(origin,V.mul(direction,2500+speed*2.5)),V.mul(V.cross(direction,right),150));radius=45;
   }
  }
 }
 const candidates=dallasSpawnDirections.map(v=>V.add(center,V.mul(v,radius))).filter(pos=>
  Math.abs(pos[1]-look[1])<=halfHeight&&dist(pos,initial?origin:flight.pos)>=(initial?100:2500)&&(field.contains?field.contains(pos):insideMining(field,pos)));
 const bodies=dallasObstacles();
 while(candidates.length){
  const pick=Math.round(Math.random()*(candidates.length-1)),pos=candidates.splice(pick,1)[0];
  if(exclusions.some(center=>dist(pos,center)<10000)||world.some(q=>!q.dead&&dist(pos,q.pos)<(q.r||0)+40))continue;
  for(let attempt=0;attempt<2;attempt++){
   const theta=Math.random()*Math.PI*2,offset=cylinder*Math.sqrt(Math.random());
   const dest=[look[0]+offset*Math.sin(theta),pos[1],look[2]+offset*Math.cos(theta)];
   if(!dallasClear(pos,dest,bodies)||field.clearCourse&&!field.clearCourse(pos,dest))continue;
   return {pos,dest,buzz};
  }
 }
 return null;
}
function spawnDallasWing(route,state,count,exclusions=[],origin=flight.pos,initial=false){
 // These in-space arrivals try another method when the area has no usable dock.
 let method=Math.floor(Math.random()*9);
 if(method<7)method=Math.floor(Math.random()*9);
 const buzz=method===8;
 const arrival=dallasArrival(route.field,buzz,exclusions,origin,initial)||dallasArrival(route.field,!buzz,exclusions,origin,initial);if(!arrival)return false;
 const {pos,dest}=arrival,axis=V.unit(V.sub(dest,pos)),yaw=Math.atan2(axis[0],axis[2]),basis=V.basis(yaw);
 const seats=Array.from({length:count},(_,n)=>mountToWorld(saffronWingOffset(n,route),pos,basis,1));
 if(arrival.buzz)seats[0]=V.add(seats[0],[0,50,0]);
 if(seats.some(s=>exclusions.some(site=>dist(s,site)<10000)||world.some(q=>!q.dead&&dist(s,q.pos)<(q.r||0)+40)))return false;
 const group=state.next;
 for(const [n,seat] of seats.entries()){
  const e=createSaffronPatroller(route,route.fleet,state.next++,group,n,0,false,seat);
  Object.assign(e,{yaw,pitch:0,roll:0,cruise:!arrival.buzz,vel:V.mul(axis,arrival.buzz?75:565),
   wanderOrder:{point:dest.slice(),range:arrival.buzz?401:100}});
 }
 return true;
}
