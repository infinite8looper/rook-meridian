'use strict';
// The draft belongs to this dealer visit. Only the completed exchange reaches the pilot record.
let hullExchange=null;
function hullExchangeQuote(index,offered){
 const capacity=U.ships[index].cargo+6*p.up.hold,lines=[];
 let units=0,proceeds=0,aboard=0;
 for(const id of ownership('goods')){
  const good=U.goods[id],count=p.cargo[good.name],sell=Math.min(count,offered[id]||0),bid=counterQuote(good).sell;
  lines.push({id,name:good.name,count,sell,bid});
  units+=sell;proceeds+=sell*bid;aboard+=count;
 }
 const retained=load()-units,cost=shipCost(index);
 return {lines,capacity,retained,reserved:load()-aboard,proceeds,cost,balance:p.credits+proceeds-cost};
}
function beginHullExchange(index){
 if(!p.port||p.ship===index||!dealerStock('ship').includes(index)||marketRestriction('ship',U.ships[index]))return;
 const offered={},quote=hullExchangeQuote(index,offered);
 // Fill the hold in manifest order. The pilot can change every commodity quantity.
 let room=Math.max(0,quote.capacity-quote.reserved);
 for(const line of quote.lines){
  const keep=Math.min(room,line.count);
  offered[line.id]=line.count-keep;room-=keep;
 }
 hullExchange={pilot:p,port:p.port,system:p.system,source:p.ship,index,offered};
 mode='menu';page='shipExchange';
 showHullExchange();
}
function activeHullExchange(){
 return page==='shipExchange'&&mode==='menu'&&hullExchange?.pilot===p&&
  hullExchange.port===p.port&&hullExchange.system===p.system&&hullExchange.source===p.ship? hullExchange:null;
}
function hullExchangeProblem(quote,hull){
 if(!repairStoresFit(hull))return 'Sell excess nanobots or shield batteries at the equipment dealer.';
 if(quote.reserved>quote.capacity)return 'Reserved freight exceeds this hold by '+(quote.reserved-quote.capacity)+' units.';
 if(quote.retained>quote.capacity)return 'Move '+(quote.retained-quote.capacity)+' more units to the dealer.';
 if(quote.balance<0)return 'Another '+num(-quote.balance)+' cr is required.';
 return '';
}
function hullExchangeTotals(quote){
 const net=quote.cost-quote.proceeds;
 return '<div class="equiprow"><b>New hold</b><span>'+quote.retained+' / '+quote.capacity+' units'+
  (quote.reserved?' · '+quote.reserved+' reserved':'')+'</span></div>'+
  '<div class="equiprow"><b>Cargo sale</b><span>'+num(quote.proceeds)+' cr</span></div>'+
  '<div class="equiprow"><b>'+(net<0?'Dealer pays you':'You pay')+'</b><span>'+num(Math.abs(net))+' cr</span></div>'+
  '<div class="equiprow"><b>Balance after trade</b><span>'+num(quote.balance)+' cr</span></div>';
}
function showHullExchange(){
 const draft=activeHullExchange();if(!draft)return;
 const quote=hullExchangeQuote(draft.index,draft.offered),hull=U.ships[draft.index];
 draft.offered=Object.fromEntries(quote.lines.map(line=>[line.id,line.sell]));
 draft.displayed=JSON.stringify(quote);
 const rows=quote.lines.map(({id,name,count,sell,bid})=>{
  const controls=button('−','exchangeless:'+id,'smallBtn','Keep one more '+name,sell===0)+
   '<input aria-label="Units of '+esc(name)+' to sell" type="range" data-exchange-good="'+id+'" min="0" max="'+count+'" value="'+sell+'">'+
   button('+','exchangemore:'+id,'smallBtn','Sell one more '+name,sell===count);
  return '<div class="equiprow"><div><b>'+esc(name)+'</b><div class="small">'+num(bid)+' cr per unit</div></div>'+
   '<div class="lot">'+controls+'</div><span data-exchange-line="'+id+'">'+exchangeLineText(count,sell,bid)+'</span></div>';
 }).join('');
 const problem=hullExchangeProblem(quote,hull);
 const body='<article class="card exchange-card"><h2>'+esc(ship().name)+' → '+esc(hull.name)+'</h2><p>Hull price '+num(hullListPrice(draft.index))+
  ' cr · Trade-in applied '+num(hullListPrice(draft.index)-quote.cost)+' cr · Hull balance '+num(quote.cost)+' cr</p>'+
  '<div class="exchange-details">'+(rows?'<section><h2>Cargo transfer</h2>'+rows+'</section>':'')+'<section><div id="exchangeTotals">'+hullExchangeTotals(quote)+'</div>'+
  '<p id="exchangeProblem" class="small">'+esc(problem)+'</p></section></div></article>';
 shell('Ship dealer','Review exchange',body,button('Cancel','exchangecancel')+button('Complete exchange','exchangecomplete','act primary','',!!problem),'','dock');
 for(const input of ui.querySelectorAll('[data-exchange-good]')){
  input.oninput=()=>adjustHullExchange(Number(input.dataset.exchangeGood),Number(input.value));
 }
}
function exchangeLineText(count,sell,bid){
 return 'Keep '+(count-sell)+' · Sell '+sell+' · '+num(sell*bid)+' cr';
}
function adjustHullExchange(id,quantity){
 const draft=activeHullExchange(),count=p.cargo[U.goods[id]?.name]||0;
 if(!draft||!Number.isSafeInteger(quantity))return;
 if(draft.displayed!==JSON.stringify(hullExchangeQuote(draft.index,draft.offered))){
  showHullExchange();notify('Exchange quote updated');return;
 }
 if(!count)return;
 const sell=draft.offered[id]=clamp(quantity,0,count),bid=counterQuote(U.goods[id]).sell;
 const quote=hullExchangeQuote(draft.index,draft.offered),problem=hullExchangeProblem(quote,U.ships[draft.index]);
 draft.displayed=JSON.stringify(quote);
 ui.querySelector('[data-exchange-good="'+id+'"]').value=sell;
 ui.querySelector('[data-exchange-line="'+id+'"]').textContent=exchangeLineText(count,sell,bid);
 ui.querySelector('[data-action="exchangeless:'+id+'"]').disabled=sell===0;
 ui.querySelector('[data-action="exchangemore:'+id+'"]').disabled=sell===count;
 ui.querySelector('#exchangeTotals').innerHTML=hullExchangeTotals(quote);
 ui.querySelector('#exchangeProblem').textContent=problem;
 ui.querySelector('[data-action="exchangecomplete"]').disabled=!!problem;
}
function hullExchangeAction(action,key){
 const draft=activeHullExchange();if(!draft)return;
 if(action==='exchangecancel'){stationPage('ships');return}
 if(action==='exchangecomplete'){
  if(!dealerStock('ship').includes(draft.index)){stationPage('ships');return}
  const quote=hullExchangeQuote(draft.index,draft.offered);
  if(draft.displayed!==JSON.stringify(quote)){showHullExchange();notify('Exchange quote updated');return}
  selectedShip=draft.index;purchaseShip(quote);return;
 }
 const id=Number(key),change=action==='exchangemore'?1:-1;
 adjustHullExchange(id,(draft.offered[id]||0)+change);
}
