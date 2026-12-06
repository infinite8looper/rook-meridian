'use strict';

const texasNpcPower={capacity:50000,recharge:50000};
const texasGuildScout={powerPlant:texasNpcPower,hull:'Piranha',frame:1800,armor:.854701,shield:821,type:'Molecular',
 guns:[['Gunslinger Mk I',3],['Gunslinger Mk II',1]],turret:'Gunslinger Mk I Turret',noDisruptor:true};
const texasGuildLead={...texasGuildScout,armor:1.3689,shield:1124,
 guns:[['Winchester Mk I',1],['Gunslinger Mk I',1],['Gunslinger Mk II',2]]};
const texasGuildRoutes=[
 {key:'li04/bounty1',name:'California warrant patrol',level:4,order:[1,2,3,4],
  zones:[[12723,24158,-79,56715], [-21555,20405,-145,22194], [-29927,2453,-167,17723], [-38272,-9707,-118,14186]]},
 {key:'li04/bounty2',name:'Eastern warrant patrol',level:3,order:[1,2,3,4,5,6],
  zones:[[33535,29139,-34,26914], [19983,42673,-68,12470], [6021,39836,-123,19013], [-1634,30661,174,7807], [8623,17948,132,26097], [29803,14232,66,24616]]},
 {key:'li04/bounty3',name:'Hudson warrant patrol',level:4,order:[1,2,3,4],
  zones:[[4196,64797,135,21010], [11841,48348,179,17680], [22432,15065,157,52770], [36719,-12791,132,10228]]},
 {key:'li04/bounty4',name:'Southern field patrol',level:4,order:[1,2,3,4,5,6,7,8,-2,-1],
  zones:[[36626,-17826,-53,14663], [20661,4148,-30,40109], [-3076,18213,-104,27998], [-23099,12317,-111,13427], [-20207,22636,36,31387], [-8972,51213,7,31578], [4488,62779,110,24203], [13276,40099,-172,37151]]},
 {key:'li04/bounty5',name:'Beaumont warrant patrol',level:4,order:[1,2,3,4,5,6,-1],
  zones:[[24701,1887,-136,47789], [10137,-22555,164,14519], [7024,-44226,-161,30716], [-757,-58021,-73,5366], [-10262,-46575,-33,25115], [-4537,-25723,51,32161]]},
 {key:'li04/bounty6',name:'Badlands warrant patrol',level:4,order:[1,2,3,4,5,6,-1],
  zones:[[29859,-24734,-131,28974], [11126,-38953,-121,17816], [1414,-52591,-167,18162], [-6514,-62188,-96,11694], [-9058,-47708,13,30781], [6567,-33464,94,24373]]},
 {key:'li04/bounty7',name:'Western field patrol',level:4,order:[1,2,3,4,5,6,-1],
  zones:[[28637,-30873,-126,32770], [3497,-42065,-98,23524], [-24617,-29660,-49,42817], [-36456,-11087,44,12697], [-18179,-19426,133,37582], [5509,-36451,112,21266]]},
 {key:'li04/bounty8',name:'Northern field patrol',level:4,order:[1,2,3,4,5,6,-1],
  zones:[[31913,-28986,-124,25390], [16962,-39855,-130,11215], [3113,-52124,-132,25395], [3453,-63289,105,20066], [13726,-57923,3,16175], [17759,-42993,28,15149]]}
];
registerFrontierPatrolSurvey('Texas',()=>chartedTexasFields()&&p.mission?.source!=='story',
 texasGuildRoutes.map(r=>{
  const legs=chartPatrolRoute(r).legs,points=[legs[0][0]];
  for(let i=1;i<legs.length;i++)points.push(V.mix(legs[i-1][1],legs[i][0],.5));
  const end=legs.at(-1)[1],closed=dist(end,points[0])<5000;
  if(closed)points[0]=V.mix(points[0],end,.5);
  points.push(closed?points[0]:end);
  return {...r,closed,guideLegs:legs.map((_,i)=>[points[i],points[i+1]]),fleet:'hunter',leaderLevel:r.level,cruiseArrival:true,waypointRange:500,
  fitting:r.level===4?texasGuildLead:texasGuildScout,wingFitting:texasGuildScout,
  playerSlot:[0,-50,-105],wingOffsets:[[0,0,0],[-45,0,-14],[45,0,-14]]};
 }),updateTexasGuildPatrols);

// The retail vignette arms a local exclusion as the pilot reaches each combat
// objective. Several Meridian jobs first send the pilot to a peaceful clue.
const texasBattleJobs={
 boardStrike:['strike','bearing'],boardWarrant:['warrant','lead'],boardPrisoner:['arrest','lead'],
 freightRecovery:['recovery','log']
};
function texasBattleExclusions(){
 const m=p.mission;if(!m?.texasFieldTraffic)return [];
 const st=step(),job=texasBattleJobs[st?.kind],caseState=job&&m[job[0]];
 if(m.system===p.system){
  const disposal=m.disposal;
  const site=st?.kind==='bounty'?m.bounty?.sites?.[st.leg]:
   st?.kind==='boardDisposal'&&disposal?disposal.sites[['outbound','hold'].includes(disposal.phase)?0:1]:
   caseState&&caseState.phase!==job[1]?caseState.sites?.[1]:null;
  if(site&&dist(flight.pos,site)<10000){
   const zones=m.texasBattleSites??=[];
   if(!zones.some(center=>dist(center,site)<.01))zones.push(site.slice());
  }
 }
 return m.texasBattleSites||[];
}
// SpacePop checks the occupied route volumes on a three-second heartbeat.
// Each of these zones has just one weighted encounter, patrolp_bh_assault.
function updateTexasGuildPatrols(routes,state,dt){
 const exclusions=texasBattleExclusions();
 const near=world.filter(e=>isFlightVessel(e)&&dist(e.pos,flight.pos)<3750);
 const foes=near.filter(isHostile).length;
 state.guildRelief=foes?30:Math.max(0,(state.guildRelief||0)-dt);
 state.dallasRelief=foes?35:Math.max(0,(state.dallasRelief||0)-dt);
 const stroke=(state.guildHeartbeat??3)-dt;
 state.guildHeartbeat=stroke>0?stroke:3+stroke%3;
 const field=dallasPopulations.find(pop=>insideMining(pop.field,flight.pos)),zones=[];
 for(const route of routes){
  for(const leg of route.populationLegs)if(insideSaffronLeg(route.legs[leg],flight.pos))zones.push({route,leg});
 }
 if(stroke>0)return !!field||zones.length>0;
 if(field){
  const slot=zones.length?Math.floor(Math.random()*(zones.length+1)):0;
  zones.splice(slot,0,{field});
 }
 const limit=field?5:3;
 if(near.length>=limit||foes>=4||exclusions.some(center=>dist(flight.pos,center)<10000))return zones.length>0;
 for(const {route,leg,field:wander} of zones){
  if(!foes&&(wander?state.dallasRelief:state.guildRelief)>0)continue;
  if(Math.random()>=(limit-near.length)/(wander?20:90))continue;
  if(wander){if(spawnDallasEncounter(wander,state,exclusions))break;continue}
  if(near.some(e=>e.saffronPatrol&&!currentPatrolRoute(e.saffronPatrol)?.wander))continue;
  const count=2+Math.floor(Math.random()*2);
  const lawful=near.filter(e=>!pirateScanGoods[e.faction]).length;
  if(lawful+count<=4&&placeSaffronWing(route,leg,state,count,exclusions))break;
 }
 return zones.length>0;
}
