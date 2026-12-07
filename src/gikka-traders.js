'use strict';

// Bw07's Sigma-17 hole population and corsairs1 trade cylinder. The independent
// trader has a patrol guide, so it has no generated trade-guide freight.
const gikkaHoleField={pos:veil19Point([22504,0,27138]),radius:4000};
const gikkaWatch={...gikkaWing,key:'bw07/sigma17/defend',name:'Veil-17 hole watch',area:{label:'Veil-17 jump hole'},field:gikkaHoleField,wander:dallasWander};
const gikkaTrader={...gikkaWatch,key:'bw07/sigma17/trade',name:'Veil-17 merchant',wander:gikkaTradePoint};
const gikkaTradePath=chartPatrolRoute({...gikkaWing,key:'bw07/corsairs1',name:'Laniakea independent trader',order:[1],
 zones:[[11456,21898,-115,23686]],cruiseArrival:true,waypointRange:500,wander:gikkaTradePoint},veil19Point);
for(const route of [gikkaWatch,gikkaTrader,gikkaTradePath])gikkaSurvey.byKey.set(route.key,route);

// The map checks path_label even for a zone whose usage is trade.
const gikkaChartRoutes=[...gikkaSurvey.routes,gikkaTradePath];
gikkaSurvey.chartRoutes=()=>p.gikkaPatrolSurvey===2?gikkaChartRoutes:gikkaSurvey.routes;

function gikkaTradeEndpoint(portward){
 return laneRoutePort(portward?'Luxury Liner Laniakea':'hole:Sigma-17');
}
function gikkaTradePoint(e,dt){
 const order=e.gikkaTrade,target=gikkaTradeEndpoint(order.portward);
 if(!target)return null;
 if(e.npcPort){updateNpcPort(e,dt);return null}
 if(e.wanderOrder?.point){
  if(dist(e.pos,e.wanderOrder.point)>=e.wanderOrder.range)return e.wanderOrder.point;
  delete e.wanderOrder;
 }
 if(order.fix){
  const point=gikkaTradePath.legs[0][order.portward?1:0];
  if(dist(e.pos,point)>=500)return point;
  order.fix=false;
 }
 const gap=dist(target.pos,e.pos);
 if(order.portward){
  if(gap<target.r+160&&startNpcPortVisit(e,target))return null;
 }else{
  holdHoleTerminal(target,e.pos);
  if(dist(e.pos,holeDockMount(target))<holeDockSphereRadius){e.dead=true;releasePatrolLeader(e);return null}
 }
 // Hand the actual destination to the scenery resolver so the final approach
 // doesn't avoid the very station or hole it is supposed to enter.
 const goal=order.portward?target.pos:holeDockMount(target),delta=V.sub(goal,e.pos);
 const detour=npcSceneryDetour(e,target,V.unit(delta),V.len(delta));
 advanceNpcCruise(e,dt,!detour&&gap>850);
 steerPatrol(e,detour?V.add(e.pos,V.mul(detour,180)):goal,e.cruise?565:90,dt);
 return null;
}
function gikkaPortFreight(e){
 const order=e.gikkaTrade;
 order.portward=false;order.fix=e.saffronPatrol===gikkaTradePath.key;e.patrolReverse=true;
 // Hawaii sells Artifacts, which is also on the Corsairs' eleven-good trade list.
 e.cargo=e.saffronPatrol===gikkaTrader.key?{Artifacts:Math.floor(.8*U.ships[e.hullIndex].cargo)-1}:{};
}
function createGikkaGroup(role,state,leg,near,pos=flight.pos){
 if(role===gikkaWatch)return spawnDallasWing(role,state,2+Math.floor(Math.random()*2),[],pos);
 if(role===gikkaScout)return spawnDallasWing(role,state,Math.random()<3/7?1:2,[],pos);
 const slot=state.next,beat=gikkaSurvey.routes[0];
 if(role===gikkaTrader){
  if(!spawnDallasWing(role,state,1,[],pos))return false;
 }else{
  if(near.some(e=>e.saffronPatrol===beat.key||e.saffronPatrol===gikkaTradePath.key))return false;
  const count=role===beat?3+Math.floor(Math.random()*2):1;
  if(role===beat&&near.filter(e=>pirateScanGoods[e.faction]).length+count>4)return false;
  if(!placeSaffronWing(role,leg,state,count,[],pos))return false;
  if(role===beat)return true;
 }
 const e=world.find(q=>q.saffronPatrol===role.key&&q.patrolSlot===slot);
 const portward=role===gikkaTrader?Math.random()<.5:!e.patrolReverse;
 e.gikkaTrade={portward,fix:role===gikkaTradePath,dwell:20+Math.floor(Math.random()*11)};
 if(!portward&&role===gikkaTrader)gikkaPortFreight(e);
 return true;
}
const gikkaPopulationZones=[
 {role:gikkaScout,center:gikkaField.pos,radius:10000,density:6,repop:17,relief:30},
 {role:gikkaWatch,center:gikkaHoleField.pos,radius:4000,density:9,repop:10,relief:15},
 ...[gikkaTradePath,gikkaSurvey.routes[0]].flatMap(route=>route.legs.map(([start,end],leg)=>{
  const line=V.sub(end,start),axis=V.unit(line),half=V.len(line)/2,trade=route===gikkaTradePath;
  return {role:route,leg,center:V.mix(start,end,.5),axis,half,radius:Math.hypot(half,750),
   density:trade?5:3,repop:trade?30:90,relief:trade?20:30};
 }))
];
function gikkaPopulationDistance(zone,pos){
 const delta=V.sub(pos,zone.center);
 if(zone.axis){
  // Common's SphereCull uses the cylinder's oriented half-extents for
  // population queries. Its physical discovery volume is still cylindrical.
  const [x,y,z]=delta,side=Math.abs(x*zone.axis[2]-z*zone.axis[0])-750;
  return Math.hypot(Math.max(0,side),Math.max(0,Math.abs(y)-750),Math.max(0,Math.abs(V.dot(delta,zone.axis))-zone.half));
 }
 const distance=V.len(delta);
 if(zone.role!==gikkaScout)return distance-zone.radius;
 const [x,y,z]=delta;
 const n=Math.hypot((gikkaField.cos*x+gikkaField.sin*z)/10000,y/2000,(-gikkaField.sin*x+gikkaField.cos*z)/8000);
 return n?distance-distance/n:-2000;
}
function gikkaPopulationRequests(pos,basis){
 const at=[],near=[],ahead=[];let area=null;
 for(const q of gikkaPopulationZones){
  const gap=gikkaPopulationDistance(q,pos);
  if(gap<10){
   if(q.axis)at.push(q);
   else if(!area||q.radius<area.radius){if(area)near.push(area);area=q}
   else near.push(q);
  }else if(gap<2000)near.push(q);
  else if(basis&&gap<=4000&&asterZoneInView(q,pos,basis))ahead.push(q);
 }
 if(area)at.splice(Math.floor(Math.random()*(at.length+1)),0,area);
 let limit=Math.max(0,...at.map(q=>q.density));
 const budget=Math.max(limit,...near.map(q=>Math.floor(.6*q.density)));
 for(const q of near)if(limit<Math.fround(.6)*q.density)limit=q.density;
 const requests=[...at,...near].map(zone=>({zone,pos,limit,budget}));
 if(ahead.length){
  const point=V.add(pos,V.mul(basis[2],5000));
  requests.push(...ahead.map(zone=>({zone,pos:point,limit:Math.floor(.33*zone.density),budget:0})));
 }
 return requests;
}
function drawGikkaEncounter({zone:request,pos},state,near){
 if(state.battleCount>=4||state.calmAge!=null&&state.calmAge<request.relief)return false;
 if(request.role!==gikkaWatch)return createGikkaGroup(request.role,state,request.leg,near,pos);
 const guardFirst=Math.random()<=24/65;
 return createGikkaGroup(guardFirst?gikkaWatch:gikkaTrader,state,0,near,pos)||
  createGikkaGroup(guardFirst?gikkaTrader:gikkaWatch,state,0,near,pos);
}
function gikkaNearShips(pos){return world.filter(e=>isFlightVessel(e)&&dist(pos,e.pos)<=3750)}
function updateGikkaTradePopulation(state,dt){
 const pos=flight.pos;
 updateAsterCombat(state,dt,30);
 state.heartbeat=(state.heartbeat??3)-dt;
 if(state.heartbeat>1e-8)return insideMining(gikkaHoleField,pos)||inGikkaField(pos)||insideSaffronLeg(gikkaTradePath.legs[0],pos)||gikkaSurvey.routes[0].legs.some(leg=>insideSaffronLeg(leg,pos));
 state.heartbeat+=3*(1+Math.floor(-state.heartbeat/3+1e-8));
 const requests=gikkaPopulationRequests(pos,V.basis(flight.yaw,flight.pitch,flight.roll));
 for(const q of requests){
  const near=gikkaNearShips(q.pos),spare=q.limit-near.length;
  if(spare>0&&Math.random()<spare/q.zone.repop&&drawGikkaEncounter(q,state,near))break;
 }
 return requests.length>0;
}
function populateGikkaHoleArrival(previous){
 if(previous!=='Sigma-17'||!chartedGikka()||p.gikkaPatrolSurvey!==2||p.mission||!insideMining(gikkaHoleField,flight.pos))return;
 const state=p.saffronPatrols??={system:p.system,next:0,wait:{}};
 const requests=gikkaPopulationRequests(flight.pos),budget=requests[0].budget;
 const rate=requests.reduce((sum,q)=>sum+1/q.zone.repop,0);
 let total=0;
 for(const q of requests){
  const share=Math.max(1,budget/(q.zone.repop*rate));let filled=0;
  while(filled<share&&total<budget){
   const first=state.next;
   updateAsterCombat(state,0);
   if(!drawGikkaEncounter(q,state,gikkaNearShips(q.pos)))break;
   const added=state.next-first;filled+=added;total+=added;
  }
 }
}
