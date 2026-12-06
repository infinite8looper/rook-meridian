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
function walkerPacket(route,slot,pos,leg,outbound,fleet='hessian'){
 const e=fitSaffronFighter(fleet,saffronFactions[fleet],pos,slot,route.id.startsWith('bw04/')?furnacePatrolFitting(fleet,0):saffronFittings[fleet]);
 return Object.assign(e,{walkerPacket:route.id,pilotLevel:route.id.startsWith('bw04/')?13:12,packetFleet:fleet,packetSlot:slot,packetLeg:leg,packetOutbound:outbound,
  name:route.name+' '+(slot+1),personality:'merchant',cargo:walkerPacketManifest(slot,outbound,route)});
}
function localPacketRoutes(){return chartedFurnace()?furnacePackets:walkerPacketRoutes}
function packetRoute(e){return localPacketRoutes().find(r=>r.id===e.walkerPacket)}
function flyWalkerPacket(e,dt){
 const route=packetRoute(e),hub=laneRoutePort(route.hub),fold=laneRoutePort(route.fold);
 if(!hub||!fold)return;
 if(e.packetPassage){
  const s=e.packetPassage;
  if(s.align>0){
   s.align=Math.max(0,s.align-dt);
   const blend=smoothStep(1-s.align),yaw=Math.atan2(s.axis[0],s.axis[2]),pitch=Math.asin(s.axis[1]);
   e.yaw=s.yaw+normAngle(yaw-s.yaw)*blend;e.pitch=s.pitch+(pitch-s.pitch)*blend;e.roll=s.roll*(1-blend);
   e.pos=V.mix(s.alignFrom,s.from,blend);e.vel=[0,0,0];return;
  }
  s.age=Math.min(s.duration,s.age+dt);
  const pose=playerLanePose(s,s.age),axis=s.axis||V.unit(pose.vel);
  Object.assign(e,pose,{yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(clamp(axis[1],-1,1))});
  if(s.age>=s.duration){e.dead=true;burst(fold.pos,'#e4bd8d',12,25);soundAt('jump',fold.pos,{transit:'hole'})}
  return;
 }
 if(e.routePrevious===hub.id){
  e.routePrevious=null;e.packetOutbound=true;e.packetLeg=0;
 }
 const sign=e.packetOutbound?1:-1;
 const segment=route.segments[e.packetLeg];
 if(!segment&&!e.packetOutbound){updateNpcRoute(e,dt,hub);return}
 const axis=gateTravelAxis(fold,V.sub(fold.pos,route.segments.at(-1)[1]),e.vel);
 const allowance=Math.max(85,(fold.scale||20)*2.4),entry=V.sub(fold.pos,V.mul(axis,allowance));
 const point=segment?segment[e.packetOutbound?1:0]:entry;
 if(dist(e.pos,point)<(segment?85:24)){
  if(segment){e.packetLeg+=sign;return}
  e.packetPassage={age:0,duration:Math.max(1.6,(allowance+30)/110),align:1,axis,alignFrom:e.pos.slice(),
   yaw:e.yaw,pitch:e.pitch||0,roll:e.roll||0,from:entry,startVelocity:[0,0,0],
   end:V.add(fold.pos,V.mul(axis,25)),finishVelocity:V.mul(axis,140)};
  if(flight.autoMode==='formation'&&flight.auto===e.id){manualFlight();flight.throttle=0;notify('Formation leader entering the fold')}
  e.cruise=false;return;
 }
 const fix={id:route.id+'/'+e.packetLeg,pos:point,offLane:true,escortCheckpoint:true,r:0};
 if(chartedFurnace()){e.speed=V.len(e.vel);const pass=walkerPassage(fix,e,point);if(pass)fix.pos=pass}
 updateNpcRoute(e,dt,fix);
}
function spawnWalkerPacket(route,state,leg,fleet='hessian'){
 const [a,b]=route.segments[leg],axis=V.unit(V.sub(b,a)),length=dist(a,b);
 const along=clamp(V.dot(V.sub(flight.pos,a),axis),0,length),side=V.cross([0,1,0],axis);
 const outbound=state.next%2===1;
 for(let i=0;i<14;i++){
  const shift=(i%2===0?-1:1)*(880+90*i);
  const pos=V.add(V.add(a,V.mul(axis,clamp(along+shift,0,length))),V.mul(side,95*Math.sin(i+state.next)));
  if(dist(pos,flight.pos)<600||chartedFurnace()&&dist(pos,furnaceSun.lethalCenter)<=furnaceSun.lethalRadius+80||world.some(e=>!e.dead&&dist(pos,e.pos)<e.r+75))continue;
  const e=walkerPacket(route,state.next++,pos,leg,outbound,fleet),dir=V.mul(axis,outbound?1:-1);
  Object.assign(e,{yaw:Math.atan2(dir[0],dir[2]),pitch:0,vel:V.mul(dir,115)});return e;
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
  passage:e.packetPassage,harborBay:e.harborBay,returned:e.routePrevious===laneRoutePort(packetRoute(e).hub)?.id,cargo:{...e.cargo},mineStock:e.mineStock,mineDelay:e.mineDelay,
  aggressed:e.aggressed,retaliating:e.retaliating,cruise:e.cruise,cruiseCharge:e.cruiseCharge,
  port:e.npcPort?{...e.npcPort,port:undefined,berthRoute:e.npcPort.berthRoute?{...e.npcPort.berthRoute,frame:undefined}:undefined}:null}));
 s.mines=world.filter(e=>e.packetMine&&!e.dead).map(e=>({type:e.packetMine,slot:e.packetOwner,damageOwner:e.damageOwner,pos:e.pos.slice(),vel:e.vel.slice(),life:e.life,safe:Math.max(0,e.safeUntil-simTime)}));
}
function restoreWalkerPackets(restore,arrival){
 const state=p.walkerTraffic;if(!state)return;
 if((state.system||'Omega-7')!==p.system||!(chartedFurnace()||chartedWalker())||arrival||!restore){delete p.walkerTraffic;return}

 for(const {route,fleet,slot,leg,outbound,passage,returned,port,...data} of state.ships||[]){
  const path=localPacketRoutes().find(r=>r.id===route),hub=path&&laneRoutePort(path.hub);if(!hub||!data.pos?.every(Number.isFinite))continue;
  const e=Object.assign(walkerPacket(path,slot,data.pos,leg,outbound,saffronFactions[fleet]?fleet:'hessian'),data,{packetPassage:passage,routePrevious:returned?hub.id:null});
  if(port){
   e.npcPort={...port,port:hub.id};portQueueTicket=Math.max(portQueueTicket,port.ticket||0);
   if(port.berthRoute)e.npcPort.berthRoute={...port.berthRoute,frame:berthFrame(hub,e)};
   if(port.phase==='approach'||port.phase==='launch')reserveShutters(hub,Math.max(0,port.duration-port.age),e.harborBay);
   e.docked=['docked','launchqueue'].includes(port.phase);
  }
 }
 for(const m of state.mines||[]){const spec=Hardware.mine.find(s=>s.id===m.type);if(spec)patrolMine(spec,m.pos,m.vel,m.life,m.safe,m.slot,'packet',m.damageOwner)}
}

function resumePacketFormation(){
 const slot=p.walkerTraffic?.follow;if(slot==null)return;
 const leader=world.find(e=>e.walkerPacket&&e.packetSlot===slot&&!e.dead&&!e.docked);
 if(leader&&!isHostile(leader))maneuver('formation',leader);
}
