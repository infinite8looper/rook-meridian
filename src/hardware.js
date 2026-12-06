'use strict';
// The workshop droppers share the four-second owner interlock of every retail mine (owner_safe_time = 4).
// Without it a mine dropped below about 24 m/s armed inside its own blast radius and struck the ship that laid it.
const Hardware={
 shield:[],
 thruster:[
  {id:'standard',name:'Standard thruster',price:0,tier:1,drain:19,recharge:11,speed:1,description:'Balanced reserve and acceleration.'},
  {id:'endurance',name:'Longburn thruster',price:2600,tier:3,drain:12,recharge:13,speed:.96,description:'Longer burns with a small reduction in top boost speed.'},
  {id:'sprint',name:'Flashpoint thruster',price:4800,tier:5,drain:25,recharge:10,speed:1.23,description:'Fast interception burns consume reserve rapidly.'},
  {id:'advanced',name:'Vector thruster',price:9400,tier:8,drain:14,recharge:16,speed:1.13,description:'Efficient high-output drive for advanced hulls.'}
 ],
 mine:[
  {id:'standard',name:'Anchor proximity dropper',price:0,tier:1,damage:85,radius:64,lifetime:20,speed:0,arming:1.2,ownerSafe:4,description:'Coasts clear of the launcher, then arms. Indiscriminate proximity blast. The owner interlock lasts four seconds.'},
  {id:'seeker',name:'Hound seeker dropper',price:3400,tier:3,damage:65,radius:28,lifetime:25,speed:48,arming:1.2,ownerSafe:4,description:'After arming, tracks the nearest ship within 240 m, including friendlies and, once the four-second owner interlock ends, your own ship.'},
  {id:'heavy',name:'Bastion heavy dropper',price:6200,tier:6,damage:165,radius:45,lifetime:30,speed:0,arming:1.8,ownerSafe:4,description:'Slower-arming heavy charge. Blast can damage any nearby ship. The owner interlock lasts four seconds.'}
 ],
 countermeasure:[
  {id:'standard',name:'Chaff dispenser',price:0,tier:1,radius:300,description:'Releases a short-lived missile lure with 300 m coverage.'},
  {id:'screen',name:'Veil dispenser',price:2800,tier:3,radius:650,description:'Short-lived missile lure with broad 650 m coverage.'},
  {id:'escort',name:'Lantern escort dispenser',price:6500,tier:6,radius:1000,description:'Releases a missile lure covering a formation within 1,000 m.'}
 ]
};
// Retail thrust reservoirs hold 1,000 units, and the power plant supplies 100
// units per second even during a burn. Flight stores reserve as a percentage.
for(const [id,name,price,rank,usage,jacket,description] of [
 ['yard','Slipway thruster',500,1,165,1,'A short, serviceable booster built for the Hearth shipyards.'],
 ['coaster','Sounding thruster',3000,1,150,2,'A second cooling jacket lets coastal patrols stay under thrust longer.'],
 ['tug','Towline thruster',5000,2,133,3,'Three braided return lines recover heat from the tug nozzle.'],
 ['relay','Long Relay thruster',6000,6,125,4,'Four return lines keep the nozzle cool during sustained pursuit.'],
 ['vigil','Vigil issue thruster',100,16,150,2,'A subsidized Night Ferry fitting. Its power draw matches the Sounding.']
]){
 Hardware.thruster.push({id,name,price,tier:1,rank,drain:(usage-100)/10,recharge:10,speed:1,jacket,description});
}
for(const [technology,name,description] of [
 ['graviton','Bulwark','Resists laser, photon and pulse; vulnerable to plasma and particle.'],
 ['molecular','Lattice','Resists plasma and particle; vulnerable to tachyon and neutron.'],
 ['positron','Aurora','Resists tachyon and neutron; vulnerable to laser, photon and pulse.']
])for(let tier=1;tier<=10;tier++)Hardware.shield.push({id:technology+'-'+tier,name:name+' '+tier,technology,tier,price:700+tier*tier*310,capacity:1+(tier-1)*.08,regen:.077+(tier-1)*.002,description});
Hardware.shield.push(...ShieldMarkets.models.values());
OrdnanceMarkets.register(Hardware);
const shieldFallback={id:'balanced',name:'Factory shield',technology:'balanced',capacity:1,regen:.077};
function hullShieldKit(){return p.shipyardFittings&&ShieldMarkets.kit(ship())||shieldFallback}
function hardwareFits(spec,hull=ship()){
 return spec.tier<=hull.weaponClass&&(!spec.frame||spec.frame===ShieldMarkets.casing(hull));
}
function hardwareSpec(type){
 const id=p?.hardware?.[type];
 if(type==='shield'){
  const spec=ShieldMarkets.models.get(id)||Hardware.shield.find(o=>o.id===id);
  return spec&&hardwareFits(spec)?spec:hullShieldKit();
 }
 return Hardware[type]?.find(o=>o.id===id&&hardwareFits(o))||Hardware[type][0];
}
function shieldStrength(spec){return (spec.shieldPoints??(ship().shield*spec.capacity))*(1+.26*p.up.shield)}
function shieldFactor(type,kind){const groups={graviton:[['laser','photon','pulse'],['plasma','particle']],molecular:[['plasma','particle'],['tachyon','neutron']],positron:[['tachyon','neutron'],['laser','photon','pulse']]},g=groups[type];return !g?1:g[0].includes(kind)?.8:g[1].includes(kind)?1.2:1}
function localHardwareOffer(type,spec,system=p.system,port=p.port){
 if(spec.cartridge)return !!spec.rank&&OrdnanceMarkets.stock(system,port)?.has(spec.id)===true;
 if(type==='shield'&&spec.family)return !!spec.rank&&ShieldMarkets.stock(system,port)?.has(spec.family)===true;
 if(type!=='thruster'||!spec.jacket)return true;
 return ThrusterMarkets.stock(port)?.includes(spec.id)===true;
}
function dealerHardwareOffer(type,spec,system=p.system,port=p.port){
 return (spec.family||spec.jacket||spec.cartridge)&&localHardwareOffer(type,spec,system,port);
}
const ordnanceFields={mine:'mines',countermeasure:'cm'};
function cartridgeKey(spec){return spec.cartridge?spec.id:'workshop'}
function ordnanceCount(type,spec){
 return cartridgeKey(hardwareSpec(type))===cartridgeKey(spec)?p[ordnanceFields[type]]||0:p.ordnanceLocker?.[type]?.[cartridgeKey(spec)]||0;
}
function changeFeed(type,spec){
 const previous=cartridgeKey(hardwareSpec(type)),next=cartridgeKey(spec);
 if(previous===next)return;
 const field=ordnanceFields[type],locker=p.ordnanceLocker??={},bins=locker[type]??={};
 bins[previous]=p[field]||0;p[field]=bins[next]||0;delete bins[next];
}
function ordnanceOffer(type,spec){
 const item=cartridges.get(type+'/'+spec.id),offer=roundOffer(item,false);
 const count=Math.min(type==='mine'?3:6,Math.max(0,roundLimit-offer.aboard));
 return {count,price:count*item.price,restriction:offer.reason||(count?'':'Magazine full')};
}
function addStoredRounds(type,spec,count){
 if(cartridgeKey(hardwareSpec(type))===spec.id)p[ordnanceFields[type]]=(p[ordnanceFields[type]]||0)+count;
 else{
  const locker=p.ordnanceLocker??={},bins=locker[type]??={};
  bins[spec.id]=(bins[spec.id]||0)+count;
 }
}
function buyOrdnance(type,id){
 const spec=Hardware[type]?.find(o=>o.id===id);
 if(mode!=='station'||!spec?.cartridge)return false;
 const {count}=ordnanceOffer(type,spec);
 return tradeRounds(type+'/'+id,count);
}
function fitHardware(type,id){
 if(mode!=='station')return false;
 const spec=Hardware[type]?.find(o=>o.id===id);
 if(!spec||!hardwareFits(spec))return false;
 p.hardware=p.hardware||{};
 p.hardwareOwned=p.hardwareOwned||{};
 const owned=p.hardwareOwned[type]||(p.hardwareOwned[type]=[]);
 const issued=type==='shield'&&hullShieldKit().id===id;
 if(!issued&&!owned.includes(id)){
  if(!localHardwareOffer(type,spec))return false;
  const restriction=marketRestriction(type,spec);
  if(restriction){notify(restriction);return false}
  if(p.credits<spec.price)return false;
  p.credits-=spec.price;owned.push(id);
 }
 if(ordnanceFields[type])changeFeed(type,spec);
 p.hardware[type]=id;
 if(type==='shield')p.shield=Math.min(p.shield,maxShield());
 log('Installed · '+spec.name);save();return true;
}
const hardwareSections={shield:'Shield generators',thruster:'Thrusters',mine:'Mine droppers',countermeasure:'Countermeasure dispensers'};
let hardwareSection='shield',hardwareInventory='dealer';
let inspectedHardware=null;
function hardwareDetails(type,o,ammoOnly){
 const equipped=hardwareSpec(type).id===o.id,issued=type==='shield'&&hullShieldKit().id===o.id,owned=issued||p.hardwareOwned?.[type]?.includes(o.id);
 const locked=!hardwareFits(o),wrongFrame=o.frame&&o.frame!==ShieldMarkets.casing(ship()),restriction=owned?'':marketRestriction(type,o);
 const unstocked=!owned&&!localHardwareOffer(type,o);
 const label=equipped?'Installed':wrongFrame?'Requires '+ShieldMarkets.caseNames[o.frame]+' mount':locked?'Hull class '+o.tier+' required':owned?'Install':unstocked?'Dropper unavailable':restriction||num(o.price)+' cr';
 let detail='';
 if(type==='shield'){
  const strength=shieldStrength(o);
  detail=num(Math.round(strength))+' shield points · regenerates '+(strength*o.regen).toFixed(1)+'/s.';
  if(o.rebuild)detail+=' Field drops at 15% · rebuild '+o.rebuild+' s.';
 }
 if(type==='thruster')detail='Full burn '+(100/o.drain).toFixed(1)+' s · recharge '+(100/o.recharge).toFixed(1)+' s.';
 const extras=p.hardwareSpares?.[o.id]||0;
 const spareSale=extras?button('Sell spare ('+extras+') · '+num(Math.floor(o.price*.6))+' cr','sellhardware:'+type+'/'+o.id,'smallBtn'):'';
 const fit=o.jacket?'Universal thruster mount':o.cartridge?'Universal dispenser mount':'Class '+o.tier;
 let rounds='';
 if(o.cartridge){
  const offer=ordnanceOffer(type,o),count=ordnanceCount(type,o);
  rounds='<div class="equiprow"><div><b>'+esc(o.cartridge)+'</b><div class="small">'+count+' rounds aboard · '+Math.round(o.roundPrice).toLocaleString('en-US')+' cr per round</div></div>'+button(offer.restriction||'Buy '+offer.count+' · '+num(offer.price)+' cr','ordnance:'+type+'/'+o.id,'smallBtn','',!!offer.restriction||p.credits<offer.price)+'</div>';
 }
 if(ammoOnly)return '<p>'+esc(o.description)+'</p><p class="small">Fits '+esc(o.name)+'</p>'+rounds;
 return '<div class="equiprow"><div><div class="small">'+esc(fit+' · '+detail)+'</div><div class="small">'+esc(o.description)+'</div><div class="small">'+esc(issued?'Included with this hull':owned?'In your locker':o.cartridge&&!o.rank?'Recover the dropper from a wreck':marketRequirementText(type,o))+'</div></div>'+button(label,'hardware:'+type+'/'+o.id,'smallBtn','',equipped||locked||unstocked||!!restriction||(!owned&&p.credits<o.price))+spareSale+'</div>'+rounds;
}
function hardwareBody(){
 const type=hardwareSection,equipped=hardwareSpec(type),owned=p.hardwareOwned?.[type]||[];
 const issued=type==='shield'?hullShieldKit().id:null;
 const ammunition=!!ordnanceFields[type],ammoOnly=ammunition&&hardwareInventory==='ammo';
 const stock=Hardware[type].filter(o=>{
  if(ammoOnly)return o.cartridge&&(OrdnanceMarkets.stock(p.system,p.port)?.size||ordnanceCount(type,o)>0);
  if(hardwareInventory==='locker')return equipped.id===o.id||issued===o.id||owned.includes(o.id);
  if(hardwareInventory==='workshop')return !o.family&&!o.jacket&&!o.cartridge;
  return dealerHardwareOffer(type,o);
 });
 const item=stock.find(o=>o.id===inspectedHardware)||stock.find(o=>o.id===equipped.id)||stock[0];
 const tabs=Object.entries(hardwareSections).map(([id,label])=>button(label,'hardwaresection:'+id,'smallBtn '+(id===type?'active':''))).join('');
 const inventories='<div class="tabs">'+[['dealer','Dealer stock'],...(ammunition?[['ammo','Ammunition']]:[]),['workshop','Workshop fittings'],['locker','My locker']].map(([id,label])=>button(label,'hardwarestock:'+id,'smallBtn '+(id===hardwareInventory?'active':''))).join('')+'</div>';
 if(!item)return '<div class="tabs">'+tabs+'</div>'+inventories+'<p>No fittings available in this inventory.</p>';
 inspectedHardware=item.id;
 if(ammoOnly)observeCartridge(cartridges.get(type+'/'+item.id),'Dealer inspection');
 else observeHardware(type,item,'Dealer inspection');
 const list=stock.map(o=>'<button class="catalogItem '+(item===o?'active':'')+'" data-action="inspecthardware:'+esc(o.id)+'"><b>'+esc(ammoOnly?o.cartridge:o.name)+'</b><small>'+esc(ammoOnly?ordnanceCount(type,o)+' aboard · '+Math.round(o.roundPrice).toLocaleString('en-US')+' cr/round':equipped.id===o.id?'Installed':issued===o.id?'Hull fitting':owned.includes(o.id)?'In locker':num(o.price)+' cr')+'</small></button>').join('');
 return '<div class="tabs">'+tabs+'</div><div class="retail"><aside class="catalog"><div class="eyebrow">'+esc(ammoOnly?'Ammunition':hardwareSections[type])+'</div>'+inventories+'<div class="catalogList">'+list+'</div></aside><article class="product" data-hardware-inspection><div class="prodhead"><h2>'+esc(ammoOnly?item.cartridge:item.name)+'</h2></div>'+modelViewerControls()+hardwareDetails(type,item,ammoOnly)+'</article></div>';
}
function cargoManifestRow(good,index,count){
 const id='eject-quantity-'+index;
 const slider=!p.port&&count>1?'<input id="'+id+'" data-eject-quantity="'+index+'" type="range" min="1" max="'+count+'" value="1" aria-label="'+esc('Units of '+good.name+' to jettison')+'">':'';
 return '<div class="equiprow manifest-lot"><div><b>'+esc(good.name)+'</b><div class="small">'+count+(count===1?' unit':' units')+'</div>'+
  perishableInfo(good.name,p.cargoAge?.[good.name])+'</div><div class="manifest-eject">'+slider+
  button('Jettison 1','jettison:'+index,'smallBtn','Eject selected cargo into space',!!p.port)+'</div></div>';
}
function cargoPage(){const entries=U.goods.map((g,i)=>[g,i,p.cargo[g.name]||0]).filter(([, ,n])=>n>0);shell('Flight computer','Cargo manifest','<p>'+load()+' / '+holdSize()+' units. Jettisoned cargo remains nearby and can be tractored back with B.</p>'+entries.map(([good,index,count])=>cargoManifestRow(good,index,count)).join('')+(p.mission?.border?.aboard?borderRegister():'')+(p.mission?.prisoner&&arrestJob()?arrestRegister():p.mission?.prisoner?'<div class="equiprow"><b>'+esc(p.mission.source==='story'&&p.mission.index===1?'Ashby · secured escape pod':'Wanted pilot · secured escape pod')+'</b><span>Recovery cradle · deliver to '+esc(step()?.ashbyHandoff?step().targetName:step()?.kind==='custody'?'Slate Reach Command':step()?.custodyCrossing?'Hearth receiving officer':'contract employer')+'</span></div>':'')+(p.mission?.fieldSurvey?.recorder?'<div class="equiprow"><b>Sealed timing recorder</b><span>1 unit · deliver to dispatch</span></div>':'')+(p.mission?.strike?.book?strikeRegister():'')+recoveryCargoBody()+(p.mission?.warrant?.aboard?'<div class="equiprow"><b>Recall dispatch drum</b><span>Original evidence · 1 unit</span></div>':'')+courierCargoBody()+(entries.length||p.mission?.border?.aboard||p.mission?.strike?.book||p.mission?.warrant?.aboard||courierLoad()||p.mission?.recovery?.aboard?.length||p.senetPanels==='aboard'||p.mission?.prisoner||p.mission?.fieldSurvey?.recorder?'':'<p>Your cargo hold is empty.</p>')+(p.senetPanels==='aboard'?'<div class="equiprow"><div><b>Golden Anchor research panels</b><div class="small">Two tablets on the service rails · entrusted to Rook by Mara Senet</div></div></div>':'')+(p.beckfordLedger?'<div class="equiprow"><div><b>Beckford station log</b><div class="small">Recovered from the pressure hull · forty crew signatures</div></div></div>':'')+(p.havenStone?'<div class="equiprow"><div><b>Haven stone</b><div class="small">Personal effects · Kez Marr’s delivery'+(p.havenStone.evidence==='ticket'?' · torn tailor’s ticket':'')+'</div></div></div>':'')+equipmentCargoBody());
 for(const slider of ui.querySelectorAll('[data-eject-quantity]')){
  const button=ui.querySelector('[data-action="jettison:'+slider.dataset.ejectQuantity+'"]');
  slider.oninput=()=>{button.textContent='Jettison '+slider.value};
 }
}
function ejectCommodity(name,quantity,canisterName){
 if(!p||p.port||!['flight','menu'].includes(mode)||!Number.isSafeInteger(quantity)||quantity<1||!(p.cargo[name]>=quantity))return null;
 const pod=add('salvage',canisterName||name+' canister',forwardPoint(-24,14),{good:name,amount:quantity,r:3,scale:2,cargoAge:p.cargoAge?.[name]||0});
 p.cargo[name]-=quantity;
 if(!p.cargo[name]&&p.cargoAge)delete p.cargoAge[name];
 return pod;
}
function jettison(index,quantity=1){
 const good=U.goods[index];if(!good)return false;
 const parcel=ejectCommodity(good.name,quantity);if(!parcel)return false;
 offerPirateParcel(parcel);
 log('Jettisoned · '+quantity+' × '+good.name);save();return true;
}

// Retail generators charge behind the collapsed field. The emitter can engage
// once both the offline timer and the minimum field strength permit it.
// The HUD and pilot saves store a percentage. Retail emitters are measured
// in power units, so the same gun draws a smaller fraction on a larger hull.
function gunPowerPercent(spec,hull){
 return hull&&spec.powerUsage!=null?100*spec.powerUsage/ShieldMarkets.reactor(hull):spec.energy;
}
function reactorRechargePercent(hull){
 const {capacity,recharge}=ShieldMarkets.powerPlant(hull);
 return 100*recharge/capacity;
}
function updateShieldRecovery(dt){
 const spec=hardwareSpec('shield'),max=maxShield();
 if(p.shield>0){p.shieldRecovery=0;delete p.shieldCharge}
 const wait=Math.min(dt,Math.max(0,p.shieldRecovery||0));
 p.shieldRecovery=Math.max(0,(p.shieldRecovery||0)-dt);
 if(!spec.rebuild){
  const charging=dt-wait;
  if(charging>0)p.shield=Math.min(max,p.shield+charging*max*spec.regen);
  return;
 }
 const offline=p.shieldCharge!=null||wait>0&&p.shield<=0,current=offline?Math.min(max,p.shieldCharge||0):p.shield;
 if(current>=max&&!offline)return;
 const draw=1000/ShieldMarkets.reactor(ship()),rate=max*spec.regen;
 const charging=Math.min(dt,(max-current)/rate,flight.energy/draw);
 flight.energy=Math.max(0,flight.energy-charging*draw);
 const strength=Math.min(max,current+rate*charging);
 if(offline&&(p.shieldRecovery>0||strength<=max*spec.threshold)){p.shieldCharge=strength;return}
 p.shield=strength;delete p.shieldCharge;
}
function shieldCollapsed(previous){
 if(previous<=0)return;
 const spec=hardwareSpec('shield');
 if(p.shield>maxShield()*(spec.threshold||0))return;
 if(spec.rebuild){p.shieldCharge=p.shield;p.shield=0}
 p.shieldRecovery=spec.rebuild||10;
 say('Shield failure.','Ship computer');notify('Shields offline · rebuilding',2500);
}
