'use strict';
// One retail canister of either kind costs 200 credits.
const repairSupplyPrice={bots:200,bats:200};
const repairSupplyName={bots:'nanobot canisters',bats:'shield batteries'};
// Repairs and original gun rounds address the same physical hull points.
function pilotHullUnits(points){
 const donor=U.ships[ship().model];
 return points*(donor?.retailHull?donor.hull/donor.retailHull:.15);
}
function repairDischarge(hull){
 const stat=hull?'hull':'shield',stock=hull?'bots':'bats',maximum=hull?maxHull():maxShield();
 const charge=hull?0:(p.shieldCharge||0),current=Math.min(maximum,p[stat]+charge);
 // A refit retains its donor hull's conversion. Extra armour takes extra kits.
 const perCanister=hull?pilotHullUnits(600):45;
 const needed=p[stat]>=maximum-1e-6?0:Math.max(1,Math.ceil((maximum-current-1e-6)/perCanister));
 const count=Math.min(p[stock]||0,needed),restored=current+count*perCanister;
 return {count,needed,stat,stock,restored:restored>=maximum-1e-6?maximum:restored};
}
function deployRepairSupply(hull){
 const {count,needed,stat,stock,restored}=repairDischarge(hull);
 if(!count){notify(needed?'No reserves remaining':'Already at full capacity');return}
 p[stock]-=count;p[stat]=restored;
 if(!hull){p.shieldRecovery=0;delete p.shieldCharge}
 const label=hull?(count===1?'nanobot canister':'nanobot canisters'):(count===1?'shield battery':'shield batteries');
 sound('shield');notify(count+' '+label+' deployed');save();
}
function repairStoresFit(hull){return ['bots','bats'].every(k=>(p[k]||0)<=hull.repairCapacity)}
function repairSupplyOffer(k){const count=Math.min(3,Math.max(0,ship().repairCapacity-(p[k]||0)));return {count,price:count*repairSupplyPrice[k]}}
function repairSupplyRow(k){const offer=repairSupplyOffer(k);return [offer.count+' '+repairSupplyName[k]+' ('+(p[k]||0)+' / '+ship().repairCapacity+' aboard)',offer.price]}
function sellRepairSupply(k){if(!p.port||!repairSupplyPrice[k]||!(p[k]>0))return false;p[k]--;p.credits+=repairSupplyPrice[k];save();sound('select');refreshStation();return true}
function repairSupplyCanister(k,count,position){if(!repairSupplyPrice[k]||!Number.isInteger(count)||count<1)return null;return add('salvage',repairSupplyName[k],position.slice(),{repairSupply:k,amount:count,r:3,scale:2})}
function recoverRepairSupply(e,instant=true){if(e.dead||!repairSupplyPrice[e.repairSupply])return false;const k=e.repairSupply,n=Math.min(e.amount,Math.max(0,ship().repairCapacity-(p[k]||0)));if(!n){notify('Repair stores full · '+repairSupplyName[k]);return false}p[k]=(p[k]||0)+n;e.amount-=n;e.dead=e.amount===0;if(instant){tractorEffect(e);flight.auto=null}sound('tractor');notify('Recovered '+n+' '+repairSupplyName[k]);save();return true}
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
function dropRepairSupplies(e,random=Math.random){
 const rank=npcSalvageRank(e);
 if(e.structure||e.faction==='Nomads'||(!e.faction&&(e.model===38||e.model===39))||!Number.isInteger(rank)||rank<0||rank>100)return [];
 const [botChance,batChance,botMin,botMax,batMin,batMax]=repairDropBands[clamp(rank,1,19)-1];
 const pods=[];
 for(const [stock,chance,min,max,offset] of [['bots',botChance,botMin,botMax,-12],['bats',batChance,batMin,batMax,12]]){
  if(random()>=chance/100)continue;
  const count=min+Math.floor(random()*(max-min+1));
  pods.push(repairSupplyCanister(stock,count,V.add(e.pos,[offset,4,-10])));
 }
 return pods;
}
