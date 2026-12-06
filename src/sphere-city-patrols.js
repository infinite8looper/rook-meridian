'use strict';

// St03b has one background encounter. Its sole permutation is a leader and
// three wingmen in the Nomads' fighter_guild formation.
const cityPatrolSeats=[[0,0,0],[-45,0,-14],[45,0,-14],[-90,0,-26]];
const cityPatrolHull={name:'Choir interceptor',role:'Fighter',mounts:3,turrets:0,weaponClass:7,powerPlant:{capacity:50000,recharge:50000}};
const cityPatrolDirections=[];
for(let azimuth=0;azimuth<16;azimuth++)for(let polar=0;polar<16;polar++){
 const a=azimuth*Math.PI/8,b=polar*Math.PI/16;
 cityPatrolDirections.push([Math.cos(a)*Math.sin(b),Math.sin(a)*Math.sin(b),Math.cos(b)]);
}
function sphereInterceptorHull(difficulty=prefs.difficulty){
 const factor=difficulty==='Cadet'?.68:difficulty==='Ace'?1.35:1;
 return Math.round(4000*.15*factor);
}
function restoreSpherePatrolHull(s,group,prefix){
 // Only the original three published four-ship capacities need conversion.
 // Group capacity records the difficulty when the ships entered the field.
 const difficulty={109:'Cadet',160:'Normal',216:'Ace'}[group.health];
 if(!difficulty)return;
 const previous=group.health;
 group.health=sphereInterceptorHull(difficulty);
 for(let i=0;i<group.count;i++){
  const ship=s.ships[prefix+group.id+'-'+i];if(!ship)continue;
  if(Number.isFinite(ship.health))ship.health=group.health*clamp(ship.health/(ship.maxHealth||previous),0,1);
  if(ship.maxHealth!=null)ship.maxHealth=group.health;
  const report=ship.scanReport;
  if(report?.maxHull>0){
   if(Number.isFinite(report.hull))report.hull=group.health*clamp(report.hull/report.maxHull,0,1);
   report.maxHull=group.health;
  }
 }
}
function spherePatrolContacts(r){
 const near=expeditionShips().filter(e=>isHostile(e)&&dist(e.pos,flight.pos)<=2500).map(e=>e.expeditionRole);
 const pop=r.population;
 if(near.length){
  for(const role of near)if(!pop.contacts.includes(role))pop.hostiles++;
 }else if(pop.contacts.length){pop.hostiles=0;pop.calmAt=r.clock}
 pop.contacts=near;
}
function cityPatrolClear(from,to,solids,clearance,exterior=false){
 const delta=V.sub(to,from);
 if(exterior){
  const moon=world.find(q=>q.kind==='planet');
  if(moon&&segmentGap(from,to,moon.pos)<800+clearance)return false;
 }else if(segmentGap(from,to,innerSun.pos)<innerSun.radius+clearance)return false;
 for(const e of solids){
  if(segmentGap(from,to,e.pos)>e.r+clearance)continue;
  if(e.spherePart==='cityField'){
   if(sphereContact(e,from,V.unit(delta),V.len(delta))||from[1]>=e.pos[1]&&dist(from,e.pos)<e.r)return false;
  }else if(visitSphereHardware(e,(mesh,pos,axes,scale)=>sweepHullSphere(mesh,pos,V.sub(pos,delta),axes,scale,from,clearance)))return false;
 }
 return true;
}
function cityCruiseFormation(s,arrival,random,request=flight){
 const exterior=!!s.outerFlight,r=exterior?s.outerFlight:s.innerFlight;
 const fits=exterior?point=>outerPatrolPlacement(r,point):point=>V.len(point)<=80000;
 const clearance=contactTree(shipMesh(38)).radius*3;
 const ships=expeditionShips().filter(isFlightVessel),solids=world.filter(e=>!e.dead&&e.spherePart);
 const course=cruiseFormationCourse(arrival,request,random,fits,ships,(from,to)=>cityPatrolClear(from,to,solids,clearance,exterior));
 if(!course)return false;
 const waves=r.raids??=[];
 const group={...course,id:waves.length,count:4,joined:[],health:sphereInterceptorHull()};
 waves.push(group);buildCityPatrol(s,group);return true;
}
function cruiseFormationCourse(arrival,request,random,fits,ships,clear){
 const buzzFirst=arrival&&Math.floor(random()*9)===8;
 // On single-player system entry the request has zero velocity and permits
 // both cruise and flyby placement. If the first has no clear route, try the other.
 for(const buzz of arrival?[buzzFirst,!buzzFirst]:[false]){
  const distance=arrival&&!buzz?100+1775*random():2500+50*random();
  const center=arrival?request.pos:V.add(request.pos,V.mul(request.vel,5));
  const look=arrival?request.pos:V.add(request.pos,V.mul(request.vel,7));
  const candidates=cityPatrolDirections.map(axis=>V.add(center,V.mul(axis,distance))).filter(pos=>
   Math.abs(pos[1]-look[1])<=(buzz?25:250)&&fits(pos)&&dist(pos,request.pos)>=(arrival?100:2500));
  while(candidates.length){
   const point=candidates.splice(Math.round(random()*(candidates.length-1)),1)[0];
   const at=buzz?V.add(point,[0,50,0]):point;
   for(let attempt=0;attempt<2;attempt++){
    const theta=random()*2*Math.PI,span=(buzz?50:2000)*Math.sqrt(random());
    const goal=[look[0]+span*Math.cos(theta),point[1],look[2]+span*Math.sin(theta)];
    if(dist(at,goal)<100)continue;
    const yaw=Math.atan2(goal[0]-at[0],goal[2]-at[2]),basis=V.basis(yaw);
    if(cityPatrolSeats.some(seat=>{
     const pos=mountToWorld(seat,at,basis,1);
     return !fits(pos)||ships.some(e=>dist(e.pos,pos)<Math.hypot(300,e.r||0))||
      !clear(pos,mountToWorld(seat,goal,basis,1));
    }))continue;
    return {at,yaw,goal,flyby:buzz};
   }
  }
 }
 return false;
}
function buildCityPatrol(s,group){
 const exterior=!!s.outerFlight,prefix=exterior?'outerRaid':'innerRaid';
 restoreSpherePatrolHull(s,group,prefix);
 const gun=U.guns.findIndex(g=>g.registry==='Nomad Laser D10'),basis=V.basis(group.yaw);
 for(const [i,seat] of cityPatrolSeats.entries()){
  const role=prefix+group.id+'-'+i,arriving=!group.joined.includes(i);
  rescueActor(role,(exterior?'Choir wall patrol ':'Choir city interceptor ')+(group.id+1)+' · '+(i+1),38,mountToWorld(seat,group.at,basis,1),group.health,true,
   {...(exterior?{outerRaid:group.id}:{innerRaid:group.id}),cityPatrol:true,guardBots:4,passSlot:i,pilotLevel:10,yaw:group.yaw,vel:arriving?V.mul(basis[2],300):[0,0,0],
    cruise:arriving,npcHull:cityPatrolHull,shield:0,maxShield:0,shieldType:'No shield fitted',faction:'Nomads',gunSlots:3,gunIndex:gun,gunLoadout:[gun,gun,gun],
    turretLoadout:[],cmStock:0,mineStock:0,missileStock:0,disruptorStock:0,cargo:{}});
 }
}
function flyCityPatrolArrival(e,s,dt){
 const group=e.outerRaid!=null?s.outerFlight.raids[e.outerRaid]:s.innerFlight.raids[e.innerRaid];
 if(group.joined.includes(e.passSlot))return false;
 const goal=mountToWorld(cityPatrolSeats[e.passSlot],group.goal,V.basis(group.yaw),1);
 if(dist(e.pos,goal)<=(group.flyby?401:100)){group.joined.push(e.passSlot);e.cruise=false;return false}
 steerPatrol(e,goal,300,dt);return true;
}
function updateCityPatrols(s,random=Math.random){
 const r=s.innerFlight;
 if(r.opened!=null||innerSupplyLosses(s)>=2)return;
 // Old pilots keep the ships and due time already recorded for their flight.
 const pop=r.population??={contacts:[],hostiles:0,nextBeat:Math.max(r.clock,r.nextRaid??r.clock+3)};
 spherePatrolContacts(r);
 if(pop.arrival){
  delete pop.arrival;
  for(let budget=V.len(flight.pos)<=80000?16:0;budget>0&&pop.hostiles<8;budget-=4){
   if(!cityCruiseFormation(s,true,random))break;
   spherePatrolContacts(r);
  }
  save();
 }
 if(r.clock<pop.nextBeat)return;
 const attempts=1+Math.floor((r.clock-pop.nextBeat)/3);
 pop.nextBeat+=3*attempts;
 if(V.len(flight.pos)>80000)return;
 for(let i=0;i<attempts;i++){
  if(pop.hostiles>=8||!pop.contacts.length&&r.clock-(pop.calmAt??-Infinity)<15)return;
  const nearby=expeditionShips().filter(e=>isFlightVessel(e)&&dist(e.pos,flight.pos)<=3750).length;
  if(nearby<16&&random()<(16-nearby)/22&&cityCruiseFormation(s,false,random)){spherePatrolContacts(r);save()}
 }
}
