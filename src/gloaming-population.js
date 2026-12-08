'use strict';

// EW02 supplies two trade corridors, nine patrol cylinders and six areas.
// The nebula contributes when it is the smallest containing area, but it
// explicitly disables neighboring encounters. Elysium blocks new encounters.
const shelfPopulationZones=[
 ...[shelfAreas[4],...shelfAreas.slice(0,4)].map(area=>({
  area,center:area.center,density:area.density,repop:area.repop,relief:area.relief,
  battle:area.limit,encounters:area.odds,radius:area.r||Math.max(...area.axes),size:area.axes,basis:V.basis(),
  additive:area.id!=='shelf'
 })),
 ...shelfPaths.flatMap(area=>patrolPopulationCylinders({legs:area.segments},area.role==='trader')
  .map(zone=>({...zone,area,battle:area.limit,encounters:area.odds}))),
 {id:'Elysium death',center:[-10599,0,4760],radius:2100,density:0,additive:false}
];

// Both fighter_pirate and fighter_guild use these four seats in EW02.
const shelfPathSeats=[[0,0,0],[-45,0,-14],[45,0,-14],[-90,0,-26]];

// SpawnPlacement.cpp FindSegmentSpawnPoint walks the selected path in 200 m steps.
// The exclusion about the request is 200 m on entry and 2,500 m in steady flight.
function launchShelfPath({zone,pos,arrival},role,state){
 const {area,leg}=zone,[from,to]=area.segments[leg],length=dist(from,to),axis=V.unit(V.sub(to,from));
 const nearest=clamp(V.dot(V.sub(pos,from),axis),0,length),sign=Math.random()<.5?-1:1;
 const count=shelfEncounterSize(role),group=state.next;
 for(const step of [sign,-sign]){
  const heading=V.mul(axis,-step),basis=V.basis(Math.atan2(heading[0],heading[2]));
  for(let i=0;i<15;i++){
   const along=nearest+step*i*200;
   if(along<=0||along>=length)break;
   const lead=V.add(from,V.mul(axis,along));
   if(dist(lead,pos)<=(arrival?200:2500)+1e-6)continue;
   const seats=shelfPathSeats.slice(0,count).map(offset=>mountToWorld(offset,lead,basis,1));
   if(seats.some(v=>dist(v,flight.pos)<60||world.some(e=>!e.dead&&(
    isFlightVessel(e)?dist(v,e.pos)<(e.r||0)+60:
    ['station','planet','rock','gate','hole'].includes(e.kind)&&dist(v,e.pos)<(e.r||0)+200))))continue;
   for(const [seat,where] of seats.entries()){
    const e=buildShelfPilot(role,area.level-(seat?1:0),state.next++,area,where);
    e.raidGroup='shelf/'+group;e.shelfHome=lead.slice();e.shelfLeg=leg;e.shelfSeat=seat;e.shelfReverse=step>0;
    e.yaw=Math.atan2(heading[0],heading[2]);e.cruise=true;e.vel=V.mul(heading,565);
    if(role==='trader')e.shelfOutbound=area.id==='north trade'?e.shelfReverse:!e.shelfReverse;
   }
   return count;
  }
 }
 return 0;
}
function spawnShelfPopulation(request,[role],state){
 if(request.zone.axis)return launchShelfPath(request,role,state);
 return launchShelfEncounter(request.zone.area,role,Infinity,state,request.pos);
}
function drawShelfPopulation(request,state,maxShips=1){
 return drawRegionalPopulation(request,state,maxShips,spawnShelfPopulation);
}
function populateShelfArrival(pos){
 if(p.system!=='Omicron Beta'||!p.shelfWorksChart||p.port||p.mission)return;
 const state=p.shelfTraffic??={next:p.shelfTrafficSerial||0,wait:{}};
 state.heartbeat=3;
 fillRegionalArrival(shelfPopulationZones,state,pos,drawShelfPopulation);
 p.shelfTrafficSerial=state.next;
}
