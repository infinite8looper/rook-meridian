'use strict';

// The late Register fights are sized for a refitted ship, and the story pays
// for one. Kade says so once, at the first yard that sells something better.
const registerRefitLine='This yard sells better than what you’re flying, Rook. Yarrow can afford people who shoot straight. You’ve been paid. Spend some of it.';
const gunOutput=g=>g?g.damage*g.rate:0;
const hullWorth=hull=>hull.hull*hull.mounts*hull.weaponClass;
function registerRefitOffer(){
 if(p?.slot!=='register'||!p.port||p.chapter<8||p.chapter>=Story.length)return null;
 const fit=progressionFits[storyFitSteps[p.chapter]-1];
 const bank=(p.mounts||[p.gun]).map(i=>U.guns[i]).filter(Boolean);
 if(!fit||bank.reduce((sum,g)=>sum+gunOutput(g),0)>=fit.armorDps)return null;
 const forSale=type=>standardDealerStock(type).map(index=>({index,item:wares(type)[index]}))
  .filter(({item})=>item&&!marketRestriction(type,item));
 // Half the balance at most goes on the hull, so there is money for guns.
 const hulls=forSale('ship').filter(({index,item})=>shipCost(index)<=p.credits/2&&item.role!=='Freighter'&&hullWorth(item)>1.5*hullWorth(ship()))
  .sort((a,b)=>hullWorth(b.item)-hullWorth(a.item));
 const hull=hulls[0]||null,frame=hull?hull.item:ship();
 // Light guns below tier 4 are no answer to the late wings.
 const balance=p.credits-(hull?shipCost(hull.index):0),best=Math.max(0,...bank.map(gunOutput));
 const gun=forSale('gun').filter(({item})=>!item.turret&&item.tier>=4&&item.tier<=frame.weaponClass&&item.price<=balance&&gunOutput(item)>1.5*best)
  .sort((a,b)=>gunOutput(b.item)-gunOutput(a.item))[0]||null;
 return hull||gun?{hull,gun}:null;
}
// The visit that shows the card keeps it, so buying a hull still leaves the
// guns on view. Launching closes it for good.
function registerRefitCard(){
 const seen=p?.registerRefit;
 if(seen&&(seen.closed||seen.system!==p.system||seen.port!==p.port))return '';
 const offer=registerRefitOffer();
 if(!offer)return '';
 if(!seen){
  p.registerRefit={system:p.system,port:p.port};
  recordTransmission(registerRefitLine,'Kade');
  if(!AudioDeck.isSpeaking())AudioDeck.speak(registerRefitLine,'Kade');
  save();
 }
 const {hull,gun}=offer;
 return '<article class="leftcard section" data-register-refit><span class="eyebrow">Kade · Before the next job</span>'+
  '<p>“'+esc(registerRefitLine)+'”</p><div class="actions">'+
  (hull?button('See '+hull.item.name+' · '+num(shipCost(hull.index))+' cr after trade-in','registerrefit:ship/'+hull.index,'act'):'')+
  (gun?button('See '+gun.item.name+' · '+num(gun.item.price)+' cr','registerrefit:gun/'+gun.index,'act'):'')+'</div></article>';
}
function closeRegisterRefit(){
 if(p?.registerRefit&&!p.registerRefit.closed)p.registerRefit.closed=true;
}
function registerRefitAction(key){
 const [type,index]=key.split('/'),offer=mode==='station'&&registerRefitOffer();
 const pick=offer&&(type==='ship'?offer.hull:type==='gun'?offer.gun:null);
 if(!pick||pick.index!==Number(index))return;
 if(type==='gun')armTab='guns';
 doAction(type==='ship'?'dock:ships':'dock:outfit');
 doAction('stock:dealer');doAction('pickware:'+index);
}
