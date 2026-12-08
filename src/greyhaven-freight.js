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

saffronFactions.ironMiner=greyhavenMineOwner;
cedarFreightStops.ironMiner=[['Birmingham Station',2],...ironmereExtractors.map(site=>[site.name,0])];
const ironmereFreightSurvey=registerMiningTradePaths('Manchester',()=>!!p.ironmereExtractionSurvey&&independentExtractionPilot(),[{
 key:'br02/bmm3',name:'Pale Harbor freight shift',fleet:'ironMiner',order:[1,2],level:5,build:crownIndustrialFreightHull,
 zones:[[-12073,-43184,46,26455],[-2597,-31210,-1,5631]],heights:[0,0]
}]);
