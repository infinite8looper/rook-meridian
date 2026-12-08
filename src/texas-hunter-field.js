'use strict';

// South Dallas has two independent population volumes. Only the smaller one
// has debris, D4 scouts and scavengable scrap. The larger sweep uses D3/D2.
const texasHunterChart=texasPoliticalZones.find(zone=>zone.key==='zone_li04_pop_hunters_fields');
const texasHunterField={field:'South Dallas hunter field',pos:texasHunterChart.pos,axes:texasHunterChart.axes,cos:1,sin:0};
const texasPatrolSurvey=frontierPatrolSurveys.get('Texas');
const texasHunterRoute={...texasPatrolSurvey.byKey.get('li04/east-dallas/assault'),
 key:'li04/hunters-fields/assault',name:'South field warrant sweep',field:texasHunterField,area:{label:texasHunterField.field}};
const texasHunterPopulation={field:texasHunterField,entries:[{weight:40,factions:[{weight:100,route:texasHunterRoute}]}]};
texasPatrolSurvey.byKey.set(texasHunterRoute.key,texasHunterRoute);

const texasPopulationVoids=[
 ...[texasSun,...texasWorlds].map(body=>({center:body.pos,radius:body.lethalRadius})),
 {center:[-40239,0,2986],size:[10000,5000,8000],radius:10000,basis:V.basis()},
 {center:[252,0,49772],radius:9000}
].map(zone=>({...zone,density:0,additive:false}));

const texasHunterZone={center:texasHunterField.pos,size:texasHunterField.axes,basis:V.basis(),
 radius:37000,density:5,repop:20,relief:35,field:texasHunterPopulation};
const texasHunterNeighbors=[
 ...dallasPopulations.map(pop=>({center:pop.field.pos,size:pop.field.axes,basis:V.basis(),radius:Math.max(...pop.field.axes),
  density:5,repop:20,relief:35,field:pop})),
 texasHunterZone,...texasPopulationVoids,
 // The Aldrin hole has its own (still unsimulated) table and its density
 // contributes to the neighboring field draws. It cannot issue a field wing.
 {center:[-2982,0,71733],radius:5000,density:9,repop:10},
 ...texasPatrolSurvey.routes.flatMap(route=>patrolPopulationCylinders(route,false))
];

function texasPopulationVoid(pos){return texasPopulationVoids.some(zone=>gikkaPopulationDistance(zone,pos)<10)}

function texasHunterHeartbeat(state,exclusions){
 if(exclusions.some(center=>dist(flight.pos,center)<10000))return true;
 const requests=regionalPopulationRequests(texasHunterNeighbors,flight.pos,V.basis(flight.yaw,flight.pitch,flight.roll));
 for(const {zone,pos,limit} of requests){
  if(!zone.field&&!zone.role||state.battleCount>=4||state.calmAge!=null&&state.calmAge<zone.relief)continue;
  if(exclusions.some(center=>dist(pos,center)<10000))continue;
  const spare=limit-gikkaNearShips(pos).length;
  if(spare<=0||Math.random()>=spare/zone.repop)continue;
  if(zone.field){if(spawnDallasEncounter(zone.field,state,exclusions,pos))break}
  else if(placeSaffronWing(zone.role,zone.leg,state,2+Math.floor(Math.random()*2),exclusions,pos))break;
 }
 return requests.length>0;
}
