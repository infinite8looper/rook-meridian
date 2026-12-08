'use strict';

// The Xenos share a mouth at Aldrin. The western loop also passes the
// California hole twice. Huntsville and Beaumont do not accept this faction.
const texasWesternAssault=texasFighterPath('xenos1','xeno',[
 [-8964,51306,196,43354],[-22831,19286,215,26900],[-29180,1973,167,12485],[-34646,-8005,241,15466],
 [-38724,-15921,146,9747],[-28162,-26484,130,20227],[-11299,-41099,132,24006],[-233,-43122,19,12542],
 [-9229,-35086,100,22451]
],[1,2,3,4,5,6,7,8,-9,-6,-5,-4,-3,-2,-1],true);
const texasAssaultRoutes=[
 {...texasWesternAssault,name:'Aldrin–California assault patrol',holeFixes:{Hudson:[0,15],California:[4,11]}},
 {...beringXenoRaid,name:'Aldrin–Huntsville assault patrol',holeFixes:{Hudson:[0]}}
].map(route=>{
 const distinct=route.order.map(Math.abs);
 return {...route,level:3,fitting:hudsonFighterFits.xeno,targetRange:5000,cruiseArrival:true,
  populationLegs:route.zones.map((_,i)=>distinct.indexOf(i+1))};
});
for(const route of texasAssaultRoutes){
 texasPatrolSurvey.byKey.set(route.key,route);patrolMapWeights.set(route.key,[['Xenos',10]]);
}
const texasAssaultPaths=[...texasXenoFieldPaths,...texasAssaultRoutes];
const texasAssaultZones=texasAssaultRoutes.flatMap(route=>patrolPopulationCylinders(route,false).map(zone=>({
 ...zone,battle:4,encounters:[['patrol',29]],
 traversals:route.order.flatMap((signed,i)=>Math.abs(signed)===Math.abs(route.order[zone.leg])?[i]:[]),
 manifest:()=>({route,seats:3+Math.floor(Math.random()*2)})
})));
const texasAssaultNeighbors=[...aldrinPopulationNeighbors,...texasAssaultZones];
function nearTexasAssault(pos){
 return p.texasXenoAssaultSurvey&&texasAssaultZones.some(zone=>gikkaPopulationDistance(zone,pos)<=4000);
}
function texasAssaultEnd(route,reverse){
 // PickPathDockTarget chooses an object first, then one of its waypoint
 // indices. A loop's identical first/last position is approached from
 // opposite indices in the two directions.
 const candidates=Object.values(route.holeFixes),fixes=candidates[Math.floor(Math.random()*candidates.length)];
 if(route.closed&&fixes.includes(0)&&fixes.includes(route.legs.length))return reverse?0:route.legs.length;
 return fixes[Math.floor(Math.random()*fixes.length)];
}
