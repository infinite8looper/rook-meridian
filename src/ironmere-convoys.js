'use strict';

// Br02 bowex1, from the prison clearing to the bounty station. The second
// cylinder begins just beyond the first. The guide flies their shared midpoint.
const ironmereConvoyPath=chartPatrolRoute({key:'br02/bowex1',name:'Golden Harbor transfer route',
 zones:[[15291,9879,-29,46739],[30237,-12029,-66,7639]],order:[-1,-2],radii:[500,750],
 level:4,closed:false,cruiseArrival:true,populationLegs:[0,1],waypointRange:500});
const ironmereJunction=V.mix(ironmereConvoyPath.legs[0][1],ironmereConvoyPath.legs[1][0],.5);
ironmereConvoyPath.guideLegs=[[ironmereConvoyPath.legs[0][0],ironmereJunction],[ironmereJunction,ironmereConvoyPath.legs[1][1]]];
const ironmereTransferStops=[['BPA Newgate',0],['Sheffield Station',2]];
Object.assign(saffronFactions,{custodyTransfer:'Bretonia Police',ironmereCourier:'Border World Exports'});
Object.assign(cedarFreightStops,{custodyTransfer:ironmereTransferStops,ironmereCourier:ironmereTransferStops});
patrolMapWeights.set(ironmereConvoyPath.key,[['Bretonia Police',6],['Border World Exports',10]]);
const ironmereTransferRoutes=[...ironmereFreightSurvey.routes,ironmereConvoyPath];
ironmereFreightSurvey.chartRoutes=()=>p.ironmereTransferSurvey?ironmereTransferRoutes:ironmereFreightSurvey.routes;

function ironmerePoliceShip(route,pos,slot,seat){
 const faction=saffronFactions.custodyTransfer;
 if(route.freightKind==='patrol'||seat)return fitSaffronFighter(route.fleet,faction,pos,slot,newgatePoliceFit);
 return createIronmereArmoredHull(faction,pos,slot,true);
}
function createIronmereArmoredHull(faction,pos,slot,custody=false){
 const gun=U.guns.findIndex(g=>g.registry===(custody?'Ripper Turret':'Starbeam Turret')),model=Models.shipIndex('Armored Transport');
 const e=createRegionalTransport(faction,pos,slot),scale=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
 const health=Math.round(2600*(custody?1.601613:1)*.04*scale);
 const name=custody?'Armored custody transport':'Orbital armored transport';
 return Object.assign(e,{model,scale:15,r:38,mooring:null,health,maxHealth:health,...(custody?{custodyCarrier:true}:{ironmereOrbital:true}),vesselClass:name,
  npcHull:{registry:'Armored Transport',name,role:custody?'Prisoner transfer':'Corporate freight',model,speed:80,cargo:1000000,
   mounts:0,turrets:9,weaponClass:4,powerPlant:texasNpcPower},gunIndex:gun,turretLoadout:Array(9).fill(gun),cargo:{}});
}
function ironmereConvoyRoute(kind,carriers,senior){
 const key=ironmereConvoyPath.key+'/'+kind+'/'+carriers+(senior?'/lead':'');
 const saved=ironmereFreightSurvey.byKey.get(key);if(saved)return saved;
 const police=kind==='custody'||kind==='patrol',transport=kind==='transport';
 const names={custody:'Golden Harbor custody transfer',patrol:'Golden Harbor route patrol',freighter:'Ironmere freight flight',transport:'Ironmere cargo convoy'};
 let wingOffsets=hudsonFighterSeats,playerSlot=[0,-50,-105];
 if(transport){
  wingOffsets=[[0,0,0],...(carriers===2?[[0,-50,-300]]:[]),...asterFreightSeats];playerSlot=carriers===2?[26,50,-13]:[55,-40,-80];
 }else if(kind==='custody'){
  wingOffsets=[[0,0,0],[25,-40,38],[-25,-40,37]];playerSlot=[35,-30,-70];
 }
 const route={...ironmereConvoyPath,key,name:names[kind],fleet:police?'custodyTransfer':'ironmereCourier',freightKind:kind,carriers,senior,
  fitting:newgatePoliceFit,wingOffsets,playerSlot,build:police?ironmerePoliceShip:ironmereTradeShip,
  carrierRadius:kind==='custody'?38:transport?59:12,clearSeat:(at,r)=>newgateLegClear(at,at,r)};
 ironmereFreightSurvey.byKey.set(key,route);return route;
}
// Register every restorable formation, including a cold load before the next draw.
for(const kind of ['custody','patrol'])ironmereConvoyRoute(kind,1,kind==='custody');
for(const kind of ['freighter','transport'])for(const carriers of [1,2])for(const senior of [false,true])ironmereConvoyRoute(kind,carriers,senior);

const ironmereConvoyZones=patrolPopulationCylinders(ironmereConvoyPath,true).map((z,i)=>({...z,width:ironmereConvoyPath.radii[i],
 radius:Math.hypot(z.half,ironmereConvoyPath.radii[i]),battle:4,spawn:drawIronmereConvoy,
 encounters:[['patrol',2],['custody',11],['freighter',9],['transport',10]]}));
const ironmereFreeZones=[...newgateTrafficZones,...ironmereConvoyZones],ironmereJobZones=[...newgateWatchZones,...ironmereConvoyZones];
function ironmereTransferChart(restore,arrival){
 if(!p.newgateFieldSurvey)return;
 if(!restore||arrival||!p.loc&&!p.port||p.port==='BPA Newgate')p.ironmereTransferSurvey=1;
 if(p.ironmereTransferSurvey&&(!restore||arrival||!p.loc&&!p.port||p.port==='BPA Newgate'||p.port==='Sheffield Station'||p.port==='Birmingham Station'))p.ironmereLaneTrafficSurvey=1;
 if(p.ironmereLaneTrafficSurvey&&(!restore||arrival||!p.loc||p.port)){
  p.ironmereCommercialSurvey=1;p.ironmereLightFreightSurvey=1;p.ironmereArmoredSurvey=1;
  if(!p.mission||!restore||arrival){p.ironmereKingstonSurvey=1;p.ironmereDefenseSurvey=1;p.ironmereHoleHuntSurvey=1;p.ironmereFieldHuntSurvey=1;p.ironmereMiningAssaultSurvey=1;p.ironmereScavengerSurvey=1}
 }
 if(p.ironmereDefenseSurvey)placeSurveyPorts([['Liverpool Border Station',89221,-9974,0]]);
 if(p.ironmereKingstonSurvey)placeSurveyPorts([['Kingston Border Station',40998,-72837,45]]);
 if(p.ironmereTransferSurvey)placeSurveyPorts([['Sheffield Station',34643,-13224,-135]]);
}
function drawIronmereConvoy(request,entry,state){
 const kind=entry[0],patrol=kind==='patrol',police=patrol||kind==='custody';
 const near=gikkaNearShips(request.pos);
 // Only the first ship receives make_class (patroller or police_patroller).
 // Ordinary escorts still contribute to population density, including after a loss.
 if(near.some(e=>e.cedarHaul&&e.patrolPlace===0&&(currentPatrolRoute(e.saffronPatrol)?.freightKind==='patrol')===patrol))return 0;
 const carriers=police||Math.random()<5/8?1:2,senior=police?!patrol:Math.random()<.5;
 const count=police?3:carriers+Number(senior)+Math.floor(Math.random()*3);
 const route=ironmereConvoyRoute(kind,carriers,senior);
 const sites=p.mission?boardBattleExclusions('newgateBattleSites'):[];
 const group=state.next,leg=request.zone.leg;
 const admission=hudsonPatrolArrival(request,route,count,sites);
 if(!admission)return 0;
 const {reverse,yaw,pitch,axis}=admission;
 for(const [n,pos] of admission.seats.entries()){
  const e=createSaffronPatroller(route,route.fleet,state.next++,group,n,leg,reverse,pos,senior);
  Object.assign(e,{yaw,pitch,roll:0,cruise:true,vel:V.mul(axis,565)});
  const job=patrol?(n?'patrol_wing':'patrol'):n<carriers?kind:senior&&n===carriers?'escort_leader':'escort';
  e.pilotLevel=job==='escort'||job==='patrol_wing'?3:4;e.cargo={};
  e.cedarHaul={from:ironmereTransferStops[reverse?1:0][0],to:ironmereTransferStops[reverse?0:1][0],job,final:false};
 }
 return count;
}
function describeIronmereConvoy(e,route){
 const duty=e.cedarHaul.job,roles={custody:'Armored prisoner transfer',patrol:'Route patrol leader',patrol_wing:'Route patrol wing',freighter:'Freighter pilot',transport:'Transport pilot',escort_leader:'Escort leader',escort:route.freightKind==='custody'?'Custody escort':'Trade escort'};
 e.scanReport.ship=e.vesselClass;e.scanReport.role=route.freightKind==='patrol'&&e.patrolPlace?'Route patrol wing':roles[duty];
 e.scanReport.destination=e.cedarHaul.to;
 e.scanReport.activity=e.npcPort?'Berth · '+e.npcPort.phase:'Transfer route · leg '+(e.patrolLeg+1)+'/2';
}
