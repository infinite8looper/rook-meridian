'use strict';

// The system chart's BOX dimensions are full widths in the native XYZ frame.
const outerPopulationCenter=[112,2000,547],outerPopulationHalf=[26638.5,2000,28686.5];
function outerPopulationDistance(point){
 return Math.hypot(...point.map((v,i)=>Math.max(0,Math.abs(v-outerPopulationCenter[i])-outerPopulationHalf[i])));
}
function outerPatrolPlacement(r,point){
 return !outerPopulationDistance(point)&&(r.wingsAt==null||V.len(point)>=700);
}
function outerPatrolRequest(r){
 if(r.wingsAt!=null&&V.len(flight.pos)<700)return null;
 const gap=outerPopulationDistance(flight.pos);
 if(gap<=2000)return {pos:flight.pos,vel:flight.vel,density:30};
 if(gap>4000)return null;
 // The mission's 18 km leash keeps both horizontal edges of this BOX beyond
 // the 4 km view frustum. Its only reachable separating planes are its roof
 // and floor. Project the frustum's far corners onto the vertical axis.
 const [right,up,forward]=flight.direction;
 const middle=flight.pos[1]+4000*forward[1];
 const spread=4000*(Math.abs(right[1])*Math.tan(1.2217305/2)+Math.abs(up[1])*Math.tan(.967091/2));
 if(Math.max(flight.pos[1],middle+spread)<0||Math.min(flight.pos[1],middle-spread)>4000)return null;
 return {pos:V.add(flight.pos,V.mul(forward,5000)),vel:[0,0,0],density:9};
}
function updateOuterPatrols(s,random=Math.random){
 const r=s.outerFlight;
 // The normal system jump starts above the near-zone arrival search. Older
 // underway saves start their first heartbeat here, without an arrival wave.
 const pop=r.population??={contacts:[],hostiles:0,nextBeat:r.clock+3};
 spherePatrolContacts(r);
 if(r.clock<pop.nextBeat)return;
 const attempts=1+Math.floor((r.clock-pop.nextBeat)/3);
 pop.nextBeat+=3*attempts;
 const request=outerPatrolRequest(r);
 if(!request)return;
 for(let i=0;i<attempts;i++){
  if(pop.hostiles>=9||!pop.contacts.length&&r.clock-(pop.calmAt??-Infinity)<8)return;
  const nearby=expeditionShips().filter(q=>isFlightVessel(q)&&dist(q.pos,request.pos)<=3750).length;
  if(nearby<request.density&&random()<Math.min(1,(request.density-nearby)/8)&&cityCruiseFormation(s,false,random,request)){
   spherePatrolContacts(r);save();
  }
 }
}
function moveOuterPatrol(e,s,dt){
 updateSphereInterceptor(e,dt);
 if(flyCityPatrolArrival(e,s,dt))return true;
 const victim=outerVictim(e,s);
 if(victim&&dist(e.pos,victim.pos)<2500){
  if(dist(e.pos,victim.pos)<550)return false;
  steerPatrol(e,victim.pos,325,dt);
  if(!e.cruise&&dist(e.pos,victim.pos)<e.weaponBank.guard.range){
   updateNpcEquipment(e,V.unit(V.sub(victim.pos,e.pos)),dt,victim);
   fireSphereInterceptor(e,victim,dt);
  }
  return true;
 }
 const group=s.outerFlight.raids[e.outerRaid],members=expeditionShips().filter(q=>q.outerRaid===e.outerRaid);
 const leader=members.reduce((first,q)=>q.passSlot<first.passSlot?q:first,e);
 if(leader!==e){
  const offset=V.sub(cityPatrolSeats[e.passSlot],cityPatrolSeats[leader.passSlot]);
  steerPatrol(e,mountToWorld(offset,leader.pos,V.basis(leader.yaw,leader.pitch,leader.roll),1),300,dt);return true;
 }
 if(!group.wander||dist(e.pos,group.wander)<500){
  const solids=world.filter(q=>q.spherePart&&!q.dead),clearance=contactTree(shipMesh(e.model)).radius*e.scale;
  const start=Math.floor(Math.random()*16);
  for(let i=0;i<16;i++){
   const theta=(start+i)*Math.PI/8,span=1500+1500*Math.random();
   const point=[e.pos[0]+Math.cos(theta)*span,500,e.pos[2]+Math.sin(theta)*span];
   if(outerPopulationDistance(point)||!cityPatrolClear(e.pos,point,solids,clearance,true))continue;
   group.wander=point;break;
  }
 }
 if(group.wander)steerPatrol(e,group.wander,300,dt);
 return true;
}
