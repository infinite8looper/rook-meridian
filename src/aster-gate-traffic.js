'use strict';

const asterGateZones={
 Shikoku:{center:asterPoint([-6030,0,-35450]),navy:'Kusari Naval Forces',defend:.08,companyEnd:.27,tradeEnd:.36,
  fit:{hull:'Dragon',frame:3600,armor:1.601613,shield:2884,type:'Graviton',guns:[['Disinfector 1',3],['Scrambler 2',1]],mines:20}},
 Colorado:{center:asterPoint([-646,0,35560]),navy:'Liberty Navy',defend:.11,companyEnd:.35,tradeEnd:.35,
  fit:{hull:'Defender',frame:1600,armor:2.192448,shield:1539,type:'Graviton',guns:[['Vengeance Mk II',5]],turret:'Justice Mk I Turret',mines:20}}
};
function asterGateAt(pos){
 for(const key of ['Shikoku','Colorado'])if(dist(pos,asterGateZones[key].center)<=4000)return key;
 return null;
}
function createAsterNaval(key,slot,group,pos){
 const zone=asterGateZones[key],e=fitSaffronFighter('navy',zone.navy,pos,slot,zone.fit);
 // The Kusari arch serves encounter classes D1 through D8 with a D8 pilot.
 return Object.assign(e,{asterTrade:'naval',asterGate:key,asterGroup:group,asterSlot:slot,asterSerial:4*group+slot,asterLeg:'gate-guard',
  pilotLevel:key==='Colorado'&&slot?7:8,name:laneRoutePort('gate:'+key).name+' patrol '+(group+1)+'–'+(slot+1)});
}
function spawnAsterGateTraffic(key,state,capacity,naval,zoner){
 const zone=asterGateZones[key],south=key==='Colorado',gate=laneRoutePort('gate:'+key),ring=asterLaneEnd(south,true);
 const manifest=naval?{roles:Array(2+Math.floor(Math.random()*2)).fill('naval')}:asterTradeManifest(zoner);
 const {roles,fleet,double,outbound}=manifest;
 if(roles.length>capacity)return;
 const enteringLane=!naval&&south!==outbound,toPort=enteringLane&&Math.random()<.5;
 const group=state.next,axis=V.unit(V.sub(ring.pos,gate.pos)),right=V.basis(Math.atan2(axis[0],axis[2]))[0];
 // The defender's native arrival excludes the gate and the lane. Commercial
 // arrivals may emerge from the gate or come off the lane to jump out.
 for(let i=0;i<8;i++){
  const leg=(i+1)%4;
  const home=naval?asterGuardPoint(group,i%4,zone.center):
   V.add(gate.pos,V.add(V.mul(axis,(enteringLane?490:1250)+110*i),V.mul(right,(i%2?-1:1)*(70+i*45))));
  const next=naval?asterGuardPoint(group,leg,zone.center):enteringLane?ring.pos:gate.pos;
  const direction=V.unit(V.sub(next,home)),yaw=Math.atan2(direction[0],direction[2]),pitch=Math.asin(direction[1]),basis=V.basis(yaw,pitch);
  const seats=roles.map((role,slot)=>slot?mountToWorld(naval?asterZonerSeats[slot-1]:asterWingSeat({faction:asterCarriers[fleet],asterSlot:slot,asterDouble:double}),home,basis,1):home);
  if(seats.some(pos=>asterArrivalExcluded(pos)||dist(pos,flight.pos)<750||dist(pos,zone.center)>4000||world.some(e=>!e.dead&&!e.docked&&dist(e.pos,pos)<(e.r||0)+100)))continue;
  state.next++;
  for(const [slot,pos] of seats.entries()){
   const e=naval?createAsterNaval(key,slot,group,pos):createAsterTrader(fleet,roles[slot],slot,group,double,outbound,pos);
   Object.assign(e,{asterGate:key,asterLeg:naval?'gate-guard':enteringLane?'gate-entry':'gate',guardLeg:naval?leg:undefined,
    yaw,pitch,roll:0,vel:V.mul(direction,naval?75:90)});
   if(toPort)e.asterDestination='freeport';
  }
  return;
 }
}
function updateAsterGateTraffic(dt){
 if(!chartedAster()||p.port||warp||transit&&!transit.lane||flight.sequence||!asterCivilianFlight())return;
 const blocked=asterBattleAtPilot(),key=asterGateAt(flight.pos),zone=asterGateZones[key];let count=0,hostiles=0;
 for(const e of world)if(isFlightVessel(e)){
  if(zone&&dist(e.pos,zone.center)<=4000)count++;
  if(isHostile(e)&&dist(e.pos,flight.pos)<=2500)hostiles++;
 }
 // Relief follows the pilot between zones. The two population clocks are local.
 let state=p.asterTraffic;
 if(hostiles){state??=p.asterTraffic={wait:15,next:0};state.gateRelief=15;state.cobaltRelief=20}
 else if(state){
  if(state.gateRelief)state.gateRelief=Math.max(0,state.gateRelief-dt);
  if(state.cobaltRelief)state.cobaltRelief=Math.max(0,state.cobaltRelief-dt);
 }
 if(!zone||key==='Colorado'&&insideAsterTrade(flight.pos))return;
 state??=p.asterTraffic={wait:15,next:0};
 const clocks=state.gates??={};
 clocks[key]=(clocks[key]??10)-dt;
 if(clocks[key]>0)return;
 clocks[key]=10;
 if(blocked||count>=10||hostiles>=4||!hostiles&&state.gateRelief>0)return;
 const roll=Math.random();
 if(roll<zone.tradeEnd)spawnAsterGateTraffic(key,state,10-count,roll<zone.defend,roll>=zone.companyEnd);
}
function flyAsterGateEntry(e,dt){
 const south=e.asterGate==='Colorado',entry=asterLaneEnd(south,true),exit=asterLaneEnd(south,false);
 const inbound=e.asterDestination==='freeport';
 const lead=inbound&&asterTradeLeader(e);
 if(lead&&lead!==e&&lead.asterLeg==='gate-entry'&&!lead.fleeing&&dist(lead.pos,e.pos)<1800){
  followAsterFile(e,lead,dt);
  return;
 }
 const paired=inbound&&flight.autoMode==='formation'&&flight.auto===e.id;
 if(dist(e.pos,entry.pos)<22){
  if(paired&&!laneOffline(entry)&&!canCoupleFormation(e,entry)&&(e.slotWait||0)<8){
   e.slotWait=(e.slotWait||0)+dt;e.vel=[0,0,0];advanceNpcCruise(e,dt,false);return;
  }
  e.asterLeg=south?'south':'north';
  if(!laneOffline(entry))startNpcLane(e,entry,exit);
  return;
 }
 const delta=V.sub(entry.pos,e.pos),gap=V.len(delta),avoid=npcSceneryDetour(e,entry,V.unit(delta),gap);
 advanceNpcCruise(e,dt,!avoid&&gap>650&&(!paired||dist(flight.pos,e.pos)<190));
 steerPatrol(e,avoid?V.add(e.pos,V.mul(avoid,160)):entry.pos,e.cruise?565:90,dt);
}
