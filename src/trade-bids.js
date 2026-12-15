'use strict';

// One quotation in Rook's log. It has no claim on cargo or on the helm.
// Prices come from the same counters as the deal. A new fix is selected
// only when the pilot opens the chart from the log.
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
  return '<li><div><strong>'+esc(tradePortName(row))+'</strong><small>'+distance+' · '+num(row.price)+' cr each</small>'+warning+'</div>'+
   '<b class="'+(margin<0?'loss':'')+'">'+(gross?num(margin)+' cr':tradeSpread(margin))+'</b>'+
   button(active?'Pinned':'Pin bid','tradebid:pin'+key,'act',active?'Already pinned':'Pin bid at '+tradePortName(row),active)+'</li>';
 }).join('');
 shell(DisplayNames.text(p.port||p.system)+' · Commodity market',good.name,
  '<section class="trade-bids"><header><div><strong>'+(gross?'No purchase price recorded':caption+' · '+num(unit)+' cr')+'</strong>'+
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
  (count&&!estimate?' · '+num(live*count)+(here?' cr here':' cr before losses'):'')+'</p>'+freight+'<p>'+esc(course)+
  (atCounter&&!here?' Open the pilot log after launch for navigation.':'')+'</p>'+
  (bid.sold?'<p>Sold to this buyer · '+num(bid.sold)+(bid.sold===1?' unit':' units')+' · '+num(bid.receipts)+' cr received</p>':'')+ledger+
  '<div class="actions">'+(dest?button('Show '+DisplayNames.text(dest.name)+' on chart','tradebid:locate','act primary'):'')+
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
 if(!key.startsWith('pin'))return;
 const bid=surveyedBids(good).find(row=>tradeBidKey(row)===key.slice(3));
 if(!bid||p.tradeLead?.good===good.name&&tradeBidKey(p.tradeLead)===key.slice(3))return;
 p.tradeLead={...bid,good:good.name};
 save();back();notify('Pilot log · '+tradePortName(bid));
}
