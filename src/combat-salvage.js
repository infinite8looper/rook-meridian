'use strict';

// The first row covers ranks 0 and 1, the last covers 19 through 100.
const repairDropBands=[
 // nanobot %, battery %, nanobot min/max, battery min/max
 [16,36,1,1,1,1],[19,43,1,1,1,1],[15,38,1,1,1,1],[18,44,1,1,1,1],[10,34,1,1,1,1],
 [12,27,1,1,1,2],[14,31,1,1,1,2],[8,28,2,2,2,2],[10,32,2,2,2,2],[11,37,2,2,2,2],
 [11,36,2,3,2,3],[10,34,2,4,2,4],[12,40,2,4,2,4],[11,36,3,5,3,5],[13,42,3,5,3,5],
 [12,38,4,6,4,6],[11,37,5,7,5,7],[12,38,6,8,6,8],[12,38,6,10,6,10]
];
function campaignPilotLevel(e){
 if(!e.mission||e.capital||e.structure||!(e.model>=0&&e.model<=30)||p.mission?.source!=='story')return;
 if(!['enemy','traffic','escort','racer'].includes(e.kind))return;
 const chapter=p.mission.index+1;
 if(Number.isInteger(chapter)&&chapter>=1&&chapter<=13)return chapter;
}
function npcSalvageRank(e){
 // Bespoke pilots without a surveyed spawn level use the class of their fitted gun.
 return e.pilotLevel??e.shelfLevel??campaignPilotLevel(e)??(2*(U.guns[e.gunIndex]?.tier||1)-1);
}
function nearbyPilotWorth(e){return dist(flight.pos,e.pos)<=5000?pilotWorth():0}
function phantomLootRank(e){
 if(e.structure||e.faction==='Nomads'||(!e.faction&&(e.model===38||e.model===39)))return null;
 const rank=npcSalvageRank(e);
 return Number.isInteger(rank)&&rank>=0&&rank<=100?rank:null;
}
function salvageRoll(chance,min,max,random){
 if(random()>=chance/100)return 0;
 return min+Math.floor(random()*(max-min+1));
}
function dropRepairSupplies(e,random=Math.random,rank=phantomLootRank(e),limit=Infinity){
 if(rank===null)return [];
 const [botChance,batChance,botMin,botMax,batMin,batMax]=repairDropBands[clamp(rank,1,19)-1];
 const pods=[];
 for(const [stock,chance,min,max,offset] of [['bots',botChance,botMin,botMax,-12],['bats',batChance,batMin,batMax,12]]){
  if(pods.length>=limit)break;
  const count=salvageRoll(chance,min,max,random);
  if(!count)continue;
  pods.push(repairSupplyCanister(stock,count,V.add(e.pos,[offset,4,-10])));
 }
 return pods;
}

// Percent chance, minimum and maximum per roll. Each commodity rolls separately.
const salvageCommodities=[
 {good:'Scrap Metal',firstRank:1,bands:[
  [0.84,1,1],[9.21,1,2],[7.21,2,3],[7.09,3,4],[6.12,5,7],[6.24,7,10],[6.21,10,15],[6.29,10,15],[6.24,10,15]]},
 {good:'Oxygen',firstRank:1,bands:[
  [1.22,1,1],[6.71,2,3],[7.01,3,4],[6.2,5,7],[6.38,7,10],[6.37,10,15],[6.47,10,15],[6.12,10,15],[6.28,10,15]]},
 {good:'Water',firstRank:1,bands:[
  [0.47,1,1],[5.21,1,2],[8.16,1,2],[6.01,2,3],[5.77,3,4],[6.18,4,6],[5.85,6,9],[6.23,8,12],[6.42,11,16]]},
 {good:'Food Rations',firstRank:1,bands:[
  [0.48,1,1],[5.23,1,1],[8.19,1,1],[6.04,2,3],[5.8,3,4],[6.2,4,6],[5.88,6,9],[6.25,8,12],[6.45,11,16]]},
 {good:'Silver',firstRank:10,bands:[
  [5.9,6,9],[5.98,8,12],[6.33,10,15],[6.39,13,19],[6.37,17,25],[6.13,23,34],[6.33,29,43],[6.28,38,50],[6.21,38,50],[6.21,38,50]]},
 {good:'Niobium',firstRank:10,bands:[
  [6.19,5,7],[5.98,7,10],[6.16,9,13],[6.05,12,18],[6.32,15,22],[6.17,20,30],[6.18,26,39],[6.33,33,50],[6.31,33,50],[7.06,33,50]]},
 {good:'H-Fuel',firstRank:10,bands:[
  [6.54,4,6],[5.89,6,9],[6.68,7,10],[6.13,10,15],[6.15,13,19],[6.13,17,25],[6.16,22,33],[6.3,28,42],[6.19,37,50],[6.21,37,50]]},
 {good:'Pharmaceuticals',firstRank:10,bands:[
  [5.98,7,10],[6.29,9,13],[6.24,12,18],[6.14,16,24],[6.41,20,30],[6.18,27,40],[6.2,35,50],[6.27,35,50],[7.34,35,50],[9.54,35,50]]},
 {good:'Consumer Goods',firstRank:10,bands:[
  [6.17,13,19],[6.38,17,25],[6.24,23,34],[6.27,30,45],[6.29,39,50],[6.39,39,50],[8.32,39,50],[10.82,39,50],[10.82,39,50],[10.82,39,50]]},
];

function dropPhantomLoot(e,random=Math.random,limit=Infinity){
 const rank=phantomLootRank(e);
 if(rank===null)return [];
 const pods=dropRepairSupplies(e,random,rank,limit);
 let offset=-15;
 for(const {good,firstRank,bands} of salvageCommodities){
  if(pods.length>=limit)break;
  const band=bands[Math.max(1,rank)-firstRank];
  if(!band)continue;
  const count=salvageRoll(...band,random);
  if(!count)continue;
  pods.push(add('salvage',good+' canister',V.add(e.pos,[offset,-5,10]),{good,amount:count,r:3,scale:2,cargoAge:0}));
  offset+=10;
 }
 return pods;
}
