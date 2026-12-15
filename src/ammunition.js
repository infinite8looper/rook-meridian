'use strict';

// Round the unit quote once so splitting a lot cannot change its resale value.
const retailRoundPrices={
 Javelin:25,Slingshot:91.5,Catapult:373,Lancer:1239.5,Cannonball:6024,
 Stalker:32.5,Windstalker:119,Moonstalker:485,Sunstalker:1611.5,Firestalker:7831,
 Eraser:25,Sweeper:185.5,Neutralizer:1239.5,Starkiller:373,Sunslayer:7229,Wasp:91.5,Hornet:2740.5
};
const cartridges=new Map();
for(const [index,spec] of U.secondaries.entries()){
 spec.ammoPrice=Math.round(retailRoundPrices[spec.registry]??spec.ammoPrice);
 const id='launcher/'+index;
 const noun=spec.kind==='torpedo'?'torpedo':spec.kind==='disruptor'?'disruptor round':'missile';
 cartridges.set(id,{id,type:'launcher',index,spec,name:spec.name+' '+noun,price:spec.ammoPrice});
}
for(const type of Object.keys(ordnanceFields))for(const spec of Hardware[type]){
 if(!spec.cartridge)continue;
 const id=type+'/'+spec.id;
 cartridges.set(id,{id,type,spec,name:spec.cartridge,price:Math.round(spec.roundPrice)});
}
cartridges.set('null-letter',{id:'null-letter',type:'warhead',spec:{name:'Null Letter',kind:'emp'},name:'Null Letter warhead',price:7229});
const roundLimit=50;
const ammoDesk={id:'',selling:false,quantity:1};
function roundsAboard(item){
 if(item.type==='warhead')return p.nullRounds||0;
 if(item.type==='launcher')return p.secondary===item.index?p.missiles||0:p.ammo?.[item.index]||0;
 return ordnanceCount(item.type,item.spec);
}
function writeRounds(item,count){
 if(item.type==='warhead')p.nullRounds=count;
 else if(item.type==='launcher'){
  if(p.secondary===item.index)p.missiles=count;
  else (p.ammo??={})[item.index]=count;
 }else addStoredRounds(item.type,item.spec,count-roundsAboard(item));
}
function cartridgeCounterOpen(item,system=p.system,port=p.port){
 if(item.type==='launcher'&&item.spec.expansion)return !!port&&(p.secondary===item.index||item.spec.yards?.includes(port)||roundsAboard(item)>0);
 return !!OrdnanceMarkets.stock(system,port)?.size;
}
function cartridgeRestriction(item){
 if(!cartridgeCounterOpen(item))return 'No ammunition counter at this berth';
 if(item.type==='launcher')return ammoRestriction(item.spec);
 const rank=item.type==='warhead'?30:item.spec.ammoRank;
 return pilotRank()<rank?'Pilot rank '+rank+' required':'';
}
function roundOffer(item,selling){
 const aboard=roundsAboard(item);
 const reason=selling?(cartridgeCounterOpen(item)?'':'No ammunition counter at this berth'):cartridgeRestriction(item);
 const limit=reason?0:selling?aboard:Math.max(0,Math.min(roundLimit-aboard,Math.floor(p.credits/item.price)));
 return {aboard,reason,limit};
}
function observeCartridge(item,source){
 return recordObservation('cartridge',item.id,item.name,source,{hardwareType:item.type});
}
function tradeRounds(id,count,selling=false){
 const item=cartridges.get(id);
 if(!item||mode!=='station'||!p.port||!Number.isSafeInteger(count)||count<1)return false;
 const offer=roundOffer(item,selling);
 if(count>offer.limit)return false;
 const change=selling?-count:count;
 writeRounds(item,offer.aboard+change);
 if(selling)p.credits+=count*item.price;
 else payServiceDesk(count*item.price,count+' × '+item.name,'stores');
 observeCartridge(item,'Ammunition counter');save();return true;
}
function cartridgeNote(item){
 if(item.type==='warhead')return 'The band on a Null Letter case is the same width as my thumb. The hunter wreck still had a rack of them when I opened it.';
 if(item.type==='mine')return 'I copied the feed stamp from the case. It fits the '+item.spec.name+'. A spare box stays in its own bin when I change droppers.';
 if(item.type==='countermeasure')return 'I keep these beside the '+item.spec.name+'. The case is cold until the flare clears the tube.';
 return 'I marked the bin for the '+item.spec.name+' launcher. The dealer will take loose rounds even if I leave the launcher aboard.';
}
function cartridgeMesh(item){
 if(item.type==='mine')return Items.mine(item.spec);
 if(item.type==='countermeasure')return Items.flare(item.spec);
 return Items.projectile(item.spec);
}
function ammunitionBody(){
 const selling=ammoDesk.selling;
 const rows=Array.from(cartridges.values()).filter(item=>selling?roundsAboard(item)>0:cartridgeCounterOpen(item));
 const item=rows.find(q=>q.id===ammoDesk.id)||rows[0];
 const sides='<div class="countertabs">'+[['buy','Dealer stock'],['sell','Aboard']].map(([id,label])=>button(label,'ammoside:'+id,'tab '+((id==='sell')===selling?'active':''))).join('')+'</div>';
 const list=rows.map(q=>'<button class="catalogItem '+(q===item?'active':'')+'" data-action="ammopick:'+esc(q.id)+'"><b>'+esc(q.name)+'</b><small>'+esc(num(q.price)+' cr · '+roundsAboard(q)+' aboard')+'</small></button>').join('');
 const catalog='<aside class="catalog">'+sides+'<div class="catalogList">'+list+'</div></aside>';
 if(!item)return '<div class="retail">'+catalog+'<p>'+ (selling?'No rounds aboard.':'No ammunition in stock.')+'</p></div>';
 ammoDesk.id=item.id;observeCartridge(item,'Dealer inspection');
 const offer=roundOffer(item,selling),max=Math.max(1,offer.limit);
 const count=ammoDesk.quantity=clamp(ammoDesk.quantity,1,max);
 const description=offer.reason||cartridgeNote(item);
 return '<div class="retail">'+catalog+'<article class="product" data-ammo-inspection><h2>'+esc(item.name)+'</h2>'+modelViewerControls()+
  '<p>'+esc(description)+'</p><p class="small">'+offer.aboard+' aboard · '+roundLimit+' per type · '+num(item.price)+' cr per round</p>'+
  '<div class="lot"><label for="roundAmount">Rounds</label><input id="roundAmount" type="range" min="1" max="'+max+'" value="'+count+'" '+(!offer.limit?'disabled':'')+'><b id="roundCount">'+count+'</b></div>'+
  button((selling?'Sell ':'Buy ')+count+' · '+num(count*item.price)+' cr','ammotrade','act primary','',!offer.limit)+'</article></div>';
}
function bindRoundQuantity(){
 const input=document.querySelector('#roundAmount');
 if(!input)return;
 input.oninput=()=>{
  const item=cartridges.get(ammoDesk.id);
  ammoDesk.quantity=Number(input.value);
  document.querySelector('#roundCount').textContent=input.value;
  document.querySelector('[data-action="ammotrade"]').textContent=(ammoDesk.selling?'Sell ':'Buy ')+input.value+' · '+num(ammoDesk.quantity*item.price)+' cr';
 };
}
