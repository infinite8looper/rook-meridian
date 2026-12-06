'use strict';

const asterGalileoCenter=asterPoint([33697,0,-7286]);
const asterHackerFits=[
 {hull:'Stiletto',frame:4900,armor:1.17,shield:2107,type:'Graviton',guns:[['Hellflurry Mk II',5],['Hellflurry Mk III',1]],turret:'Hellflurry Mk I Turret',mines:20},
 {hull:'Dagger',frame:1800,armor:1.873887,shield:1539,type:'Graviton',guns:[['Hellflurry Mk II',4]],mines:0}
];
const asterHackerGoods=['Cardamine','Consumer Goods','Diamonds','Engine Components','Food Rations','Gold','H-Fuel','Luxury Consumer Goods','Luxury Food','Niobium','Optical Chips','Optronics','Oxygen','Pharmaceuticals','Light Arms','Silver','Super Alloy','Superconductors','Gate/Lane Parts','Water'];

function insideAsterGalileo(pos){return dist(pos,asterGalileoCenter)<=4000}
function chooseAsterHackerFreight(port){
 const stock=CommodityMarkets.stock(p.system,port.name)||[];
 const goods=asterHackerGoods.filter(good=>stock.includes(good));
 return goods[Math.floor(Math.random()*goods.length)];
}
function loadAsterHacker(e){
 // The stock one-good cargo pick reserves its first unit before the 80% share replaces its count.
 const count=Math.floor(.8*U.ships[e.hullIndex].cargo)-1;
 e.cargo=e.asterHackerGood?{[e.asterHackerGood]:count}:{};e.cargoAge={};
}
function createAsterHacker(role,slot,group,pos){
 const e=fitSaffronFighter('pirate','Lane Hackers',pos,slot,asterHackerFits[slot?1:0]);
 Object.assign(e,{asterHacker:true,asterTrade:role,asterSlot:slot,asterGroup:group,asterSerial:4*group+slot,
  pirateSlot:'aster/'+(4*group+slot),raidGroup:'aster/'+group,pilotLevel:slot?8:9,
  name:'Galileo '+(role==='hole-guard'?'watch':'trader')+' '+(group+1)+'–'+(slot+1)});
 return e;
}
function spawnAsterGalileo(state,capacity,guard){
 const count=guard?2+Math.floor(Math.random()*2):1;
 if(count>capacity)return;
 const hole=laneRoutePort('hole:Galileo'),port=laneRoutePort('Ames Research Station'),group=state.next;
 const portward=!guard&&Math.random()<.5,tradeAxis=V.unit(V.sub(port.pos,hole.pos));
 for(let i=0;i<8;i++){
  const leg=(i+1)%4;
  const home=guard?asterGuardPoint(group,i%4,asterGalileoCenter):V.add(hole.pos,V.mul(tradeAxis,(portward?160:1900)+i*170));
  const next=guard?asterGuardPoint(group,leg,asterGalileoCenter):portward?port.pos:hole.pos;
  const axis=V.unit(V.sub(next,home)),yaw=Math.atan2(axis[0],axis[2]),pitch=Math.asin(axis[1]),basis=V.basis(yaw,pitch);
  const seats=Array.from({length:count},(_,slot)=>slot?mountToWorld(asterZonerSeats[slot-1],home,basis,1):home);
  if(seats.some(pos=>dist(pos,flight.pos)<750||!insideAsterGalileo(pos)||world.some(q=>!q.dead&&!q.docked&&dist(q.pos,pos)<(q.r||0)+100)))continue;
  state.next++;
  for(const [slot,pos] of seats.entries()){
   const e=createAsterHacker(guard?'hole-guard':'hole-trader',slot,group,pos);
   Object.assign(e,{asterLeg:guard?'hole-guard':'hole-trade',guardLeg:guard?leg:undefined,asterDestination:portward?'freeport':'Galileo',
    yaw,pitch,roll:0,vel:V.mul(axis,guard?75:90)});
   if(!guard){
    e.asterHackerGood=chooseAsterHackerFreight(port);
    if(!portward)loadAsterHacker(e);
   }
  }
  return;
 }
}
function updateAsterGalileo(dt){
 if(!chartedAster()||p.port||p.mission||transit||warp||flight.sequence||!insideAsterGalileo(flight.pos))return;
 const state=p.asterTraffic??={wait:15,next:0};
 state.galileoWait=(state.galileoWait??10)-dt;
 if(state.galileoWait>0)return;
 state.galileoWait=10;
 let near=0,foes=0;
 for(const e of world)if(isFlightVessel(e)){
  if(insideAsterGalileo(e.pos))near++;
  if(dist(e.pos,flight.pos)<=2500&&isHostile(e))foes++;
 }
 // All candidates are unlawful. The zone's four-lawful restriction cannot exclude a Hacker.
 if(near>=9||foes>=4||!foes&&state.gateRelief>0)return;
 const roll=Math.random();
 if(roll<.65)spawnAsterGalileo(state,9-near,roll<.24);
}
function flyAsterHackerTrade(e,dt){
 const portward=e.asterDestination==='freeport',at=laneRoutePort(portward?'Ames Research Station':'hole:Galileo');
 const delta=V.sub(at.pos,e.pos),gap=V.len(delta);
 if(portward&&gap<1200){e.asterLeg='port-inbound';return}
 if(!portward&&gap<22){e.dead=true;releasePatrolLeader(e);return}
 const detour=npcSceneryDetour(e,at,V.unit(delta),gap);
 e.cruise=!detour&&!e.cruiseDisabled&&gap>650;
 steerPatrol(e,detour?V.add(e.pos,V.mul(detour,160)):at.pos,e.cruise?565:90,dt);
}
