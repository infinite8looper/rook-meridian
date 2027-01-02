'use strict';

// Silent scan lists from faction_prop.ini, ordered by priority (2, 1, 0),
// then by the original row within each priority. Zero is an eligible low-priority good.
const pirateScanGoods={
 'Corsairs':['Basic Alloy','Construction Machinery','Diamonds','Engine Components','Food Rations','Gold','H-Fuel','MOX','Optronics','Polymers','Hull Panels','Light Arms','Consumer Goods','Fertilizer','Pharmaceuticals','Oxygen','Scrap Metal','Water'],
 'Outcasts':['Alien Organisms','Basic Alloy','Construction Machinery','Engine Components','Fertilizer','Gold','H-Fuel','Luxury Consumer Goods','MOX','Optronics','Polymers','Hull Panels','Light Arms','Consumer Goods','Food Rations','Oxygen','Pharmaceuticals','Scrap Metal','Water'],
 'Red Hessians':['Diamonds','Gold','Luxury Consumer Goods','MOX','Light Arms','Silver','Cobalt','Consumer Goods','Engine Components','Food Rations','H-Fuel','Optronics','Oxygen','Pharmaceuticals','Scrap Metal','Toxic Waste','Water'],
 'Blood Dragons':['MOX','Niobium','Light Arms','Engine Components','Optronics','Consumer Goods','Food Rations','Pharmaceuticals'],
 'Junkers':['Artifacts','Cardamine','Diamonds','Gold','Luxury Consumer Goods','Niobium','Silver','Cobalt','Consumer Goods','Engine Components','H-Fuel','Optronics','Hull Panels','Food Rations','Oxygen','Scrap Metal','Toxic Waste','Water'],
 'Hogosha':['Artifacts','Diamonds','Gold','Niobium','Boron','Engine Components','High-Temperature Alloy','Optronics','Polymers','Hull Panels','Super Alloy','Superconductors','Gate/Lane Parts','Food Rations','H-Fuel','Oxygen','Pharmaceuticals','Water'],
 'Mollys':['Gold','MOX','Light Arms','Mining Machinery','Consumer Goods','Food Rations','H-Fuel','Oxygen','Pharmaceuticals','Water'],
 'Xenos':['MOX','Light Arms','Diamonds','Gold','Food Rations','H-Fuel','Oxygen','Pharmaceuticals','Water'],
 'Bundschuh':['Artifacts','Diamonds','Light Arms','Consumer Goods','Food Rations','H-Fuel','Oxygen','Pharmaceuticals','Water'],
 'Gaians':['Consumer Goods','Food Rations','H-Fuel','Oxygen','Pharmaceuticals','Water'],
 'Lane Hackers':['Artifacts','Cardamine','Diamonds','Gold','Luxury Consumer Goods','Luxury Food','Light Arms','Gate/Lane Parts','H-Fuel','Oxygen','Pharmaceuticals','Water'],
 'Unioners':['Diamonds','MOX','Light Arms','Consumer Goods','Food Rations','H-Fuel','Oxygen','Pharmaceuticals','Water'],
 'Golden Chrysanthemums':['Cardamine','Diamonds','Gold','Luxury Consumer Goods','Luxury Food','Niobium','Silver','Consumer Goods','H-Fuel','Oxygen','Pharmaceuticals','Water'],
 'LWB':['Food Rations','Luxury Food','Consumer Goods','H-Fuel','Oxygen','Pharmaceuticals','Water'],
 'Farmers Alliance':['Basic Alloy','Boron','Engine Components','Gold','High-Temperature Alloy','Optronics','Polymers','Hull Panels','Super Alloy','Consumer Goods','H-Fuel','Oxygen','Pharmaceuticals','Water'],
 'Liberty Rogues':['Artifacts','Cardamine','Diamonds','Gold','Luxury Consumer Goods','Niobium','Silver','Cobalt','Consumer Goods','Engine Components','H-Fuel','Optronics','Pharmaceuticals','Hull Panels','Food Rations','Oxygen','Scrap Metal','Toxic Waste','Water'],
};
// Each free flight has its own timetable. Saving in a trade lane can
// leave a meeting due as soon as the ship is clear of the exit.
function beginRaiderWatch(saved){
 if(p.mission){spawnClock=60;return}
 if(saved?.system===p.system&&Number.isFinite(saved.remaining)&&Number.isSafeInteger(saved.seed)){
  flight.raiderSeed=saved.seed;spawnClock=clamp(saved.remaining,-1,140);return;
 }
 if(!p.port)p.raiderVisit=(p.raiderVisit||0)+1;
 flight.raiderSeed=hash([p.hullRegistry,p.system,p.raiderVisit||0]);
 const roll=seeded('arrival/'+flight.raiderSeed);
 spawnClock=28+16*localProfile.security+roll()*(24+16*localProfile.security);
}
// The next raider's wait starts once the last one is gone. Otherwise a long
// fight uses it up, and a slow ship meets raiders one after another for good.
function raiderInContact(){
 return world.some(e=>e.ambientRaider&&!e.dead&&isHostile(e)&&dist(e.pos,flight.pos)<6000);
}
function savedRaiderClock(){
 if(p.mission||!Number.isSafeInteger(flight.raiderSeed))return {};
 return {raiderClock:{system:p.system,seed:flight.raiderSeed,remaining:Math.max(-1,spawnClock)}};
}
function raiderApproach(roll){
 // Vary the bearing around the pilot's track. Reject a blocked approach
 // instead of materializing inside a dock, relay or asteroid.
 const angle=roll()*Math.PI*2,side=145+roll()*210,ahead=400+roll()*340;
 for(let i=0;i<8;i++){
  const a=angle+i*2.4,point=forwardPoint(ahead,side*Math.cos(a),side*Math.sin(a));
  const clear=world.every(e=>{
   if(e.dead||e.docked||!e.pos)return true;
   if(e.kind==='station'||e.kind==='planet')return segmentGap(flight.pos,point,e.pos)>Math.max(e.r||0,berthOuterRadius(e)||0)+25;
   if(['rock','gate','lane','wreck','installation'].includes(e.kind))return segmentGap(flight.pos,point,e.pos)>(e.r||0)+25;
   return dist(point,e.pos)>(e.r||0)+40;
  });
  if(clear)return point;
 }
 return null;
}
function introduceRaider(){
 if(warp||transit||flight.sequence)return;
 const roll=seeded('bearing/'+flight.raiderSeed);
 const point=raiderApproach(roll);
 flight.raiderSeed=hash('next/'+flight.raiderSeed);
 if(!point){spawnClock=3;return}
 spawnClock=32+localProfile.security*59+roll()*42;
 const en=makeEnemy(point);en.ambientRaider=true;
 if(isHostile(en)){
  if(!target()||target().kind==='traffic')focusId=en.id;
  say(systemRadio('hostile','hostile'),localProfile.rival);
  offerRiftWatch(en);
 }
}
function cargoDemandSlot(e){
 if(e.policeSlot!=null)return e.policeSlot;
 if(!pirateScanGoods[e.faction])return;
 if(e.saffronPatrol)return 'patrol/'+e.patrolSlot;
 if(e.siltRole)return 'silt/'+e.siltSlot;
 if(e.shelfRole&&!e.shelfBerth&&!e.shelfBattery)return 'shelf/'+e.shelfSlot;
 return e.pirateSlot;
}
function pirateWingmate(e,caller){
 if(e.faction!==caller.faction)return false;
 return e.raidGroup?e.raidGroup===caller.raidGroup:
  e.saffronPatrol&&e.saffronPatrol===caller.saffronPatrol&&e.patrolGroup===caller.patrolGroup;
}
function seniorPirate(e){
 const seat=q=>q.patrolPlace??q.siltSlot??q.shelfSlot??q.asterSlot;
 return world.some(q=>!q.dead&&!q.docked&&pirateWingmate(q,e)&&seat(q)<seat(e));
}
function piratePursuer(e){
 const order=p?.policeWatch?.order,caller=flight?.inspector;
 return order?.pirate&&order.phase==='hostile'&&!p.mission&&caller&&!e.dead&&!e.docked&&
  order.pursuers.includes(cargoDemandSlot(e))&&policeReach(caller,shipContactRange);
}
function keepPiratePursuit(order){
 if(!order?.pirate||order.phase!=='hostile')return;
 if(flight.inspector&&world.includes(flight.inspector)&&policeReach(flight.inspector,shipContactRange))return;
 const survivor=world.find(e=>order.pursuers.includes(cargoDemandSlot(e))&&policeReach(e,shipContactRange));
 if(survivor){flight.inspector=survivor;order.slot=cargoDemandSlot(survivor)}
 else clearPoliceOrder();
}
function demandHoldSpace(e){
 const hold=tradeHold(e,npcCargo(e));
 return hold?hold.capacity-hold.used:0;
}
function startPirateDemand(e,watch){
 const good=pirateScanGoods[e.faction].find(name=>p.cargo[name]>0),count=Math.min(p.cargo[good]||0,demandHoldSpace(e));
 if(!count)return false;
 watch.order={pirate:true,slot:cargoDemandSlot(e),faction:e.faction,phase:'demand',good,count,received:0,parcels:[],remaining:30};
 e.cruise=false;e.cruiseCharge=0;flight.inspector=e;
 say('Drop '+count+' × '+DisplayNames.text(good)+' and you can go.',e.name,1);save();return true;
}
function pirateParcels(order){
 return order.parcels.map(name=>world.find(e=>!e.dead&&e.kind==='salvage'&&e.good===order.good&&e.name===name)).filter(Boolean);
}
function pirateOutstanding(order){
 return Math.max(0,order.count-order.received-pirateParcels(order).reduce((sum,e)=>sum+e.amount,0));
}
function offerPirateParcel(parcel){
 const watch=p.policeWatch,order=watch?.order,caller=flight.inspector;
 if(!order?.pirate||order.phase!=='demand'||!caller||!policeReach(caller,shipContactRange)||p.mission||parcel.good!==order.good)return;
 watch.receipt=(watch.receipt||0)+1;
 parcel.name=caller.name+' · cargo transfer '+watch.receipt+' · '+order.good;
 order.parcels.push(parcel.name);
 if(!pirateOutstanding(order))order.phase='collect';
}
function collectPirateOffer(e,order,dt){
 const parcel=pirateParcels(order)[0];
 if(!parcel){
  order.parcels=[];delete order.tow;
  if(order.phase==='collect')order.phase='demand';
  return false;
 }
 if(!reelDemandParcel(e,parcel,order,dt))return true;
 const taken=takeDemandParcel(e,parcel,order.count-order.received);order.received+=taken;
 order.parcels=order.parcels.filter(name=>name!==parcel.name);
 if(order.received>=order.count||!demandHoldSpace(e)){
  log(e.name+' took '+order.received+' × '+order.good);
  notify(e.name+' received '+order.received+' × '+order.good+' · Clear to go');
  clearPoliceOrder();
 }else if(pirateOutstanding(order))order.phase='demand';
 save();return true;
}
