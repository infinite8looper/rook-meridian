'use strict';
// One retail canister of either kind costs 200 credits.
const repairSupplyPrice={bots:200,bats:200};
const repairSupplyName={bots:'nanobot canisters',bats:'shield batteries'};
// Repairs and original gun rounds address the same physical hull points.
function pilotHullUnits(points){
 const donor=shipyardFrame(ship());
 return points*(donor?.retailHull?donor.hull/donor.retailHull:.15);
}
function repairDischarge(hull){
 const stat=hull?'hull':'shield',stock=hull?'bots':'bats',maximum=hull?maxHull():maxShield();
 const charge=hull?0:(p.shieldCharge||0),current=Math.min(maximum,p[stat]+charge);
 // A refit retains its donor hull's conversion. Extra armour takes extra kits.
 const perCanister=hull?pilotHullUnits(600):45;
 const needed=p[stat]>=maximum-1e-6?0:Math.max(1,Math.ceil((maximum-current-1e-6)/perCanister));
 const reserved=hull&&reserveStarter()?1:0;
 const count=Math.min(Math.max(0,(p[stock]||0)-reserved),needed),restored=current+count*perCanister;
 return {count,needed,stat,stock,restored:restored>=maximum-1e-6?maximum:restored};
}
function deployRepairSupply(hull){
 if(!hull&&hardwareSpec('shield')===emptyShield){notify('No shield generator fitted');return}
 if(!hull&&shieldCaseOffline()){notify('Generator offline · repair it at a port or fit a spare');return}
 const {count,needed,stat,stock,restored}=repairDischarge(hull);
 if(!count){notify(needed&&hull&&reserveStarter()?'Last nanobot reserved for the stranded pilot':needed?'No reserves remaining':'Already at full capacity');return}
 p[stock]-=count;p[stat]=restored;
 if(flight)(flight.repairSwitchUntil??=[])[hull?1:0]=simTime+.35;
 if(!hull){p.shieldRecovery=0;delete p.shieldCharge}
 const label=hull?(count===1?'nanobot canister':'nanobot canisters'):(count===1?'shield battery':'shield batteries');
 sound('shield');notify(count+' '+label+' deployed');save();
}
function repairStoresFit(hull){return ['bots','bats'].every(k=>(p[k]||0)<=hull.repairCapacity)}
function repairSupplyOffer(k){const count=Math.min(3,Math.max(0,ship().repairCapacity-(p[k]||0)));return {count,price:count*repairSupplyPrice[k]}}
function repairSupplyRow(k){const offer=repairSupplyOffer(k);return [offer.count+' '+repairSupplyName[k]+' ('+(p[k]||0)+' / '+ship().repairCapacity+' aboard)',offer.price]}
function sellRepairSupply(k){
 if(!p.port||!repairSupplyPrice[k]||!(p[k]>0))return false;
 if(k==='bots'&&p.bots===1&&reserveStarter()){notify('Last nanobot reserved for the stranded pilot');return false}
 p[k]--;p.credits+=repairSupplyPrice[k];save();sound('select');refreshStation();return true;
}
function repairSupplyCanister(k,count,position){if(!repairSupplyPrice[k]||!Number.isInteger(count)||count<1)return null;return add('salvage',repairSupplyName[k],position.slice(),{repairSupply:k,amount:count,r:3,scale:2})}
function recoverRepairSupply(e,instant=true){if(e.dead||!repairSupplyPrice[e.repairSupply])return false;const k=e.repairSupply,n=Math.min(e.amount,Math.max(0,ship().repairCapacity-(p[k]||0)));if(!n){notify('Repair stores full · '+repairSupplyName[k]);return false}p[k]=(p[k]||0)+n;e.amount-=n;e.dead=e.amount===0;if(instant){tractorEffect(e);flight.auto=null}sound('tractor');notify('Recovered '+n+' '+repairSupplyName[k]);save();return true}
function buySingleRepairSupply(k){
 if(!p.port||!['bots','bats'].includes(k)||repairSupplyOffer(k).count<1||p.credits<repairSupplyPrice[k])return false;
 p[k]=(p[k]||0)+1;recordReservePurchase(k,1);payServiceDesk(repairSupplyPrice[k],k==='bots'?'Nanobot canister':'Shield battery','stores');save();sound('select');refreshStation();return true;
}

// Replace only the shortfall on arrival. Buying a pack or a single unit
// counts toward the order. Selling stock afterwards never reopens it.
function recordReservePurchase(key,count){
 const reserves=landedFreight()?.reserves;
 if(reserves&&Number.isSafeInteger(reserves[key]))reserves[key]=Math.max(0,reserves[key]-count);
}
function arrivalReserveOrder(){
 const bill=landedFreight();
 if(!bill?.reserves)return;
 const items=[];
 for(const key of ['bats','bots']){
  const owed=bill.reserves[key];
  if(!Number.isSafeInteger(owed)||owed<=0)continue;
  const count=Math.min(owed,ship().repairCapacity-p[key]);
  if(count>0)items.push({key,count,price:count*repairSupplyPrice[key],label:count===1?(key==='bots'?'1 nanobot canister':'1 shield battery'):count+' '+repairSupplyName[key]});
 }
 if(!items.length)return;
 const total=items.reduce((sum,item)=>sum+item.price,0);
 return {items,total,token:String(hash(JSON.stringify([p.system,p.port,p.hullRegistry,items])))};
}
function replaceArrivalReserves(token){
 if(mode!=='station'||lastPortTab!=='outfit'||armTab!=='upgrades')return;
 const order=arrivalReserveOrder();
 if(!order||token!==order.token||order.total>p.credits)return;
 for(const {key,count,label,price} of order.items){
  p[key]+=count;recordReservePurchase(key,count);payServiceDesk(price,label,'stores');
 }
 sound('select');save();refreshStation();
}
