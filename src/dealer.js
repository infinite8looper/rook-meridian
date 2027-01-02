'use strict';
const counter={type:'ship',stock:'dealer',selected:{ship:null,goods:null,gun:null,launcher:null},qty:1,heading:.7,tilt:.22,zoom:1,spin:true,view:null};
let modelCanvas=null,modelRenderer=null;
const wares=type=>({ship:U.ships,goods:U.goods,gun:U.guns,launcher:U.secondaries})[type];
function mountedGuns(){return [...(p.mounts||[p.gun]),...(p.turretMounts||[])].filter(Number.isInteger)}
function refitTurret(index){
 const bank=(p.turretMounts||[]).slice(),slot=nextGunSocket(bank),g=U.guns[index];
 const used=gunCopies(bank,index);
 if(!g?.turret||g.tier>ship().weaponClass||slot>=(ship().turrets||0)||used>=(inventoryCounts()[index]||0))return false;
 moveGunCopy(index,used,gunCopies(bank,index,slot));
 bank[slot]=index;p.turretMounts=bank;p.weaponStandby={};return true;
}
// A preview must not migrate a legacy pilot until the player accepts.
function gunInventory(){
 if(p.gunStock)return p.gunStock;
 const counts={},mounted=mountedGuns();
 for(const i of p.gunOwned||[0])counts[i]=Math.max(1,gunCopies(mounted,i));
 return counts;
}
function inventoryCounts(){return p.gunStock??=gunInventory()}
function lockerGuns(hull,bank){
 // Give each socket an equal share of recharge when comparing weapons.
 // Earlier sockets get first draw, so an energy-hungry lance shouldn't
 // starve a whole bank of lighter guns on the replacement reactor.
 if(!hull.mounts)return [];
 const share=(reactorRechargePercent(hull)+4*p.up.reactor)/hull.mounts;
 const picks=[];
 for(const [key,count] of Object.entries(gunInventory())){
  const index=Number(key),g=U.guns[index];
  if(!g||g.turret||g.tier>hull.weaponClass)continue;
  const draw=pilotGunPowerPercent(g,hull);
  const output=g.damage*Math.min(g.rate,draw>0?share/draw:g.rate);
  const spare=Math.min(hull.mounts,count-gunCopies(bank,index));
  for(let i=0;i<spare;i++)picks.push({index,output});
 }
 const empty=hull.mounts-bank.filter(Number.isInteger).length;
 return picks.sort((a,b)=>b.output-a.output).slice(0,Math.max(0,empty)).map(g=>g.index);
}
function gunList(indices){
 return [...new Set(indices)].map(i=>{
  const count=gunCopies(indices,i);
  return (count>1?count+' × ':'')+esc(U.guns[i].name);
 }).join(' · ');
}
function lockerRefit(){
 const bank=(p.mounts||[p.gun]).slice(),add=lockerGuns(ship(),bank);
 if(!add.length)return '';
 for(const i of add)bank[nextGunSocket(bank)]=i;
 const trial=forwardGunTrial(bank,{});
 return '<div class="equiprow"><div><b>From your locker</b><p class="small">'+gunList(add)+
  '</p><span class="small">Arms all guns · '+num(trial.damage)+' hull damage in 20 s · '+num(trial.range)+' m'+
  (trial.limited?' · Power limited':'')+'</span></div>'+
  button('Fill empty mounts · 0 cr','fit:locker','act')+'</div>';
}
const ownership=type=>type==='ship'?[p.ship]:type==='goods'?Object.keys(p.cargo).filter(n=>p.cargo[n]>0).map(n=>U.goods.findIndex(g=>g.name===n)).filter(n=>n>=0):type==='gun'?Object.entries(gunInventory()).filter(([,count])=>count>0).map(([i])=>Number(i)):[...new Set(p.launcherOwned)];
function standardDealerStock(type){return Regions.dealer(sys(),campaignPortRecords().find(o=>o.name===p.port)||p.port)[({ship:'ships',gun:'guns',goods:'goods',launcher:'secondaries'})[type]]||[]}
function visitBuybackLots(){
 const visit=p.commodityBuyback;
 if(!p.port||visit?.port!==p.port||visit.system!==p.system)return null;
 return visit.lots&&typeof visit.lots==='object'&&!Array.isArray(visit.lots)?visit.lots:null;
}
function buybackLot(good){
 const lot=visitBuybackLots()?.[good.name];
 return Number.isSafeInteger(lot?.count)&&lot.count>0&&Number.isSafeInteger(lot.price)&&lot.price>0?lot:null;
}
// The desk releases unscheduled stock only after a ship has actually
// unloaded. Use the existing finite lot, capacity and departure rules.
function receiveAsterLots(){
 const receipt=p.asterReceipt;
 if(!receipt||p.system!==receipt.system||p.port!==receipt.port)return;
 delete p.asterReceipt;
 const regular=standardDealerStock('goods');
 for(const [name,load] of Object.entries(receipt.lots)){
  const index=U.goods.findIndex(g=>g.name===name);
  if(index<0||regular.includes(index)||!Number.isSafeInteger(load.count)||load.count<=0)continue;
  const good=U.goods[index],prior=buybackLot(good);
  if(!visitBuybackLots())p.commodityBuyback={system:p.system,port:p.port,lots:{}};
  p.commodityBuyback.lots[name]={count:(prior?.count||0)+load.count,
   price:prior?.price??quoteAt(good).sell,carrier:load.carrier};
 }
 if(mode==='station'&&lastPortTab==='market')refreshCounter();
 else if(mode==='station'&&lastPortTab==='concourse'){
  // Unloading changes the ledger immediately. Rebuilding the hidden
  // concourse here would close the viewing bay or ship inspector.
  if(dockVista&&ui.classList.contains('apron-view'))dockVista.pendingReceipt=true;
  else refreshStation();
 }
}
function asterLandingCard(){
 if(!visitBuybackLots())return '';
 const lines=[];
 for(const [i,g] of U.goods.entries()){
  const lot=buybackLot(g);
  if(lot?.carrier)lines.push(button(g.name+' · '+lot.count+' at '+num(lot.price)+' cr','manifestlot:'+i,'smallBtn'));
 }
 if(!lines.length)return '';
 return '<div class="dockbanner receiving-desk"><span class="eyebrow">Receiving desk</span><h2>Just off the freighter</h2>'+
  '<p>Inspect a lot at the market. We’ll hold it until you launch.</p><div>'+lines.join(' ')+'</div></div>';
}
function dealerStock(type){
 const regular=standardDealerStock(type);
 if(type!=='goods'||!p.commodityBuyback)return regular;
 return regular.concat(U.goods.flatMap((g,i)=>!regular.includes(i)&&buybackLot(g)?[i]:[]));
}
function counterQuote(good){
 const quote=quoteAt(good),lot=buybackLot(good);
 return lot?{buy:lot.price,sell:quote.sell}:quote;
}
function counterLotLimit(good,held){
 if(held)return p.cargo[good.name]||0;
 return Math.max(0,Math.min(holdSize()-load(),Math.floor(p.credits/counterQuote(good).buy),buybackLot(good)?.count??Infinity));
}
function tradeCommodity(index,quantity,selling){
 if(!Number.isSafeInteger(quantity)||quantity<=0||!p.port)return false;
 const good=U.goods[index],name=good.name,aboard=p.cargo[name]||0;
 const regular=standardDealerStock('goods').includes(index),lot=regular?null:buybackLot(good);
 const quote=counterQuote(good),price=selling?quote.sell:quote.buy;
 if(selling){
  if(quantity>aboard)return false;
  if(!regular){
   if(!visitBuybackLots())p.commodityBuyback={system:p.system,port:p.port,lots:{}};
   p.commodityBuyback.lots[name]={...lot,count:(lot?.count||0)+quantity,price};
  }
  const unitPaid=p.basis?.[name];
  handOverCargo(name,quantity);
  if(breakfastPilot()&&!p.anchorBreakfast&&p.system==='Cortez'&&p.port==='Curacao'&&name==='Luxury Consumer Goods'){
   p.anchorSupplied=true;
  }
  swimSale(name);
  p.credits+=quantity*price;
  freightSale(name,quantity,price);
  recordWatchedSale(name,quantity,price,unitPaid);
 }else{
  if((!regular&&quantity>(lot?.count||0))||quantity>holdSize()-load()||p.credits<quantity*price)return false;
  if(lot){
   lot.count-=quantity;
   if(!lot.count)delete p.commodityBuyback.lots[name];
   if(!Object.keys(p.commodityBuyback.lots).length)delete p.commodityBuyback;
  }
  if(!aboard&&p.cargoAge)delete p.cargoAge[name];
  receiveCommodity(name,quantity,price);
  p.credits-=quantity*price;
 }
 log((selling?'Sold ':'Bought ')+quantity+' × '+name+' · '+num(quantity*price)+' cr');
 return true;
}
function quoteAt(g,s=sys(),port=p.port||s.base){
 const posted=CommodityMarkets.price(s.name,typeof port==='string'?port:port.name,g.name);
 if(posted!=null)return {buy:posted,sell:posted};
 const delta=(p.rep[s.house]||0)*.0008,v=g.base*Regions.quote(s,port,g);return {buy:Math.max(1,Math.round(v*(1.06-delta))),sell:Math.max(1,Math.round(v*.89))}}
function surveyedBids(good){
 const rows=[];
 const visited=new Set(p.visited||[]),remote=new Map();
 for(const entry of Object.values(p.notebook||{})){
  if(!entry.marketReport||visited.has(entry.system))continue;
  if(!remote.has(entry.system))remote.set(entry.system,new Set());
  remote.get(entry.system).add(entry.name);
 }
 for(const name of [...visited,...remote.keys()]){
  const system=systemByName(name);if(!system)continue;
  const chart=nativeWreckCharts[name],retired=chart?.fieldRevision?p[chart.fieldRevision]:p.outerWreckSurveys?.[name];
  for(const port of system.ports||[]){
   if(remote.has(name)&&!remote.get(name).has(port.name)||name===p.system&&port.name===p.port||retired&&port.name===chart?.legacyPort)continue;
   const price=quoteAt(good,system,port.name).sell;
   rows.push({price,system:name,port:port.name});
  }
 }
 return rows;
}
function bestSurveyedBid(good){
 return surveyedBids(good).reduce((best,row)=>!best||row.price>best.price?row:best,null);
}
function infoFor(type,o){return controlText(Codex.describe(type==='goods'?'commodity':type,o))}
function measures(type,o){return Codex.metrics(type==='goods'?'commodity':type,o,p?ship():undefined)}
function displayMetrics(type,o){let rows=measures(type,o),compare=type==='ship'?ship():type==='gun'?gun():type==='launcher'?U.secondaries[p.secondary]:null,ref=compare&&compare!==o?measures(type,compare):[];
 return '<div class="metrics">'+rows.map((m,i)=>{let base=ref.find(q=>q.label===m.label),score=Number.isFinite(m.score)?m.score:null;return '<div class="met"><span>'+esc(m.label)+'</span><b>'+esc(m.value)+'</b>'+(score===null?'':'<div class="gauge"><i style="width:'+clamp(score*100,0,100)+'%"></i>'+(Number.isFinite(base?.score)?'<em title="Currently equipped" style="left:'+clamp(base.score*100,0,100)+'%"></em>':'')+'</div>')+'</div>'}).join('')+'</div>'}
// A full capacitor can hide a mismatch for the first volley. Use the same
// socket priority and charge checks as firePrimary, without touching the pilot.
function forwardGunTrial(bank,standby){
 const hull=ship(),recharge=pilotReactorRate();
 const guns=armedForwardGuns(bank,standby).map(g=>({g,draw:pilotGunPowerPercent(g,hull),ready:0}));
 let energy=100,damage=0,limited=false,time=0;
 for(let tick=0;tick<1200;tick++){
  time+=1/60;energy=Math.min(100,energy+(recharge+pilotAuxiliaryPower(energy))/60);
  for(const mount of guns){
   if(mount.ready>time)continue;
   if(mount.draw>energy){limited=true;continue}
   energy-=mount.draw;damage+=mount.g.damage;mount.ready=time+1/mount.g.rate;
  }
 }
 return {damage:Math.round(damage),limited,range:guns.length?Math.round(Math.min(...guns.map(m=>m.g.range))):0};
}
// The university and Wager trips can start in the original Waylark.
// Compare one free socket on the actual ship. The counter still handles
// the purchase and fitting separately, just as for a walk-in customer.
// The same card sits on both Night Ferry flight lines. The second and third
// guns there decide the ten-minute shell raid before the sphere is in reach.
function atFlightLine(){return atSphereDeck()||atPlasmaDeck()}
function outboundGunCheck(hangar=false){
 if(p.slot!=='classic'||!p.port)return null;
 const ferry=atFlightLine();
 if(!hangar&&!ferry&&(p.mission||(p.chapter===4?waitingForQuill()||canMeetVoss():p.chapter!==5||waitingForHollis()||atWager())))return null;
 const bank=p.mounts||[p.gun],open=nextGunSocket(bank),swap=open>=ship().mounts;
 if(swap&&!hangar&&!ferry)return null;
 const current=forwardGunTrial(bank,{}),chapter=p.mission?.source==='story'?p.mission.index:p.chapter;
 const expected=ferry||hangar?progressionFits[storyFitSteps[Math.min(chapter,storyFitSteps.length-1)]-1]:patrolBenchmark(p.chapter===4?'Cambridge':'Dublin');
 if(current.damage>=20*expected.armorDps)return null;
 // With every mount taken, the gun that adds least gives up its place.
 // Suggest that only for a clear gain, not at every slightly better counter.
 const without=i=>forwardGunTrial(bank.map((gun,j)=>j===i?null:gun),{}).damage;
 const slot=swap?bank.map((_,i)=>[without(i),i]).sort((a,b)=>b[0]-a[0]||b[1]-a[1])[0][1]:open;
 const floor=swap?current.damage*1.25:current.damage;
 const spares=lockerGuns(ship(),bank);
 let best=null;
 for(const index of new Set([...spares,...dealerStock('gun')])){
  const gun=U.guns[index],owned=spares.includes(index);
  if(!gun||gun.turret||gun.tier>ship().weaponClass||gun.missionLoot)continue;
  if(!owned&&(gun.price>p.credits||marketRestriction('gun',gun)))continue;
  const trialBank=bank.slice();trialBank[slot]=index;
  const trial=forwardGunTrial(trialBank,{});
  if(trial.limited||trial.range<current.range||trial.damage<=floor)continue;
  // A salvaged spare is free, but two starter Writs would use up the last
  // mounts and still fall short. Reuse it when it is enough for the orders.
  const enough=owned&&trial.damage>=20*expected.armorDps;
  if(!best||enough&&!best.enough||enough===best.enough&&(trial.damage>best.trial.damage||trial.damage===best.trial.damage&&owned))
   best={index,gun,trial,owned,slot,enough,old:swap?bank[slot]:null};
 }
 return best;
}
// The loaner leaves Hearth with one gun and two empty mounts. The hangar card
// names one that fits whenever the bank trails the current chapter's orders.
function outboundGunNote(hangar=false){
 // With every mount filled, a better hull comes first. See register-refit.js.
 const refit=hangar?storyRefitNote():'';if(refit)return refit;
 const offer=outboundGunCheck(hangar);
 if(!offer||hangar&&refitQuiet())return '';
 const {index,gun,owned,slot,old}=offer;
 const label=owned?'See '+gun.name+' in your locker':'Inspect '+gun.name+' · '+num(gun.price)+' cr';
 return '<div class="actions outbound-fit">'+button(label,(hangar?'hangargun:':'checkgun:')+index,'smallBtn')+
  '<span class="small">'+(old==null?'Empty mount '+(slot+1)+' · '+(owned?'Choose Add to bank':'Buy to locker, then Add to bank'):
   'Mount '+(slot+1)+' has '+U.guns[old].name+' · '+(owned?'Choose Replace':'Buy to locker, then Replace'))+'</span>'+
  (hangar?button('Not now','refitlater','smallBtn'):'')+'</div>';
}
function inspectOutboundGun(index,hangar=false){
 const offer=mode==='station'&&outboundGunCheck(hangar);
 if(!offer||index!==offer.index)return;
 counter.outbound={index,slot:offer.slot,old:offer.old,hangar:hangar&&lastPortTab!=='dispatch'};
 doAction('armtab:guns');
 doAction(offer.owned?'stock:hold':'stock:dealer');
 doAction('pickware:'+index);
}
function forwardGunComparison(index){
 const bank=p.mounts||[p.gun],slot=nextGunSocket(bank);
 const current=forwardGunTrial();
 const row=(name,q)=>'<tr><th scope="row">'+name+'</th><td>'+num(q.damage)+'</td><td>'+
  (q.range?num(q.range)+' m':'—')+'</td><td>'+(q.limited?'Limited':q.range?'Ready':'Idle')+'</td></tr>';
 let rows=row('Fitted',current);
 const trial=socket=>{const test=bank.slice();test[socket]=index;return forwardGunTrial(test,{})};
 if(bank[0]!==index&&Number.isInteger(bank[0]))rows+=row('Replace gun 1',trial(0));
 if(slot<ship().mounts)rows+=row('Fill slot '+(slot+1),trial(slot));
 return '<details class="gun-trial"><summary>20 s firing test · '+num(current.damage)+' hull damage fitted'+
  (current.limited?' · Power limited':'')+'</summary>'+
  '<table><thead><tr><th>Forward guns</th><th>Damage</th><th>Range</th><th>Power</th></tr></thead><tbody>'+rows+'</tbody></table>'+
  '<p>Full charge, shields at full strength, trigger held, all shots hit bare hull at 60 fps. Range is the shortest active gun’s reach. Refitting arms every gun. Turrets are excluded.</p>'+
  '<p>Reactor restores '+pilotReactorRate().toFixed(1)+'% per second.'+
  (pilotAuxiliaryPower(0)?' Auxiliary power raises this to '+(pilotReactorRate()+pilotAuxiliaryPower(0)).toFixed(1)+'% near empty.':'')+
  ' When power runs low, earlier mounts get first draw.</p></details>';
}
function refitBank(index,slot=0){let bank=(p.mounts||[p.gun]).slice(),stocks=inventoryCounts(),g=U.guns[index];if(!g||g.turret||g.tier>ship().weaponClass||!stocks[index]||slot<0||slot>bank.length||slot>=ship().mounts)return false;
 const used=gunCopies(bank,index),old=bank[slot];
 if(old===index){
  const wear=p.gunWear?.[index],copy=gunCopies(bank,index,slot);
  if(wear&&used<stocks[index])[wear[copy],wear[used]]=[wear[used]||0,wear[copy]||0];
  return true;
 }
 if(used>=stocks[index])return false;
 if(Number.isInteger(old))moveGunCopy(old,gunCopies(bank,old,slot),gunCopies(bank,old)-1);
 moveGunCopy(index,used,gunCopies(bank,index,slot));
 bank[slot]=index;p.mounts=bank;p.gun=bank.find(Number.isInteger)??0;p.weaponStandby={};return true;
}
// Record the receipt only after the dealer has accepted the transaction.
function payServiceDesk(price,item,bucket){
 p.credits-=price;
 const bill=landedFreight();
 if(bill&&price>0&&(bucket==='repairs'||bucket==='stores')){
  bill[bucket]+=price;
  recordServiceCharge(bill,item,price);
 }
 if(price>0&&p.slot==='classic'&&p.chapter===12&&p.system==='Omicron Minor'&&p.port==='Toledo'&&
    p.evacDeferred&&!p.mission&&!p.ridgePass?.signed){
  recordServiceCharge(openRidgePass(),item,price);
 }
 // Keep the clerk's copy for this visit. Sales, locker transfers and
 // trades at other ports never count as money paid to the carrier.
 if(!(price>0)||!p.lairDeferred||p.port!==ferryName)return;
 p.lairServicePaid=true;
 if(!p.wardOrder?.guarantee)return;
 recordServiceCharge(p.wardOrder,item,price);
}
function recordServiceCharge(order,item,price){
 if(!Array.isArray(order.charges))order.charges=[];
 const charges=order.charges;
 const line=charges.find(row=>row?.item===item&&Number.isSafeInteger(row.paid));
 if(line){line.paid+=price;line.lots=(line.lots||1)+1}
 else charges.push({item,paid:price});
}
function serviceCharges(order){
 return Array.isArray(order.charges)?order.charges.filter(c=>typeof c?.item==='string'&&Number.isSafeInteger(c.paid)&&c.paid>0):[];
}
function serviceReceipt(order,title){
 const charges=serviceCharges(order);
 return charges.length?'<section class="ward-bill"><span class="eyebrow">'+esc(title)+'</span>'+
  charges.map(c=>'<div><span>'+esc(c.item.replace(/^1 shield batteries$/,'1 shield battery').replace(/^1 nanobot canisters$/,'1 nanobot canister').replace(/^1 rounds · /,'1 round · '))+(c.lots>1?' · '+num(c.lots)+' lots':'')+'</span><b>'+num(c.paid)+' cr</b></div>').join('')+
  '<div><strong>Paid to the clerk</strong><b>'+num(charges.reduce((s,c)=>s+c.paid,0))+' cr</b></div></section>':'';
}
// Reserve 100 for fittings that need no repairs. Keep the usual rounding
// for partial integrity and never round a paid repair quote down.
function weaponIntegrity(wear,capacity=1){
 if(wear<=0)return 100;
 if(wear>=capacity)return 0;
 return Math.min(99,ceilCaseReading(100*(1-wear/capacity)));
}
function weakestFitting(){return wornFittings()[0]}
function wornFittings(){
 const parts=weaponMounts().map(m=>({name:U.guns[m.index].name,socket:m.key,
  integrity:weaponIntegrity(gunSocketWear(m),gunConditionScale(m.index))}));
 const launcher=p.launcherOwned.indexOf(p.secondary);
 if(launcher>=0)parts.push({name:U.secondaries[p.secondary].name,socket:'launcher',integrity:weaponIntegrity(launcherWear(launcher))});
 const engine=fittedPilotThruster();
 const generator=fittedShieldCase();
 if(generator?.wear)parts.push({name:shieldModel(generator.id).name,socket:'Shield generator',integrity:shieldCaseIntegrity(generator)});
 if(engine)parts.push({name:thrusterModel(engine.id).name,socket:'Thruster',integrity:Math.floor(100*(1-engine.wear))});
 return parts.filter(part=>part.integrity<100).sort((a,b)=>a.integrity-b.integrity);
}
function gunRepairCost(index,wear){
 return ceilCaseReading((U.guns[index].price||160)*.5*wear/gunConditionScale(index));
}
function spareGunPrice(index,used){
 return Math.max(0,Math.floor((U.guns[index].price||160)*.6)-gunRepairCost(index,gunWear(index,used)));
}
function gunRepairRows(){
 const rows=[],stock=inventoryCounts(),mounts=weaponMounts();
 for(const [id,wear] of Object.entries(p.gunWear||{})){
  const index=Number(id),fitted=mounts.filter(m=>m.index===index);
  if(!U.guns[index]||!Array.isArray(wear))continue;
  wear.forEach((damage,copy)=>{
   if(!(damage>0)||copy>=(stock[index]||0))return;
   const cost=gunRepairCost(index,damage),location=fitted[copy]?.label||'Locker '+(copy-fitted.length+1);
   const health=weaponIntegrity(damage,gunConditionScale(index));
   rows.push('<div class="equiprow"><span>'+esc(location+' · '+U.guns[index].name)+' · '+health+'% integrity</span>'+
    button('Repair · '+num(cost)+' cr','repairgun:'+index+':'+copy,'smallBtn','',p.credits<cost)+'</div>');
  });
 }
 return rows.length?'<h2>Weapon repairs</h2>'+rows.join(''):'';
}
// Quote and settle the same physical copies, including stowed equipment.
// Do not charge a subset when the pilot can't cover the whole work order.
function serviceRepairPlan(){
 const jobs=[];
 const addJob=(key,item,price,apply)=>{if(price>0)jobs.push({key,item,price,apply})};
 addJob('hull','Repair hull and cockpit projector',supplies().repair[1],()=>{
  p.hull=maxHull();p.projectorIntegrity=1;
 });
 if(p.shieldCases)for(const c of shieldCaseList()){
  if(!c.wear)continue;
  const title=shieldModel(c.id).name;
  addJob('shield/'+c.key,'Generator repair · '+title,shieldRepairCost(c),()=>{
   c.wear=0;
   if(c===fittedShieldCase()){resetShieldField();p.shield=maxShield()}
   log('Repaired generator · '+title);
  });
 }
 const counts=inventoryCounts();
 for(const [id,wear] of Object.entries(p.gunWear||{})){
  const index=Number(id);
  if(!U.guns[index]||!Array.isArray(wear))continue;
  wear.forEach((damage,copy)=>{
   if(damage>0&&copy<(counts[index]||0))addJob('gun/'+index+'/'+copy,'Repair · '+U.guns[index].name,
    gunRepairCost(index,damage),()=>{wear[copy]=0});
  });
 }
 for(const [copy,index] of (p.launcherOwned||[]).entries()){
  if(launcherWear(copy)&&U.secondaries[index])addJob('launcher/'+copy,'Repair · '+U.secondaries[index].name,
   launcherRepairCost(copy),()=>{p.launcherWear[copy]=0});
 }
 for(const c of p.thrusterLocker?.cases||[]){
  if(c.wear)addJob('thruster/'+c.key,'Repair · '+thrusterModel(c.id).name,thrusterRepairCost(c),()=>{c.wear=0});
 }
 const total=jobs.reduce((sum,job)=>sum+job.price,0);
 const token=hash(JSON.stringify([p.system,p.port,p.hullRegistry,jobs.map(j=>[j.key,j.item,j.price])]));
 return {jobs,total,token};
}
function settleRepairs(key,token){
 if(!p.port)return false;
 const plan=serviceRepairPlan(),all=key==='all';
 if(all&&(mode!=='station'||lastPortTab!=='outfit'||armTab!=='upgrades'||token!==String(plan.token)))return false;
 const jobs=all?plan.jobs:plan.jobs.filter(j=>j.key===key);
 const total=all?plan.total:jobs[0]?.price;
 if(!jobs.length||!Number.isSafeInteger(total)||total>p.credits)return false;
 for(const job of jobs){payServiceDesk(job.price,job.item,'repairs');job.apply()}
 save();sound('select');return true;
}
function repairGun(index,copy){
 return Number.isInteger(index)&&Number.isInteger(copy)&&settleRepairs('gun/'+index+'/'+copy);
}
function launcherRepairCost(copy){
 return Math.ceil(U.secondaries[p.launcherOwned[copy]].price*.5*launcherWear(copy));
}
function launcherResale(copy){
 const spec=U.secondaries[p.launcherOwned[copy]];
 return spec?Math.max(0,Math.floor(spec.price*.6)-launcherRepairCost(copy)):0;
}
function launcherRepairRows(){
 const rows=[];
 for(const [copy,index] of p.launcherOwned.entries()){
  const wear=launcherWear(copy);if(!wear)continue;
  const fitted=index===p.secondary&&copy===p.launcherOwned.indexOf(index);
  const label=(fitted?'Fitted':'Locker')+' · '+U.secondaries[index].name+' · '+weaponIntegrity(wear)+'% integrity';
  const cost=launcherRepairCost(copy);
  rows.push('<div class="equiprow"><span>'+esc(label)+'</span>'+
   button('Repair · '+num(cost)+' cr','repairlauncher:'+copy,'smallBtn','',p.credits<cost)+'</div>');
 }
 return rows.length?'<h2>Launcher repairs</h2>'+rows.join(''):'';
}
function repairLauncher(copy){
 return Number.isInteger(copy)&&settleRepairs('launcher/'+copy);
}
function counterBody(type){counter.type=type;const store=dealerStock(type),own=ownership(type),held=counter.stock==='hold',indices=held?own:store;
 let idx=counter.selected[type];if(!indices.includes(idx))idx=indices.includes(type==='ship'?p.ship:type==='gun'?p.gun:-1)?(type==='ship'?p.ship:p.gun):indices[0];counter.selected[type]=idx;let list=wares(type),o=list[idx],tname=({ship:'Ship dealer',goods:'Commodity exchange',gun:'Energy weapons',launcher:'Secondary launchers'})[type];
 const selector='<div class="countertabs">'+button('Dealer stock','stock:dealer','tab '+(!held?'active':''))+button(type==='goods'?'Cargo hold':'Your inventory','stock:hold','tab '+(held?'active':''))+'</div>';
 const prefix=type==='gun'||type==='launcher'?'<div class="tabs">'+[['guns','Guns'],['secondary','Launchers'],['ammo','Ammunition'],['hardware','Ship hardware'],['upgrades','Systems & supplies']].map(([id,n])=>button(n,'armtab:'+id,'smallBtn '+(armTab===id?'active':''))).join('')+'</div>':'';
 const no='<div class="glasscard"><h2>'+esc(tname)+'</h2><p>'+esc(held?'No items in this inventory.':'This port has no stock in this category.')+'</p></div>';
 const rows=indices.map(i=>{
  const item=list[i];
  let detail=type==='ship'?item.role:type==='gun'?'Class '+item.tier+' · '+item.kind:item.kind;
  if(type==='goods'){
   const quote=counterQuote(item),price=held?quote.sell:quote.buy,lot=buybackLot(item);
   const label=CommodityMarkets.rating(item,price,held);
   detail='<span class="commodity-rating '+label+(held?' selling':' buying')+'">'+label[0].toUpperCase()+label.slice(1)+' '+(held?'bid':'price')+'</span> · '+num(price)+' cr';
   if(held)detail+=' · '+p.cargo[item.name]+(p.cargo[item.name]===1?' unit':' units');
   else if(anchorOrder(item))detail+=' · Silver Anchor wants stock';
   else if(swimOrder(item.name))detail+=' · First water';
   else if(lot)detail+=(lot.carrier?' · Just landed':'')+' · '+lot.count+' left';
  }else detail=esc(detail);
  return '<button class="catalogItem '+(idx===i?'active':'')+'" data-action="pickware:'+i+'"><b>'+esc(item.name)+'</b><small>'+detail+'</small></button>';
 }).join('');
 let left='<aside class="catalog"><div class="eyebrow">'+esc(tname)+'</div>'+selector+'<div class="catalogList">'+rows+'</div></aside>';
 if(!o)return prefix+'<div class="retail">'+left+no+'</div>';
 const block=modelViewerControls();
 observeWare(type,idx,'Dealer inspection');
 let actions='',notes='',restriction=type==='goods'?'':marketRestriction(type,o);
 if(type==='goods'){let q=counterQuote(o),max=counterLotLimit(o,held);counter.qty=clamp(counter.qty,1,Math.max(1,max));
 let cost=held?q.sell:q.buy;let avg=p.basis?.[o.name];actions='<div class="tradequote"><span>'+ (held?'Dealer pays':'Unit price')+'</span><b>'+num(cost)+' cr</b></div><div class="trade-lot"><div class="lot"><label for="amount">Units</label>'+button('−','lot:-1','smallBtn')+'<input id="amount" type="range" min="1" max="'+Math.max(1,max)+'" value="'+counter.qty+'" '+(!max?'disabled':'')+'><b id="lotNumber">'+counter.qty+'</b>'+button('+','lot:1','smallBtn')+button('Max','lot:max','smallBtn')+'</div>'+button((held?'Sell ':'Buy ')+counter.qty+' · '+num(cost*counter.qty)+' cr','transact','act primary','',max<1)+'</div>';
 notes=(held?'':anchorOrderNote(o)+swimQuote(o))+perishableInfo(o.name,p.cargoAge?.[o.name]);
 const aboard=p.cargo[o.name]||0,paid=aboard>0&&Number.isFinite(avg),margin=held&&paid;
 const space='Hold '+load()+' / '+holdSize()+' · Aboard '+aboard;
 const basis=paid?'Average paid '+num(avg)+' cr':'';
 if(margin)notes+='<p class="small">'+space+'</p>';
 actions+='<p class="small trade-totals" aria-live="polite">'+(margin?
  basis+' · Sale margin <span data-sale-margin>'+tradeSpread((cost-avg)*counter.qty)+'</span>':
  space+(paid?' · '+basis:''))+'</p>';
 const delivery=buybackLot(o);
 if(!held&&delivery?.carrier)notes='<p class="small arrival-carrier">Offloaded by '+esc(delivery.carrier)+' · '+delivery.count+' left this visit</p>'+notes;
 const best=bestSurveyedBid(o);
 if(best)notes+='<p class="small">Best surveyed bid · '+esc(tradePortName(best))+' · '+num(best.price)+' cr</p>'+
  button('Compare buyers','tradebid:compare','act compare-bids');
 if(p.tradeLead?.good===o.name)notes+=tradeLeadCard(true);
 }else if(type==='ship'){const current=p.ship===idx;
 actions=button(current?'Current ship':'Review exchange','transact','act primary','',current||!!restriction);
 notes='<p class="small">List '+num(hullListPrice(idx))+' cr · Trade-in allowance '+num(hullAllowance())+' cr · Hull balance '+num(shipCost(idx))+' cr</p>';
 const kit=ShieldMarkets.kit(o);if(kit)notes+='<p class="small">Hull fitting · '+esc(kit.name)+'</p>'}
 else if(type==='gun'){let g=o,stock=gunInventory()[idx]||0,bank=p.mounts||[p.gun],used=mountedGuns().filter(i=>i===idx).length,locked=g.tier>ship().weaponClass,cost=g.price;let cannot=(!held&&(p.credits<cost||!!restriction)),spare=stock-used;
 // On a Dispatch visit, Enter should offer to fit the paid spare before
 // buying another. Once it is fitted, point back to the plotted trip.
 const request=counter.outbound?.index===idx?counter.outbound:null;
 const fitted=request&&bank[request.slot]===idx,add=request&&!fitted&&spare>0&&(request.old==null?nextGunSocket(bank)===request.slot:bank[request.slot]===request.old);
 const swap=request&&request.old!=null&&bank[request.slot]===request.old?U.guns[request.old]:null;
 const swapPrimary=bank[0]===idx&&spare>0&&gunWear(idx,0)!==gunWear(idx,used);
 actions='<div class="actions">'+(!held?button('Buy to locker · '+num(cost)+' cr','transact',add||fitted?'act':'act primary','',cannot):'')+(g.turret?button('Mount turret','fit:turret','act','',locked||spare<1||nextGunSocket(p.turretMounts||[])>=(ship().turrets||0)):button(swapPrimary?'Swap primary with spare':bank[0]===idx?'Primary equipped':'Mount as primary','fit:primary','act','',locked||spare<1||(bank[0]===idx&&!swapPrimary))+(swap?button('Replace '+swap.name,'fit:swap',add?'act primary':'act','',locked||spare<1):button('Add to bank','fit:add',add?'act primary':'act','',locked||spare<1||nextGunSocket(bank)>=ship().mounts)))+(held?button('Sell spare · '+num(spareGunPrice(idx,used))+' cr','sellware','smallBtn','',spare<=0):'')+(used&&(g.turret||bank.length>1)?button('Unmount one','unfit','smallBtn'):'')+'</div>';
 if(fitted)actions=(atFlightLine()?button('Return to flight orders','dock:concourse','act primary'):
  button(request.hangar?'Return to the hangar':'Return to Dispatch',request.hangar?'dock:concourse':'dock:dispatch','act primary'))+actions;
 notes='<p class="small">Owned '+stock+' · Mounted '+used+' · '+(g.turret?p.turretMounts||[]:bank).filter(Number.isInteger).length+' / '+(g.turret?(ship().turrets||0):ship().mounts)+(g.turret?' turret hardpoints':' gun hardpoints')+(spare>0&&gunWear(idx,used)>0?' · Next spare '+weaponIntegrity(gunWear(idx,used),gunConditionScale(idx))+'% integrity':'')+(locked?' · Requires a class '+g.tier+' hull.':'')+'</p>'
 }else{
  const copy=p.launcherOwned.indexOf(idx),owned=copy>=0,equipped=p.secondary===idx,spare=spareLauncherCopy(idx);
  const swap=equipped&&spare>=0&&launcherWear(spare)!==launcherWear(copy);
  const label=swap?'Fit spare launcher':equipped?'Equipped':owned?'Equip launcher':'Buy & equip · '+num(o.price)+' cr';
  const disabled=equipped&&!swap||!owned&&(p.credits<o.price||!!restriction);
  actions='<div class="actions">'+button(label,'transact','act primary','',disabled)+
   (held&&spare>=0?button('Sell launcher · '+num(launcherResale(spare))+' cr','sellware','smallBtn'):'')+'</div>';
  notes='<p class="small">Magazine '+(equipped?p.missiles:p.ammo?.[idx]||0)+' rounds · Reload '+num(o.ammoPrice)+' cr / round'+
   (owned?' · '+weaponIntegrity(launcherWear(copy))+'% integrity':'')+'</p>';
 }
 if(type==='gun'&&held)notes+=lockerRefit();
 if(type==='gun'&&!o.turret&&o.tier<=ship().weaponClass)notes+=forwardGunComparison(idx);
 if(o.missionLoot)notes+='<p class="small">Recovered equipment · Unavailable from dealers</p>';
 else if(type!=='goods')notes+='<p class="small">'+esc(marketRequirementText(type,o))+(restriction?' · '+esc(restriction):' · Cleared for purchase')+'</p>';
 return prefix+'<div class="retail">'+left+'<article class="product"><div class="prodhead"><div class="eyebrow">'+esc(type==='goods'?'Trade good':o.maker||o.kind||'Equipment')+'</div><h2>'+esc(o.name)+'</h2></div>'+block+'<p>'+esc(infoFor(type,o))+'</p>'+displayMetrics(type,o)+notes+actions+'</article></div>'
}
function setModelSpin(enabled){
 if(counter.spin===enabled)return;
 counter.spin=enabled;
 syncModelSpin(counter.view?.el);
}
function syncModelSpin(el){
 const toggle=el?.querySelector?.('[data-action="orbit:spin"]');
 if(toggle){toggle.textContent=counter.spin?'Ⅱ':'▷';toggle.setAttribute('aria-pressed',String(counter.spin))}
}
function modelViewerControls(label='MODEL VIEW'){return '<div class="modelbox" id="modelbox" tabindex="0" aria-label="Interactive 3D model. Drag to rotate. Scroll to zoom."><span class="vlabel">'+esc(label)+'</span><div class="viewCmd">'+button('↶','orbit:left','smallBtn','Rotate model left')+button('↷','orbit:right','smallBtn','Rotate model right')+button(counter.spin?'Ⅱ':'▷','orbit:spin','smallBtn','Toggle model rotation')+button('−','orbit:out','smallBtn','Zoom out')+button('+','orbit:in','smallBtn','Zoom in')+'</div></div>';}
// One finger turns the display model. Two fingers pinch it nearer or farther, and the
// finger that stays down after a pinch carries on turning without a jump.
function bindViewerPointers(el){
 const held=new Map();let spread=0;
 const gap=()=>{const [a,b]=[...held.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
 el.onpointerdown=e=>{
  if(e.target.closest?.('button')||held.size>=2)return;
  if(counter.view)delete counter.view.turn;
  held.set(e.pointerId,[e.clientX,e.clientY]);el.setPointerCapture?.(e.pointerId);setModelSpin(false);
  if(held.size===2)spread=gap();
  e.preventDefault();
 };
 el.onpointermove=e=>{
  const last=held.get(e.pointerId);if(!last)return;
  if(held.size===1){counter.heading+=(e.clientX-last[0])*.011;counter.tilt=clamp(counter.tilt+(e.clientY-last[1])*.009,-1.37,1.37)}
  held.set(e.pointerId,[e.clientX,e.clientY]);
  if(held.size===2){const now=gap();if(spread>6&&now>6)counter.zoom=clamp(counter.zoom*now/spread,.65,1.85);spread=now}
 };
 el.onpointerup=el.onpointercancel=e=>{held.delete(e.pointerId)};
}
function bindModelControls(el){
 syncModelSpin(el);
 bindViewerPointers(el);el.onwheel=e=>{e.preventDefault();counter.zoom=clamp(counter.zoom*(e.deltaY<0?1.1:.91),.65,1.85)};el.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))return;e.preventDefault();e.stopPropagation();setModelSpin(false);if(e.code==='ArrowUp'||e.code==='ArrowDown')counter.tilt=clamp(counter.tilt+(e.code==='ArrowUp'?.12:-.12),-1.37,1.37);else counter.heading+=e.code==='ArrowRight'?.18:-.18};
}
function attachModelCanvas(el){
 if(!modelCanvas){modelCanvas=document.createElement('canvas');modelCanvas.id='displaymodel';modelRenderer=new SpaceRenderer(modelCanvas,true);modelRenderer.showroom=true;
  watchDisplay(modelRenderer,next=>{modelRenderer=next;modelCanvas=next.canvas});
 }
 el.prepend(modelCanvas);
}
function mountViewer(entry=null){let el=$('#modelbox');if(!el){counter.view=null;return}attachModelCanvas(el);
 if(el.hasAttribute?.('data-ivory-print')){
  counter.view={el,ivory:{index:0}};viewerFrame(0);return;
 }
 const service=!entry&&!!el.closest?.('[data-service-inspection]');
 if(service){
  inspectionBackdrop(el);
  entry={type:'ship',id:p.ship,name:ship().name};
  // Open broadside even when the pilot was last inspecting a tiny item.
  // A purchase remounts the panel. Keep the angle and zoom in that case.
  if(!counter.view?.service)Object.assign(counter,{heading:1.12,tilt:.125,zoom:1});
 }
 if(!entry&&el.closest?.('[data-ammo-inspection]')){entry={type:'cartridge',id:ammoDesk.id};bindRoundQuantity()}
 if(!entry&&el.closest?.('[data-hardware-inspection]'))entry={type:hardwareInventory==='ammo'?'cartridge':'hardware',hardwareType:hardwareSection,id:hardwareSection+'/'+inspectedHardware};
 if(entry)counter.view={...notebookModel(entry,modelRenderer),el};else{
  const type=counter.type,i=counter.selected[type],o=wares(type)[i];if(!o)return;
  const mesh=type==='ship'?shipMesh(o.model,o.livery):type==='goods'?Items.commodity(o):Items.weapon(o);
  const finish=type==='ship'&&i===p.ship&&mesh.wearFaces?pilotHullFinish():null;
  counter.view={mesh,key:'catalog-'+type+'-'+i,el,mode:finish?{mode:0,hullFinish:finish}:0};
 }
 if(counter.view.fitOrbit||counter.view.inspectionParts||['ship','vessel','gun','launcher','hardware','cartridge'].includes(entry?entry.type:counter.type)){
  const view=counter.view,position=view.position||[0,0,0],size=view.size||1,points=view.mesh.p;
  // Bound each horizontal slice through a full turn on the display stand.
  const slices=new Map();
  function include(x,y,z){
   const key=Math.floor(y*8);
   let slice=slices.get(key);
   if(!slice){slice={low:y,high:y,radius2:0};slices.set(key,slice)}
   slice.low=Math.min(slice.low,y);slice.high=Math.max(slice.high,y);slice.radius2=Math.max(slice.radius2,x*x+z*z);
  }
  for(let i=0;i<points.length;i+=3)include(position[0]+size*points[i],position[1]+size*points[i+1],position[2]+size*points[i+2]);
  view.service=service;
  // The long lens keeps the freight collar in proportion to the aft tanks.
  if(service)view.fov=.36;
  const worn=service&&weakestFitting();
  let socket;
  view.inspectionParts?.((key,build,pos,k,axes)=>{
   // Use the first physical seat, not a moving barrel or loaded round.
   if(worn&&socket===worn.socket&&!view.pin){
    const tag=document.createElement('div');
    tag.className='service-pin';tag.textContent=worn.name.split(' · ')[0]+' · '+worn.integrity+'%';
    el.appendChild(tag);view.pin={tag,pos,socket};
   }
   const vertices=(typeof build==='function'?build():build).p;
   for(let i=0;i<vertices.length;i+=3)include(...mountToWorld([vertices[i],vertices[i+1],vertices[i+2]],pos,axes,k));
  },(label,mount)=>{socket=mount?.key??label});
  view.orbitEnvelope=Array.from(slices.values(),s=>({low:s.low,high:s.high,radius:Math.sqrt(s.radius2)}));
  const heights=view.orbitEnvelope;
  view.orbitCenterY=(Math.min(...heights.map(s=>s.low))+Math.max(...heights.map(s=>s.high)))/2;
 }
 el.classList?.toggle?.('paper-desk',!!counter.view.desk);
 if(modelRenderer.cache.size>6)modelRenderer.clearMeshes();
 bindModelControls(el);
 let amount=$('#amount');if(amount)amount.oninput=()=>{counter.qty=Number(amount.value);$('#lotNumber').textContent=counter.qty;const o=U.goods[counter.selected.goods],q=counterQuote(o),held=counter.stock==='hold';ui.querySelector('[data-action="transact"]').textContent=(held?'Sell ':'Buy ')+counter.qty+' · '+num((held?q.sell:q.buy)*counter.qty)+' cr';
  const margin=ui.querySelector('[data-sale-margin]');
  if(held&&margin)margin.textContent=tradeSpread((q.sell-p.basis[o.name])*counter.qty);
 };
 viewerFrame(.016)
}
// Fit a full turn at this tilt. The cylindrical bound keeps the camera still
// while the pilot rotates a long hull or an asymmetric weapon.
function inspectionRange(view,cosTilt){
 const sinTilt=Math.sin(counter.tilt),slope=Math.tan((view.fov??.84)/2)*.90;
 const aspect=Math.max(.1,view.el.clientWidth/Math.max(1,view.el.clientHeight));
 const side=Math.hypot(cosTilt,1/(aspect*slope));
 const top=Math.abs(cosTilt-sinTilt/slope),bottom=Math.abs(cosTilt+sinTilt/slope);
 let fit=0,nearest=0;
 for(const {low,high,radius} of view.orbitEnvelope){
  for(const y of [low-view.orbitCenterY,high-view.orbitCenterY]){
   const depth=y*sinTilt,rise=y*cosTilt/slope;
   fit=Math.max(fit,radius*side+depth,radius*top+depth+rise,radius*bottom+depth-rise);
   nearest=Math.max(nearest,radius*cosTilt+depth);
  }
 }
 return Math.max(nearest+.35,fit/counter.zoom);
}
// Keep the globe's day side visible while the reader turns it under the lamp.
function notebookGlobeLight({eye,basis:[right,up,forward]}){
 const ray=V.add(V.mul(forward,-1),V.add(V.mul(right,-.73),V.mul(up,.53)));
 return {directional:true,pos:V.add(eye,ray)};
}
function viewerFrame(dt){if(wageView)return drawWageInspection(dt);if(pumpMonitor?.feed)return;const cv=counter.view;if(!cv||!cv.el.isConnected||mode!=='station'&&page!=='notebook')return;
 if(cv.ivory){drawIvoryPrint(cv,modelRenderer);return}
 if(counter.spin)counter.heading+=dt*.22;
 if(cv.turn){
  const turn=cv.turn,t=smoothStep(Math.min(1,(turn.time+=dt)/.58));
  counter.heading=turn.from+turn.delta*t;
  counter.tilt=turn.tilt*(1-t)+(turn.endTilt??.08)*t+(turn.lift??.12)*Math.sin(t*Math.PI);
  if(t===1)delete cv.turn;
 }
 if(cv.apron){renderApronInspection(cv);return}
 const ct=Math.cos(counter.tilt),rad=cv.orbitEnvelope?inspectionRange(cv,ct):6.05/counter.zoom,centerY=cv.orbitCenterY||0,eye=[Math.sin(counter.heading)*ct*rad,centerY+Math.sin(counter.tilt)*rad,Math.cos(counter.heading)*ct*rad];const cam=lookAt(eye,[0,centerY,0],cv.fov??.84);
 cam.closeupDetail=true;
 cam.serviceInspection=cv.service;
 const r=modelRenderer,light=cv.globe||cv.service?notebookGlobeLight(cam):null;
 r.begin(cam,cv.desk||cv.service?null:'art/sky-'+regionArt()+'.webp','#152634',prefs.quality,null,light,cv.globe ? .59 : 1);
 if(cv.pin){
  const {pos,tag}=cv.pin,{x,y,z}=r.project(pos);
  tag.hidden=z<=0||x<0||x>1||y<0||y>1;
  // Keep the legend anchored below the turntable. Only the end of the
  // leader tracks the fitting as the model crosses the centre line.
  const dx=x*cv.el.clientWidth-22,dy=(y-1)*cv.el.clientHeight+36;
  tag.style.setProperty('--reach',Math.hypot(dx,dy)+'px');
  tag.style.setProperty('--angle',Math.atan2(dy,dx)+'rad');
  tag.style.setProperty('--dx',dx+'px');
  tag.style.setProperty('--dy',dy+'px');
 }
 if(!cv.fieldOnly)r.mesh(cv.key,cv.mesh,cv.position||[0,0,0],cv.size||1,null,cv.mode||0,cv.mode===13&&cv.raking?'#ffd29a':'#ffffff',cv.texture);if(cv.mesh?.exhaust?.some(socket=>socket.cuff))drawDriveCollars(r,cv.mesh,cv.position||[0,0,0],cv.size||1,V.basis(),0);cv.extra?.();
 // Thin overprints on a curved shell need the Canvas depth buffer too.
 r.finish(!!cv.depthTest);
}
function refreshCounter(){let y=$('.catalogList')?.scrollTop||0,h=$('.panelmain')?.scrollTop||0;stationPage(lastPortTab);if($('.catalogList'))$('.catalogList').scrollTop=y;if($('.panelmain'))$('.panelmain').scrollTop=h}
function checkout(a,k){const type=counter.type,idx=counter.selected[type],o=wares(type)[idx],held=counter.stock==='hold',stocks=type==='gun'&&(a==='sellware'||a==='transact')?inventoryCounts():null;switch(a){
 case 'stock':counter.stock=k;counter.qty=1;refreshCounter();return true;case 'pickware':counter.selected[type]=+k;counter.qty=1;refreshCounter();setFocusAction('pickware:'+k);return true;
 case 'lot':{if(type!=='goods'||!o)return true;const mx=Math.max(1,counterLotLimit(o,held));counter.qty=k==='max'?mx:clamp(counter.qty+Number(k),1,mx);refreshCounter();setFocusAction('lot:'+k);return true}
 case 'orbit':if(k==='spin'){setModelSpin(!counter.spin)}else if(k==='left'||k==='right'){setModelSpin(false);counter.heading+=k==='left'?-.32:.32}else counter.zoom=clamp(counter.zoom*(k==='in'?1.17:.855),.65,1.85);return true;
 case 'fit':
  if(k==='locker'){
   if(type!=='gun'||!held||!p.port)return true;
   for(const i of lockerGuns(ship(),p.mounts||[p.gun]))refitBank(i,nextGunSocket(p.mounts||[p.gun]));
  }else if(o){
   if(k==='turret')refitTurret(idx);else if(k==='swap'){
    const request=counter.outbound;
    if(request?.index===idx&&request.old!=null&&p.mounts?.[request.slot]===request.old)refitBank(idx,request.slot);
   }else refitBank(idx,k==='primary'?0:nextGunSocket(p.mounts||[p.gun]));
  }
  break;
 case 'unfit':{p.weaponStandby={};if(o?.turret){let n=(p.turretMounts||[]).lastIndexOf(idx);if(n>=0)p.turretMounts.splice(n,1);break}let bank=(p.mounts||[p.gun]).slice(),n=bank.lastIndexOf(idx);if(n<0||bank.length<=1)return true;bank.splice(n,1);p.mounts=bank;p.gun=bank.find(Number.isInteger)??0;break}
 case 'sellware':if(type==='gun'){const used=mountedGuns().filter(i=>i===idx).length;if((stocks[idx]||0)<=used)return true;p.credits+=spareGunPrice(idx,used);removeGunCopy(idx,used)}else if(type==='launcher'){const copy=spareLauncherCopy(idx);if(copy<0)return true;p.credits+=launcherResale(copy);removeLauncherCopy(copy)}break;
 case 'transact':if(!o)return true;if(!held&&!dealerStock(type).includes(idx))return true;if(type==='goods'){if(!tradeCommodity(idx,counter.qty,held))return true}
 else if(type==='ship'){beginHullExchange(idx);return true}
 else if(type==='gun'){if(held||o.missionLoot)return true;if(marketRestriction(type,o)){notify(marketRestriction(type,o));return true}const cost=o.price;if(p.credits<cost)return true;const worth=pilotWorth();payServiceDesk(cost,o.name);stocks[idx]=(stocks[idx]||0)+1;if(!p.gunOwned.includes(idx))p.gunOwned.push(idx);refitKeepsTarget(worth);log('Bought · '+o.name)}
 else{if(!p.launcherOwned.includes(idx)){if(marketRestriction(type,o)){notify(marketRestriction(type,o));return true}if(p.credits<o.price)return true;payServiceDesk(o.price,o.name);p.launcherOwned.push(idx)}equipLauncherCopy(idx)}break;
 default:return false}
 save();sound('select');refreshCounter();return true
}
