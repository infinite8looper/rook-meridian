'use strict';

// Br04 path_bmm1 is open, and its two eastern moors share an anonymous market.
// The guide chooses actual physical objects, even when their base IDs match.
saffronFactions.greyMiner=greyhavenMineOwner;
cedarFreightStops.greyMiner=[['Stokes Mining Station',0],...greyhavenExtractors.map(site=>[site.name,1])];
const greyhavenEscortFit={hull:'Startracker',frame:1800,armor:1.601613,shield:821,type:'Graviton',
 powerPlant:texasNpcPower,guns:[['Flashpoint',2],['Heavy Starbeam',1]],mines:0,noDisruptor:true};
function crownIndustrialFreightHull(route,pos,slot,seat,restoredModel){
 if(seat>=route.carriers)return fitSaffronFighter(route.fleet,greyhavenMineOwner,pos,slot,greyhavenEscortFit);
 const e=createRegionalTransport(greyhavenMineOwner,pos,slot),small=Models.names.indexOf('Two-pod Transport');
 // Both D5 utility definitions match sc_transports. Each individual draw
 // keeps its own hull on Continue, including a companion in the same formation.
 if(restoredModel!=null?restoredModel===small:Math.random()<.5){
  e.model=small;e.vesselClass='Two-pod Transport';
 }
 return e;
}
const greyhavenFreightSurvey=registerMiningTradePaths('Leeds',()=>!!p.greyhavenExtractionSurvey&&independentExtractionPilot(),[{
 key:'br04/bmm1',name:'Greywether freight shift',fleet:'greyMiner',order:[1],level:5,build:crownIndustrialFreightHull,
 zones:[[53769,-17752,85,31846]],heights:[0]
}]);

// A separate watch flies above the loading faces. Only freight ships
// consume the dispatch slots on the original single industrial corridor.
const greyhavenWatches=[
 watchCircuit('grey/bank','Lampblack watch',[[-35200,-52100],[-26300,-54300],[-25400,-46500],[-33800,-44500]],820),
 watchCircuit('grey/shelf','Washhouse rescue',[[-39600,38800],[-30000,40500],[-32300,47100],[-41400,44800]],710),
 watchCircuit('grey/moors','Greywether relief',[[60200,-20700],[71300,-21300],[72600,-13300],[61700,-12300]],940),
 watchCircuit('grey/ring','Dockers’ watch',[[9300,31600],[15400,31800],[16300,39200],[9100,40500]],760)
].map(q=>chartPatrolRoute(q,q.translate));
for(const route of greyhavenWatches)greyhavenFreightSurvey.byKey.set(route.key,route);
const greyhavenCircuits=[...greyhavenFreightSurvey.routes,...greyhavenWatches];
greyhavenFreightSurvey.chartRoutes=()=>chartedGreyhavenSky()?greyhavenCircuits:greyhavenFreightSurvey.routes;
greyhavenFreightSurvey.populate=(routes,state,dt)=>{
 startShiftLines();
 const freight=updateCedarFreight(routes,state,dt);
 return chartedGreyhavenSky()&&populateWatchPairs(greyhavenWatches,state,dt)||freight;
};

saffronFactions.ironMiner=greyhavenMineOwner;
cedarFreightStops.ironMiner=[['Birmingham Station',2],...ironmereExtractors.map(site=>[site.name,0])];
const ironmereFreightSurvey=registerMiningTradePaths('Manchester',()=>!!p.ironmereExtractionSurvey&&independentExtractionPilot(),[{
 key:'br02/bmm3',name:'Pale Harbor freight shift',fleet:'ironMiner',order:[1,2],level:5,build:crownIndustrialFreightHull,
 zones:[[-12073,-43184,46,26455],[-2597,-31210,-1,5631]],heights:[0,0]
}]);
