'use strict';

// Li04's xenos2 field patrol leaves and returns through the Aldrin hole.
// Its ensigns fly patrol_job. The Bering strike wing uses assault_job instead.
const texasXenoFieldRoute=chartPatrolRoute({
 key:'li04/xenos2',name:'Aldrin field patrol',fleet:'xeno',level:3,patrolDuty:'patrol',patrolHole:'Hudson',targetRange:5000,
 fitting:{...hudsonFighterFits.xeno,noDisruptor:true},wingOffsets:hudsonFighterSeats,playerSlot:[0,-50,-105],
 zones:[[10695,71725,91,27903],[27753,54955,170,33549],[22441,41672,-68,17715],
  [12868,51174,-11,12415],[4047,64713,-46,20908]],
 order:[1,2,3,4,5],populationLegs:[0,1,2,3,4],closed:true,cruiseArrival:true,waypointRange:500
});
const texasXenoFieldFixes=texasXenoFieldRoute.legs.map((leg,i,legs)=>V.mix(legs[(i+legs.length-1)%legs.length][1],leg[0],.5));
texasXenoFieldRoute.guideLegs=texasXenoFieldFixes.map((fix,i)=>[fix,texasXenoFieldFixes[(i+1)%texasXenoFieldFixes.length]]);
texasPatrolSurvey.byKey.set(texasXenoFieldRoute.key,texasXenoFieldRoute);
patrolMapWeights.set(texasXenoFieldRoute.key,[['Xenos',10]]);
const texasXenoFieldPaths=[...beringPaths,texasXenoFieldRoute];
texasPatrolSurvey.chartRoutes=()=>{
 if(!p.texasHudsonSurvey)return texasPatrolSurvey.routes;
 if(!p.texasBeringSurvey)return texasHudsonPatrolRoutes;
 if(p.texasXenoFieldSurvey&&p.texasXenoAssaultSurvey)return texasAssaultPaths;
 return p.texasXenoFieldSurvey?texasXenoFieldPaths:beringPaths;
};

const texasXenoFieldZones=patrolPopulationCylinders(texasXenoFieldRoute,false).map(zone=>({...zone,
 battle:4,encounters:[['patrol',40]],manifest:()=>({route:texasXenoFieldRoute,seats:2+Math.floor(Math.random()*2)})}));
const texasXenoFieldNeighbors=[...beringOverlapZones,...texasXenoFieldZones];
function nearTexasXenoField(pos){
 return p.texasXenoFieldSurvey&&texasXenoFieldZones.some(zone=>gikkaPopulationDistance(zone,pos)<=4000);
}
function texasDistrictZones(pos){
 if(p.system!=='Texas'||!texasCivilianFlight())return null;
 if(p.texasAldrinSurvey&&nearTexasAssault(pos))return texasAssaultNeighbors;
 if(p.texasAldrinSurvey&&gikkaPopulationDistance(aldrinDensityZone,pos)<=4000)return aldrinPopulationNeighbors;
 if(nearTexasXenoField(pos))return texasXenoFieldNeighbors;
 if(beringTrafficActive(pos))return beringOverlapZones;
 return hudsonDistrictActive(pos)?hudsonLocalZones:null;
}
