'use strict';
// One retail canister of either kind costs 200 credits.
const repairSupplyPrice={bots:200,bats:200};
const repairSupplyName={bots:'nanobot canisters',bats:'shield batteries'};
function repairStoresFit(hull){return ['bots','bats'].every(k=>(p[k]||0)<=hull.repairCapacity)}
function repairSupplyOffer(k){const count=Math.min(3,Math.max(0,ship().repairCapacity-(p[k]||0)));return {count,price:count*repairSupplyPrice[k]}}
function repairSupplyRow(k){const offer=repairSupplyOffer(k);return [offer.count+' '+repairSupplyName[k]+' ('+(p[k]||0)+' / '+ship().repairCapacity+' aboard)',offer.price]}
function sellRepairSupply(k){if(!p.port||!repairSupplyPrice[k]||!(p[k]>0))return false;p[k]--;p.credits+=repairSupplyPrice[k];save();sound('select');refreshStation();return true}
function repairSupplyCanister(k,count,position){if(!repairSupplyPrice[k]||!Number.isInteger(count)||count<1)return null;return add('salvage',repairSupplyName[k],position.slice(),{repairSupply:k,amount:count,r:3,scale:2})}
function recoverRepairSupply(e){if(e.dead||!repairSupplyPrice[e.repairSupply])return false;const k=e.repairSupply,n=Math.min(e.amount,Math.max(0,ship().repairCapacity-(p[k]||0)));if(!n){notify('Repair stores full · '+repairSupplyName[k]);return false}p[k]=(p[k]||0)+n;e.amount-=n;e.dead=e.amount===0;tractorEffect(e);flight.auto=null;sound('tractor');notify('Recovered '+n+' '+repairSupplyName[k]);save();return true}
function dropRepairSupplies(e,roll=Math.random()){if(e.structure||e.capital)return null;const k=roll<.12?'bots':roll<.42?'bats':null;return k?repairSupplyCanister(k,1+hash(e.name)%3,V.add(e.pos,[-12,4,0])):null}
