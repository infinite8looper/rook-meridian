'use strict';

// The two Hessian trade paths cross open space. Their cylinder axes run from
// the guild approaches to the folds and meet at a dogleg on each route.
const walkerPacketRoutes=[
 {id:'west',fold:'hole:Omega-5',legs:[[-9868,7691,38,14512],[-17128,14717,65,6165]]},
 {id:'east',fold:'hole:Omega-11',legs:[[5265,3945,-80,21359],[18766,9408,-40,9326]]}
].map(route=>({...route,hub:'Freistadt Base',name:route.id==='west'?'Ash Post':'Rill Post',segments:route.legs.map(([x,z,yaw,length])=>{
 const a=yaw*Math.PI/180,half=[-Math.sin(a)*length/2,0,Math.cos(a)*length/2];
 return [V.sub([x,0,z],half),V.add([x,0,z],half)];
})}));
const walkerPacketGoods=['Construction Machinery','Consumer Goods','Engine Components','Food Rations','H-Fuel','Oxygen','Pharmaceuticals','Water'];
function walkerPacketManifest(slot,outbound,route){
 // Supplies travel both ways. At the guild only cargo actually stocked there can be loaded.
 const names=outbound?walkerPacketGoods.filter(n=>CommodityMarkets.stock(p.system,route?.hub||'Freistadt Base')?.includes(n)):walkerPacketGoods;
 const seed=hash((route?.id.startsWith('bw04/')?route.id:'claim manifest')+' '+slot+'/'+Number(outbound)),name=names[seed%names.length];
 return {[name]:7+seed%39};
}
function walkerPacket(route,slot,pos,leg,outbound,fleet='hessian',home=null){
 // A visiting ship keeps its own fittings and registry. The local traffic
 // slot only schedules its route and identifies its mines in this system.
 const furnace=home?home.system==='Omega-11':route.id.startsWith('bw04/');
 const e=fitSaffronFighter(fleet,saffronFactions[fleet],pos,slot,furnace?furnacePatrolFitting(fleet,0):saffronFittings[fleet]);
 return Object.assign(e,{walkerPacket:route.id,pilotLevel:furnace?13:12,packetFleet:fleet,packetSlot:slot,packetLeg:leg,packetOutbound:outbound,
  packetHome:home,name:home?.name||route.name+' '+(slot+1),personality:'merchant',cargo:walkerPacketManifest(slot,outbound,route)});
}
function localPacketRoutes(){return chartedFurnace()?furnacePackets:walkerPacketRoutes}
function packetRoute(e){return localPacketRoutes().find(r=>r.id===e.walkerPacket)}
// Keep a navigable cut around both bends. The release ring can put a
// pilot 500 m either side of the axis, so leave room to join at the mouth.
function packetChannel(route,pos,r){
 return dist(pos,route.segments.at(-1)[1])<830+r||
  route.segments.some(([a,b])=>segmentGap(a,b,pos)<215+r);
}
// Rill Post and Crowfoot meet on opposite sides of the same hole.
function riftPacketLink(e,fold){
 return !p.mission&&surveyPilotEligible()&&surveyedHolePassage(fold)&&
  (e.walkerPacket==='east'&&fold.holeChart.nickname==='Bw03_to_Bw04_hole'||
   e.walkerPacket==='bw04/hessians3'&&fold.holeChart.nickname==='Bw04_to_Bw03_hole');
}
function pendingCourier(){
 return !!transit&&(p.mailRejoin||p.walkerTraffic?.rejoin!=null||
  Array.isArray(p.riftPackets)&&p.riftPackets.some(item=>item?.follow));
}
function validRiftPacket(item){
 const {from,to,age,home,hull,fleet}=item||{};
 return Number.isFinite(age)&&age>=0&&age<=45&&['Omega-7','Omega-11'].includes(from)&&
  (from==='Omega-7'?to==='Omega-11':to==='Omega-7')&&['hessian','corsair'].includes(fleet)&&
  [from,to].includes(home?.system)&&Number.isSafeInteger(home.slot)&&home.slot>=0&&typeof home.name==='string'&&
  Number.isFinite(hull?.health)&&hull.health>0&&hull.cargo&&typeof hull.cargo==='object';
}
function packetSnapshot(e){
 return {...combatShipSnapshot(e),packetSeal:e.packetSeal,cargo:{...e.cargo},mineStock:e.mineStock,mineDelay:e.mineDelay,
  retaliating:e.retaliating,aggressed:e.aggressed};
}
function departRiftPacket(e,fold){
 const following=flight.autoMode==='formation'&&flight.auto===e.id;
 e.dead=true;
 if(!riftPacketLink(e,fold)||p.port||mode!=='flight'||transit||dist(flight.pos,fold.pos)>3000)return;
 const follow=following&&!isHostile(e)&&dist(flight.pos,fold.pos)<1100&&!concordGateRestriction(fold);
 const home=e.packetHome||{system:p.system,slot:e.packetSlot,name:e.name};
 const hull=packetSnapshot(e);
 if(!Array.isArray(p.riftPackets))p.riftPackets=[];
 p.riftPackets.push({from:p.system,to:fold.destination,home,hull,fleet:e.packetFleet,age:0,follow});
 if(follow){
  maneuver('dock',fold);
  notify(e.name+' · Crossing in formation. Cancel docking for manual flight.');
 }else if(e.scanned)notify(e.name+' entered the fold · Follow within 45 seconds to catch up.');
}
function ageRiftPackets(dt){
 if(!p.riftPackets)return;
 if(!Array.isArray(p.riftPackets)||p.port||p.mission){delete p.riftPackets;return}
 if(transit)return;
 p.riftPackets=p.riftPackets.filter(item=>validRiftPacket(item)&&item.from===p.system&&item.age+dt<=45);
 for(const item of p.riftPackets){
  item.age+=dt;
  if(flight.autoMode!=='dock'||getE(flight.auto)?.destination!==item.to)item.follow=false;
 }
 if(!p.riftPackets.length)delete p.riftPackets;
}
function receiveRiftPackets(previous,fold){
 const packets=p.riftPackets;
 delete p.riftPackets;
 if(!Array.isArray(packets)||!fold||p.mission||!surveyPilotEligible()||!surveyedHolePassage(fold))return;
 const route=localPacketRoutes().find(r=>r.fold==='hole:'+previous);
 if(!route||!riftPacketLink({walkerPacket:route.id},fold)||!laneRoutePort(route.hub))return;
 for(const item of packets){
  if(!validRiftPacket(item)||item.from!==previous||item.to!==p.system)continue;
  const {home,hull,fleet,age,follow}=item;
  // Clear the pilot's release corridor, including the final brake stroke.
  // An earlier departure is farther down the receiving leg.
  const [end,start]=route.segments.at(-1),axis=V.unit(V.sub(end,start)),side=V.cross([0,1,0],axis);
  let pos;
  for(let i=0;i<12;i++){
   const offset=(i%2?-1:1)*(85+65*Math.floor(i/2));
   const point=V.add(start,V.add(V.mul(axis,240+age*75),V.mul(side,offset)));
   if(segmentGap(fold.pos,flight.pos,point)<80)continue;
   if(!world.some(o=>!o.dead&&!o.docked&&dist(o.pos,point)<(o.r||0)+45)){pos=point;break}
  }
  if(!pos)continue;
  const state=p.walkerTraffic??={system:p.system,next:0,wait:{}};
  if(home.system===p.system)state.next=Math.max(state.next,home.slot+1);
  const e=walkerPacket(route,state.next++,pos,route.segments.length-1,false,fleet,home);
  Object.assign(e,packetSnapshot(hull),{pos,yaw:Math.atan2(axis[0],axis[2]),pitch:0,roll:0,vel:V.mul(axis,75),cruise:false,cruiseCharge:0});
  delete e.cruiseGoal;
  if(e.scanReport)e.scanReport.destination=DisplayNames.text(route.hub);
  carryLetterParts(e);
  if(follow)state.rejoin=e.packetSlot;
 }
}
function rejoinRiftPacket(t){
 const state=p.walkerTraffic;
 if(state?.rejoin==null)return;
 const e=world.find(o=>o.walkerPacket&&o.packetSlot===state.rejoin&&!o.dead&&!o.docked);
 delete state.rejoin;
 if(!t.arrivalOrder&&e&&!isHostile(e)){
  focusId=e.id; maneuver('formation',e);
  if(flight.auto===e.id)notify(e.name+' · Rejoined for '+DisplayNames.text(packetRoute(e).hub));
 }
}
// Match the incoming velocity as the ship lines up. Keep the final
// approach and the first metre of the crossing on one continuous clock.
function advancePacketPassage(e,fold,dt){
 const s=e.packetPassage;
 if(s.align>0){
  const used=Math.min(dt,s.align);
  s.align-=used;dt-=used;
  const blend=smoothStep(1-s.align),yaw=Math.atan2(s.axis[0],s.axis[2]),pitch=Math.asin(s.axis[1]);
  e.yaw=s.yaw+normAngle(yaw-s.yaw)*blend;e.pitch=s.pitch+(pitch-s.pitch)*blend;e.roll=s.roll*(1-blend);
  const capture={duration:1,from:s.alignFrom,end:s.from,startVelocity:s.alignVelocity||[0,0,0],
   finishVelocity:s.startVelocity,brakeTime:.35};
  Object.assign(e,playerLanePose(capture,1-s.align));
  if(!dt)return;
 }
 s.age=Math.min(s.duration,s.age+dt);
 const pose=playerLanePose(s,s.age),axis=s.axis||V.unit(pose.vel);
 Object.assign(e,pose,{yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(clamp(axis[1],-1,1))});
 if(s.age>=s.duration){departRiftPacket(e,fold);burst(fold.pos,'#e4bd8d',12,25);soundAt('jump',fold.pos,{transit:'hole'})}
}
function flyWalkerPacket(e,dt){
 const route=packetRoute(e),hub=laneRoutePort(route.hub),fold=laneRoutePort(route.fold);
 if(!hub||!fold)return;
 if(e.packetPassage){
  holdHoleTerminal(fold,e.pos);
  advancePacketPassage(e,fold,dt);return;
 }
 if(e.routePrevious===hub.id){
  e.routePrevious=null;e.packetOutbound=true;e.packetLeg=0;
 }
 const sign=e.packetOutbound?1:-1;
 // Passing a route fix consumes no simulation time. Spend this tick
 // steering toward the next leg, even when two terminal fixes overlap.
 let segment=route.segments[e.packetLeg];
 while(segment&&dist(e.pos,segment[e.packetOutbound?1:0])<85){
  e.packetLeg+=sign;
  segment=route.segments[e.packetLeg];
 }
 if(!segment&&e.packetOutbound)holdHoleTerminal(fold,e.pos);
 if(!segment&&!e.packetOutbound){updateNpcRoute(e,dt,hub);return}
 const axis=gateTravelAxis(fold,V.sub(fold.pos,route.segments.at(-1)[1]),e.vel);
 const allowance=Math.max(85,(fold.scale||20)*2.4),entry=V.sub(fold.pos,V.mul(axis,allowance));
 const point=segment?segment[e.packetOutbound?1:0]:entry;
 if(!segment&&dist(e.pos,point)<24){
  e.packetPassage={age:0,duration:Math.max(1.6,(allowance+30)/110),align:1,axis,alignFrom:e.pos.slice(),alignVelocity:e.vel.slice(),
   yaw:e.yaw,pitch:e.pitch||0,roll:e.roll||0,from:entry,startVelocity:[0,0,0],
   end:V.add(fold.pos,V.mul(axis,25)),finishVelocity:V.mul(axis,140)};
  if(flight.autoMode==='formation'&&flight.auto===e.id){
   if(!riftPacketLink(e,fold)||isHostile(e)){manualFlight();flight.throttle=0}
   notify('Formation leader entering the fold');
  }
  advanceNpcCruise(e,dt,false);advancePacketPassage(e,fold,dt);return;
 }
 const fix={id:route.id+'/'+e.packetLeg,pos:point,offLane:true,escortCheckpoint:true,r:0};
 if(chartedFurnace()){e.speed=V.len(e.vel);const pass=walkerPassage(fix,e,point);if(pass)fix.pos=pass}
 updateNpcRoute(e,dt,fix);
}
function spawnWalkerPacket(route,state,leg,fleet='hessian',origin=flight.pos,cruiseArrival=false){
 const [a,b]=route.segments[leg],axis=V.unit(V.sub(b,a)),length=dist(a,b);
 const along=clamp(V.dot(V.sub(origin,a),axis),0,length),side=V.cross([0,1,0],axis);
 const outbound=state.next%2===1;
 for(let i=0;i<14;i++){
  const shift=(i%2===0?-1:1)*(880+90*i);
  const pos=V.add(V.add(a,V.mul(axis,clamp(along+shift,0,length))),V.mul(side,95*Math.sin(i+state.next)));
  if(dist(pos,flight.pos)<600||chartedFurnace()&&dist(pos,furnaceSun.lethalCenter)<=furnaceSun.lethalRadius+80||world.some(e=>!e.dead&&dist(pos,e.pos)<e.r+75))continue;
  const e=walkerPacket(route,state.next++,pos,leg,outbound,fleet),dir=V.mul(axis,outbound?1:-1);
  Object.assign(e,{yaw:Math.atan2(dir[0],dir[2]),pitch:0,cruise:cruiseArrival,vel:V.mul(dir,cruiseArrival?565:115)});return e;
 }
}
function updateWalkerPackets(dt){
 const furnace=chartedFurnace();
 if(!(chartedWalker()||furnace)||p.port||p.mission||transit||warp||flight.sequence)return false;
 const state=p.walkerTraffic??={system:p.system,next:0,wait:{}},ships=world.filter(e=>e.walkerPacket&&!e.dead);
 for(const e of ships){
  if(dist(e.pos,flight.pos)>18000&&!e.docked)e.dead=true;
  else if(!e.docked&&!e.packetPassage)layPatrolMine(e,dt,'mooring');
 }
 if(p.saffronPatrols?.furnaceClock!=null&&chartedFurnace())return false;
 let active=false;
 for(const route of localPacketRoutes()){
  const leg=route.segments.findIndex(line=>furnace?insideSaffronLeg(line,flight.pos):segmentGap(...line,flight.pos)<=750);
  if(leg<0)continue;
  active=true;const wait=(state.wait[route.id]??30)-dt;
  if(wait>0){state.wait[route.id]=wait;continue}
  const local=furnace?world.filter(e=>isFlightVessel(e)&&dist(flight.pos,e.pos)<3000):ships.filter(e=>!e.dead&&!e.docked&&dist(flight.pos,e.pos)<4200);
  state.wait[route.id]=local.some(isHostile)?20:30;
  if(local.length<(furnace?4:5)&&!local.some(e=>e.walkerPacket===route.id)){
   const e=spawnWalkerPacket(route,state,leg);if(e)ships.push(e);
  }
 }
 return active;
}
function saveWalkerPackets(){
 const s=p.walkerTraffic;if(!s||!(chartedWalker()||chartedFurnace()))return;
 s.follow=flight.autoMode==='formation'?getE(flight.auto)?.packetSlot??null:null;
 s.ships=world.filter(e=>e.walkerPacket&&!e.dead).map(e=>({...combatShipSnapshot(e),route:e.walkerPacket,fleet:e.packetFleet,slot:e.packetSlot,leg:e.packetLeg,outbound:e.packetOutbound,
  home:e.packetHome,passage:e.packetPassage,packetSeal:e.packetSeal,harborBay:e.harborBay,returned:e.routePrevious===laneRoutePort(packetRoute(e).hub)?.id,cargo:{...e.cargo},mineStock:e.mineStock,mineDelay:e.mineDelay,
  aggressed:e.aggressed,retaliating:e.retaliating,cruise:e.cruise,cruiseCharge:e.cruiseCharge,
  port:savedNpcBerth(e)}));
 s.mines=world.filter(e=>e.packetMine&&!e.dead).map(e=>({type:e.packetMine,slot:e.packetOwner,...mineFlightRecord(e)}));
}
function restoreWalkerPackets(restore,arrival){
 const state=p.walkerTraffic;if(!state)return;
 if((state.system||'Omega-7')!==p.system||!(chartedFurnace()||chartedWalker())||arrival||!restore){delete p.walkerTraffic;return}

 for(const {route,fleet,slot,leg,outbound,passage,returned,port,home,...data} of state.ships||[]){
  const path=localPacketRoutes().find(r=>r.id===route),hub=path&&laneRoutePort(path.hub);if(!hub||!data.pos?.every(Number.isFinite))continue;
  const e=Object.assign(walkerPacket(path,slot,data.pos,leg,outbound,saffronFactions[fleet]?fleet:'hessian',home),data,{packetPassage:passage,routePrevious:returned?hub.id:null});
  if(port)restoreNpcBerth(e,hub,port);
 }
 for(const m of state.mines||[]){const spec=Hardware.mine.find(s=>s.id===m.type);if(spec)restorePatrolMine(spec,m,m.slot,'packet')}
}

function resumePacketFormation(){
 const slot=p.walkerTraffic?.follow;if(slot==null)return;
 const leader=world.find(e=>e.walkerPacket&&e.packetSlot===slot&&!e.dead&&!e.docked);
 if(leader&&!isHostile(leader))maneuver('formation',leader);
}
