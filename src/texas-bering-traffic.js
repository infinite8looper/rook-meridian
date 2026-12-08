'use strict';

const beringGateZone={...hudsonDistrictGate,gate:'Bering',center:[82150,0,24589],radius:3000,manifest:beringManifest};
const beringLaneZone={...hudsonDistrictLane,gate:'Bering',center:[61637,0,4417],box:[799,799,27049],
 basis:V.basis(-135*Math.PI/180),radius:Math.hypot(799,799,27049),density:4,encounters:[['freighter',21],['transport',13]]};
const beringGuard={...hudsonAreaRoute('guard','hudsonNavy'),key:'li04/bering/guard',field:hudsonAreaField('Bering jump gate',beringGateZone),
 area:{label:'Bering jump gate'}};
const beringXenos=chartPatrolRoute({key:'li04/xenos4',name:'Bering Xeno strike patrol',fleet:'xeno',level:3,fitting:hudsonFighterFits.xeno,
 zones:[[25401,51163,126,70857],[58937,26760,127,11692],[70526,23757,86,13460],[80234,24271,90,5595],[69440,10770,-135,38230],[54989,13811,-3,33034]],
 order:[1,2,3,4,5,6,-1],populationLegs:[0,1,2,3,4,5],waypointRange:500,closed:true,assaultHole:'Hudson',cruiseArrival:true,
 wingOffsets:hudsonFighterSeats,playerSlot:[0,-50,-105]});
// PatrolPaths joins neighboring cylinder ends at their midpoint. Both copies
// of its closing fix lie within 5 km of the Aldrin hole.
const beringPatrolFixes=[beringXenos.legs[0][0],...beringXenos.legs.slice(1).map((leg,i)=>V.mix(beringXenos.legs[i][1],leg[0],.5))];
beringXenos.guideLegs=beringPatrolFixes.map((pt,i)=>[pt,beringPatrolFixes[(i+1)%beringPatrolFixes.length]]);
const beringTradePath=chartPatrolRoute({key:'li04/republican1',name:'Sugarland freight corridor',fleet:'republican',level:2,
 zones:[[61528,22364,83,40940]],order:[1],populationLegs:[0]});
const beringPaths=[...texasHudsonPatrolRoutes,beringXenos,beringTradePath];
texasPatrolSurvey.chartRoutes=()=>p.texasHudsonSurvey?(p.texasBeringSurvey?beringPaths:texasHudsonPatrolRoutes):texasPatrolSurvey.routes;
for(const route of [beringGuard,beringXenos,beringTradePath])texasPatrolSurvey.byKey.set(route.key,route);
patrolMapWeights.set(beringXenos.key,[['Xenos',10]]);
patrolMapWeights.set(beringTradePath.key,[['ALG Waste Disposal',5],['Republican Shipping',10]]);

for(const fleet of ['alg','republican'])for(const carriers of [1,2]){
 const key=beringTradePath.key+'/'+fleet+'/'+carriers;
 const route={...hudsonAreaRoute('transport',fleet,carriers),...beringTradePath,key,fleet,
  name:hudsonFactions[fleet]+' Sugarland freight',port:'LPI Sugarland',area:null,wander:null};
 texasPatrolSurvey.byKey.set(key,route);
}
const beringLocalZones=[beringGateZone,beringLaneZone,hudsonDistrictEast,
 ...patrolPopulationCylinders(beringXenos,false).map(z=>({...z,gate:'Bering',battle:4,manifest:beringManifest,encounters:[['patrol',29]]})),
 ...patrolPopulationCylinders(beringTradePath,true).map(z=>({...z,gate:'Bering',battle:4,manifest:beringManifest,encounters:[['pathHauler',33]]}))];

// A ship may encounter the same captain along any part of the labelled path.
// Only use the eastern background where a gate or a physical path is in range.
const beringPathZones=beringLocalZones.filter(zone=>zone.axis);
const beringOverlapZones=[...beringLocalZones,...texasHunterNeighbors,hudsonDistrictGate,hudsonDistrictLane,hudsonPatrolZone];

function beringTrafficActive(pos){
 if(!p.texasBeringSurvey||p.system!=='Texas'||!texasCivilianFlight())return false;
 if(dist(pos,beringGateZone.center)<beringGateZone.radius+4000)return true;
 return beringPathZones.some(zone=>gikkaPopulationDistance(zone,pos)<=4000);
}
function beringManifest(kind){
 if(kind==='guard')return {route:beringGuard,seats:2+Math.floor(Math.random()*2)};
 if(kind==='patrol')return {route:beringXenos,seats:3+Math.floor(Math.random()*2)};
 if(kind==='pathHauler'){
  const fleet=Math.random()<.33?'alg':'republican',carriers=Math.random()<5/8?1:2,senior=Math.random()<.5;
  return {route:texasPatrolSurvey.byKey.get(beringTradePath.key+'/'+fleet+'/'+carriers),seats:carriers+Number(senior)+Math.floor(Math.random()*3),senior};
 }
 return hudsonManifest(kind);
}
