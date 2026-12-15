'use strict';

// An order for actual goods. Each counter keeps what was handed over,
// so a small ship can make several trips and a sale never counts twice.
const breadStops=[
 {system:'New York',port:'Fort Bush',good:'Super Alloy',need:6,pay:1140,who:'Eli Verret',from:'Verdant Reach',to:'Juniper Reach'},
 {system:'Colorado',port:'Pueblo Station',good:'Construction Machinery',need:4,pay:960,who:'Kit Avra',from:'Juniper Reach',to:'Verdant Reach'}
];
const breadLines={
 kit:{
  ask:'You ever try to cut a loaf into thirteen equal slices? I used to give the heel to whoever came off watch last. Then I caught the whole shift waiting on the stairs. They all wanted the heel.',
  east:'Eli still has my little oven in the watch house. Six sheets for the lining, and he can teach the night watch to bake rolls. A heel each, whichever way you cut it.',
  west:'We used to lift the trays together. I’d call out one, two, three, and Eli would lift on two. I’m getting a rack on wheels this time.',
  vote:'I can give the first trays to the night watch or put them up in tins for the ships. If I sell them, I can keep you a place in the bake every time you land.',
  watch:'The watch came down in order of seniority. Oldest first. Then every last one of them stood aside for the new girl.',
  tins:'Eli put a drawing of my face on the lid. Turn it upside down and it’s his. I’ve half a mind to make him shave.'
 },
 eli:{
  east:'I was Kit’s pot boy when that oven came in. The two of us rode up in the lift with it. She sent me back down for a screwdriver. I came back with my own apron.',
  west:'The lining fits. I tried a batch while it was still warm. Take Kit the parts for her rolling rack, will you? I’ve put a roll in the top drawer.',
  watch:'We left one roll by the clock for the relief. There was a clean plate there this morning and somebody had wound the clock.',
  tins:'If anyone asks, I drew her first. The beard was a happy accident.'
 }
};
function exchangeCarrier(e){
 return !e.chairRun&&e.faction==='Universal Shipping'&&['transport','freighter'].includes(e.asterTrade)&&
  (e.exchangeGate||p.system==='Kepler'&&e.asterOutbound&&!e.asterReceiptDue);
}
function exchangeNotice(e){
 if(!exchangeCarrier(e))return '';
 return '<p>Meridian exchange · Cedar Anchor → Verdant Reach → Juniper Reach → Verdant Reach → Cedar Anchor. Scan again after each stop. Kit at Verdant Reach has a kitchen order.</p>';
}
function breadInvitation(){
 return !p.nightBread&&surveyPilotEligible()&&!p.port&&p.system==='Colorado'&&
  p.asterWaybills?.some(b=>b.port==='Pueblo Station'&&b.registration&&b.carrier.startsWith('Universal Shipping '));
}
function breadConvoy(order){
 if(!order||p.port||transit||warp)return;
 return world.find(e=>!e.dead&&!e.docked&&e.backhaul&&e.exchangeGate===order.system&&
  exchangeCarrier(e)&&!isHostile(e)&&sensorVisible(e));
}
function breadLog(){
 const s=p.nightBread,invite=breadInvitation();
 if(!s&&!invite)return '';
 const order=s&&breadStops[s.leg],carrier=breadConvoy(order);
 let controls='',hint='';
 if(invite){
  hint='<p>Kit Avra · Verdant Reach</p><p>'+esc(breadLines.kit.ask)+'</p>';
  controls=button('Take the order by radio','bread:radio','act');
 }else if(order){
  if(tradeLeadDestination(order))controls+=button('Chart delivery','bread:chart','smallBtn');
  if(carrier){
   hint='<p>'+esc(DisplayNames.text(carrier.name))+' · Follow to '+order.to+'. Wait for unloading before you dock.</p>';
   if(!carrier.scanReport&&canScanShip(carrier))controls+=button('Scan carrier','bread:scan','smallBtn');
   controls+=button('Join formation','contactwing:'+carrier.id,'smallBtn');
  }
 }
 const tag=invite?'Kit on the radio':order?s.given+' / '+order.need+' delivered':s.choice?'Kitchen open':'First trays';
 return '<details class="freight-bills night-bread"'+(invite?' open':'')+'><summary>Night bread · '+tag+'</summary>'+
  hint+'<p>'+esc(DisplayNames.text(breadNote()))+'</p><div class="actions">'+controls+'</div></details>';
}
function breadCounter(){
 if(!surveyPilotEligible())return;
 if(chairOrigin())return 'kit';
 if(chairDestination()&&p.nightBread)return 'eli';
}
function breadHost(){
 if(!breadCounter())return;
 const host=residentRoom()?.people[0];
 if(host?.name===(chairOrigin()?'Kit Avra':'Eli Verret'))return host;
}
function breadSpeech(person){
 const who=breadCounter();
 if(!who||person!==breadHost())return [];
 const s=p.nightBread;
 const line=breadLines[who][s?.choice||(!s?'ask':s.leg===0?'east':s.leg===1||who==='eli'?'west':'vote')];
 return [line];
}
function breadNote(){
 const s=p.nightBread;
 if(!s)return 'Reopen the watch-house oven. Bring 6 × Super Alloy to Eli at Juniper Reach for 1,140 cr, then 4 × Construction Machinery back to Kit at Verdant Reach for 960 cr. You buy the materials. No deadline or contract slot.';
 if(s.choice==='watch')return 'The night watch has a standing breakfast at both kitchens. The Longhaul Union put my name on the roll.';
 if(s.choice==='tins')return 'Kit and Eli will each bake two units of Food Rations into two of Luxury Food once per landing. The bread spoils in flight.';
 const order=breadStops[s.leg];
 if(!order)return 'Both kitchens are ready. Choose who gets the first trays at Kit’s counter on Verdant Reach.';
 return order.who+' needs '+(order.need-s.given)+' more × '+order.good+' at '+order.to+' for '+num(order.pay)+
  ' cr. Buy at '+order.from+' or check the receiving market after a Longhaul Union delivery. You have '+(p.cargo[order.good]||0)+' aboard.';
}
function breadDesk(){
 const person=breadHost(),s=p.nightBread;
 if(!person||s?.choice||!s&&!p.asterWaybills?.some(b=>b.port===p.port)||
    s&&breadStops[s.leg]&&breadStops[s.leg].port!==p.port)return '';
 return '<article class="leftcard section"><span class="eyebrow">Kitchen order</span><h2>Night bread</h2><p>'+
  esc(DisplayNames.text(breadNote()))+'</p>'+button('Meet '+person.name+' at the bar','bread:meet','act')+'</article>';
}
function breadSupply(order){
 const index=U.goods.findIndex(g=>g.name===order.good),good=U.goods[index];
 const present=order.system===p.system&&order.port===p.port;
 const stock=standardDealerStock('goods').includes(index)?Infinity:buybackLot(good)?.count||0;
 const price=counterQuote(good).buy;
 const aboard=p.cargo[order.good]||0,due=order.need-p.nightBread.given;
 return {index,present,price,give:Math.min(aboard,due),
  buy:Math.max(0,Math.min(due-aboard,stock,holdSize()-load(),Math.floor(p.credits/price)))};
}
function breadCard(person){
 const lines=breadSpeech(person);if(!lines.length)return '';
 const s=p.nightBread,order=s&&breadStops[s.leg],btn=(title,key)=>button(title,'bread:'+key,'act');
 let actions='';
 if(!s)actions=btn('Take the kitchen order','take');
 else if(order){
  const {price,buy,give,present}=breadSupply(order);
  if(buy)actions+=btn('Buy '+buy+' × '+DisplayNames.text(order.good)+' · '+num(price*buy)+' cr','buy');
  if(present&&give)actions+=btn('Hand over '+give+' × '+DisplayNames.text(order.good),'give');
  actions+=button('Commodity market','dock:market','smallBtn');
 }else if(!s.choice&&chairOrigin()){
  actions=btn('Feed the watch · +5 Longhaul Union','watch')+btn('Pack tins · unlock both kitchens','tins');
 }else if(s.choice==='tins'){
  actions=s.baked?.[p.port]===residentVisit().key?'Your tins are packed for this visit.':
   button('Bake two units · use two Food Rations','bread:bake','act','',!(p.cargo['Food Rations']>=2));
 }
 return '<section class="quay-letter night-bread"><h3>Night bread</h3><p>'+esc(lines[0])+'</p><p>'+
  esc(DisplayNames.text(breadNote()))+'</p><div class="actions">'+actions+'</div></section>';
}
function useBreadStock(name,n){
 p.cargo[name]-=n;
 if(!p.cargo[name]){
  if(p.cargoAge)delete p.cargoAge[name];
  if(p.basis)delete p.basis[name];
 }
}
function breadAction(key){
 if(mode==='menu'&&page==='log'){
  const order=p.nightBread&&breadStops[p.nightBread.leg];
  if(key==='chart'&&order){
   const dest=tradeLeadDestination(order);
   if(dest)showClassDestination(dest);
   return;
  }
  if(key==='radio'&&breadInvitation()){
   p.nightBread={leg:0,given:0};
   log('Night bread · '+breadNote());
  }else if(key==='scan'){
   const e=breadConvoy(order);
   if(!e||!canScanShip(e)||!scanShip(e))return;
   sound('scan');
  }else return;
  save();logPage();
  const card=ui.querySelectorAll('details.night-bread')[0];
  if(card){card.open=true;card.scrollIntoView?.({block:'nearest'})}
  return;
 }
 if(mode!=='station')return;
 const person=breadHost();if(!person)return;
 if(lastPortTab==='concourse'&&key==='meet'){
  stationPage('bar');quietBarAction('talkresident',person.id);
 }else{
  const v=residentVisit(),s=p.nightBread,order=s&&breadStops[s.leg];
  if(lastPortTab!=='bar'||v?.selected!==person.id)return;
  let speak=false;
  if(key==='take'&&!s){
   p.nightBread={leg:0,given:0};speak=true;
  }else if(order&&(key==='buy'||key==='give')){
   const {index,buy,give,present}=breadSupply(order);
   if(key==='buy'){
    if(!buy||!tradeCommodity(index,buy,false))return;
    observeCargo(order.good,'Kitchen order');
   }else{
    if(!present||!give)return;
    useBreadStock(order.good,give);s.given+=give;
    if(s.given===order.need){
     s.given=0;s.leg++;speak=true;p.credits+=order.pay;
     notify('Night bread · '+num(order.pay)+' cr paid');
     log(order.who+' paid '+num(order.pay)+' cr for '+order.need+' × '+order.good+'.');
    }
   }
  }else if(s?.leg===2&&!s.choice&&chairOrigin()&&['watch','tins'].includes(key)){
   s.choice=key;speak=true;
   if(key==='watch')changeReputation('Universal Shipping',5,'Night bread');
  }else if(s?.choice==='tins'&&key==='bake'&&p.cargo['Food Rations']>=2&&s.baked?.[p.port]!==v.key){
   const n=p.cargo['Luxury Food']||0;
   const basis=p.basis??={};
   basis['Luxury Food']=((basis['Luxury Food']||0)*n+(basis['Food Rations']||0)*2)/(n+2);
   useBreadStock('Food Rations',2);p.cargo['Luxury Food']=n+2;
   if(!n&&p.cargoAge)delete p.cargoAge['Luxury Food'];
   (s.baked??={})[p.port]=v.key;
   observeCargo('Luxury Food','Night bread');notify('Two tins packed · Luxury Food');
  }else return;
  if(key!=='buy')log('Night bread · '+breadNote());
  save();stationPage('bar');
  if(speak&&prefs.voice)AudioDeck.playConversation(person.name,breadSpeech(person));
 }
 ui.querySelectorAll('.night-bread')[0]?.scrollIntoView?.({block:'nearest'});
}
