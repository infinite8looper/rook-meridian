'use strict';

// One quotation in Rook's log. It has no claim on cargo or on the helm.
// Prices come from the same counters as the deal. Pinning a buyer never
// changes course. Orders can open the chart or plot a local delivery.
function tradeBidKey(bid){return encodeURIComponent(JSON.stringify([bid.system,bid.port]))}
function tradeSpread(n){return (Math.round(n)>0?'+':'')+num(n)+' cr'}
function tradePortName(bid){
 const port=DisplayNames.text(bid.port),system=DisplayNames.text(bid.system);
 return port===system?port:port+' · '+system;
}
let tradeCargoIndex=null;
function tradeBidGood(){
 if(page==='tradeBids'&&stack.at(-1)==='cargo'){
  const good=U.goods[tradeCargoIndex];
  return good&&p.cargo[good.name]>0?good:null;
 }
 const i=counter.selected.goods;
 if(!p?.port||lastPortTab!=='market'||counter.type!=='goods')return;
 return (counter.stock==='hold'?ownership('goods'):dealerStock('goods')).includes(i)?U.goods[i]:null;
}
// Clear-route estimate. Each lane releases at normal speed and the drive
// charges again. Leave the final coupling run at manoeuvring speed.
function bidFlightTime(length,charged=false){
 const normal=ship().speed*1.55,cruise=Math.min(570,565*(1+p.up.drive*.06));
 const slow=Math.min(length,680+(charged?0:normal*engineCruiseChargeTime));
 return slow/normal+(length-slow)/cruise;
}
function tradeOrigin(){
 const port=p.port&&laneRoutePort(p.port);
 return p.port?(port?navigationPoint(port):null):flight.pos;
}
function tradeLocalLeg(start,name){
 const to=laneRoutePort(name);
 if(!start||!isChartPort(to)||!chartContactVisible(to))return null;
 if(!dockingAllowed(to))return {blocked:true};
 // Use the same entry and exit choices as Best path, including a two-way
 // relay. The planner's cost is weighted for speed, not a distance in km.
 const end=navigationPoint(to);
 const plan=npcLanePlan({pos:start},{pos:end},true);
 let last=start,release=start,length=0,seconds=0,charged=!p.port&&flight.cruise;
 for(let i=0;i<plan.entries.length;i++){
  const entry=getE(plan.entries[i]),exit=getE(plan.exits[i]);
  length+=dist(last,entry.pos)+dist(entry.pos,exit.pos);last=exit.pos;
  const axis=V.unit(V.sub(exit.pos,entry.pos)),twin=twinLaneRelay(entry);
  const ride={e:entry,axis,from:twin?texasLaneBore(entry,axis):entry.pos,to:twin?texasLaneBore(exit,axis):exit.pos};
  prepareLaneMotion(ride);
  seconds+=bidFlightTime(dist(release,ride.from),charged)+ride.duration;
  release=ride.end;charged=false;
 }
 seconds+=bidFlightTime(dist(release,end),charged);
 return {length:length+dist(last,end),lanes:plan.entries.length,seconds:Math.ceil(seconds)};
}
function perishableBid(name,qty,leg){
 if(!PERISHABLE_SECONDS[name]||!qty||!Number.isFinite(leg?.seconds))return null;
 // Use the actual hold clock on a copy so browsing never ages freight.
 const stock={[name]:qty},ages={[name]:p.cargo[name]?p.cargoAge?.[name]:0};
 decayCargo(stock,ages,leg.seconds);
 const remaining=stock[name],lost=qty-remaining;
 return {remaining,lost,label:'~'+leg.seconds+'s · '+remaining+' of '+qty+' expected to arrive'};
}
// Replay the most recent trip in this direction with today's lot. An award
// or salvage recovery last time is never a promise about the next run.
function previousDelivery(bid,good,qty,basis,price){
 const current=p.freightBill,origin=p.port||current?.origin;
 if(!origin||!Array.isArray(p.freightHistory)||(!p.port&&current.originSystem!==p.system))return '';
 const last=p.freightHistory.find(b=>b?.origin===origin&&b.originSystem===p.system&&
  b.destination===bid.port&&b.system===bid.system&&Number.isFinite(b.seconds)&&b.seconds>0&&
  Number.isSafeInteger(b.repairs)&&Number.isSafeInteger(b.stores));
 if(!last)return '';
 const seconds=Math.round(last.seconds),cost=last.repairs+last.stores;
 const duration=Math.floor(seconds/60)+'m '+seconds%60+'s';
 const history='Last run · '+duration+' · '+num(cost)+' cr in repairs and supplies';
 if(!p.port||!qty||!Number.isFinite(basis))return '<small>'+history+'</small>';
 const arrival=perishableBid(good.name,qty,last);
 const margin=(arrival?.remaining??qty)*price-qty*basis-cost;
 const losses=arrival?.lost?' · '+arrival.lost+' spoiled':'';
 let threshold='';
 if(margin<0&&price>basis&&!arrival){
  const count=Math.ceil(cost/(price-basis));
  threshold=count>holdSize()?' · even a full hold falls short':' · break even at '+num(count)+(count===1?' unit':' units');
 }
 return '<small>'+history+'</small><small'+(margin<0?' class="cargo-risk"':'')+'>At that time and cost · '+
  tradeSpread(margin)+losses+threshold+'</small>';
}
function tradeMarkets(good,near){
 const routes=new Map(),from=tradeOrigin();
 const rows=surveyedBids(good).map(bid=>{
  if(!routes.has(bid.system))routes.set(bid.system,chartedPath(p.system,bid.system));
  const path=routes.get(bid.system);
  const local=bid.system===p.system?tradeLocalLeg(from,bid.port):null;
  return {...bid,local,jumps:path.length?path.length-1:Infinity};
 });
 const distance=row=>row.local?.length??Infinity;
 return rows.sort((a,b)=>(near?a.jumps-b.jumps||distance(a)-distance(b):0)||b.price-a.price||a.jumps-b.jumps||
   tradePortName(a).localeCompare(tradePortName(b)));
}
function bidLotControls(good,held,qty,near){
 const limit=counterLotLimit(good,held);
 if(!limit)return '<small>'+(held?'No units aboard':'Quote only · check hold space, stock and credits')+'</small>';
 const action='tradebid:lot/'+(near?'near':'price')+'/';
 return '<div class="bid-lot">'+button('−',action+'less','smallBtn','One fewer unit',qty<=1)+
  '<span aria-live="polite">'+num(qty)+' / '+num(limit)+' units</span>'+
  button('+',action+'more','smallBtn','One more unit',qty>=limit)+
  button('Max',action+'max','smallBtn','Maximum available quantity',qty>=limit)+'</div>';
}
function tradeBidsPage(near=false){
 const good=tradeBidGood();
 if(!good){back();return}
 const manifest=stack.at(-1)==='cargo',held=manifest||counter.stock==='hold';
 const basis=p.basis?.[good.name],paid=held&&Number.isFinite(basis),gross=held&&!paid;
 const unit=paid?basis:gross?0:counterQuote(good)[held?'sell':'buy'];
 const qty=manifest?p.cargo[good.name]:counter.qty,rows=tradeMarkets(good,near);
 const caption=paid?'Average paid':'Local price',perishable=!!PERISHABLE_SECONDS[good.name];
 const note=perishable?'Local estimates assume a clear Best path. Other quotes exclude spoilage.':'';

 const tabs=button('Highest bid','tradebid:price','tab'+(near?'':' active'))+
  button('Nearest first','tradebid:near','tab'+(near?' active':''));
 const items=rows.map(row=>{
  const key=tradeBidKey(row),active=p.tradeLead?.good===good.name&&tradeBidKey(p.tradeLead)===key;
  const leg=row.local;
  const distance=leg?.blocked?'Landing denied':leg?'~'+num(leg.length/1000)+' km · '+
   (leg.lanes?leg.lanes+(leg.lanes===1?' lane':' lanes'):'Direct'):
   !Number.isFinite(row.jumps)?'Route unknown':row.jumps===0?'Local':row.jumps===1?'1 jump':row.jumps+' jumps';
  const arrival=perishableBid(good.name,qty,leg);
  const margin=row.price*(arrival?.remaining??qty)-unit*qty;
  const warning=arrival?'<small'+(arrival.lost?' class="cargo-risk"':'')+'>'+arrival.label+'</small>':
   perishable&&!leg?.blocked?'<small>Transit time unknown</small>':'';
  const history=leg?.blocked?'':previousDelivery(row,good,qty,gross?null:unit,row.price);
  return '<li><div><strong>'+esc(tradePortName(row))+'</strong><small>'+distance+' · '+num(row.price)+' cr each</small>'+warning+history+'</div>'+
   '<b class="'+(margin<0?'loss':'')+'">'+(gross?num(margin)+' cr':tradeSpread(margin))+'</b>'+
   button(active?'Pinned':'Pin bid','tradebid:pin'+key,'act',active?'Already pinned':'Pin bid at '+tradePortName(row),active)+'</li>';
 }).join('');
 shell(DisplayNames.text(p.port||p.system)+' · Commodity market',good.name,
  '<section class="trade-bids"><header><div><strong>'+(gross?'No purchase price recorded':caption+' · '+num(unit)+' cr')+'</strong>'+
  (manifest?'':bidLotControls(good,held,qty,near))+
  '<p>'+(gross?'Gross return':'Difference')+' for '+qty+' '+(qty===1?'unit':'units')+(perishable?'. '+note:' before transit losses.')+'</p></div>'+
  '<div class="actions">'+tabs+'</div></header>'+(items?'<ol>'+items+'</ol>':'<p>No other buyers surveyed yet.</p>')+'</section>');
}
// Track only the watched goods sold here or lost to spoilage since pinning.
// Old receipts have no reliable purchase cost, so keep those totals gross.
function recordBidCost(bid,qty,unitPaid){
 if(bid.unknownCost)return;
 if(!Number.isFinite(unitPaid)||unitPaid<0||bid.sold&&!Number.isFinite(bid.stockCost)){
  bid.unknownCost=true;return;
 }
 bid.stockCost=(bid.stockCost||0)+qty*unitPaid;
}
function recordWatchedLoss(name,qty){
 const bid=p.tradeLead;
 if(bid?.good!==name)return;
 recordBidCost(bid,qty,p.basis?.[name]);
 bid.spoiled=(bid.spoiled||0)+qty;
}
function recordWatchedSale(name,qty,price,unitPaid){
 const bid=p.tradeLead;
 if(!bid||bid.good!==name||bid.system!==p.system||bid.port!==p.port)return;
 recordBidCost(bid,qty,unitPaid);
 bid.sold=(bid.sold||0)+qty;
 bid.receipts=(bid.receipts||0)+qty*price;
}
// A single port-to-port account. The bid in the log can span several
// landings, so it cannot double as the receipt for one flight.
function freightDeparture(){
 const closed=landedFreight();
 if(closed)p.freightHistory=[closed,...(Array.isArray(p.freightHistory)?p.freightHistory:[])].slice(0,5);
 delete p.freightBill;
 if(p.mission||!p.port)return;
 const freight={};
 for(const [name,n] of Object.entries(p.cargo))if(n>0)freight[name]={sent:n,paid:p.basis?.[name]};
 p.freightBill={origin:p.port,originSystem:p.system,freight,seconds:0,awards:0,repairs:0,stores:0,reserves:{bots:p.bots,bats:p.bats}};
}
function freightArrival(){
 const bill=p.freightBill;
 if(!bill||bill.destination||!p.port)return;
 if(p.mission||!bill.freight){delete p.freightBill;return}
 bill.destination=p.port;bill.system=p.system;
 if(bill.reserves)for(const key of ['bots','bats']){
  bill.reserves[key]=Math.max(0,bill.reserves[key]-p[key]);
 }
 for(const [name,n] of Object.entries(p.cargo))if(n>0){
  const row=bill.freight[name]??={sent:0};
  row.arrived=n;row.unit=p.basis?.[name];
 }
 if(!Object.keys(bill.freight).length)delete p.freightBill;
}
function landedFreight(){
 const bill=p.freightBill;
 return p.port&&bill?.destination===p.port&&bill.system===p.system&&bill.freight?bill:null;
}
function freightSale(name,quantity,price){
 const row=landedFreight()?.freight[name];
 if(!row?.arrived)return;
 // Later purchases at this counter cannot be resold as another delivery.
 const sold=Math.min(quantity,row.arrived-(row.sold||0));
 if(sold<=0)return;
 row.sold=(row.sold||0)+sold;
 row.receipts=(row.receipts||0)+sold*price;
}
function freightTotals(bill){
 let received=0,cost=0,lost=0,remaining=0,unknown=false;
 for(const row of Object.values(bill.freight)){
  const arrived=row.arrived||0,sold=row.sold||0;
  remaining+=arrived-sold;
  received+=row.receipts||0;
  if(sold&&!Number.isFinite(row.unit))unknown=true;
  else if(sold)cost+=row.unit*sold;
  // Use the difference in stock value so that free recoveries never
  // conceal an earlier loss, and paid cases reeled back in cost nothing extra.
  if(row.sent){
   if(!Number.isFinite(row.paid)||arrived&&!Number.isFinite(row.unit))unknown=true;
   else lost+=Math.max(0,row.sent*row.paid-(arrived?arrived*row.unit:0));
  }
 }
 const net=unknown?null:Math.round(received-cost-lost+bill.awards-bill.repairs-bill.stores);
 return {received,cost,lost,remaining,net};
}
function freightReceipt(bill,index){
 const {cost,lost,remaining,net}=freightTotals(bill);
 const lines=Object.entries(bill.freight).map(([name,row])=>'<div><span>'+esc(name)+' · '+
  (row.arrived?(row.sold||0)+' / '+row.arrived+' sold':'none arrived')+'</span><b>'+num(row.receipts||0)+' cr</b></div>');
 const entry=(label,n)=>n?'<div><span>'+label+'</span><b>'+tradeSpread(n)+'</b></div>':'';
 const elapsed=Math.round(bill.seconds);
 const route=esc(DisplayNames.text(bill.origin))+' → '+esc(DisplayNames.text(bill.destination));
 const result=net===null?'Net unavailable':tradeSpread(net);
 return '<details class="ward-bill voyage-bill"'+(!index&&landedFreight()?' open':'')+'>'+
  '<summary>'+route+' · '+Math.floor(elapsed/60)+'m '+elapsed%60+'s · <b'+(net<0?' class="loss"':'')+'>'+result+'</b></summary>'+
  lines.join('')+entry('Cost of goods sold',-Math.round(cost))+entry('Stock lost in flight',-Math.round(lost))+
  entry('Combat awards',bill.awards)+entry('Repairs paid',-bill.repairs)+entry('Supplies bought',-bill.stores)+
  (serviceCharges(bill).length?'<details><summary>Service receipt</summary>'+serviceReceipt(bill,'Arrival purchases')+'</details>':'')+
  (net===null?'<p>Incomplete purchase history · net unavailable</p>':
    '<div class="voyage-total'+(net<0?' loss':'')+'"><span>'+(remaining?'Net on settled cargo':'Flight net')+'</span><b>'+result+'</b></div>')+
  '<p class="small">Includes repairs and supplies paid for at arrival. Excludes unsold stock, upgrades and contract pay.</p></details>';
}
function freightStatement(){
 const past=Array.isArray(p.freightHistory)?p.freightHistory:[];
 const bills=[landedFreight(),...past].filter(b=>b?.freight&&typeof b.origin==='string'&&typeof b.destination==='string'&&
  Number.isFinite(b.seconds)&&Object.values(b.freight).every(row=>row&&typeof row==='object')).slice(0,5);
 if(!bills.length)return '';
 return '<section class="voyage-log"><h3>Freight statements</h3>'+bills.map(freightReceipt).join('')+'</section>';
}
function tradeLeadDestination(bid){
 if(p.port||p.mission||!canRouteToLocalPort())return;
 if(bid.system===p.system){
  const port=laneRoutePort(bid.port);
  return isChartPort(port)&&canRouteToBerth(port)?port:null;
 }
 const next=chartedPath(p.system,bid.system)[1];
 if(!next)return;
 return world.find(e=>e.destination===next&&['gate','hole'].includes(e.kind)&&canRouteToBerth(e));
}
// Only offer a one-touch order to a local buyer with matching cargo. The
// chart remains the place to inspect other systems and choose a crossing.
function localFreightBuyer(){
 const bid=p?.tradeLead;
 if(!bid||bid.system!==p.system||!p.cargo[bid.good]||typeof bid.port!=='string'||
    transit||warp||flight.sequence)return;
 const buyer=tradeLeadDestination(bid);
 if(buyer&&flight.localCourse?.destination!==buyer.id&&
    !(flight.auto===buyer.id&&flight.autoMode==='dock'))return buyer;
}
function tradeHelmGuide(){
 const bid=p?.tradeLead,work=currentStoryWork();
 if(!bid||!p.cargo[bid.good]||typeof bid.port!=='string'||typeof bid.system!=='string'||
    mode!=='flight'||p.port||p.mission||routeEnd||warp||transit||flight.sequence||flight.dockingWait||
    flight.gateQueued||flight.berthQueued||flight.autoMode==='formation'||heldDockOrder())return;
 // A ready dispatch takes precedence over a price quotation.
 const remaining=work?.target!=null&&!work.earned?work.target-pilotWorth():0;
 const earning=remaining>0;
 if(p.slot!=='free'&&p.chapter<13&&!earning)return;
 const dest=tradeLeadDestination(bid);
 if(!dest)return;
 const underway=flight.localCourse?flight.localCourse.destination===dest.id&&flight.localCourse.requestDock:
  flight.auto===dest.id&&flight.autoMode==='dock';
 if(!underway&&(flight.auto||flight.localCourse))return;
 const crossing=bid.system!==p.system;
 const title=p.cargo[bid.good]+' × '+bid.good+' → '+DisplayNames.text(bid.port);
 const status=crossing?(underway?'Crossing to ':'Via ')+DisplayNames.text(dest.destination):
  underway?'Approaching buyer':'Pinned bid · '+num(bid.price)+' cr each';
 const hint=status+(earning?' · '+num(remaining)+' cr to next dispatch':'');
 const action='tradehelm:'+dest.id+'/'+tradeBidKey(bid)+'/'+encodeURIComponent(bid.good);
 return {title,hint,dest,control:underway?null:{label:crossing?'Show crossing':'Fly to buyer',action}};
}
function tradeLeadCard(atCounter=false){
 const bid=p.tradeLead;
 if(!bid)return '';
 const good=U.goods.find(g=>g.name===bid.good),system=systemByName(bid.system);
 if(!good||!system?.ports?.some(o=>o.name===bid.port))return '';
 const count=p.cargo[bid.good]||0,live=quoteAt(good,system,bid.port).sell;
 const dest=tradeLeadDestination(bid),here=p.system===bid.system&&p.port===bid.port;
 const change=live!==bid.price?' · Pinned at '+num(bid.price)+' cr':'';
 const path=bid.system!==p.system?chartedPath(p.system,bid.system):[];
 const buyer=bid.system===p.system&&laneRoutePort(bid.port);
 const leg=count&&PERISHABLE_SECONDS[good.name]&&buyer&&!here&&!transit&&!warp?tradeLocalLeg(tradeOrigin(),bid.port):null;
 const estimate=perishableBid(good.name,count,leg);
 const freight=estimate?'<p'+(estimate.lost?' class="cargo-risk"':'')+'>Clear route · '+estimate.label+
  ' · '+num(live*estimate.remaining)+' cr expected</p>':'';
 const net=!bid.unknownCost&&Number.isFinite(bid.stockCost)?tradeSpread((bid.receipts||0)-bid.stockCost):'';
 const ledger=(bid.spoiled?'<p class="cargo-risk">Spoiled since pinning · '+num(bid.spoiled)+'</p>':'')+
  (net?'<p>'+(bid.sold?'Sales less cost of sold and spoiled units':'Spoilage loss')+' · '+net+'</p>':'');
 const course=here?(!count?'You are at the buyer. No units aboard.':
  atCounter&&counter.stock==='hold'?'Choose how many units to sell.':'You are at the buyer. Choose Cargo hold to sell.'):
  buyer&&chartContactVisible(buyer)&&!dockingAllowed(buyer)?'Landing denied. Check your standing and ship clearance.':
  path.length?path.map(n=>DisplayNames.text(n)).join(' → '):bid.system!==p.system?'Route unknown · survey the connecting passage.':
  !p.port&&!dest&&!p.mission?'Check landing clearance and the local chart.':'Buyer in this system.';
 return '<article class="section trade-lead"><span class="eyebrow">Pinned bid · '+esc(good.name)+'</span>'+
  '<h3>'+esc(tradePortName(bid))+'</h3><p>'+num(live)+' cr each'+change+' · '+count+' aboard'+
  (count&&!estimate?' · '+num(live*count)+(here?' cr here':' cr before losses'):'')+'</p>'+freight+previousDelivery(bid,good,count,p.basis?.[good.name],live)+'<p>'+esc(course)+
  (atCounter&&!here?(count&&!p.mission?' Check Orders or the pilot log after launch.':' Open the pilot log after launch for navigation.'):'')+'</p>'+
  (bid.sold?'<p>Sold to this buyer · '+num(bid.sold)+(bid.sold===1?' unit':' units')+' · '+num(bid.receipts)+' cr received</p>':'')+ledger+
  '<div class="actions">'+(dest?button('Show '+DisplayNames.text(dest.name)+' on chart','tradebid:locate','act primary'):'')+
  (dest&&localFreightBuyer()===dest?button('Fly to buyer','tradebid:fly/'+dest.id):'')+
  button('Remove pin','tradebid:clear','smallBtn')+'</div></article>';
}
function tradeBidAction(key){
 if(!p)return;
 const station=mode==='station'&&lastPortTab==='market',manifest=mode==='menu'&&page==='cargo';
 const logbook=mode==='menu'&&(page==='log'||page==='cargo');
 if(manifest&&/^cargo\d+$/.test(key)){
  const index=Number(key.slice(5)),good=U.goods[index];
  if(good&&p.cargo[good.name]>0){tradeCargoIndex=index;openPage('tradeBids')}
  return;
 }
 if(key==='clear'&&(station||logbook)&&p.tradeLead){
  delete p.tradeLead;save();
  if(station)refreshCounter();else if(manifest)cargoPage();else logPage();
  return;
 }
 if(key.startsWith('fly/')&&logbook){
  const buyer=localFreightBuyer();
  if(!buyer||key!=='fly/'+buyer.id)return;
  stack.length=0;enterFlight();plotLocalCourse(buyer,true);return;
 }
 if(key==='locate'&&logbook&&p.tradeLead){
  const dest=tradeLeadDestination(p.tradeLead);
  if(dest)showClassDestination(dest);
  return;
 }
 const good=tradeBidGood();
 if(!good)return;
 if(key==='compare'&&station){openPage('tradeBids');return}
 if(mode!=='menu'||page!=='tradeBids')return;
 if(key==='price'||key==='near'){tradeBidsPage(key==='near');return}
 const lot=/^lot\/(near|price)\/(less|more|max)$/.exec(key);
 if(lot&&p.port&&stack.at(-1)==='station:market'){
  const limit=counterLotLimit(good,counter.stock==='hold');
  if(!limit)return;
  counter.qty=lot[2]==='max'?limit:clamp(counter.qty+(lot[2]==='more'?1:-1),1,limit);
  tradeBidsPage(lot[1]==='near');setFocusAction('tradebid:'+key);return;
 }
 if(!key.startsWith('pin'))return;
 const bid=surveyedBids(good).find(row=>tradeBidKey(row)===key.slice(3));
 if(!bid||p.tradeLead?.good===good.name&&tradeBidKey(p.tradeLead)===key.slice(3))return;
 p.tradeLead={...bid,good:good.name};
 save();back();notify('Pilot log · '+tradePortName(bid));
}
