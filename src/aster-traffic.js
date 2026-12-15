'use strict';

const asterCarriers=['Kishiro Technologies','Synth Foods','Samura Industries','Universal Shipping','Zoners','Gateway Shipping'];
// Registry goods in the active companies’ and Zoners’ donor lists.
const asterFreightGoods=[
 'Basic Alloy|Beryllium|Boron|Cobalt|Construction Machinery|Consumer Goods|Diamonds|Engine Components|Food Rations|Gold|H-Fuel|High-Temperature Alloy|Hydrocarbons|Luxury Consumer Goods|Mining Machinery|Niobium|Optical Chips|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Hull Panels|Super Alloy|Superconductors|Water',
 'Engine Components|Fertilizer|Food Rations|H-Fuel|Hydrocarbons|Luxury Consumer Goods|Luxury Food|Mining Machinery|Niobium|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Super Alloy|Superconductors|Water',
 'Alien Organisms|Basic Alloy|Boron|Construction Machinery|Consumer Goods|Diamonds|Engine Components|Fertilizer|Food Rations|Gold|H-Fuel|High-Temperature Alloy|Hydrocarbons|Luxury Consumer Goods|Luxury Food|Mining Machinery|MOX|Niobium|Optical Chips|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Light Arms|Silver|Super Alloy|Superconductors|Toxic Waste|Water',
 'Alien Organisms|Basic Alloy|Boron|Construction Machinery|Consumer Goods|Copper|Diamonds|Engine Components|Fertilizer|Food Rations|Gold|H-Fuel|High-Temperature Alloy|Hydrocarbons|Luxury Consumer Goods|Mining Machinery|Niobium|Optical Chips|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Light Arms|Silver|Super Alloy|Superconductors|Water',
 'Artifacts|Alien Organisms|Basic Alloy|Consumer Goods|Engine Components|Fertilizer|Food Rations|H-Fuel|Optical Chips|Optronics|Oxygen|Pharmaceuticals|Polymers|Light Arms|Water',
 'Gate/Lane Parts'
].map(goods=>goods.split('|'));
const asterWingFitting={hull:'Startracker',frame:1800,armor:1.601613,shield:821,type:'Graviton',guns:[['Flashpoint',2],['Heavy Starbeam',1]],noDisruptor:true,mines:0};
const asterZonerFittings={
 freighter:{hull:'Dromedary',frame:3600,armor:1.17,shield:1539,type:'Molecular',guns:[['Helios',2]],turret:'Helios Turret',launcher:'Javelin',noDisruptor:true,mines:20},
 escort:{hull:'Hawk',frame:3300,armor:1.601613,shield:2884,type:'Molecular',guns:[['Fury 2',3]],launcher:'Slingshot',mines:20},
 wing:{hull:'Startracker',frame:1800,armor:1.601613,shield:1539,type:'Molecular',guns:[['Helios 2',2],['Fury',1]],noDisruptor:true,mines:0}
};
const asterZonerSeats=[[-45,0,-14],[45,0,-14],[-90,0,-26]];
const asterFreightSeats=[[25,-50,38],[-25,-50,37],[74,0,13]];
const asterTradeCenter=asterPoint([-5252,0,16564]),asterTradeYaw=14*Math.PI/180;
const asterNorthCenter=asterPoint([-8100,0,-18397]),asterNorthYaw=173*Math.PI/180;
function insideAsterTrade(pos,south=true){
 const yaw=south?asterTradeYaw:asterNorthYaw,[x,y,z]=V.sub(pos,south?asterTradeCenter:asterNorthCenter),c=Math.cos(yaw),s=Math.sin(yaw);
 return Math.abs(x*c-z*s)<=260&&Math.abs(y)<=260&&Math.abs(x*s+z*c)<=(south?19010:15260);
}
const asterFreeportCenter=asterPoint([-9584,0,-2415]);
function insideAsterFreeport(pos){return dist(pos,asterFreeportCenter)<=4000}
function asterGuardPoint(group,leg,center=asterFreeportCenter){
 const rand=seeded('Aster freeport guard '+group),phase=rand()*Math.PI*2,tilt=rand()*.8-.4;
 const angle=phase+leg*Math.PI/2,radius=1650+rand()*650;
 return V.add(center,[Math.sin(angle)*radius,260+Math.sin(angle+tilt)*310,Math.cos(angle)*radius]);
}
function spawnAsterGuard(state,capacity){
 const count=2+Math.floor(Math.random()*2);
 if(count>capacity)return;
 const group=state.next,port=laneRoutePort('Ames Research Station');
 for(let start=0;start<4;start++){
  const home=asterGuardPoint(group,start),next=(start+1)%4,direction=V.unit(V.sub(asterGuardPoint(group,next),home));
  const yaw=Math.atan2(direction[0],direction[2]),pitch=Math.asin(direction[1]),basis=V.basis(yaw,pitch);
  const seats=Array.from({length:count},(_,i)=>i?mountToWorld(asterZonerSeats[i-1],home,basis,1):home);
  if(seats.some(pos=>asterArrivalExcluded(pos)||dist(pos,flight.pos)<750||world.some(e=>!e.dead&&dist(e.pos,pos)<(e.r||0)+100)))continue;
  state.next++;
  for(const [slot,pos] of seats.entries()){
   const e=createAsterTrader(4,slot?'wing':'escort',slot,group,false,false,pos);
   Object.assign(e,{asterLeg:'guard',guardLeg:next,yaw,pitch,roll:0,vel:V.mul(direction,75),
    name:port.name+' guard '+(group+1)+'–'+(slot+1)});
  }
  return;
 }
}
function updateAsterFreeport(dt){
 if(!chartedAster()||p.port||warp||transit||flight.sequence||!asterCivilianFlight()||!insideAsterFreeport(flight.pos)||insideAsterTrade(flight.pos,false))return false;
 const blocked=asterBattleAtPilot(),state=p.asterTraffic??={wait:15,next:0};state.portWait=(state.portWait??10)-dt;
 if(state.portWait<=0){
  const near=world.filter(e=>isFlightVessel(e)&&!e.dead&&!e.docked&&insideAsterFreeport(e.pos));
  state.portWait=near.some(isHostile)?20:10;
  if(!blocked&&near.length<9){
   const roll=Math.random(),capacity=9-near.length;
   if(roll<.04)spawnAsterGuard(state,capacity);
   else if(roll<.26)spawnAsterPortFreight(state,capacity,false);
   else if(roll<.36)spawnAsterPortFreight(state,capacity,true);
  }
 }
 return true;
}
function flyAsterGuard(e,dt){
 const leader=asterTradeLeader(e);let point;
 if(leader&&leader!==e){
  point=mountToWorld(asterZonerSeats[e.asterSlot-1],leader.pos,V.basis(leader.yaw,leader.pitch,leader.roll),1);
  e.guardLeg=leader.guardLeg;
 }else{
  const center=e.asterCobalt?asterCobaltCenter:e.asterHacker?asterGalileoCenter:asterGateZones[e.asterGate]?.center;
  point=asterGuardPoint(e.asterGroup,e.guardLeg,center);
  if(dist(e.pos,point)<95){e.guardLeg=(e.guardLeg+1)%4;point=asterGuardPoint(e.asterGroup,e.guardLeg,center)}
 }
 const delta=V.sub(point,e.pos),gap=V.len(delta),detour=npcSceneryDetour(e,null,V.unit(delta),gap);
 // Chasing a moving point at full speed made the escorts overshoot
 // and reverse in a single frame. Match the leader's drift and close
 // the last few metres gently, even while the group rounds a corner.
 if(leader&&leader!==e&&!detour){
  followWingSlot(e,dt,asterZonerSeats[e.asterSlot-1],leader,null,40);return;
 }
 delete e.slotLeader;delete e.slotTime;
 const course=detour||V.unit(delta);
 e.vel=V.mix(e.vel,V.mul(course,75),1-Math.exp(-dt*3.2));
 e.pos=V.add(e.pos,V.mul(e.vel,dt));
 alignWingSlot(e,dt,gap,lookAt(e.pos,V.add(e.pos,course)).basis);
}
function asterLaneEnd(south,gateward){
 const name=(south?'gate:Colorado':'gate:Shikoku')+' → Ames Research Station';
 const start=world.find(e=>e.laneRoute===name&&e.laneForward);
 return gateward?start:getE(start?.mate);
}
function asterTradeLeader(e){
 return world.find(q=>q.asterTrade&&q.asterGroup===e.asterGroup&&!q.dead&&
  (!q.deliveryPort||!q.npcPort&&!!q.backhaul===!!e.backhaul));
}
function asterPlayerSeat(e){
 // On the receiving side even a double transport files aft. Leave
 // enough room off the lead hull to accelerate together under cruise.
 if(e.deliveryPort)return [55,-40,-80];
 if(e.asterCobalt||e.asterHacker||e.asterTrade==='naval'||e.faction==='Zoners')return [0,-50,-105];
 return e.asterDouble?[26,50,-13]:[55,-40,-80];
}
function createRegionalTransport(faction,pos,slot){
  const gun=U.guns.findIndex(w=>w.registry==='Freight train turret'),aft=U.guns.findIndex(w=>w.registry==='Transport U3 turret');
  const health=Math.round(120*(prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1));
  return add('traffic','',pos,{model:Models.names.indexOf('Four-pod Transport'),hullIndex:U.ships.findIndex(h=>h.registry==='Humpback'),
   scale:18,r:59,vesselClass:'Four-pod Transport',mooring:'medium',personality:'merchant',health,maxHealth:health,shield:0,maxShield:0,shieldType:'Unshielded freight frame',
   gunSlots:0,fitClass:5,gunIndex:gun,gunLoadout:[],turretLoadout:[gun,gun,gun,gun,aft],launcherIndex:null,disruptorIndex:null,disruptorStock:0,missileStock:0,cmStock:0,mineStock:0,
   faction,t0:slot,slow:0,fire:2});
}
function asterTraderName(fleet,role,group,slot){
 if(asterCarriers[fleet]==='Gateway Shipping')return 'Iven Kett · Windfall';
 const kind=role==='transport'?'transport':role==='freighter'?'freighter':'escort';
 return asterCarriers[fleet]+' '+kind+' '+(group+1)+'–'+(slot+1);
}
function createAsterTrader(fleet,role,slot,group,double,outbound,pos){
 if(role.startsWith('cobalt-'))return createAsterXeno(role,slot,group,pos);
 if(role==='hole-trader'||role==='hole-guard')return createAsterHacker(role,slot,group,pos);
 const faction=asterCarriers[fleet],zoner=faction==='Zoners',carrier=role==='transport';
 let e;
 if(carrier){
  e=createRegionalTransport(faction,pos,slot);
 }else{
  const fit=zoner?asterZonerFittings[role]:role==='escort'?saffronFittings.company:asterWingFitting;
  e=fitSaffronFighter('company',faction,pos,slot,fit);
  if(role==='freighter'){
   e.turretLoadout=Array(5).fill(e.turretLoadout[0]);e.personality='merchant';e.scale=4.8;
  }
 }
 if(carrier||role==='freighter'){
  const seed=hash(faction+'/'+group+'/'+slot),goods=asterFreightGoods[fleet];
  e.cargo={[goods[seed%goods.length]]:64+seed%129};
 }
 return Object.assign(e,{asterTrade:role,asterGroup:group,asterSlot:slot,asterSerial:group*4+slot,asterDouble:double,asterOutbound:outbound,asterLeg:'south',faction,pilotLevel:role==='wing'?7:8,
  name:asterTraderName(fleet,role,group,slot)});
}
function asterWingSeat(e){
 if(e.faction==='Zoners')return asterZonerSeats[e.asterSlot-1];
 if(e.asterDouble&&e.asterSlot===1)return [0,-50,-300];
 return asterFreightSeats[e.asterSlot-(e.asterDouble?2:1)];
}
function asterTradeManifest(zoner){
 const pick=zoner?1:Math.random(),fleet=zoner?4:pick<.26?0:pick<.42?1:pick<.68?2:3;
 const double=!zoner&&Math.random()>=5/8,outbound=Math.random()<.5;
 const roles=zoner?['freighter']:double?['transport','transport']:['transport'];
 if(Math.random()<.5)roles.push('escort');
 const wings=Math.floor(Math.random()*(double?2:3));for(let i=0;i<wings;i++)roles.push('wing');
 return {fleet,double,outbound,roles};
}
function spawnAsterPortFreight(state,capacity,zoner){
 const {fleet,double,outbound,roles}=asterTradeManifest(zoner);
 if(roles.length>capacity)return;
 const port=laneRoutePort('Ames Research Station'),ring=asterLaneEnd(outbound,false);
 if(Math.random()<.5){spawnAsterPortArrival(state,roles,fleet,double,outbound,port);return}
 const frame=berthFrame(port),axis=V.unit(V.sub(ring.pos,frame.exit)),yaw=Math.atan2(axis[0],axis[2]);
 const pitch=Math.asin(axis[1]),basis=V.basis(yaw,pitch);
 // Clear the occupied docking fairway before mixing with the departing
 // freighters. A pilot in formation can follow them to either jump gate.
 for(let trySeat=0;trySeat<8;trySeat++){
  const spread=(trySeat%2?-1:1)*(200+110*trySeat);
  const center=mountToWorld([spread,220+70*trySeat,900+130*trySeat],frame.exit,basis,1);
  const seats=roles.map((role,slot)=>slot?mountToWorld(asterWingSeat({faction:asterCarriers[fleet],asterSlot:slot,asterDouble:double}),center,basis,1):center);
  if(seats.some(pos=>asterArrivalExcluded(pos)||dist(flight.pos,pos)<750||!insideAsterFreeport(pos)||world.some(e=>!e.dead&&!e.docked&&dist(e.pos,pos)<(e.r||0)+140)))continue;
  const group=state.next++;
  for(const [slot,pos] of seats.entries()){
   const e=createAsterTrader(fleet,roles[slot],slot,group,double,outbound,pos);
   Object.assign(e,{asterLeg:'cross',yaw,pitch,vel:V.mul(axis,90)});
  }
  return;
 }
}
// Existing pilot saves use outbound=true for Colorado, regardless of the current lane.
function spawnAsterTrade(state,capacity,south=true,zoner=false,requestPos=flight.pos){
 const {fleet,double,outbound,roles}=asterTradeManifest(zoner),gateward=south===outbound;
 if(roles.length>capacity)return;
 const entry=asterLaneEnd(south,!gateward),exit=asterLaneEnd(south,gateward);
 if(!entry||!exit)return;
 const offline=laneOffline(entry);
 if(offline&&!zoner)return;
 // Corporate ships arrive on the lane. The Zoner formation allows all arrivals,
 // including a cruise approach to the next live relay or a disabled chain.
 const cruising=zoner&&(offline||Math.random()<.5);
 const axis=V.unit(V.sub(exit.pos,entry.pos)),length=dist(entry.pos,exit.pos);
 // Start the traffic already on the lane. File the hulls through the common
 // ring centre with enough separation for the largest frame during deceleration.
 const along=clamp(V.dot(V.sub(requestPos,entry.pos),axis)-1300,1100,length-900);
 const yaw=Math.atan2(axis[0],axis[2]),velocity=V.mul(axis,80),basis=V.basis(yaw);
 let lane,leadAge=0,lead=V.add(V.add(entry.pos,V.mul(axis,along)),V.mul(basis[0],120));
 if(!cruising){
  lane=npcLaneFromEntry({pos:entry.pos,vel:velocity,yaw},entry,exit);
  let low=0,high=lane.duration;
  for(let i=0;i<20;i++){
   const time=(low+high)/2,point=npcLanePose(lane,time).pos;
   if(V.dot(V.sub(point,entry.pos),axis)<along)low=time;else high=time;
  }
  leadAge=Math.max((low+high)/2,1.5*(roles.length-1));
  lead=npcLanePose(lane,leadAge).pos;
 }
 // Immediate draws can choose the same route several times before the world
 // moves. Test each file position, including the trailing transports.
 for(let slot=0;slot<roles.length;slot++){
  const seat=lane?npcLanePose(lane,leadAge-1.5*slot).pos:slot?mountToWorld(asterWingSeat({faction:asterCarriers[fleet],asterSlot:slot,asterDouble:double}),lead,basis,1):lead;
  if(asterArrivalExcluded(seat)||world.some(e=>e.asterTrade&&!e.dead&&!e.docked&&dist(e.pos,seat)<(e.r||0)+60))return;
 }
 const group=state.next++;
 for(const [slot,role] of roles.entries()){
  const e=createAsterTrader(fleet,role,slot,group,double,outbound,entry.pos.slice());
  e.asterLeg=south?'south':'north';e.yaw=yaw;e.pitch=0;e.vel=velocity.slice();
  if(cruising){
   e.pos=slot?mountToWorld(asterWingSeat(e),lead,basis,1):lead;e.cruise=true;e.vel=V.mul(axis,565);continue;
  }
  startNpcLane(e,entry,exit);
  const lane=e.npcLane;lane.age=leadAge-1.5*slot;Object.assign(e,npcLanePose(lane,lane.age));
 }
}
function updateAsterTrade(dt,south=true){
 if(!chartedAster()||p.port||warp||transit&&!transit.lane||flight.sequence||!asterCivilianFlight()||!insideAsterTrade(flight.pos,south)||!south&&asterGateAt(flight.pos)==='Shikoku'||south&&!transit&&insideAsterFreeport(flight.pos))return false;
 const blocked=asterBattleAtPilot(),state=p.asterTraffic??={wait:15,next:0},clock=south?'wait':'northWait';
 state[clock]=(state[clock]??15)-dt;
 if(state[clock]<=0){
  state[clock]=15;
  const occupied=world.filter(e=>isFlightVessel(e)&&dist(e.pos,flight.pos)<3000).length;
  if(!blocked&&occupied<6){
   const roll=Math.random();
   if(roll<(south?.33:.24))spawnAsterTrade(state,6-occupied,south);
   else if(!south&&roll<.35)spawnAsterTrade(state,6-occupied,false,true);
  }
 }
 return true;
}
// Follow one file from Cedar through Verdant, Juniper, Verdant and home.
// A saved call retains the next stop. Only a new crossing changes it.
function asterExchangeGate(e,from){
 if(e.chairRun||e.faction!=='Universal Shipping')return;
 if(from==='Kepler'&&p.system==='Colorado')return 'New York';
 if(from==='Colorado'&&p.system==='New York')return 'Colorado';
}
function asterDeliveryPort(system){
 return {Colorado:'Pueblo Station',Shikoku:'Deshima Station','New York':'Fort Bush',Kepler:'Ames Research Station'}[system];
}
function asterTradeGate(e){
 if(e.chairRun&&e.backhaul)return laneRoutePort('gate:New York');
 return laneRoutePort(e.backhaul?'gate:'+(e.exchangeGate||'Kepler'):e.deliveryPort||(e.asterOutbound?'gate:Colorado':'gate:Shikoku'));
}
function flyAsterTrade(e,dt){
 if(e.deliveryPort){flyAsterDelivery(e,dt);return}
 if(e.asterLeg==='port-inbound'){flyAsterPortVisit(e,dt);return}
 if(e.asterLeg==='gate-entry'){flyAsterGateEntry(e,dt);return}
 if(e.asterLeg==='hole-trade'){flyAsterHoleTrade(e,dt);return}
 if(e.asterLeg==='guard'||e.asterLeg==='gate-guard'||e.asterLeg==='hole-guard'){flyAsterGuard(e,dt);return}
 const gate=asterTradeGate(e),south=e.asterLeg==='south',cross=e.asterLeg==='cross';
 const gateward=south===e.asterOutbound,end=cross?asterLaneEnd(e.asterOutbound,true):asterLaneEnd(south,gateward);
 let target=gate;
 if(south||e.asterLeg==='north'){
  if(dist(e.pos,end.pos)<110){
   e.asterLeg=gateward?'gate':e.asterDestination==='freeport'?'port-inbound':'cross';
   return;
  }
  // A disabled ring released this ship early. Continue to the next healthy
  // ring in the same direction, or finish off-lane if there is none left.
  const ids=end.gridRings,axis=V.unit(V.sub(end.pos,getE(end.mate).pos));
  target=ids.map(getE).filter(r=>V.dot(V.sub(r.pos,e.pos),axis)>-12&&!laneOffline(r))
   .sort((a,b)=>dist(a.pos,e.pos)-dist(b.pos,e.pos))[0]||end;
  if(target!==end&&dist(e.pos,target.pos)<22&&startNpcLane(e,target,end))return;
 }else if(cross){
  target=asterLaneEnd(e.asterOutbound,false);
  if(dist(e.pos,target.pos)<22){
   e.asterLeg=e.asterOutbound?'south':'north';
   if(!laneOffline(target))startNpcLane(e,target,end);
   return;
  }
 }else if(dist(e.pos,gate.pos)<22){
  departAsterFreight(e,gate);return;
 }
 const distance=dist(e.pos,target.pos),leader=asterTradeLeader(e);
 let point=target.pos;
 if((cross||e.asterLeg==='gate'||e.faction==='Zoners')&&leader!==e&&leader?.asterLeg===e.asterLeg&&!leader.npcLane&&distance>400&&dist(leader.pos,point)>380){
  point=mountToWorld(asterWingSeat(e),leader.pos,V.basis(leader.yaw,leader.pitch,leader.roll),1);
 }
 const direction=V.unit(V.sub(point,e.pos));
 const avoid=npcSceneryDetour(e,target,direction,dist(e.pos,point));
 const course=avoid?V.add(e.pos,V.mul(avoid,160)):point;
 advanceNpcCruise(e,dt,!avoid&&distance>650);
 const speed=e.cruise?565:90;
 steerPatrol(e,course,point===target.pos?speed:Math.min(speed*1.2,V.len(leader.vel)+dist(e.pos,point)*.8),dt);
}
function saveAsterTrade(){
 saveAsterDelivery();
 saveVeil19Refineries();saveCobaltClearance();saveLensPorts();saveRift5Ports();if(!chartedAster())return;
 const damaged=world.filter(e=>e.gridRings&&e.laneHull!=null&&e.laneHull<180);
 const cobalt=laneRoutePort('Nome Base'),doors=saveCobaltDoors(cobalt),visitors=saveCobaltVisitors(cobalt);
 const course=asterCivilianFlight()&&!p.port&&flight.localCourse,destination=course&&getE(course.destination);
 if(!p.asterTraffic&&!damaged.length&&!doors&&!visitors.length&&!destination)return;
 const state=p.asterTraffic??={heartbeat:3,next:0};
 if(destination)state.course=surveyedCourseRecord(course,destination);
 else delete state.course;
 state.cobaltDoors=doors;state.cobaltVisitors=visitors;state.rings=damaged.map(e=>({key:gridKey(e),hull:e.laneHull,remaining:Math.max(0,(e.disabledUntil||0)-simTime)}));
 const followed=getE(transit?.formation??(flight.autoMode==='formation'?flight.auto:null));
 if(transit?.lane&&transit.e.gridRings&&asterCivilianFlight()&&(!transit.formation||followed?.asterTrade)){
  state.playerRide=surveyedRideRecord();
 }else delete state.playerRide;
 state.follow=followed?.asterTrade?[followed.asterGroup,followed.asterSlot]:null;
 state.coupled=!!(state.follow&&transit?.formation);
 state.ships=world.filter(e=>e.asterTrade&&!e.dead).map(e=>{
  const lane=e.npcLane;
  return {...combatShipSnapshot(e),fleet:asterCarriers.indexOf(e.faction),role:e.asterTrade,slot:e.asterSlot,group:e.asterGroup,double:e.asterDouble,outbound:e.asterOutbound,
   asterReceiptDue:e.asterReceiptDue,slotWait:e.slotWait,
   asterGate:e.asterGate,asterLeg:e.asterLeg,asterDestination:e.asterDestination,asterHackerGood:e.asterHackerGood,cobaltGood:e.cobaltGood,harborBay:e.harborBay,cobaltBerth:e.npcPort&&getE(e.npcPort.port)?.name==='Nome Base'?savedNpcBerth(e):undefined,asterVisit:e.asterVisit?{...e.asterVisit}:undefined,guardLeg:e.guardLeg,cargo:{...npcCargo(e)},cargoAge:e.cargoAge,retaliating:e.retaliating,aggressed:e.aggressed,fleeing:e.fleeing,asterRetreatBearing:e.asterRetreatBearing,maxShield:e.maxShield,cruise:e.cruise,missileStock:e.missileStock,mineStock:e.mineStock,mineDelay:e.mineDelay,
   npcLane:lane?{...lane,entry:gridKey(getE(lane.entry)),exit:gridKey(getE(lane.exit))}:null};
 });
 state.mines=world.filter(e=>e.asterMine&&!e.dead).map(e=>({serial:e.asterOwner,...mineFlightRecord(e)}));
}
function restoreAsterTrade(restore,arrival){
 if(arrival){
  const onward=p.asterCrossing?.back;
  if(onward?.jump&&onward.system!=='Kepler'&&p.system===onward.system&&arrival.previous===onward.from)
   p.asterCrossing=onward;
  if(!restoreAsterReturn(arrival)){
   restoreAsterDelivery(restore,arrival);
   delete p.asterTraffic;
  }
  receiveAsterDispatches(arrival);
  // A fleeing ship cannot be booked on a new crossing. If there is
  // neither a hull nor a dispatch, open the next sailing at Miri's desk.
  if(p.chairRun?.phase==='flight'&&!chairShip()&&!chairTrace())p.chairRun.phase='lost';
  return;
 }
 restoreAsterDelivery(restore,arrival);
 // Older pilots could arrive on a commission that deferred their booked
 // delivery. Resume at the gate the ship used, even if Rook is now docked.
 if(restore&&p.chairRun?.phase==='flight'&&!chairShip()&&chairTrace()===p.system)
  receiveAsterDispatches(null);
 const state=p.asterTraffic;if(!state)return;
 if(!chartedAster()||!restore){delete p.asterTraffic;return}
 for(const {key,hull,remaining} of state.rings||[]){
  const ring=gridRing(key);if(ring){ring.laneHull=hull;ring.disabledUntil=remaining>0?simTime+remaining:0}
 }
 for(const {fleet,role,slot,group,double,outbound,npcLane,cobaltBerth,...data} of state.ships||[]){
  const e=role==='naval'?createAsterNaval(data.asterGate,slot,group,data.pos):createAsterTrader(fleet,role,slot,group,double,outbound,data.pos);
  Object.assign(e,data);
  if(cobaltBerth)restoreNpcBerth(e,laneRoutePort('Nome Base'),cobaltBerth);
  if(e.asterVisit?.phase==='service')e.docked=e.asterVisit.slot<'E';
  if(e.asterLeg==='guard')e.name=laneRoutePort('Ames Research Station').name+' guard '+(group+1)+'–'+(slot+1);
  if(npcLane){
   const entry=gridRing(npcLane.entry),exit=gridRing(npcLane.exit);
   if(entry&&exit)e.npcLane={...npcLane,entry:entry.id,exit:exit.id};
  }
 }
 const cobalt=laneRoutePort('Nome Base');
 restoreCobaltVisitors(cobalt,state.cobaltVisitors);restoreCobaltDoors(cobalt,state.cobaltDoors);
 const mine=Hardware.mine.find(m=>m.id==='mooring');
 for(const m of state.mines||[])restorePatrolMine(mine,m,m.serial,'aster');
}
function resumeAsterFormation(){
 resumeAsterDelivery();
 const s=p.asterTraffic;if(!s)return;
 const ride=s.playerRide,entry=gridRing(ride?.entry);
 if(s.course&&asterCivilianFlight())resumeSurveyedCourse(s.course,entry);
 if(entry&&!s.coupled){resumeSurveyedRide(ride,entry);return}
 if(!s.follow)return;
 const e=world.find(q=>q.asterGroup===s.follow[0]&&q.asterSlot===s.follow[1]);
 if(!e||isHostile(e))return;
 if(s.coupled&&e.npcLane){
  coupleFormation(e,getE(e.npcLane.entry));
  if(ride){
   Object.assign(transit,ride.motion);
   flight.vel=ride.velocity.slice();flight.speed=V.len(flight.vel);flight.boost=transit.age>0;
  }
 }
 else {flight.auto=e.id;flight.autoMode='formation';focusId=e.id}
}

// Keep a file of the ships that actually crossed while the player held a
// formation berth. A straggler, a wreck or a ship that turned back stays behind.
function asterFreightRecord(e){
 return {...combatShipSnapshot(e),fleet:asterCarriers.indexOf(e.faction),role:e.asterTrade,
  chairRun:e.chairRun,exchangeGate:e.exchangeGate,
  slot:e.asterSlot,double:e.asterDouble,cargo:{...npcCargo(e)},cargoAge:e.cargoAge,
  missileStock:e.missileStock,mineStock:e.mineStock,mineDelay:e.mineDelay,
  retaliating:e.retaliating,aggressed:e.aggressed};
}
function unloadAsterDelivery(e,port){
 // A cargo report is a scan of one load. Keep the hull and fittings
 // through the turn, but require a fresh scan of the outbound manifest.
 if(e.asterTrade==='transport'||e.asterTrade==='freighter'){
  if(e.chairRun)receiveChairRun(e,port);
  signAsterWaybill(e,port);
  log(e.name+' · Cargo delivered to '+port+' · '+npcCargoText(e));
  const regular=CommodityMarkets.stock(p.system,port)||[];
  for(const [name,count] of Object.entries(npcCargo(e))){
   if(regular.includes(name)||count<=0||e.dispatchLag>asterTrafficWindow)continue;
   const receipt=p.asterReceipt??={system:p.system,port,lots:{}};
   const loads=asterLotLoads(receipt.lots[name]);
   loads.push({count,carrier:e.name,away:e.dispatchLag||0});
   receipt.lots[name]=asterLotTotal(loads,e.faction);
   if(!p.port&&!e.dispatchLag)notify(port+' · '+name+' just landed · Available at the commodity dealer');
  }
  receiveAsterLots();
 }
 e.cargo={};e.cargoAge={};delete e.scanReport;e.scanned=false;
}
function loadAsterReturn(e,port){
 e.backhaul=true;e.cargo={};
 if(e.chairRun){e.cargo['Gate/Lane Parts']=p.chairRun.count;return}
 if(e.asterTrade!=='transport'&&e.asterTrade!=='freighter')return;
 const stock=CommodityMarkets.stock(p.system,port.name)||[];
 const goods=asterFreightGoods[asterCarriers.indexOf(e.faction)].filter(g=>stock.includes(g));
 if(goods.length){
  const seed=hash(port.name+'/'+e.hullBirth);
  const requested=e.exchangeGate==='New York'?'Super Alloy':e.exchangeGate==='Colorado'?'Construction Machinery':null;
  e.cargo[goods.includes(requested)?requested:goods[seed%goods.length]]=Math.min(64+seed%129,npcHullSpec(e)?.cargo||192);
 }
 if(e.dispatchLag==null&&mode==='flight'&&dist(e.pos,flight.pos)<2000)
  notify(e.name+' · Loading complete · Join formation for '+DisplayNames.text(e.exchangeGate||'Kepler'));
}
function asterAssemblySeat(e){
 if(e.chairRun)return [-340,-180,420];
 // More than one freight group can be assembling outside the same door.
 // Reserve a separate file for each group until its last ship leaves.
 if(e.musterRow==null){
  const used=new Set();
  for(const q of world){
   if(q.dead||q.formedUp||q.deliveryPort!==e.deliveryPort||q.musterRow==null)continue;
   if(q.asterGroup===e.asterGroup){e.musterRow=q.musterRow;break}
   used.add(q.musterRow);
  }
  if(e.musterRow==null){
   e.musterRow=0;
   while(used.has(e.musterRow))e.musterRow++;
  }
 }
 return [(e.asterSlot%2?-1:1)*(250+210*e.musterRow),110+130*e.asterSlot,340];
}
function steerToAssembly(e,fix,gap,dt){
 // Leave the rail at its actual 35 m/s exit velocity. Blend toward
 // the lateral course and turn the hull with the velocity vector.
 const before=e.vel||[0,0,0],course=V.unit(V.sub(fix,e.pos));
 const speed=V.len(before);
 // Brake along the final straight. v² / 2d brings the ship to rest
 // exactly at its assigned position, even at short frame intervals.
 const brake=speed*speed/(2*gap);
 const after=brake>=45?V.mul(course,Math.max(0,speed-brake*dt)):
  V.mix(before,V.mul(course,75),1-Math.exp(-dt*2.4));
 const move=V.mul(V.add(before,after),dt*.5);
 e.pos=V.len(move)>gap?fix:V.add(e.pos,move);
 e.vel=after;
 const turn=1-Math.exp(-dt*4);
 const facing=V.len(after)>1?after:course;
 e.yaw+=normAngle(Math.atan2(facing[0],facing[2])-e.yaw)*turn;
 e.pitch+=(Math.atan2(facing[1],Math.hypot(facing[0],facing[2]))-e.pitch)*turn;
}
function musterAsterReturn(e,dt){
 if(!e.backhaul||e.formedUp)return false;
 const port=laneRoutePort(e.deliveryPort),b=berthFrame(port,e);
 // Stay clear of the exit and give the next ship time to take its place.
 const seat=asterAssemblySeat(e);
 const fix=mountToWorld(seat,b.exit,b.basis,1);
 const gap=dist(e.pos,fix);
 if(gap>.05){
  steerToAssembly(e,fix,gap,dt);
  return true;
 }
 e.vel=[0,0,0];e.musterTime=(e.musterTime||0)+dt;
 if(e.chairRun&&e.musterTime<35&&flight.auto!==e.id&&!p.chairRun.held)return true;
 if(e.chairRun&&e.musterTime>=6&&!clearChairMuster(e,port))return true;
 const members=world.filter(q=>q.deliveryPort===e.deliveryPort&&q.asterGroup===e.asterGroup&&!q.dead&&!q.formedUp);
 if(e.musterTime>55||members.every(q=>q.musterTime>=6))for(const member of members){
  if(member.musterTime)member.formedUp=true;
 }
 return true;
}
function asterReturnFace(e,gate){
 const axis=V.basis(gate.yaw,gate.pitch,gate.roll)[2];
 const sign=e.returnMouth?.sign??(V.dot(axis,V.sub(e.pos,gate.pos))>0?-1:1);
 return {sign,fix:builtGatePoint(gate,builtGateFacePoint(builtGateDockPoint2,sign))};
}
function enterAsterReturnGate(e,gate,dt,depart=departAsterFreight){
 const {sign,fix}=asterReturnFace(e,gate);
 const mouth=e.returnMouth??={sign};
 advanceNpcCruise(e,dt,false);
 holdBuiltGate(gate,e.pos);
 if(!mouth.aligned){
  const waiting=world.some(q=>q!==e&&!q.dead&&(q.backhaul||q.driftRun?.returning)&&q.returnMouth&&
   (q.returnMouth.aligned||(q.asterSlot??q.patrolSlot)<(e.asterSlot??e.patrolSlot))&&dist(q.pos,fix)<185);
  if(waiting&&dist(e.pos,fix)<230){e.vel=[0,0,0];return}
  if(steerPatrol(e,fix,95,dt))mouth.aligned=true;
  return;
 }
 if(steerPatrol(e,gate.pos,105,dt))depart(e,gate);
}
function followAsterFile(e,lead,dt){
 // Leave the pilot a clear starboard berth as the file turns into a ring.
 const slot=e.asterSlot;
 followWingSlot(e,dt,[slot%2?-94:94,25,-155*slot],lead);
 e.cruise=lead.cruise;e.cruiseCharge=lead.cruiseCharge;
}
function flyAsterDelivery(e,dt){
 if(musterAsterReturn(e,dt))return;
 const lead=asterTradeLeader(e),port=asterTradeGate(e);
 if(e.backhaul&&(e.returnMouth||dist(e.pos,port.pos)<1100)){
  if(e.chairRun&&waitAtChairGate(e,port,dt))return;
  enterAsterReturnGate(e,port,dt);
  return;
 }
 // Hand over to the port's existing orbital approach. A straight
 // course to the door can hit the back wall of the station.
 if(!e.backhaul&&dist(e.pos,port.pos)<port.r+230){
  const following=focusId===e.id&&flight.auto===e.id&&flight.autoMode==='formation';
  if(startNpcPortVisit(e,port,dt)){
   if(following)focusId=port.id;
   return;
  }
 }
 // Hold the freight screen in open space. Each hull needs its own
 // entrance to a lane and its own place in the station queue.
 if(lead&&lead!==e&&!lead.npcPort&&!lead.npcLane&&dist(lead.pos,port.pos)>1100&&
    !e.routeLane&&!e.npcPort&&dist(e.pos,lead.pos)<1800){
  const entry=getE(lead.routeLane);
  if(!entry||dist(entry.pos,lead.pos)>160){
   followAsterFile(e,lead,dt);
   return;
  }
  e.routeLane=entry.id;
 }
 e.routeDestination=port.id;
 updateNpcRoute(e,dt);
}
function departAsterFreight(e,gate){
 if(e.dead)return;
 const leader=getE(flight.auto);
 const following=(!p.mission||e.chairRun&&p.mission.def?.chairPayroll&&p.mission.courier?.aboard)&&!p.port&&!transit&&mode==='flight'&&flight.autoMode==='formation'&&
  leader?.asterTrade&&leader.asterGroup===e.asterGroup&&!isHostile(leader)&&!isHostile(e)&&
  dist(flight.pos,gate.pos)<1100&&surveyedBuiltGate(gate)&&!concordGateRestriction(gate);
 recordAsterDispatch(e,gate);
 if(e.chairRun&&!chairTrace())p.chairRun.phase='lost';
 e.dead=true;releasePatrolLeader(e);
 if(!following)return;
 let run=e.backhaul?p.asterCrossing?.back:p.asterCrossing;
 if(run?.group!==e.asterGroup||run.system!==gate.destination){
  const port=asterDeliveryPort(gate.destination);
  run={group:e.asterGroup,system:gate.destination,from:p.system,port,ships:[]};
  if(e.backhaul){
   if(!p.asterCrossing)return;
   p.asterCrossing.back=run;
  }else p.asterCrossing=run;
 }
 run.ships.push(asterFreightRecord(e));
 // Transfer the pilot only to a ship actually in the gate queue. An
 // escort left fighting kilometres astern must rejoin under its own power.
 const next=getE(flight.auto);
 if(next&&dist(next.pos,gate.pos)<1800)return;
 if(next){
  const queued=world.find(q=>q.asterTrade&&q.asterGroup===run.group&&!q.dead&&!q.npcPort&&
   !!q.backhaul===!!e.backhaul&&!isHostile(q)&&dist(q.pos,gate.pos)<1800);
  if(queued){flight.auto=queued.id;if(focusId===next.id)focusId=queued.id;return}
  flight.auto=null;flight.autoMode=null;
 }
 run.ships.sort((a,b)=>a.slot-b.slot);
 run.jump=true;
 maneuver('dock',gate);
 if(flight.auto===gate.id)notify('Formation crossing · '+run.port+' via '+gate.name+' · Break away for manual flight');
 save();
}
function checkAsterClearance(run){
 const target=transit?.e||getE(flight.auto);
 const cancelled=run.jump?target?.destination!==run.system||!transit&&flight.autoMode!=='dock':
    target?.asterGroup!==run.group||flight.autoMode!=='formation';
 if(!cancelled)return;
 if(run===p.asterCrossing.back)delete p.asterCrossing.back;
 else delete p.asterCrossing;
}
function saveAsterDelivery(){
 const run=p.asterCrossing;if(!run)return;
 if((p.port&&p.port!==run.port||p.mission)&&!chairShip()&&!run.back?.ships.some(e=>e.chairRun)){delete p.asterCrossing;return}
 if(p.system==='Kepler'){
  checkAsterClearance(run);
  if(!transit)run.drive=pilotDriveRecord();
  return;
 }
 if(run.system!==p.system||!run.received){delete p.asterCrossing;return}
 if(run.back)checkAsterClearance(run.back);
 const ships=world.filter(e=>e.deliveryPort===run.port&&!e.dead);
 if(!ships.length&&!run.back?.jump){delete p.asterCrossing;return}
 const follow=getE(transit?.formation??(flight.autoMode==='formation'?flight.auto:null));
 run.follow=follow?.deliveryPort?follow.asterSlot:null;
 run.followGroup=follow?.deliveryPort?follow.asterGroup:null;
 run.meet=flight.autoMode==='goto'&&getE(flight.auto)?.chairMark;
 run.drive=(run.follow!=null||run.back?.jump||run.meet)&&!transit?pilotDriveRecord():null;
 run.ride=transit?.formation&&run.follow!=null?surveyedRideRecord():null;
 snapshotAsterCall(run,ships);
}
function snapshotAsterCall(run,ships){
 run.rings=world.filter(e=>e.kind==='lane'&&e.laneHull!=null&&e.laneHull<180)
  .map(e=>({key:escortLaneKey(e),hull:e.laneHull,remaining:Math.max(0,(e.disabledUntil||0)-simTime)}));
 run.ships=ships.map(e=>{
  const lane=e.npcLane;
  return {...asterFreightRecord(e),group:e.asterGroup,berth:savedNpcBerth(e),backhaul:e.backhaul,musterRow:e.musterRow,musterTime:e.musterTime,formedUp:e.formedUp,returnMouth:e.returnMouth,
   next:escortLaneKey(getE(e.routeLane)),used:(e.routeLaneUsed||[]).map(id=>escortLaneKey(getE(id))),
   lane:lane?{...lane,entry:escortLaneKey(getE(lane.entry)),exit:escortLaneKey(getE(lane.exit))}:null};
 });
}
function restoreAsterDelivery(restore,arrival){
 const run=p.asterCrossing;if(!run)return;
 if(restore&&p.system==='Kepler'&&!run.received)return;
 const port=laneRoutePort(run.port),entering=arrival?.previous===(run.from||'Kepler')&&arrival.e.kind==='gate'&&run.jump;
 const booked=run.ships.some(ship=>ship.chairRun)||run.back?.ships.some(ship=>ship.chairRun);
 if((p.port&&p.port!==run.port||p.mission)&&!booked||!port||p.system!==run.system||!(entering||restore&&run.received)){
  delete p.asterCrossing;return;
 }
 run.received=true;
 restoreAsterCall(run,port,entering);
}
function restoreAsterCall(run,port,entering=false){
 const ships=[];
 for(const {key,hull,remaining} of run.rings||[]){
  const ring=escortRing(key);
  if(ring){ring.laneHull=hull;ring.disabledUntil=remaining>0?simTime+remaining:0}
 }
 for(const [i,record] of run.ships.entries()){
  const {fleet,role,slot,double,berth,next,used,lane,group=run.group,...ship}=record;
  const e=createAsterTrader(fleet,role,slot,group,double,p.system==='Colorado',ship.pos);
  ships.push(e);
  Object.assign(e,ship,{asterLeg:'delivery',deliveryPort:port.name,routeDestination:port.id});
  if(e.backhaul)e.routeDestination=asterTradeGate(e).id;
  if(entering){
   e.exchangeGate=asterExchangeGate(e,run.from);
   // The pilot is last through. The first ship has cleared the ring
   // furthest, with space between the long hulls for the next release.
   const d=200+(run.ships.length-1-i)*230;
   e.pos=mountToWorld([0,0,d],flight.pos,flight.direction,1);
   e.yaw=flight.yaw;e.pitch=flight.pitch;e.roll=flight.roll;
   e.vel=V.mul(flight.direction[2],85);e.cruise=false;e.cruiseCharge=0;
   if(e.scanReport)e.scanReport.destination=port.name;
   continue;
  }
  if(berth)restoreNpcBerth(e,port,berth);
  e.routeLane=escortRing(next)?.id;
  e.routeLaneUsed=(used||[]).map(key=>escortRing(key)?.id).filter(id=>id!=null);
  if(lane){
   const entry=escortRing(lane.entry),exit=escortRing(lane.exit);
   if(entry&&exit)e.npcLane={...lane,entry:entry.id,exit:exit.id};
  }
 }
 return ships;
}
function restoreAsterReturn(arrival){
 const run=p.asterCrossing?.back;
 if(!run?.jump||p.mission||p.system!=='Kepler'||arrival.previous!==p.asterCrossing.system||arrival.e.kind!=='gate')return false;
 // From here the usual Aster traffic save owns these ships. Reserve
 // their number before the gate watch populates the surrounding volume.
 delete p.asterCrossing;
 p.asterTraffic={heartbeat:3,next:run.group+1,rejoin:run.group};
 for(const [i,record] of run.ships.entries()){
  const {fleet,role,slot,double,...ship}=record;
  const pos=mountToWorld([0,0,200+(run.ships.length-1-i)*230],flight.pos,flight.direction,1);
  const e=createAsterTrader(fleet,role,slot,run.group,double,arrival.previous!=='Colorado',pos);
  Object.assign(e,ship,{pos,yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll,vel:V.mul(flight.direction[2],85),
   cruise:false,cruiseCharge:0,asterGate:arrival.previous,asterLeg:'gate-entry',asterDestination:'freeport',asterReceiptDue:true});
  if(e.scanReport)e.scanReport.destination=run.port;
 }
 return true;
}
function finishAsterCrossing(t){
 if(p.system==='Kepler'&&p.asterTraffic?.rejoin!=null){
  const group=p.asterTraffic.rejoin;delete p.asterTraffic.rejoin;
  const lead=world.find(q=>q.asterTrade&&q.asterGroup===group&&!q.dead&&!isHostile(q));
  if(lead&&!t.arrivalOrder)maneuver('formation',lead);
  return;
 }
 const run=p.asterCrossing;
 if(!run?.received||!run.jump||t.e.destination!==(run.from||'Kepler'))return;
 delete run.jump;
 const lead=world.find(e=>e.deliveryPort&&e.asterGroup===run.group&&!e.dead&&!isHostile(e));
 if(!lead||t.arrivalOrder)return;
 maneuver('formation',lead);
 notify('Rejoined '+lead.name+' · '+run.port);
}
function resumeAsterDelivery(){
 const run=p.asterCrossing;
 if(!run||transit)return;
 if(run.meet&&chairMeeting(chairShip())){
  chairRendezvous(chairShip());restoreManualDrive(run.drive);return;
 }
 if(p.system==='Kepler'||run.back?.jump){
  const crossing=run.back||run;
  if(crossing.jump)maneuver('dock',laneRoutePort('gate:'+crossing.system));
  if(!transit)restoreManualDrive(run.drive);
  return;
 }
 if(!run.received||run.follow==null)return;
 const e=world.find(q=>q.deliveryPort&&q.asterGroup===(run.followGroup??run.group)&&q.asterSlot===run.follow);
 if(!e||isHostile(e))return;
 focusId=e.id;
 if(run.ride&&e.npcLane){
  coupleFormation(e,getE(e.npcLane.entry));
  Object.assign(transit,run.ride.motion);
  flight.vel=run.ride.velocity.slice();flight.speed=V.len(flight.vel);flight.boost=true;
 }else{flight.auto=e.id;flight.autoMode='formation';restoreManualDrive(run.drive)}
}
