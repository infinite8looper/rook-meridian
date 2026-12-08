'use strict';

// In order: Bowex, BMM, Gateway, Universal Shipping, Planetform and Orbital Spa.
// The faction row is conditional on the trade-transport encounter ticket.
const ironmereCompanies=['ironmereCourier','ironMiner','ironGateway','universal','ironPlanetform','ironOrbital'];
Object.assign(saffronFactions,{ironGateway:'Gateway Shipping',ironPlanetform:'Planetform, Inc.',ironOrbital:'Orbital Spa and Cruise'});
const ironmereTransportMix=[[25,25,25,25,0],[29,0,29,29,14],[25,25,25,25,0],[24,17,24,24,12],[29,0,29,29,14]];
const ironmereFreighterMix=[[33,33,33,0,0],[40,0,40,0,20],[33,33,33,0,0],[31,22,31,0,16],[40,0,40,0,20]];
const ironmereGoods=[
 'Alien Organisms|Basic Alloy|Beryllium|Boron|Construction Machinery|Consumer Goods|Diamonds|Engine Components|Fertilizer|Food Rations|Gold|H-Fuel|High-Temperature Alloy|Hydrocarbons|Luxury Consumer Goods|Luxury Food|Mining Machinery|MOX|Niobium|Optical Chips|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Hull Panels|Light Arms|Super Alloy|Superconductors|Toxic Waste|Water',
 'Basic Alloy|Beryllium|Boron|Consumer Goods|Food Rations|Gold|H-Fuel|Hydrocarbons|Mining Machinery|MOX|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Super Alloy|Superconductors|Toxic Waste|Water',
 'Alien Organisms|Basic Alloy|Beryllium|Cobalt|Construction Machinery|Consumer Goods|Copper|Engine Components|Fertilizer|Food Rations|Gold|H-Fuel|High-Temperature Alloy|Hydrocarbons|Mining Machinery|Niobium|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Silver|Super Alloy|Superconductors|Terraforming Gases|Water',
 hudsonCargoLists.universal,'Alien Organisms|Construction Machinery|Consumer Goods|Food Rations|H-Fuel|Mining Machinery|Oxygen|Pharmaceuticals|Silver|Terraforming Gases|Water',
 'Consumer Goods|Food Rations|H-Fuel|Luxury Consumer Goods|Luxury Food|Oxygen|Pharmaceuticals|Water'
].map(s=>s.split('|'));
// FindTargetBase selects among the far system's MBase factions (including
// residents who never issue contracts). Store its choice in the trade order.
const ironmereGateMarkets=[
 ['New London','Southampton Shipyard','Battleship Fens'],['New London','Southampton Shipyard','Thames Outpost'],
 ['New London','Southampton Shipyard','Kensington Shipping Platform'],['New London','Southampton Shipyard','Waterloo Station'],
 ['New London','Canterbury Station','Kensington Shipping Platform'],['New London']
];
function ironmereMarket(stop,company){
 if(stop==='gate:New London'){const bases=ironmereGateMarkets[company];return bases[Math.floor(Math.random()*bases.length)]}
 if(stop==='gate:Cortez')return [2,4].includes(company)?'Curacao':null;
 return stop;
}
function ironmereManifest(route,stops){
 const i=ironmereCompanies.indexOf(route.fleet),from=ironmereMarket(stops[0],i),to=ironmereMarket(stops.at(-1),i);
 const markets=[from,to].map(port=>port?CommodityMarkets.freight(port):null);
 const allowed=ironmereGoods[i],sale=markets.map(m=>allowed.filter(g=>m?.sale.includes(g))),demand=markets.map(m=>allowed.filter(g=>m?.demand.includes(g)));
 const choose=a=>a[Math.floor(Math.random()*a.length)];
 const main=sale[0].filter(g=>demand[1].includes(g)),resale=demand[0].filter(g=>demand[1].includes(g));
 let good=null,back=null;
 if(main.length||resale.length)good=choose(main.length?main:resale);
 else if(sale[1].length)back=choose(sale[1]);
 else if(sale[0].length||demand[0].length)good=choose(sale[0].length?sale[0]:demand[0]);
 else good=choose(demand[1].length?demand[1]:allowed);
 return {from,to,good,back};
}
// FitCargoToHold reserves the first unit before dividing the remaining hold among picks.
function ironmereCargoLoad(e,good){return good?{[good]:Math.floor(e.npcHull.cargo*.8)-1}:{}}
function ironmereLaneManifest(zone,lane,kind='transport'){
 if(kind==='armored'){
  const senior=Math.random()<.5;
  return {route:ironmereCommercialRoute(lane,'ironOrbital',1,senior,kind),count:1+Number(senior)+Math.floor(Math.random()*3)};
 }
 const light=kind==='freighter',weights=(light?ironmereFreighterMix:ironmereTransportMix)[ironmereLaneZones.indexOf(zone)];
 let draw=Math.random()*weights.reduce((a,b)=>a+b,0);
 const fleet=ironmereCompanies[weights.findIndex(w=>w>0&&(draw-=w)<0)];
 const singleChance=light?.5:5/8;
 const carriers=Math.random()<singleChance?1:2,senior=Math.random()<.5;
 return {route:ironmereCommercialRoute(lane,fleet,carriers,senior,kind),count:carriers+Number(senior)+Math.floor(Math.random()*(light||carriers===1?3:2))};
}
function ironmereCommercialRoute(lane,fleet,carriers,senior,kind='transport'){
 const key='br02/lane-'+kind+'/'+[lane.first,fleet,carriers,Number(senior)].join('/');
 const saved=ironmereFreightSurvey.byKey.get(key);if(saved)return saved;
 const base=ironmereConvoyRoute(kind==='armored'?'transport':kind,carriers,senior);
 const route={...base,key,tradeLane:lane,commercial:true,fleet,
  name:saffronFactions[fleet]+' freight flight',legs:[lane.rings.filter((_,i)=>i===0||i===lane.rings.length-1).map(([x,z])=>[x,0,z])]};
 if(kind==='armored')Object.assign(route,{freightKind:kind,carrierRadius:38,build:ironmereOrbitalShip,
  // Positions relative to the lead's (7.2,0,40) source formation seat.
  wingOffsets:[[0,0,0],[38.4,0,84.4],[-37.2,0,84.4],[84,0,53.2]],playerSlot:[38.4,-12,-30]});
 ironmereFreightSurvey.byKey.set(key,route);return route;
}
function ironmereOrbitalShip(route,pos,slot,seat){
 if(seat)return ironmereTradeShip(route,pos,slot,seat);
 return createIronmereArmoredHull(saffronFactions[route.fleet],pos,slot);
}
for(const lane of ironmereFreightLanes)for(const senior of [true,false])ironmereCommercialRoute(lane,'ironOrbital',1,senior,'armored');
for(const lane of ironmereTradeLanes)for(const fleet of ironmereCompanies.slice(0,5))
 for(const n of [1,2])for(const senior of [true,false]){
  ironmereCommercialRoute(lane,fleet,n,senior);
  if(fleet!=='universal')ironmereCommercialRoute(lane,fleet,n,senior,'freighter');
 }

// Root-part medium mooring hardpoints and their outward DockPoint02 directions.
// The third value is the original outer approach distance from that mount.
const ironmereMoorLayouts={
 'Birmingham Station':[[[-32.74,119.19,.07],[-1,0,0],454.86],[[1.18,119.19,33.88],[0,0,1],454.82],[[1.18,119.19,-33.8],[0,0,-1],454.9]],
 'Sheffield Station':[-437.18,-291.91,-146.30,146.23,291.55,437.20].map(x=>[[x,-183.30,105.61],[0,0,1],550.29])
};
function ironmereMoorPort(port){return p?.system==='Manchester'&&p.ironmereCommercialSurvey&&Object.hasOwn(ironmereMoorLayouts,port.name)}
function ironmereMoorShip(port,e){return ironmereMoorPort(port)&&e?.hudsonOrder?.job==='transport'&&!!e.hudsonOrder.freight}
function ironmereMoorSlot(port,e){
 const slots=ironmereMoorLayouts[port.name],other=world.filter(s=>s!==e&&!s.dead&&s.npcPort?.port===port.id&&s.hudsonOrder?.freight);
 const first=(e.patrolSlot||0)%slots.length;
 for(let j=0;j<slots.length;j++){
  const i=(j+first)%slots.length;
  if(!other.some(s=>s.hudsonOrder.moor===i))return i;
 }
 return first;
}
function ironmereMoorFrame(port,slot,craft=null){
 const [local,bearing,approach]=ironmereMoorLayouts[port.name][slot],rotation=V.basis(port.yaw,port.pitch,port.roll);
 const mouth=mountToWorld(local,port.pos,rotation,1),axis=worldWeaponAxis(bearing,rotation),basis=lookAt([0,0,0],axis,rotation[1]).basis;
 const socket=craft?freightSocket(craft):null,nose=socket?.reach||0;
 const offset=socket?V.sub(V.mul(basis[0],socket.seat[0]),V.mul(basis[1],socket.seat[1])):[0,0,0];
 return {planet:false,basis,axis,origin:mouth,mouth,mouthRadius:nose+18,body:0,inside:V.add(mouth,V.add(offset,V.mul(axis,nose))),
  exit:V.add(mouth,V.mul(axis,approach)),bound:6,scale:1,mesh:null,slot};
}
function visitIronmereMoors(port,r){
 const rotation=V.basis(port.yaw,port.pitch,port.roll);
 for(const [i,[local]] of ironmereMoorLayouts[port.name].entries()){
  const b=ironmereMoorFrame(port,i),root=mountToWorld([0,Math.sign(local[1])*Math.min(28,port.scale*.5),0],port.pos,rotation,1);
  const mast=mountToWorld([local[0]*.88,local[1],0],port.pos,rotation,1);
  for(const [j,[from,to]] of [[root,mast],[mast,b.mouth]].entries()){
   const span=dist(from,to);if(span<1)continue;
   r.mesh('Ironmere freight arm '+port.name+i+'-'+j,()=>Landmarks.freightCoupler(span/2.5),from,2.5,lookAt(from,to).basis);
  }
  const clamped=world.some(e=>!e.dead&&e.npcPort?.port===port.id&&e.npcPort.phase==='docked'&&e.hudsonOrder?.moor===i);
  visitFreightJaws(r,'Ironmere medium jaw',b.mouth,b.basis,3,clamped?1:0);
 }
}
function ironmereDockArrival(request,route,sites){
 const lane=route.tradeLane,small=route.freightKind==='freighter'||route.freightKind==='armored';
 if(small&&request.arrival)return;
 const ends=[lane.from,lane.to];
 const kingston=route.freightKind==='armored'&&lane===verdantIceLane&&p.ironmereKingstonSurvey;
 if(kingston)ends.push('Kingston Border Station');
 if(kingston&&Math.random()<.5)ends.reverse();
 for(const name of ends){
  const outward=name!==lane.to;
  const port=laneRoutePort(name);if(!port)continue;
  const gate=port.kind==='gate';
  if(gate&&request.arrival||!gate&&name!=='Kingston Border Station'&&!ironmereMoorPort(port))continue;
  const d=dist(port.pos,request.pos);
  const withinRange=small?d<=2700:request.arrival?d<=3500:d>=3500&&d<=4000;
  if(!withinRange||sites.some(at=>dist(at,port.pos)<10000))continue;
  if(gate){
   const b=V.basis(port.yaw,port.pitch,port.roll),pos=solarReleasePosition(port,b);
   if(world.some(e=>e!==port&&!e.dead&&!e.docked&&dist(e.pos,pos)<(e.r||0)+route.carrierRadius))continue;
   return {...hudsonGroupAt(route,pos,V.mul(b[2],-1),1),outward,fromGate:true};
  }
  if(small){
   if(portCorridorBusy(port)||world.some(e=>e.docked&&e.npcPort?.port===port.id&&!ironmereMoorShip(port,e)))continue;
   return {...hudsonGroupAt(route,port.pos,V.basis(port.yaw)[2],1),outward,dock:port};
  }
  const slot=ironmereMoorSlot(port,{patrolSlot:0});
  if(world.some(e=>!e.dead&&e.npcPort?.port===port.id&&e.hudsonOrder?.moor===slot))continue;
  return {...hudsonGroupAt(route,port.pos,V.basis(port.yaw)[2],1),outward,dock:port,slot};
 }
}
function ironmereLaunchFromPort(e,group){
 const {dock:port,slot}=group;
 Object.assign(e.hudsonOrder,{...(slot!=null?{moor:slot}:{}),departingMoor:true,lane:false});
 const frame=berthFrame(port,e);e.docked=slot==null;
 Object.assign(e,{pos:frame.inside,vel:[0,0,0],cruise:false,cruiseCharge:0,yaw:Math.atan2(-frame.axis[0],-frame.axis[2]),pitch:-Math.asin(frame.axis[1]),roll:-deckRoll(frame.basis),
  npcPort:{port:port.id,committed:true,ticket:++portQueueTicket,phase:'launchqueue',age:0,duration:0,axis:frame.axis,berthRoute:{frame}}});
}
