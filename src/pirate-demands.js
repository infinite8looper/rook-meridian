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
 const occupied=Object.values(npcCargo(e)).reduce((sum,n)=>sum+n,0);
 return Math.max(0,(npcHullSpec(e)?.cargo||0)-occupied);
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
