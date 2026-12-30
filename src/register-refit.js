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

// The Hollow Choir is sized for a pilot who changes ships as the money comes
// in. Name one purchase at a time: a gun for an empty mount (the gun note in
// dealer.js), the hull, better guns, then a shield. It is advice, and a pilot can wave it off until
// the next chapter.
const refitReach=4;
function refitQuiet(){return p.refitQuiet===p.chapter}
function storyFit(ahead=0){return progressionFits[Math.min(storyFitSteps[Math.min(p.chapter,storyFitSteps.length-1)]-1+ahead,progressionFits.length-1)]}
function shipShield(hull){return (ShieldMarkets.kit(hull)?.shieldPoints??hull.shield)*(1+.26*p.up.shield)}
// The nearest yard on the pilot's own chart that would let him land and sell
// him this hull.
function refitYard(index){
 const need=marketRequirements('ship',U.ships[index]);
 return systems.flatMap(system=>{
  const jumps=chartedPath(p.system,system.name).length;
  if(!jumps||jumps>refitReach)return [];
  return (system.ports||[]).filter(port=>{
   if(port.name===p.port&&system.name===p.system||!Regions.dealer(system,port)?.ships?.includes(index))return false;
   const standing=factionStanding(port.owner||system.house);
   return standing>-20&&standing>=need.standing&&pilotRank()>=need.rank;
  }).map(port=>({system:system.name,port:port.name,jumps:jumps-1}));
 }).sort((a,b)=>a.jumps-b.jumps)[0]||null;
}
function storyRefitOffer(){
 if(p?.slot!=='classic'||!p.port||p.mission||p.recruitment||p.chapter>=Story.length||refitQuiet())return null;
 // An empty mount is the cheapest thing to put right, and its gun moves to the
 // next hull. The gun note speaks first.
 if(nextGunSocket(p.mounts||[p.gun])<ship().mounts&&(outboundGunCheck(true)||outboundGunCheck()))return null;
 const plan=storyFit(),mine=hullWorth(ship());
 if(mine<.95*hullWorth(plan.hull)){
  // Half the balance at most goes on the hull, so there is money for guns.
  const suits=index=>{const hull=U.ships[index];return /fighter/i.test(hull.role)&&hullWorth(hull)>1.3*mine&&shipCost(index)<=p.credits/2};
  const planned=U.ships.indexOf(plan.hull),here=index=>standardDealerStock('ship').includes(index)&&!marketRestriction('ship',U.ships[index]);
  // A yard on the way may already sell the ship the following chapters plan for.
  for(const hull of [storyFit(1).hull,plan.hull]){
   const index=U.ships.indexOf(hull);
   if(suits(index)&&here(index))return {kind:'ship',index,hull};
  }
  const yard=suits(planned)&&refitYard(planned);
  if(yard)return {kind:'ship',index:planned,hull:plan.hull,yard};
  // Otherwise the cheapest stand-in on this counter that meets the plan, or the
  // nearest below it. Bigger hulls that outrun the plan are left to the pilot.
  const worth=i=>hullWorth(U.ships[i]),stock=standardDealerStock('ship').filter(i=>suits(i)&&here(i)&&worth(i)<=1.1*hullWorth(storyFit(1).hull));
  const index=stock.filter(i=>worth(i)>=.95*hullWorth(plan.hull)).sort((a,b)=>shipCost(a)-shipCost(b))[0]??stock.sort((a,b)=>worth(b)-worth(a))[0];
  if(index!=null)return {kind:'ship',index,hull:U.ships[index]};
 }
 if(outboundGunCheck(true))return null;
 if(maxShield()<.8*plan.shield){
  const spec=Hardware.shield.filter(o=>o.family&&hardwareFits(o)&&localHardwareOffer('shield',o)&&!marketRestriction('shield',o)&&
    o.price<=p.credits/2&&shieldStrength(o)>1.25*maxShield()).sort((a,b)=>shieldStrength(b)-shieldStrength(a))[0];
  if(spec)return {kind:'shield',spec};
 }
 return null;
}
function storyRefitNote(){
 const offer=storyRefitOffer();if(!offer)return '';
 const {kind,index,hull,yard,spec}=offer,from=(name,a,b)=>name+' '+num(Math.round(b))+' (yours '+num(Math.round(a))+')';
 let label,text;
 if(kind==='ship'){
  const mine=ship(),name=DisplayNames.text(hull.name),gains=[from('Hull',mine.hull,hull.hull),from('shield',maxShield(),shipShield(hull))];
  if(hull.mounts>mine.mounts)gains.push(from('gun mounts',mine.mounts,hull.mounts));
  if(hull.weaponClass>mine.weaponClass)gains.push('takes heavier guns, up to class '+hull.weaponClass);
  if(hull.cargo<mine.cargo)gains.push('smaller hold, '+from('cargo',mine.cargo,hull.cargo));
  label=yard?'Plot a course to '+DisplayNames.text(yard.port):'See '+name+' in the yard';
  text='<b>'+esc(name)+' · '+num(shipCost(index))+' cr after trade-in.</b> '+esc(gains.join(', '))+'.'+
   (yard?' Sold at '+esc(DisplayNames.text(yard.port))+', '+esc(DisplayNames.text(yard.system))+(yard.jumps?', '+yard.jumps+(yard.jumps===1?' jump':' jumps')+' away':'')+'.':'');
 }else{
  label='See shields';
  text='<b>'+esc(spec.name)+' · '+num(spec.price)+' cr.</b> '+esc(from('Shield',maxShield(),shieldStrength(spec)))+'.';
 }
 const plotted=yard&&(p.refitCourse?.port===yard.port&&routeEnd===yard.system||p.launchTarget===yard.port);
 return '<div class="story-refit" data-story-refit><p class="small">Worth buying before the next chapter</p><p>'+text+'</p><div class="actions">'+
  (plotted?'<span class="small">Course plotted. Launch when you’re ready.</span>':button(label,'storyrefit:'+(kind==='ship'?'ship/'+index:'shield'),'smallBtn'))+button('Not now','refitlater','smallBtn')+'</div></div>';
}
function dismissRefit(){p.refitQuiet=p.chapter;save();stationPage(lastPortTab)}
function storyRefitAction(key){
 const offer=mode==='station'&&storyRefitOffer();
 if(!offer||key!==(offer.kind==='ship'?'ship/'+offer.index:'shield'))return;
 if(offer.kind==='shield'){doAction('armtab:hardware');return}
 if(!offer.yard){doAction('dock:ships');doAction('stock:dealer');doAction('pickware:'+offer.index);return}
 const {system,port}=offer.yard;
 cancelMailCourses();
 if(system===p.system){routeEnd=null;p.launchTarget=port}
 else{routeEnd=system;p.refitCourse={system,port};const e=routeTarget();if(e)focusId=e.id}
 save();notify('Course plotted · '+DisplayNames.text(port)+', '+DisplayNames.text(system));stationPage(lastPortTab);
}
// The route ends at the system. Leave the yard selected for the last leg.
function refitArrival(system){
 const course=p.refitCourse;if(course?.system!==system)return;
 delete p.refitCourse;
 const port=!p.mission&&world.find(e=>e.name===course.port&&['station','planet'].includes(e.kind));
 if(port)focusId=port.id;
}
