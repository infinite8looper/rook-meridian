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
function tradeLocalLeg(start,name){
 const to=laneRoutePort(name);
 if(!start||!isChartPort(to)||!chartContactVisible(to))return null;
 if(!dockingAllowed(to))return {blocked:true};
 // Use the same entry and exit choices as Best path, including a two-way
 // relay. The planner's cost is weighted for speed, not a distance in km.
 const end=navigationPoint(to);
 const plan=npcLanePlan({pos:start},{pos:end},true);
 let last=start,length=0;
 for(let i=0;i<plan.entries.length;i++){
  const entry=getE(plan.entries[i]),exit=getE(plan.exits[i]);
  length+=dist(last,entry.pos)+dist(entry.pos,exit.pos);last=exit.pos;
 }
 return {length:length+dist(last,end),lanes:plan.entries.length};
}
function tradeMarkets(good,near){
 const routes=new Map(),port=p.port&&laneRoutePort(p.port);
 const from=p.port?(port?navigationPoint(port):null):flight.pos;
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
 const basis=p.basis?.[good.name],paid=held&&Number.isFinite(basis),gross=manifest&&!paid;
 const unit=paid?basis:gross?0:counterQuote(good)[held?'sell':'buy'];
 const qty=manifest?p.cargo[good.name]:counter.qty,rows=tradeMarkets(good,near);
 const caption=paid?'Average paid':held?'Local bid':'Local price';
 const tabs=button('Highest bid','tradebid:price','tab'+(near?'':' active'))+
  button('Nearest first','tradebid:near','tab'+(near?' active':''));
 const items=rows.map(row=>{
  const key=tradeBidKey(row),active=p.tradeLead?.good===good.name&&tradeBidKey(p.tradeLead)===key;
  const leg=row.local;
  const distance=leg?.blocked?'Landing denied':leg?'~'+num(leg.length/1000)+' km · '+
   (leg.lanes?leg.lanes+(leg.lanes===1?' lane':' lanes'):'Direct'):
   !Number.isFinite(row.jumps)?'Route unknown':row.jumps===0?'Local':row.jumps===1?'1 jump':row.jumps+' jumps';
  const margin=(row.price-unit)*qty;
  return '<li><div><strong>'+esc(tradePortName(row))+'</strong><small>'+distance+' · '+num(row.price)+' cr each</small></div>'+
   '<b class="'+(margin<0?'loss':'')+'">'+(gross?num(margin)+' cr':tradeSpread(margin))+'</b>'+
   button(active?'Pinned':'Pin bid','tradebid:pin'+key,'act',active?'Already pinned':'Pin bid at '+tradePortName(row),active)+'</li>';
 }).join('');
 shell(DisplayNames.text(p.port||p.system)+' · Commodity market',good.name,
  '<section class="trade-bids"><header><div><strong>'+(gross?'No purchase price recorded':caption+' · '+num(unit)+' cr')+'</strong>'+
  '<p>'+(gross?'Gross return':'Difference')+' for '+qty+' '+(qty===1?'unit':'units')+' before transit losses.</p></div>'+
  '<div class="actions">'+tabs+'</div></header>'+(items?'<ol>'+items+'</ol>':'<p>No other buyers surveyed yet.</p>')+'</section>');
}
function recordWatchedSale(name,qty,price){
 const bid=p.tradeLead;
 if(!bid||bid.good!==name||bid.system!==p.system||bid.port!==p.port)return;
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
 const course=here?(count?'You are at the buyer. Choose Cargo hold to sell.':'You are at the buyer. No units aboard.'):
  buyer&&chartContactVisible(buyer)&&!dockingAllowed(buyer)?'Landing denied. Check your standing and ship clearance.':
  path.length?path.map(n=>DisplayNames.text(n)).join(' → '):bid.system!==p.system?'Route unknown · survey the connecting passage.':
  !p.port&&!dest&&!p.mission?'Check landing clearance and the local chart.':'Buyer in this system.';
 return '<article class="section trade-lead"><span class="eyebrow">Pinned bid · '+esc(good.name)+'</span>'+
  '<h3>'+esc(tradePortName(bid))+'</h3><p>'+num(live)+' cr each'+change+' · '+count+' aboard'+
  (count?' · '+num(live*count)+' cr at delivery':'')+'</p><p>'+esc(course)+
  (atCounter&&!here?' Open the pilot log after launch for navigation.':'')+'</p>'+
  (bid.sold?'<p>Sold to this buyer · '+num(bid.sold)+(bid.sold===1?' unit':' units')+' · '+num(bid.receipts)+' cr received</p>':'')+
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
