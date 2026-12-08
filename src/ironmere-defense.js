'use strict';

// Br02 local patrols. Unsurveyed neighboring tickets retain their original weight.
const ironmereOuterWatchZones=[
 {center:[90292,0,-9414],weights:[11,14,10],battle:6,relief:20},
 {center:[39561,0,-43759],weights:[22,3,38],battle:4,relief:15},
 {center:[-10320,0,-62134],weights:[22,2,39],battle:4,relief:15}
].map(z=>({...z,radius:4000,density:9,repop:10,defenseFirst:true}));
const ironmereWatchFreeZones=[...ironmereKingstonFreeZones,...ironmereOuterWatchZones];
const ironmereWatchJobZones=[...ironmereKingstonJobZones,...ironmereOuterWatchZones];

const ironmereGuardFittings={
 police:[newgatePoliceFit],
 bmm:[greyhavenEscortFit],
 gaian:[{...greyhavenEscortFit,shield:1539,guns:[["Gaia's Savior",3]]}],
 hacker:[{...asterHackerFits[1],powerPlant:texasNpcPower},
  {hull:'Dagger',frame:1800,armor:1.17,shield:1124,type:'Graviton',powerPlant:texasNpcPower,
   guns:[['Hellflurry Mk I',2]],launcher:'Javelin',missiles:20,mines:0}]
};
Object.assign(saffronFactions,{ironPolice:'Bretonia Police',ironBmm:greyhavenMineOwner,ironGaian:'Gaians',ironHacker:'Lane Hackers'});
function ironmereWatchShip(route,pos,slot,seat){
 const fit=seat&&route.wingFitting||route.fitting;
 const e=fitSaffronFighter(route.fleet,saffronFactions[route.fleet],pos,slot,fit);
 e.newgateDuty=seat?'defend_job':'defend_leader_job';
 e.patrolTargetRange=5000;e.ironmereGuard=true;
 if(route.fleet==='ironPolice')e.policeSlot='ironmere/'+slot;
 if(!fit.mines)e.mineStock=null; // No mine dropper in these fittings.
 return e;
}
const ironmereDefenseRoutes=new Map();
for(const [zone,id,label,level,choices] of [
 [ironmereLaneZones[2],'newlondon_gate','New London gate',4,[['police',1]]],
 [ironmereLaneZones[3],'birmingham','Birmingham Station',4,[['police',.14],['bmm',.86]]],
 [ironmereLaneZones[4],'jersey','Sheffield Station',4,[['police',1]]],
 [ironmereKingstonZone,'california_gate','Kingston Border Station',4,[['police',1]]],
 [ironmereOuterWatchZones[0],'magellan_gate','Liverpool Border Station',4,[['police',1]]],
 [ironmereOuterWatchZones[1],'magellan_hole','Magellan jump hole',6,[['gaian',.62],['hacker',.38]]],
 [ironmereOuterWatchZones[2],'leeds_hole','Leeds jump hole',6,[['gaian',1]]]
]){
 const routes=choices.map(([kind,weight])=>{
  const fleet={police:'ironPolice',bmm:'ironBmm',gaian:'ironGaian',hacker:'ironHacker'}[kind];
  const [fitting,wingFitting]=ironmereGuardFittings[kind];
  const route={key:'br02/defend/'+id+'/'+kind,level,fleet,name:label+' watch',area:{label},defenseArea:true,
   wingOffsets:hudsonFighterSeats,playerSlot:[0,-50,-105],fitting,wingFitting,build:ironmereWatchShip,wander:newgateWander,
   field:{pos:zone.center,contains:pos=>dist(pos,zone.center)<=zone.radius,clearCourse:newgateLegClear}};
  ironmereFreightSurvey.byKey.set(route.key,route);
  return {route,weight};
 });
 ironmereDefenseRoutes.set(zone,routes);
}
function drawIronmereWatch(request,state){
 const routes=ironmereDefenseRoutes.get(request.zone);
 const row=routes.length===1||Math.random()<routes[0].weight?routes[0]:routes[1];
 return drawNewgateWing(request,null,state,row.route);
}

// The wing's own contact must be inside 5 km. Its captain has a separate
// 2.5 km target radius; a lone survivor becomes the captain.
function ironmereWatchCandidate(e,pos){
 const captain=ironmereWatchCaptain(e);
 return !captain||dist(pos,captain.pos)<=2500&&(!e.ironmereAssault||captain.ironmereEngaged&&!captain.fleeing);
}

function ironmereWatchCaptain(e){
 return e.patrolPlace&&world.find(q=>q.ironmereGuard&&q.patrolGroup===e.patrolGroup&&q.patrolPlace<e.patrolPlace&&!q.dead&&!q.docked);
}

// Both source area_bh_assault permutations resolve to the same Guild fighters.
// Unlike the local defenders, junior hunters wait for an engaged captain.
const ironmereGuildHunts=new Map();
for(const [id,zone] of [['magellan_hole',ironmereOuterWatchZones[1]],['leeds_hole',ironmereOuterWatchZones[2]]]){
 const base=ironmereDefenseRoutes.get(zone)[0].route;
 const route={...base,key:'br02/assault/'+id+'/guild',
  name:base.area.label+' warrant patrol',defenseArea:false,fleet:'hunter',fitting:texasGuildLead,build:ironmereAssaultShip};
 ironmereGuildHunts.set(zone,route);ironmereFreightSurvey.byKey.set(route.key,route);
}
function ironmereAssaultShip(route,pos,slot,seat){
 const e=fitSaffronFighter(route.fleet,saffronFactions[route.fleet],pos,slot,route.fitting);
 if(!route.fitting.mines)e.mineStock=null;
 return Object.assign(e,{ironmereGuard:true,ironmereAssault:true,ironmereHunter:route.fleet==='hunter',ironmereEngaged:false,patrolTargetRange:5000,
  thetaJob:seat?'assault_job':'assault_leader_job'});
}

// The three physical ice ellipsoids and the three smaller population cores
// have separate weights and clocks. An ice-free mining or shipping channel
// removes asteroid models there; it does not remove the field encounter.
const ironmereGuildFieldZones=[
 ['birmingham_ice','Birmingham ice',ironmereIce.pos,ironmereIce.axes,0,5,[61,4]],
 ['sheffield_north_ice','North Sheffield ice',verdantNorthIce.pos,verdantNorthIce.axes,70,6,[56,7]],
 ['sheffield_south_ice','South Sheffield ice',verdantSouthIce.pos,verdantSouthIce.axes,0,5,[7,4,80]],
 ['birmingham_field_north','Birmingham north core',[-16390,0,-66189],[16000,8000,10000],-30,5,[61,4]],
 ['sheffield_core','North Sheffield core',[46422,0,-40631],[25000,8000,18000],0,6,[59,4]],
 ['sheffield_south_core','South Sheffield core',[36665,0,21800],[14000,8000,24000],0,6,[7,2,84]]
].map(([id,label,center,size,yaw,level,weights],i)=>{
 const ice=i<3;
 const zone={center,size,basis:V.basis(yaw*Math.PI/180),radius:Math.max(...size),weights,huntField:true,
  density:ice?5:6,repop:ice?20:17,battle:4,relief:ice?35:30};
 const route={key:'br02/assault/'+id+'/guild',name:label+' warrant patrol',area:{label},level,fleet:'hunter',
  wingOffsets:hudsonFighterSeats,playerSlot:[0,-50,-105],fitting:texasGuildLead,build:ironmereAssaultShip,wander:newgateWander,
  field:{pos:center,contains:at=>gikkaPopulationDistance(zone,at)<=0,clearCourse:newgateLegClear}};
 ironmereGuildHunts.set(zone,route);ironmereFreightSurvey.byKey.set(route.key,route);
 return zone;
});
const ironmereFieldFreeZones=[...ironmereWatchFreeZones,...ironmereGuildFieldZones];
const ironmereFieldJobZones=[...ironmereWatchJobZones,...ironmereGuildFieldZones];

// Br02 area_assault has one captain plus two or three wingmen. Both
// companies use a Startracker at D5 and D4, with different shields and guns.
const ironmereIndependentFit={...greyhavenEscortFit,type:'Positron',shield:1539,guns:[['Vampire 1',2],['Masterthief 2',1]]};
saffronFactions.ironIndependent='Independent Miners Guild';
const ironmereMiningAssaultZones=[
 {id:'miners',label:'Carbon cutter moorings',center:[-21065,0,-51944],radius:3000,weights:[6,5,72],companyShare:.36},
 {id:'mining',label:'Southern carbon workings',center:[-18220,0,-48382],size:[10000,7000,7000],
  radius:10000,basis:V.basis(-Math.PI/4),weights:[10,5,69],companyShare:1}
].map(zone=>({...zone,density:6,repop:17,battle:4,relief:30}));
const ironmereMiningAssaults=new Map();
for(const zone of ironmereMiningAssaultZones){
 const routes=[];
 for(const fleet of zone.companyShare===1?['ironBmm']:['ironBmm','ironIndependent']){
  const company=fleet==='ironBmm',fitting=company?greyhavenEscortFit:ironmereIndependentFit;
  const route={key:'br02/assault/'+zone.id+'/'+fleet,name:(company?'Crown Industrial':'Stonecutters Guild')+' claim patrol',
   area:{label:zone.label},fleet,level:5,fitting,minWingmates:2,build:ironmereAssaultShip,wander:newgateWander,
   wingOffsets:hudsonFighterSeats,playerSlot:[0,-50,-105],
   field:{pos:zone.center,contains:pos=>gikkaPopulationDistance(zone,pos)<=0,clearCourse:newgateLegClear}};
  routes.push(route);ironmereFreightSurvey.byKey.set(route.key,route);
 }
 ironmereMiningAssaults.set(zone,routes);
}
const ironmereMiningFreeZones=[...ironmereFieldFreeZones,...ironmereMiningAssaultZones];
const ironmereMiningJobZones=[...ironmereFieldJobZones,...ironmereMiningAssaultZones];
function ironmereAreaAssaultRoute(zone){
 const mines=ironmereMiningAssaults.get(zone);
 if(!mines)return ironmereGuildHunts.get(zone);
 return mines.length===1||Math.random()<zone.companyShare?mines[0]:mines[1];
}
