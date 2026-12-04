'use strict';

// The two Hessian trade paths cross open space. Their cylinder axes run from
// the guild approaches to the folds and meet at a dogleg on each route.
const walkerPacketRoutes=[
 {id:'west',fold:'hole:Omega-5',legs:[[-9868,7691,38,14512],[-17128,14717,65,6165]]},
 {id:'east',fold:'hole:Omega-11',legs:[[5265,3945,-80,21359],[18766,9408,-40,9326]]}
].map(route=>({...route,segments:route.legs.map(([x,z,yaw,length])=>{
 const a=yaw*Math.PI/180,half=[-Math.sin(a)*length/2,0,Math.cos(a)*length/2];
 return [V.sub([x,0,z],half),V.add([x,0,z],half)];
})}));
const walkerPacketGoods=['Construction Machinery','Consumer Goods','Engine Components','Food Rations','H-Fuel','Oxygen','Pharmaceuticals','Water'];
function walkerPacketManifest(slot,outbound){
 // Supplies travel both ways. At the guild only cargo actually stocked there can be loaded.
 const names=outbound?walkerPacketGoods.filter(n=>CommodityMarkets.stock('Omega-7','Freistadt Base')?.includes(n)):walkerPacketGoods;
 const seed=hash('claim manifest '+slot+'/'+Number(outbound)),name=names[seed%names.length];
 return {[name]:7+seed%39};
}
function walkerPacket(route,slot,pos,leg,outbound){
 const hull=U.ships.find(h=>h.registry==='Stiletto'),gun=name=>U.guns.findIndex(w=>w.registry===name);
 const e=makeEnemy(pos,false,slot%4,{model:hull.model}),strength=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
 const health=Math.round(4900*1.873887*.04*strength),shield=Math.round(3948*.15*strength);
 const guns=['Natterturn','Natterturn','Natterturn','RoterBlitz','RoterBlitz','RoterBlitz'].map(gun);
 return Object.assign(e,{walkerPacket:route.id,packetSlot:slot,packetLeg:leg,packetOutbound:outbound,kind:'traffic',name:(route.id==='west'?'Ash Post':'Rill Post')+' '+(slot+1),
  faction:'Red Hessians',vesselClass:hull.name,model:hull.model,hullIndex:U.ships.indexOf(hull),personality:'merchant',
  health,maxHealth:health,shield,maxShield:shield,shieldType:'Positron',fitClass:8,gunIndex:guns[0],gunLoadout:guns,gunSlots:6,turretLoadout:[],
  disruptorIndex:U.secondaries.findIndex(w=>w.registry==='Wasp'),disruptorStock:5,launcherIndex:null,missileStock:0,mineStock:20,mineDelay:8,cmStock:20,
  cargo:walkerPacketManifest(slot,outbound),retaliating:false,aggressed:false,laneTarget:null});
}
function packetRoute(e){return walkerPacketRoutes.find(r=>r.id===e.walkerPacket)}
function flyWalkerPacket(e,dt){
 const route=packetRoute(e),hub=laneRoutePort('Freistadt Base'),fold=laneRoutePort(route.fold);
 if(!hub||!fold)return;
 if(e.packetPassage){
  const s=e.packetPassage;s.age=Math.min(s.duration,s.age+dt);
  const pose=playerLanePose(s,s.age),axis=V.unit(pose.vel);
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
 const point=segment?segment[e.packetOutbound?1:0]:fold.pos;
 if(dist(e.pos,point)<(segment?85:125)){
  if(segment){e.packetLeg+=sign;return}
  const axis=V.unit(V.sub(fold.pos,e.pos));
  e.packetPassage={age:0,duration:1.6,from:e.pos.slice(),startVelocity:e.vel.slice(),
   end:V.add(fold.pos,V.mul(axis,25)),finishVelocity:V.mul(axis,160)};
  e.cruise=false;return;
 }
 updateNpcRoute(e,dt,{id:-1,pos:point,offLane:true,escortCheckpoint:true,r:0});
}
function spawnWalkerPacket(route,state,leg){
 const [a,b]=route.segments[leg],axis=V.unit(V.sub(b,a)),length=dist(a,b);
 const along=clamp(V.dot(V.sub(flight.pos,a),axis),0,length),side=V.cross([0,1,0],axis);
 const outbound=state.next%2===1;
 for(let i=0;i<14;i++){
  const shift=(i%2===0?-1:1)*(880+90*i);
  const pos=V.add(V.add(a,V.mul(axis,clamp(along+shift,0,length))),V.mul(side,95*Math.sin(i+state.next)));
  if(dist(pos,flight.pos)<600||world.some(e=>!e.dead&&dist(pos,e.pos)<e.r+75))continue;
  const e=walkerPacket(route,state.next++,pos,leg,outbound),dir=V.mul(axis,outbound?1:-1);
  Object.assign(e,{yaw:Math.atan2(dir[0],dir[2]),pitch:0,vel:V.mul(dir,115)});return e;
 }
}
function updateWalkerPackets(dt){
 if(!chartedWalker()||p.port||p.mission||transit||warp||flight.sequence)return false;
 const state=p.walkerTraffic??={next:0,wait:{}},ships=world.filter(e=>e.walkerPacket&&!e.dead);
 for(const e of ships){
  if(dist(e.pos,flight.pos)>18000&&!e.docked)e.dead=true;
  else if(!e.docked&&!e.packetPassage)layPatrolMine(e,dt,'mooring');
 }
 let active=false;
 for(const route of walkerPacketRoutes){
  const leg=route.segments.findIndex(([a,b])=>segmentGap(a,b,flight.pos)<=750);
  if(leg<0)continue;
  active=true;const wait=(state.wait[route.id]??30)-dt;
  if(wait>0){state.wait[route.id]=wait;continue}
  const local=ships.filter(e=>!e.dead&&!e.docked&&dist(flight.pos,e.pos)<4200);
  state.wait[route.id]=local.some(isHostile)?20:30;
  if(local.length<5&&!local.some(e=>e.walkerPacket===route.id)){
   const e=spawnWalkerPacket(route,state,leg);if(e)ships.push(e);
  }
 }
 return active;
}
function saveWalkerPackets(){
 const s=p.walkerTraffic;if(!s||!chartedWalker())return;
 s.ships=world.filter(e=>e.walkerPacket&&!e.dead).map(e=>({...combatShipSnapshot(e),route:e.walkerPacket,slot:e.packetSlot,leg:e.packetLeg,outbound:e.packetOutbound,
  passage:e.packetPassage,harborBay:e.harborBay,returned:e.routePrevious===laneRoutePort('Freistadt Base')?.id,cargo:{...e.cargo},mineStock:e.mineStock,mineDelay:e.mineDelay,
  aggressed:e.aggressed,retaliating:e.retaliating,cruise:e.cruise,cruiseCharge:e.cruiseCharge,
  port:e.npcPort?{...e.npcPort,port:undefined,berthRoute:e.npcPort.berthRoute?{...e.npcPort.berthRoute,frame:undefined}:undefined}:null}));
 s.mines=world.filter(e=>e.packetMine&&!e.dead).map(e=>({type:e.packetMine,slot:e.packetOwner,pos:e.pos.slice(),vel:e.vel.slice(),life:e.life,safe:Math.max(0,e.safeUntil-simTime)}));
}
function restoreWalkerPackets(restore,arrival){
 const state=p.walkerTraffic;if(!state)return;
 if(!chartedWalker()||arrival||!restore){delete p.walkerTraffic;return}
 const hub=laneRoutePort('Freistadt Base');if(!hub)return;
 for(const {route,slot,leg,outbound,passage,returned,port,...data} of state.ships||[]){
  const path=walkerPacketRoutes.find(r=>r.id===route);if(!path||!data.pos?.every(Number.isFinite))continue;
  const e=Object.assign(walkerPacket(path,slot,data.pos,leg,outbound),data,{packetPassage:passage,routePrevious:returned?hub.id:null});
  if(port){
   e.npcPort={...port,port:hub.id};portQueueTicket=Math.max(portQueueTicket,port.ticket||0);
   if(port.berthRoute)e.npcPort.berthRoute={...port.berthRoute,frame:berthFrame(hub,e)};
   if(port.phase==='approach'||port.phase==='launch')reserveShutters(hub,Math.max(0,port.duration-port.age),e.harborBay);
   e.docked=['docked','launchqueue'].includes(port.phase);
  }
 }
 for(const m of state.mines||[]){const spec=Hardware.mine.find(s=>s.id===m.type);if(spec)patrolMine(spec,m.pos,m.vel,m.life,m.safe,m.slot,'packet')}
}
