'use strict';

// The gate keeps a short history of through traffic, independent of the
// pilot's clearance. A manual break can cancel an order, never a departure.
// History advances only on the traffic clock, including saved flights.
function recordAsterDispatch(e,gate){
 if(p.mission||isHostile(e)||!surveyedBuiltGate(gate)||concordGateRestriction(gate))return;
 const from=p.system,to=gate.destination;
 const outbound=from==='Kepler'&&asterGateZones[to],inbound=to==='Kepler'&&asterGateZones[from];
 if(!outbound&&!inbound)return;
 const list=p.asterDispatches??=[];
 list.push({from,to,age:0,group:e.asterGroup,ship:asterFreightRecord(e)});
 if(e.scanReport&&e.asterSlot===0&&mode==='flight'&&flight.autoMode!=='formation')
  notify(e.name+' · Cleared the gate · See Pilot log for its route');
}
function ageAsterDispatches(dt){
 const list=p.asterDispatches;if(!list)return;
 for(let i=list.length-1;i>=0;i--){
  const trip=list[i];
  trip.age+=dt;
  // Beyond the longest crossing and both port queues there is no longer
  // a reliable fix. Never invent a sale for a ship we didn't see arrive.
  if(trip.age>360)list.splice(i,1);
 }
 if(!list.length)delete p.asterDispatches;
}

// Reconstruct the head start without simulating several thousand frames
// on a phone. Use the local route planner and the actual lane profile.
// Stop short of the doors. Only normal port service can release the load.
function advanceDispatchedHull(e,port,home,entries,time){
 const cruise=565;
 for(const id of [...entries,null]){
  const entry=id==null?null:getE(id);
  if(entry&&laneOffline(entry))return;
  const goal=entry?.pos||asterPortHolding(port,e);
  const gap=dist(e.pos,goal),dir=V.unit(V.sub(goal,e.pos));
  // Allow time for the drive to spool up and slow down.
  const duration=gap/cruise+Math.min(9,gap/100);
  if(time<duration||!entry){
   const t=duration?Math.min(1,time/duration):1;
   e.pos=V.mix(e.pos,goal,t);
   e.yaw=Math.atan2(dir[0],dir[2]);e.pitch=Math.asin(clamp(dir[1],-1,1));e.roll=0;
   e.cruise=time>4&&duration-time>4;
   e.vel=V.mul(dir,t===1?0:e.cruise?cruise:85);
   if(entry&&!home)e.routeLane=entry.id;
   return;
  }
  time-=duration;
  const exit=getE(entry.mate);
  if(!exit||laneOffline(exit))return;
  e.pos=entry.pos.slice();
  const lane=npcLaneFromEntry(e,entry,exit);
  lane.age=Math.min(lane.duration,time);
  Object.assign(e,npcLanePose(lane,lane.age));
  e.routeLaneUsed=[...(e.routeLaneUsed||[]),entry.id,exit.id];
  if(home)e.asterLeg=e.asterGate==='Colorado'?'south':'north';
  if(time<lane.duration){e.npcLane=lane;return}
  if(home)e.asterLeg='port-inbound';
  time-=lane.duration;
 }
}
function placeDispatchedHull(e,port,home,age){
 // A few ships can leave on the same tick. Stagger their clearance
 // instead of dropping two long transports onto the same lane position.
 const occupied=pos=>dist(pos,flight.pos)<180||world.some(q=>q!==e&&!q.dead&&!q.docked&&
  ['station','planet','rock','traffic','enemy','gate'].includes(q.kind)&&
  dist(pos,q.pos)<(q.r||0)+(e.r||0)+65);
 const entries=home?[asterLaneEnd(e.asterGate==='Colorado',true).id]:npcLanePlan(e,port).entries;
 const elapsed=age-gateJumpLaunch-holeJumpOut;
 for(let delay=0;delay<elapsed&&delay<10;delay++){
  const pose={...e};
  advanceDispatchedHull(pose,port,home,entries,elapsed-delay);
  if(!occupied(pose.pos)){Object.assign(e,pose);return}
 }
 for(let d=230;d<12000;d+=230){
  const pos=mountToWorld([0,0,d],flight.pos,flight.direction,1);
  if(!occupied(pos)){e.pos=pos;return}
 }
}
function receiveAsterDispatches(arrival){
 const list=p.asterDispatches;
 if(!list)return;
 const home=p.system==='Kepler';
 // Keep new encounter numbers clear of outbound trips even on a detour.
 if(home){
  const state=p.asterTraffic??={heartbeat:3,next:0};
  for(const trip of list)state.next=Math.max(state.next,trip.group+1);
 }
 if(p.mission||arrival.e.kind!=='gate')return;
 const matches=trip=>trip.from===arrival.previous&&trip.to===p.system;
 const departures=list.filter(matches);
 if(!departures.length)return;
 const port=laneRoutePort(home?'Ames Research Station':p.system==='Colorado'?'Pueblo Station':'Deshima Station');
 if(!port)return;
 p.asterDispatches=list.filter(trip=>!matches(trip));
 if(!p.asterDispatches.length)delete p.asterDispatches;
 // The pilot's own file, if any, already occupies the first release slots.
 departures.sort((a,b)=>a.group-b.group||a.ship.slot-b.ship.slot);
 for(const {group,ship,from,age} of departures){
  const {fleet,role,slot,double,...data}=ship;
  if(world.some(q=>q.asterTrade&&q.asterGroup===group&&q.asterSlot===slot&&!q.dead))continue;
  const pos=mountToWorld([0,0,230],flight.pos,flight.direction,1);
  const south=home?from!=='Colorado':p.system==='Colorado';
  const e=createAsterTrader(fleet,role,slot,group,double,south,pos);
  Object.assign(e,data,{pos,yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll,
   vel:V.mul(flight.direction[2],85),cruise:false,cruiseCharge:0});
  if(home){
   Object.assign(e,{asterGate:from,asterLeg:'gate-entry',asterDestination:'freeport',asterReceiptDue:true});
  }else{
   p.asterCrossing??={group,port:port.name,system:p.system,received:true,ships:[]};
   Object.assign(e,{asterLeg:'delivery',deliveryPort:port.name,routeDestination:port.id});
  }
  decayCargo(e.cargo,e.cargoAge??={},age);
  if(e.scanReport)e.scanReport.destination=port.name;
  placeDispatchedHull(e,port,home,age);
 }
}
// Show what Rook scanned, never the live contents of an unseen hold.
// Selecting the fix only opens the chart. The pilot chooses the order.
function asterFreightFixes(){
 const fixes=new Map();
 if(p.port||p.mission||!canRouteToLocalPort())return fixes;
 function track(dest,carrier,report,stage){
  if(!dest||!canRouteToBerth(dest)||!report?.cargo)return;
  const goods=Object.entries(report.cargo).filter(([,count])=>count>0).map(([name,count])=>count+' × '+name);
  if(!goods.length)return;
  if(!fixes.has(dest.id))fixes.set(dest.id,{dest,stage,loads:[]});
  fixes.get(dest.id).loads.push(carrier+' · '+goods.join(', '));
 }
 for(const trip of p.asterDispatches||[]){
  if(trip.from!==p.system||!['transport','freighter'].includes(trip.ship.role))continue;
  const {fleet,role,slot,scanReport}=trip.ship;
  track(laneRoutePort('gate:'+trip.to),asterTraderName(fleet,role,trip.group,slot),scanReport,'Through the gate');
 }
 for(const e of world){
  if(e.dead||!e.scanReport||!['transport','freighter'].includes(e.asterTrade))continue;
  if(e.asterReceiptDue)track(laneRoutePort('Ames Research Station'),e.name,e.scanReport,'Inbound');
  else if(e.deliveryPort)track(asterTradeGate(e),e.name,e.scanReport,e.backhaul?'Return load':'Inbound');
 }
 const receipt=p.asterReceipt;
 if(receipt?.system===p.system){
  const dest=laneRoutePort(receipt.port);
  if(dest&&canRouteToBerth(dest)){
   const goods=Object.entries(receipt.lots).map(([name,lot])=>lot.count+' × '+name);
   if(goods.length)fixes.set(dest.id,{dest,stage:'Just landed',loads:goods});
  }
 }
 return fixes;
}
function asterFreightLog(){
 let html='';
 for(const {dest,stage,loads} of asterFreightFixes().values()){
  const hint=stage==='Just landed'?'Dock and check the receiving desk before you launch again.':
   stage==='Inbound'?'Wait for the delivery notice before you dock.':'Take the same gate to pick up the trail.';
  html+='<article class="trade-lead freight-watch"><div><span class="eyebrow">Freight watch · '+stage+'</span><h3>'+
   esc(DisplayNames.text(dest.name))+'</h3><p>'+loads.map(line=>esc(DisplayNames.text(line))).join('<br>')+
   '</p><small>'+hint+'</small></div>'+button('Show on chart','freightfix:'+dest.id,'act')+'</article>';
 }
 return html;
}
