'use strict';

// The gate keeps a short history of through traffic, independent of the
// pilot's clearance. A manual break can cancel an order, never a departure.
// History advances only on the traffic clock, including saved flights.
const asterTrafficWindow=360;
function recordAsterDispatch(e,gate){
 if(!e.chairRun&&(e.dispatchLag>asterTrafficWindow||p.mission))return;
 if(isHostile(e)||!surveyedBuiltGate(gate)||concordGateRestriction(gate))return;
 const from=p.system,to=gate.destination;
 const outbound=from==='Kepler'&&asterGateZones[to],inbound=to==='Kepler'&&asterGateZones[from];
 const exchange=e.backhaul&&e.exchangeGate===to&&e.faction==='Universal Shipping'&&
  (from==='Colorado'&&to==='New York'||from==='New York'&&to==='Colorado');
 if(!outbound&&!inbound&&!exchange&&!(e.chairRun&&from==='Colorado'&&to==='New York'))return;
 const list=p.asterDispatches??=[];
 list.push({from,to,age:e.dispatchLag||0,group:e.asterGroup,ship:asterFreightRecord(e)});
 if(e.dispatchLag==null&&e.scanReport&&e.asterSlot===0&&mode==='flight'&&flight.autoMode!=='formation')
  notify(e.name+' · Cleared the gate · See Pilot log for its route');
}
function ageAsterDispatches(dt){
 if(p.asterCalls)for(const call of p.asterCalls)call.age+=dt;
 const list=p.asterDispatches;
 for(let i=(list?.length||0)-1;i>=0;i--){
  const trip=list[i];
  trip.age+=dt;
  if(trip.age<=asterTrafficWindow||trip.ship.chairRun)continue;
  // Keep the latest scanned consignment on each route for its final
  // account, even if Rook takes a long way round. Retire anonymous traffic.
  if(!trackedAsterLoad(trip)||list.some((other,j)=>j>i&&other.from===trip.from&&
   other.to===trip.to&&other.group!==trip.group&&trackedAsterLoad(other)))list.splice(i,1);
 }
 if(list&&!list.length)delete p.asterDispatches;
 if(p.chairRun?.phase==='flight'&&p.system!=='Colorado')advanceChairPassage();
}
function trackedAsterLoad(trip){
 return trip.ship.scanReport&&['transport','freighter'].includes(trip.ship.role);
}

// On leaving a receiving system, snapshot the actual flight, including
// lane position and berth tickets. A jump order belongs to the pilot and
// must never be replayed with these ships. One call per receiving system.
function rememberAsterCall(){
 if(p.system==='Colorado')releaseChairGate('left');
 if(!asterGateZones[p.system]&&p.system!=='New York')return;
 if(p.mission&&!chairShip())return;
 const ships=world.filter(e=>e.deliveryPort&&(!p.mission||e.chairRun)&&!e.dead&&!e.fleeing&&!isHostile(e));
 const receipt=p.asterReceipt;
 if((!ships.length&&!receipt)||p.asterCalls?.some(c=>c.system===p.system))return;
 const call={system:p.system,age:0,receipt};
 snapshotAsterCall(call,ships);
 const booked=ships.find(e=>e.chairRun&&e.backhaul);
 if(booked)call.chairDeparture=chairDepartureTime(booked);
 (p.asterCalls??=[]).push(call);
}
// The dealer shows a single price and quantity per good. Each delivery
// behind that figure keeps its own expiry, even if a second ship follows.
function asterLotLoads(lot){
 if(!lot)return [];
 return lot.loads||[{count:lot.count,carrier:lot.carrier,away:lot.away||0}];
}
function asterLotTotal(loads,carrier){
 if(loads.length===1)return loads[0];
 return {count:loads.reduce((total,load)=>total+load.count,0),carrier,loads};
}
function resumeAsterCall(call,port,visits){
 p.asterCalls=p.asterCalls.filter(c=>c!==call);
 if(!p.asterCalls.length)delete p.asterCalls;
 const {receipt,age}=call;
 if(receipt&&receipt.port===port.name){
  for(const [name,lot] of Object.entries(receipt.lots)){
   const loads=asterLotLoads(lot).filter(load=>(load.away+=age)<=asterTrafficWindow);
   if(loads.length)receipt.lots[name]=asterLotTotal(loads,lot.carrier);
   else delete receipt.lots[name];
  }
  if(Object.keys(receipt.lots).length)p.asterReceipt=receipt;
 }
 if(!call.ships.length)return;
 const group=call.ships[0].group;
 p.asterCrossing??={group,port:port.name,system:p.system,received:true,ships:[]};
 for(const e of restoreAsterCall(call,port)){
  e.cargoAge??={};
  if(age>0&&Number.isFinite(age))visits.push({e,remaining:age,resume:true});
 }
}

// Reconstruct the head start without simulating several thousand frames
// on a phone. Use the local route planner and the actual lane profile.
// Return the remaining time at the holding fix for the port controller.
const freightCruiseSpeed=565;
function freightLegTime(gap){
 // Allow time for the drive to spool up and slow down.
 return gap/freightCruiseSpeed+Math.min(9,gap/100);
}
function advanceDispatchedHull(e,port,home,entries,time){
 for(const id of [...entries,null]){
  const entry=id==null?null:getE(id);
  if(entry&&laneOffline(entry))return;
  const goal=entry?.pos||(port.kind==='gate'?asterReturnFace(e,port).fix:asterPortHolding(port,e));
  const gap=dist(e.pos,goal),dir=V.unit(V.sub(goal,e.pos));
  const duration=freightLegTime(gap);
  if(time<duration||!entry){
   const t=duration?Math.min(1,time/duration):1;
   e.pos=V.mix(e.pos,goal,t);
   e.yaw=Math.atan2(dir[0],dir[2]);e.pitch=Math.asin(clamp(dir[1],-1,1));e.roll=0;
   e.cruise=time>4&&duration-time>4;
   e.vel=V.mul(dir,t===1?0:e.cruise?freightCruiseSpeed:85);
   if(entry&&!home)e.routeLane=entry.id;
   return Math.max(0,time-duration);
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
function placeDispatchedHull(e,port,home,age,release){
 // A few ships can leave on the same tick. Stagger their clearance
 // instead of dropping two long transports onto the same lane position.
 const occupied=pos=>dist(pos,flight.pos)<180||world.some(q=>q!==e&&!q.dead&&!q.docked&&
  ['station','planet','rock','traffic','enemy','gate'].includes(q.kind)&&
  dist(pos,q.pos)<(q.r||0)+(e.r||0)+65);
 const entries=home?[asterLaneEnd(e.asterGate==='Colorado',true).id]:npcLanePlan(e,port).entries;
 const elapsed=age-gateJumpLaunch-holeJumpOut;
 for(let delay=0;delay<elapsed&&delay<10;delay++){
  const pose={...e};
  const remaining=advanceDispatchedHull(pose,port,home,entries,elapsed-delay);
  if(!occupied(pose.pos)){Object.assign(e,pose);return remaining||0}
 }
 for(let d=230;d<12000;d+=230){
  const pos=mountToWorld([0,0,d],release.pos,release.direction,1);
  if(!occupied(pos)){e.pos=pos;return 0}
 }
 return 0;
}
// The pilot may have taken the hole or come through a third system.
// A freighter still emerges facing out of the gate it actually used.
function asterDispatchRelease(from,arrival){
 const gate=laneRoutePort('gate:'+from);
 if(!gate?.builtGate)return;
 if(arrival?.e.kind==='gate'&&arrival.previous===from&&gate.portalIndex===arrival.e.portalIndex)return flight;
 const basis=V.basis(gate.yaw,gate.pitch,gate.roll);
 const yaw=normAngle((gate.yaw||0)+Math.PI),pitch=-(gate.pitch||0),roll=-(gate.roll||0);
 return {pos:solarReleasePosition(gate,basis),direction:V.basis(yaw,pitch,roll),yaw,pitch,roll};
}
function receiveAsterDispatches(arrival){
 const list=p.asterDispatches||[],calls=p.asterCalls||[];
 if(!list.length&&!calls.length)return;
 const home=p.system==='Kepler';
 // Keep new encounter numbers clear of outbound trips even on a detour.
 if(home){
  const state=p.asterTraffic??={heartbeat:3,next:0};
  for(const trip of list)state.next=Math.max(state.next,trip.group+1);
  for(const call of calls)for(const ship of call.ships)state.next=Math.max(state.next,ship.group+1);
 }
 if(!independentPassageFlight()||arrival&&!['gate','hole'].includes(arrival.e.kind))return;
 // Only the booked carrier may enter a job's active site. Preserve
 // unrelated dispatches until the pilot returns on independent clearance.
 const bookedOnly=!!p.mission||!arrival;
 const releases=new Map();
 for(const {from,to} of list)if(to===p.system&&!releases.has(from))
  releases.set(from,asterDispatchRelease(from,arrival));
 const matches=trip=>trip.to===p.system&&(!bookedOnly||trip.ship.chairRun)&&
  (!trip.scheduled||trip.age>=gateJumpLaunch+holeJumpOut)&&releases.get(trip.from);
 const departures=list.filter(matches);
 const call=calls.find(c=>c.system===p.system&&(!bookedOnly||c.ships.some(ship=>ship.chairRun)));
 if(!departures.length&&!call)return;
 const port=laneRoutePort(asterDeliveryPort(p.system));
 if(!port)return;
 p.asterDispatches=list.filter(trip=>!matches(trip));
 if(!p.asterDispatches.length)delete p.asterDispatches;
 // The pilot's own file, if any, already occupies the first release slots.
 const visits=[];
 if(call)resumeAsterCall(call,port,visits);
 departures.sort((a,b)=>a.group-b.group||a.ship.slot-b.ship.slot);
 for(const {group,ship,from,age} of departures){
  const {fleet,role,slot,double,...data}=ship;
  if(world.some(q=>q.asterTrade&&q.asterGroup===group&&q.asterSlot===slot&&!q.dead))continue;
  const release=releases.get(from);
  const pos=mountToWorld([0,0,230],release.pos,release.direction,1);
  const south=home?from!=='Colorado':p.system==='Colorado';
  const e=createAsterTrader(fleet,role,slot,group,double,south,pos);
  Object.assign(e,data,{pos,yaw:release.yaw,pitch:release.pitch,roll:release.roll,
   vel:V.mul(release.direction[2],85),cruise:false,cruiseCharge:0});
  if(home){
   Object.assign(e,{asterGate:from,asterLeg:'gate-entry',asterDestination:'freeport',asterReceiptDue:true});
  }else{
   p.asterCrossing??={group,port:port.name,system:p.system,received:true,ships:[]};
   Object.assign(e,{asterLeg:'delivery',deliveryPort:port.name,routeDestination:port.id,exchangeGate:asterExchangeGate(e,from)});
  }
  if(e.scanReport)e.scanReport.destination=port.name;
  const remaining=placeDispatchedHull(e,port,home,age,release);
  decayCargo(e.cargo,e.cargoAge??={},age-remaining);
  if(remaining>0&&Number.isFinite(remaining))visits.push({e,remaining});
 }
 replayAsterVisits(port,visits,call);
}
// A cruise step stays inside the pilot's 650 m obstacle horizon. Preserve
// shorter steps on turns, at couplings and when ships share a port queue.
function asterCallStep(visits,left){
 let interval=1;
 for(const {e,done,remaining} of visits){
  if(done)continue;
  if(remaining<left){interval=Math.min(interval,left-remaining);continue}
  if(e.npcLane){
   interval=Math.min(interval,e.npcLane.duration-e.npcLane.age);
   continue;
  }
  if(!e.cruise||e.npcPort||e.returnMouth)return .25;
  const fix=getE(e.routeLane)||getE(e.routeDestination);
  if(!fix||dist(e.pos,fix.pos)<(fix.r||0)+2200)return .25;
 }
 return Math.max(.25,interval);
}
// The ships reached the holding pattern at different times. Move just
// these traffic tickets in chronological order. The usual berth controller
// owns the doors, unloading and fresh manifests. Never advance pilot time.
function replayAsterVisits(port,visits,call){
 if(!visits.length)return;
 const home=p.system==='Kepler',initialCycle=call?null:port.shutterCycle;
 const repairs=(call?.rings||[]).filter(r=>r.remaining>0);
 let left=Math.max(...visits.map(v=>v.remaining));
 // Skip idle stretches between arrivals. Limit work even if a corridor
 // stays blocked or an imported save contains an implausibly old trip.
 for(let ticks=0;left>0&&ticks<visits.length*asterTrafficWindow*4;ticks++){
  let next=0;
  for(const v of visits)if(!v.done)next=Math.max(next,v.remaining);
  if(!next)break;
  const idle=Math.max(0,left-next);
  left-=idle;
  const step=Math.min(call?.ships.length ? asterCallStep(visits,left) : .5,left);
  if(port.shutterCycle&&port.shutterCycle!==initialCycle){
   port.shutterCycle.start-=idle+step;
   port.shutterCycle.until-=idle+step;
  }
  for(const visit of visits){
   const {e,remaining}=visit;
   if(visit.done||left-step>=remaining)continue;
   const dt=Math.min(step,remaining-left+step);
   e.dispatchLag=left-step;
   if(!e.docked)decayCargo(e.cargo,e.cargoAge,dt);
   if(visit.resume){
    if(!updateNpcLane(e,dt)&&!updateNpcPort(e,dt))flyAsterDelivery(e,dt);
    if(e.cruiseDisabled>0)e.cruiseDisabled=Math.max(0,e.cruiseDisabled-dt);
   }else if(home){
    flyAsterPortVisit(e,dt);
    // A late pilot can read the signed counts, but the local group
    // should not wait forever at the freeport with a fresh manifest.
    if(e.asterVisit?.phase==='ready'&&e.dispatchLag>asterTrafficWindow)e.dead=true;
    if(e.asterLeg!=='port-inbound'||e.asterVisit?.phase==='ready')visit.done=true;
   }else if(e.npcPort)updateNpcPort(e,dt);
   else if(!e.backhaul)startNpcPortVisit(e,port);
   else if(!musterAsterReturn(e,dt)){
    advanceAsterBackhaul(e,e.dispatchLag);
    visit.done=true;
   }
   if(e.dead)visit.done=true;
   delete e.dispatchLag;
  }
  left-=step;
  for(const r of repairs){
   const ring=escortRing(r.key);
   if(!ring||!ring.disabledUntil)continue;
   const until=r.remaining-(call.age-left);
   ring.disabledUntil=until>0?simTime+until:0;
   if(until<=0)ring.laneHull=180;
  }
 }
}
function advanceAsterBackhaul(e,elapsed){
 const gate=asterTradeGate(e);
 const remaining=advanceDispatchedHull(e,gate,false,npcLanePlan(e,gate).entries,elapsed)||0;
 decayCargo(e.cargo,e.cargoAge,elapsed-remaining);
 if(!remaining)return;
 // Use the same entry face and queue as a live crossing.
 let time=remaining;
 while(!e.dead&&time>0&&remaining-time<12){
  const dt=Math.min(.25,time);
  time-=dt;
  decayCargo(e.cargo,e.cargoAge,dt);
  e.dispatchLag=time;
  enterAsterReturnGate(e,gate,dt);
 }
}
// Show what Rook scanned, never the live contents of an unseen hold.
// Selecting the fix only opens the chart. The pilot chooses the order.
function asterFreightFixes(carrierName=null){
 const fixes=new Map();
 if(p.port||p.mission||!canRouteToLocalPort())return fixes;
 function track(dest,carrier,report,stage){
  if(carrierName&&carrierName!==carrier)return;
  if(!dest||!canRouteToBerth(dest)||!report?.cargo)return;
  const goods=Object.entries(report.cargo).filter(([,count])=>count>0).map(([name,count])=>count+' × '+name);
  if(!goods.length)return;
  if(!fixes.has(dest.id))fixes.set(dest.id,{dest,stage,loads:[]});
  fixes.get(dest.id).loads.push(carrier+' · '+goods.join(', '));
 }
 for(const trip of p.asterDispatches||[]){
  if(!trackedAsterLoad(trip))continue;
  const {fleet,role,slot,scanReport}=trip.ship;
  const direct=trip.from===p.system;
  const next=direct?laneRoutePort('gate:'+trip.to):tradeLeadDestination({system:trip.to});
  track(next,asterTraderName(fleet,role,trip.group,slot),scanReport,direct?'Through the gate':'Connecting route');
 }
 for(const call of p.asterCalls||[]){
  for(const {fleet,role,slot,group,scanReport} of call.ships){
   if(!scanReport||!['transport','freighter'].includes(role))continue;
   track(tradeLeadDestination(call),asterTraderName(fleet,role,group,slot),scanReport,'Last seen');
  }
 }
 for(const e of world){
  if(e.dead||!e.scanReport)continue;
  if(worksCarrier(e)&&(e.patrolReverse||e.cedarHaul.campus||e.cedarHaul.mill||e.cedarHaul.shift))track(laneRoutePort(e.cedarHaul.to),e.name,e.scanReport,'Inbound');
  if(e.driftRun&&!e.driftRun.returning)track(driftDestination(e,currentPatrolRoute(e.saffronPatrol)),e.name,e.scanReport,'Inbound');
  if(!['transport','freighter'].includes(e.asterTrade))continue;
  if(e.asterReceiptDue)track(laneRoutePort('Ames Research Station'),e.name,e.scanReport,'Inbound');
  else if(e.deliveryPort)track(asterTradeGate(e),e.name,e.scanReport,e.backhaul?(e.chairRun||e.exchangeGate?'Outbound':'Return load'):'Inbound');
 }
 const receipt=p.asterReceipt;
 if(receipt?.system===p.system){
  const dest=laneRoutePort(receipt.port);
  if(dest&&canRouteToBerth(dest)){
   const goods=Object.entries(receipt.lots).flatMap(([name,lot])=>{
    const count=carrierName?asterLotLoads(lot).reduce((sum,row)=>sum+(row.carrier===carrierName?row.count:0),0):lot.count;
    return count>0?[count+' × '+name]:[];
   });
   if(goods.length)fixes.set(dest.id,{dest,stage:'Just landed',loads:goods});
  }
 }
 return fixes;
}
function asterFreightLog(){
 let html='';
 for(const {dest,stage,loads} of asterFreightFixes().values()){
  const hint=stage==='Just landed'?'Dock and check the receiving desk before you launch again.':
   stage==='Inbound'?'Wait for the delivery notice before you dock.':
   stage==='Last seen'?'Return to the receiving system to check the ship or its signed waybill.':
   stage==='Connecting route'?'This passage leads toward the delivery. Check the log after crossing.':
   'Follow the ship or meet it in the receiving system.';
  html+='<article class="trade-lead freight-watch"><div><span class="eyebrow">Freight watch · '+stage+'</span><h3>'+
   esc(DisplayNames.text(dest.name))+'</h3><p>'+loads.map(line=>esc(DisplayNames.text(line))).join('<br>')+
   '</p><small>'+hint+'</small></div>'+button('Show on chart','freightfix:'+dest.id,'act')+'</article>';
 }
 return html;
}

// A sale expires at launch. Keep the signed counts separately so a late
// pilot can still reconcile an earlier scan, even for regular station stock.
function signAsterWaybill(e,port){
 const scan=e.scanReport?.cargo;
 if(!scan)return;
 const delivered=npcCargo(e);
 const lines=Object.entries(scan).filter(([,n])=>n>0)
  .map(([name,seen])=>({name,seen,received:delivered[name]||0}));
 if(!lines.length)return;
 const bills=p.asterWaybills??=[];
 const signed={port,carrier:e.name,lines,closed:e.dispatchLag>asterTrafficWindow};
 if(e.hullBirth!=null)signed.hullBirth=e.hullBirth;
 const registration=JSON.stringify(['vessel',scannedVesselId(e)]);
 const entry=p.notebook?.[registration];
 // Save the receipts on the ship as well. The station ledger rotates
 // after six signatures. A second scan updates the fit, never a signature.
 if(entry?.waybills){
  entry.waybills.unshift(signed);
  // The exchange calls at Verdant twice with Juniper between visits.
  entry.waybills.length=Math.min(e.faction==='Universal Shipping'?4:2,entry.waybills.length);
  bills.unshift({...signed,registration});
  liftSign(registration,signed);
 }else bills.unshift(signed);
 bills.length=Math.min(6,bills.length);
}
function freightReceiptRows(lines){
 return lines.map(({name,seen,received})=>{
  const loss=seen-received;
  const note=loss>0?' · '+loss+' short':'';
  return '<div>'+esc(DisplayNames.text(name))+' · '+esc(String(seen))+' scanned · '+
    esc(String(received))+' received'+note+'</div>';
 }).join('');
}
function freightHistory(entry){
 if(!entry.waybills)return '';
 const routes=[...asterFreightFixes(entry.name).values()].map(({dest,stage})=>
  button(stage+' · Chart '+DisplayNames.text(dest.name),'freightfix:'+dest.id,'act')).join('');
 const bills=entry.waybills.map(({port,lines})=>'<h4>'+esc(DisplayNames.text(port))+'</h4>'+freightReceiptRows(lines)).join('');
 if(!routes&&!bills)return '';
 return '<section class="notebook-scan"><h3>Freight watch</h3>'+routes+
  (bills?'<p>Signed waybills · newest first</p>'+bills:'')+'</section>';
}
function asterWaybillLog(){
 if(!p.asterWaybills?.length)return '';
 const entries=p.asterWaybills.map(({port,carrier,lines,closed,registration},index)=>{
  const link=p.notebook?.[registration]?.waybills?button('Inspect ship','freightbook:'+index,'smallBtn'):'';
  return '<section><h3>'+esc(DisplayNames.text(port))+'</h3><p>'+esc(DisplayNames.text(carrier))+
   '</p>'+freightReceiptRows(lines)+(closed?'<small>The receiving desk closed this lot before you arrived.</small>':'')+link+'</section>';
 }).join('');
 return '<details class="freight-bills"><summary>Signed waybills · '+p.asterWaybills.length+
  '</summary>'+entries+'</details>';
}
