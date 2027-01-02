'use strict';

const asterGalileoCenter=asterPoint([33697,0,-7286]);
const asterHackerFits=[
 {hull:'Stiletto',frame:4900,armor:1.17,shield:2107,type:'Graviton',guns:[['Hellflurry Mk II',5],['Hellflurry Mk III',1]],turret:'Hellflurry Mk I Turret',mines:20},
 {hull:'Dagger',frame:1800,armor:1.873887,shield:1539,type:'Graviton',guns:[['Hellflurry Mk II',4]],mines:0}
];
const asterHackerGoods=['Cardamine','Consumer Goods','Diamonds','Engine Components','Food Rations','Gold','H-Fuel','Luxury Consumer Goods','Luxury Food','Niobium','Optical Chips','Optronics','Oxygen','Pharmaceuticals','Light Arms','Silver','Super Alloy','Superconductors','Gate/Lane Parts','Water'];

const asterGalileoPocket={center:asterGalileoCenter,radius:4000,port:'Ames Research Station',hole:'Galileo',inbound:'freeport',
 clock:'galileoWait',relief:'gateRelief',battle:4,goods:asterHackerGoods,freight:'asterHackerGood',create:createAsterHacker,
 encounters:[['hole-guard',.24],['hole-trader',.65]]};
function insideAsterGalileo(pos){return dist(pos,asterGalileoCenter)<=4000}
function chooseAsterHoleFreight(port,list){
 const stock=CommodityMarkets.stock(p.system,port.name)||[];
 const goods=list.filter(good=>stock.includes(good));
 return goods[Math.floor(Math.random()*goods.length)];
}
function loadAsterHoleFreight(e){
 // The stock one-good cargo pick reserves its first unit before the 80% share replaces its count.
 const count=Math.floor(.8*U.ships[e.hullIndex].cargo)-1;
 const good=e.asterHackerGood??e.cobaltGood;
 e.cargo=good?{[good]:count}:{};e.cargoAge={};
}
function createAsterHacker(role,slot,group,pos){
 const e=fitSaffronFighter('pirate','Lane Hackers',pos,slot,asterHackerFits[slot?1:0]);
 Object.assign(e,{asterHacker:true,asterTrade:role,asterSlot:slot,asterGroup:group,asterSerial:4*group+slot,
  pirateSlot:'aster/'+(4*group+slot),raidGroup:'aster/'+group,pilotLevel:slot?8:9,
  name:'Galileo '+(role==='hole-guard'?'watch':'trader')+' '+(group+1)+'–'+(slot+1)});
 return e;
}
function spawnAsterHoleGroup(zone,state,capacity,role){
 const guard=role==='hole-guard'||role==='cobalt-guard',scout=role==='cobalt-scout',wander=guard||scout;
 const count=guard?2+Math.floor(Math.random()*2):scout&&Math.random()>=3/7?2:1;
 if(count>capacity)return;
 const hole=laneRoutePort('hole:'+zone.hole),port=laneRoutePort(zone.port),group=state.next,center=zone.center;
 const portward=!wander&&Math.random()<.5,tradeAxis=V.unit(V.sub(port.pos,hole.pos));
 for(let i=0;i<8;i++){
  const leg=(i+1)%4;
  const home=wander?asterGuardPoint(group,i%4,center):V.add(hole.pos,V.mul(tradeAxis,(portward?160:1900)+i*170));
  const next=wander?asterGuardPoint(group,leg,center):portward?port.pos:hole.pos;
  const axis=V.unit(V.sub(next,home)),yaw=Math.atan2(axis[0],axis[2]),pitch=Math.asin(axis[1]),basis=V.basis(yaw,pitch);
  const seats=Array.from({length:count},(_,slot)=>slot?mountToWorld(asterZonerSeats[slot-1],home,basis,1):home);
  if(seats.some(pos=>asterArrivalExcluded(pos)||dist(pos,flight.pos)<750||dist(pos,center)>zone.radius||world.some(q=>!q.dead&&!q.docked&&dist(q.pos,pos)<(q.r||0)+100)))continue;
  state.next++;
  for(const [slot,pos] of seats.entries()){
   const e=zone.create(role,slot,group,pos);
   Object.assign(e,{asterLeg:wander?'hole-guard':'hole-trade',guardLeg:wander?leg:undefined,
    asterDestination:portward?zone.inbound:zone.hole,yaw,pitch,roll:0,vel:V.mul(axis,wander?75:90)});
   if(!wander){
    e[zone.freight]=chooseAsterHoleFreight(port,zone.goods);
    if(!portward)loadAsterHoleFreight(e);
   }
  }
  return;
 }
}
function updateAsterHoleTraffic(dt){
 if(!chartedAster()||p.port||transit||warp||flight.sequence||!asterCivilianFlight())return;
 const zone=insideAsterCobalt(flight.pos)?asterCobaltPocket:insideAsterGalileo(flight.pos)?asterGalileoPocket:null;
 if(!zone)return;
 const blocked=asterBattleAtPilot(),state=p.asterTraffic??={wait:15,next:0},clock=zone.clock;
 state[clock]=(state[clock]??10)-dt;
 if(state[clock]>0)return;
 state[clock]=10;
 let near=0,foes=0;
 for(const e of world)if(isFlightVessel(e)){
  if(dist(e.pos,zone.center)<=zone.radius)near++;
  if(dist(e.pos,flight.pos)<=2500&&isHostile(e))foes++;
 }
 // Both tables contain only unlawful candidates. Neither reaches the four-lawful restriction.
 if(blocked||near>=9||foes>=zone.battle||!foes&&state[zone.relief]>0)return;
 const roll=Math.random(),draw=zone.encounters.find(([,upper])=>roll<upper);
 if(draw)spawnAsterHoleGroup(zone,state,9-near,draw[0]);
}
function flyAsterHoleTrade(e,dt){
 const zone=e.asterCobalt?asterCobaltPocket:asterGalileoPocket,portward=e.asterDestination===zone.inbound;
 const at=laneRoutePort(portward?zone.port:'hole:'+zone.hole);
 const delta=V.sub(at.pos,e.pos),gap=V.len(delta);
 if(portward&&e.asterCobalt&&gap<720){startNpcPortVisit(e,at,dt);return}
 if(portward&&!e.asterCobalt&&gap<1200){e.asterLeg='port-inbound';flyAsterPortVisit(e,dt);return}
 if(!portward&&gap<22){e.dead=true;releasePatrolLeader(e);return}
 const detour=npcSceneryDetour(e,at,V.unit(delta),gap);
 advanceNpcCruise(e,dt,!detour&&gap>650);
 steerPatrol(e,detour?V.add(e.pos,V.mul(detour,160)):at.pos,npcCruisePace(e,90,565,dt,detour?Infinity:gap-650),dt);
}
