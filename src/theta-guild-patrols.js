'use strict';

// Ew04's three Guild circuits leave Freeport 9 toward separate jump holes.
// D16 uses bh_elite2_loadout02; the D15 wing uses bh_elite2_loadout01.
const thetaHunter={hull:'Hammerhead',frame:7900,armor:2.565164,shield:10127,type:'Molecular',
 powerPlant:texasNpcPower,guns:[['Reaver Mk II',6]],turret:'Gunslinger Mk I Turret',mines:5};
const thetaWing={...thetaHunter,armor:1.3689,shield:5404,
 guns:[['Reaver Mk I',2],['Winchester Mk II',2],['Reaver Mk I',2]]};
const thetaPatrol={fleet:'hunter',leaderLevel:16,closed:true,cruiseArrival:true,waypointRange:500,
 playerSlot:[0,-50,-105],wingOffsets:[[0,0,0],[-45,0,-14],[45,0,-14]],
 fitting:thetaHunter,wingFitting:thetaWing};

registerFrontierPatrolSurvey('Omicron Theta',()=>!!p.thetaPatrolChart,[
 {...thetaPatrol,key:'ew04/bounty1',name:'Mallow Fen warrant',order:[1,2,3],
  zones:[[6962,-11216,-163,22806],[2091,-21913,-83,3038],[5499,-11079,25,23433]]},
 {...thetaPatrol,key:'ew04/bounty2',name:'Reedmarsh warrant',order:[1,2,3],
  zones:[[11804,10112,9,25024],[11637,20217,-136,6222],[9659,7903,179,20132]]},
 // The sixth label returns to the berth through the first physical cylinder.
 {...thetaPatrol,key:'ew04/bounty3',name:'Lantern west warrant',order:[1,2,3,4,5,-1],
  zones:[[8610,2693,-23,9913],[-6578,6724,-92,26458],[-18863,8154,26,4321],
   [-6701,11018,85,22493],[5501,9616,157,5140]]},
 ...thetaCorsairPaths],updateThetaPatrols);

// The original centreline meets adjacent cylinders halfway between their end caps.
for(const route of frontierPatrolSurveys.get('Omicron Theta').routes){
 const legs=route.legs,points=legs.map(([start],i)=>route.closed||i?V.mix(legs[(i+legs.length-1)%legs.length][1],start,.5):start);
 if(!route.closed)points.push(legs.at(-1)[1]);
 route.guideLegs=legs.map((_,i)=>[points[i],points[(i+1)%points.length]]);
}

const thetaPopulationZones=frontierPatrolSurveys.get('Omicron Theta').routes.flatMap(route=>patrolPopulationCylinders(route,!!route.hole));
function updateThetaPatrols(routes,state,dt){
 updateAsterCombat(state,dt,30);
 state.heartbeat=(state.heartbeat??3)-dt;
 if(state.heartbeat>1e-8)return routes.some(route=>route.populationLegs.some(i=>insideSaffronLeg(route.legs[i],flight.pos)));
 state.heartbeat+=3*(1+Math.floor(-state.heartbeat/3+1e-8));
 const requests=regionalPopulationRequests(thetaPopulationZones,flight.pos,V.basis(flight.yaw,flight.pitch,flight.roll));
 if(!requests.length)return false;
 if(state.battleCount>=4)return true;
 const exclusions=p.mission?boardBattleExclusions('thetaBattleSites'):[];
 if(exclusions.some(center=>dist(flight.pos,center)<10000))return true;
 for(const {zone,pos,limit} of requests){
  if(state.calmAge!=null&&state.calmAge<zone.relief)continue;
  const near=world.filter(e=>isFlightVessel(e)&&dist(e.pos,pos)<=3750),spare=limit-near.length;
  if(spare<=0||Math.random()>=spare/zone.repop)continue;
  if(thetaEncounter(zone.role,zone.leg,state,near,exclusions,pos))break;
 }
 return true;
}

function placeThetaPatrolChart(restore,arrival){
 if(p.system!=='Omicron Theta'||!(p.slot==='free'||p.slot==='classic'&&p.chapter>=13))return;
 // Keep the old berth through Continue and launch. The next sector entry can move it.
 if(!p.thetaPatrolChart&&(p.mission||p.port||restore&&p.loc&&!arrival))return;
 const port=laneRoutePort('Freeport 9');if(!port)return;
 p.thetaPatrolChart=1;
 const seat=[9899,0,-1063],delta=V.sub(seat,port.pos);
 for(const e of world){
  if(e.kind!=='traffic'||!e.home||e.mission||dist(e.home,port.pos)>1400)continue;
  e.pos=V.add(e.pos,delta);e.home=V.add(e.home,delta);
 }
 port.pos=seat;port.yaw=0;
 const found=p.localDiscoveries?.[locationKey(port)];if(found)found.position=seat.slice();
}
