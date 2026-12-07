'use strict';

// Bw07's two Corsair combat encounters both draw fc_c_co_fighter_loadout02.
// D10 has the ace pilot, and the patrol's D9 wingmen have the hard pilot.
const gikkaCorsairFit={powerPlant:texasNpcPower,hull:'Legionnaire',frame:2400,armor:1.873887,shield:2107,
 type:'Positron',guns:[['Angelito Mk II',3],['Angelito Mk I',1]],mines:5};
const gikkaWing={fleet:'corsair',leaderLevel:10,fitting:gikkaCorsairFit,wingFitting:gikkaCorsairFit,
 playerSlot:[0,-50,-105],wingOffsets:[[0,0,0],[-45,0,-14],[45,0,-14],[-90,0,-26]]};
const gikkaScout={...gikkaWing,name:'Gikka field scout',key:'bw07/gikka/scout',flat:true,
 field:gikkaField,area:{label:gikkaField.name},wander:dallasWander};
// With a donor X tilt of -90°, the forward bearing is Y+180°; for the
// three rows pitched +90° and rolled 180°, it is -Y. The last returns
// to the same jump-hole mouth as the start.
const gikkaBeat={...gikkaWing,name:'Gikka Corsair patrol',key:'bw07/corsairs2',closed:true,
 order:[1,2,3,4,5],translate:veil19Point,waypointRange:500,cruiseArrival:true,
 zones:[[19049,22904,-140,11300],[18368,14841,142,9588],[23008,12600,48,4500],
  [21614,16421,-53,7657],[20601,22985,26,9444]]};
registerFrontierPatrolSurvey('Sigma-19',()=>chartedGikka()&&p.gikkaPatrolSurvey&&!p.mission,[gikkaBeat],updateGikkaPatrols);
const gikkaSurvey=frontierPatrolSurveys.get('Sigma-19');
gikkaSurvey.byKey.set(gikkaScout.key,gikkaScout);
const gikkaLegs=gikkaSurvey.routes[0].legs;
const gikkaJoints=gikkaLegs.map(([start],i)=>V.mix(start,gikkaLegs[(i+4)%5][1],.5));
gikkaSurvey.routes[0].guideLegs=gikkaJoints.map((start,i)=>[start,gikkaJoints[(i+1)%5]]);

function updateGikkaPatrols(routes,state,dt){
 if(p.gikkaPatrolSurvey===2)return updateGikkaTradePopulation(state,dt);
 const route=routes[0],legs=route.populationLegs.filter(i=>insideSaffronLeg(route.legs[i],flight.pos));
 const field=inGikkaField(flight.pos);
 updateAsterCombat(state,dt,30);
 state.heartbeat=(state.heartbeat??3)-dt;
 if(state.heartbeat>1e-8)return field||legs.length>0;
 state.heartbeat+=3*(1+Math.floor(-state.heartbeat/3+1e-8));
 if(!field&&!legs.length)return false;
 if(state.battleCount>=4||state.calmAge!=null&&state.calmAge<30)return true;
 const near=world.filter(e=>isFlightVessel(e)&&dist(flight.pos,e.pos)<=3750);
 const spare=(field?6:3)-near.length;
 if(spare<=0)return true;
 // The ordinary non-path zone gets a random place among the occupied
 // path cylinders. Each has one encounter and one faction; .67 and .29
 // are encounter-table weights, not another independent spawn roll.
 if(field)legs.splice(Math.floor(Math.random()*(legs.length+1)),0,-1);
 for(const leg of legs){
  if(Math.random()>=spare/(leg<0?17:90))continue;
  if(leg<0){
   if(spawnDallasWing(gikkaScout,state,Math.random()<3/7?1:2))break;
  }else{
   const count=3+Math.floor(Math.random()*2);
   if(near.some(e=>e.saffronPatrol===route.key)||near.filter(e=>pirateScanGoods[e.faction]).length+count>4)continue;
   if(placeSaffronWing(route,leg,state,count))break;
  }
 }
 return true;
}
