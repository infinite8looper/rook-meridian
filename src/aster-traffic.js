'use strict';

const asterCarriers=['Kishiro Technologies','Synth Foods','Samura Industries','Universal Shipping','Zoners'];
// Registry goods in the active companies’ and Zoners’ donor lists.
const asterFreightGoods=[
 'Basic Alloy|Beryllium|Boron|Cobalt|Construction Machinery|Consumer Goods|Diamonds|Engine Components|Food Rations|Gold|H-Fuel|High-Temperature Alloy|Hydrocarbons|Luxury Consumer Goods|Mining Machinery|Niobium|Optical Chips|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Hull Panels|Super Alloy|Superconductors|Water',
 'Engine Components|Fertilizer|Food Rations|H-Fuel|Hydrocarbons|Luxury Consumer Goods|Luxury Food|Mining Machinery|Niobium|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Super Alloy|Superconductors|Water',
 'Alien Organisms|Basic Alloy|Boron|Construction Machinery|Consumer Goods|Diamonds|Engine Components|Fertilizer|Food Rations|Gold|H-Fuel|High-Temperature Alloy|Hydrocarbons|Luxury Consumer Goods|Luxury Food|Mining Machinery|MOX|Niobium|Optical Chips|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Light Arms|Silver|Super Alloy|Superconductors|Toxic Waste|Water',
 'Alien Organisms|Basic Alloy|Boron|Construction Machinery|Consumer Goods|Copper|Diamonds|Engine Components|Fertilizer|Food Rations|Gold|H-Fuel|High-Temperature Alloy|Hydrocarbons|Luxury Consumer Goods|Mining Machinery|Niobium|Optical Chips|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Light Arms|Silver|Super Alloy|Superconductors|Water',
 'Artifacts|Alien Organisms|Basic Alloy|Consumer Goods|Engine Components|Fertilizer|Food Rations|H-Fuel|Optical Chips|Optronics|Oxygen|Pharmaceuticals|Polymers|Light Arms|Water'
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
 const speed=leader===e?75:Math.min(115,V.len(leader?.vel||[0,0,0])+.65*gap);
 steerPatrol(e,detour?V.add(e.pos,V.mul(detour,160)):point,speed,dt);
}
function asterLaneEnd(south,gateward){
 const name=(south?'gate:Colorado':'gate:Shikoku')+' → Ames Research Station';
 const start=world.find(e=>e.laneRoute===name&&e.laneForward);
 return gateward?start:getE(start?.mate);
}
function asterTradeLeader(e){return world.find(q=>q.asterTrade&&q.asterGroup===e.asterGroup&&!q.dead)}
function asterPlayerSeat(e){return e.asterCobalt||e.asterHacker||e.asterTrade==='naval'||e.faction==='Zoners'?[0,-50,-105]:e.asterDouble?[26,50,-13]:[55,-40,-80]}
function createAsterTrader(fleet,role,slot,group,double,outbound,pos){
 if(role.startsWith('cobalt-'))return createAsterXeno(role,slot,group,pos);
 if(role==='hole-trader'||role==='hole-guard')return createAsterHacker(role,slot,group,pos);
 const faction=asterCarriers[fleet],zoner=faction==='Zoners',carrier=role==='transport';
 let e;
 if(carrier){
  const gun=U.guns.findIndex(w=>w.registry==='Freight train turret'),aft=U.guns.findIndex(w=>w.registry==='Transport U3 turret');
  const health=Math.round(120*(prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1));
  e=add('traffic','',pos,{model:Models.names.indexOf('Four-pod Transport'),hullIndex:U.ships.findIndex(h=>h.registry==='Humpback'),
   scale:18,r:59,vesselClass:'Four-pod Transport',mooring:'medium',personality:'merchant',health,maxHealth:health,shield:0,maxShield:0,shieldType:'Unshielded freight frame',
   gunSlots:0,fitClass:5,gunIndex:gun,gunLoadout:[],turretLoadout:[gun,gun,gun,gun,aft],launcherIndex:null,disruptorIndex:null,disruptorStock:0,missileStock:0,cmStock:0,mineStock:0,
   t0:slot,slow:0,fire:2});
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
  name:faction+' '+(carrier?'transport':role==='freighter'?'freighter':'escort')+' '+(group+1)+'–'+(slot+1)});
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
function asterTradeGate(e){return laneRoutePort(e.asterOutbound?'gate:Colorado':'gate:Shikoku')}
function flyAsterTrade(e,dt){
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
  e.dead=true;releasePatrolLeader(e);return;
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
 saveVeil19Refineries();saveCobaltClearance();saveLensPorts();saveRift5Ports();if(!chartedAster())return;
 const damaged=world.filter(e=>e.gridRings&&e.laneHull!=null&&e.laneHull<180);
 const cobalt=laneRoutePort('Nome Base'),doors=saveCobaltDoors(cobalt),visitors=saveCobaltVisitors(cobalt);
 const course=asterCivilianFlight()&&!p.port&&flight.localCourse,destination=course&&getE(course.destination);
 if(!p.asterTraffic&&!damaged.length&&!doors&&!visitors.length&&!destination)return;
 const state=p.asterTraffic??={heartbeat:3,next:0};
 if(destination){
  const laneKeys=ids=>ids.map(id=>escortLaneKey(getE(id))).filter(Boolean);
  state.course={kind:destination.kind,name:destination.name,pos:destination.pos.slice(),
   used:laneKeys(course.used),itinerary:laneKeys(course.itinerary)};
 }else delete state.course;
 state.cobaltDoors=doors;state.cobaltVisitors=visitors;state.rings=damaged.map(e=>({key:gridKey(e),hull:e.laneHull,remaining:Math.max(0,(e.disabledUntil||0)-simTime)}));
 const followed=getE(transit?.formation??(flight.autoMode==='formation'?flight.auto:null));
 if(transit?.lane&&transit.e.gridRings&&asterCivilianFlight()&&(!transit.formation||followed?.asterTrade)){
  const {e,gate,path,formation,follow,...motion}=transit;
  state.playerRide={entry:gridKey(e),motion,velocity:flight.vel.slice()};
 }else delete state.playerRide;
 state.follow=followed?.asterTrade?[followed.asterGroup,followed.asterSlot]:null;
 state.coupled=!!(state.follow&&transit?.formation);
 state.ships=world.filter(e=>e.asterTrade&&!e.dead).map(e=>{
  const lane=e.npcLane;
  return {...combatShipSnapshot(e),fleet:asterCarriers.indexOf(e.faction),role:e.asterTrade,slot:e.asterSlot,group:e.asterGroup,double:e.asterDouble,outbound:e.asterOutbound,
   asterGate:e.asterGate,asterLeg:e.asterLeg,asterDestination:e.asterDestination,asterHackerGood:e.asterHackerGood,cobaltGood:e.cobaltGood,harborBay:e.harborBay,cobaltBerth:e.npcPort&&getE(e.npcPort.port)?.name==='Nome Base'?savedNpcBerth(e):undefined,asterVisit:e.asterVisit?{...e.asterVisit}:undefined,guardLeg:e.guardLeg,cargo:{...npcCargo(e)},cargoAge:e.cargoAge,retaliating:e.retaliating,aggressed:e.aggressed,fleeing:e.fleeing,asterRetreatBearing:e.asterRetreatBearing,maxShield:e.maxShield,cruise:e.cruise,missileStock:e.missileStock,mineStock:e.mineStock,mineDelay:e.mineDelay,
   npcLane:lane?{...lane,entry:gridKey(getE(lane.entry)),exit:gridKey(getE(lane.exit))}:null};
 });
 state.mines=world.filter(e=>e.asterMine&&!e.dead).map(e=>({serial:e.asterOwner,...mineFlightRecord(e)}));
}
function restoreAsterTrade(restore,arrival){
 const state=p.asterTraffic;if(!state)return;
 if(!chartedAster()||arrival||!restore){delete p.asterTraffic;return}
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
 const s=p.asterTraffic;if(!s)return;
 const ride=s.playerRide,entry=gridRing(ride?.entry);
 const c=s.course;
 if(c&&asterCivilianFlight()){
  const destinations=world.filter(e=>!e.dead&&!e.docked&&e.kind===c.kind&&e.name===c.name);
  const destination=nearest(destinations,c.pos);
  if(destination){
   const laneIds=keys=>keys.map(escortRing).filter(Boolean).map(e=>e.id);
   flight.localCourse={destination:destination.id,used:laneIds(c.used),itinerary:laneIds(c.itinerary),nextLane:entry?.id??null};
   if(entry)focusId=entry.id;
   else if(!transit)advanceLocalCourse();
  }
 }
 if(entry&&!s.coupled){
  transit={...ride.motion,e:entry,gate:entry.id};
  flight.vel=ride.velocity.slice();flight.speed=V.len(flight.vel);flight.boost=transit.age>0;
  return;
 }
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
