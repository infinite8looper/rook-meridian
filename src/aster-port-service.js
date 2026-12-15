'use strict';

// A–D are faced in pairs. E/F receive a transport's bow. G is the large moor.
function asterDockFrame(port,slot,craft){
 const main=berthFrame(port),scale=port.scale/35,medium=slot==='E'||slot==='F',large=slot==='G';
 const reverse=['B','D','E'].includes(slot),axis=V.mul(main.axis,reverse?-1:1);
 const basis=reverse?[V.mul(main.basis[0],-1),main.basis[1],axis]:main.basis;
 const side=['C','D'].includes(slot)?-54*scale:0,height=(medium?51:large?144:0)*scale;
 const reach=medium||large?main.mouthRadius:main.mouthRadius+(side?-15*scale:0);
 const mouth=V.add(port.pos,V.add(V.mul(main.basis[0],side),V.add(V.mul(basis[1],height),V.mul(axis,reach))));
 const socket=medium&&craft?freightSocket(craft):null;
 const offset=socket?V.sub(V.mul(basis[0],socket.seat[0]),V.mul(basis[1],socket.seat[1])):[0,0,0];
 const inside=V.add(mouth,V.add(offset,V.mul(axis,socket?socket.reach:-16*scale)));
 return {axis,basis,mouth,inside,exit:V.add(inside,V.mul(axis,socket?200:115)),scale};
}
function asterJawClosure(visit){
 if(visit?.phase!=='service')return 0;
 return smoothStep(clamp(Math.min(visit.time,6-visit.time)/freightLatchTime,0,1));
}
function visitAsterDocks(port,r){
 for(const slot of ['B','C','D','E','F','G']){
  const b=asterDockFrame(port,slot);
  if(slot<'E'){
   r.mesh('berth-gallery',Landmarks.berthGallery,b.mouth,b.scale,b.basis,9);
   const back=V.sub(b.mouth,V.mul(b.axis,32*b.scale)),core=V.mix(port.pos,back,.45);
   const length=dist(core,back)/(5*b.scale);
   r.mesh('Ames transfer neck '+slot,()=>Landmarks.freightCoupler(length),core,5*b.scale,lookAt(core,back).basis);
   continue;
  }
  const root=mountToWorld([0,(slot==='G'?50:23)*b.scale,0],port.pos,b.basis,1);
  const length=dist(root,b.mouth),axis=lookAt(root,b.mouth).basis;
  r.mesh('Ames mooring boom '+slot,()=>Landmarks.freightCoupler(length/(3*b.scale)),root,3*b.scale,axis);
  const occupant=world.find(e=>!e.dead&&e.asterVisit?.slot===slot&&e.asterVisit.phase==='service');
  const width=slot==='G'?5:3;
  visitFreightJaws(r,'Ames mooring jaw '+width,b.mouth,b.basis,width,asterJawClosure(occupant?.asterVisit));
 }
}
function asterServiceSlots(e){return e.asterTrade==='transport'?['E','F']:['A','B','C','D']}
function asterPortHasVisitor(port,slot){
 return world.some(e=>!e.dead&&e.asterVisit?.slot===slot);
}
function asterVisitSlot(port,e){
 const slots=asterServiceSlots(e),v=e.asterVisit;
 // Earlier requests of the same class get first choice of an open fitting.
 if(world.some(q=>!q.dead&&q!==e&&q.asterVisit?.phase==='queue'&&q.asterVisit.ticket<v.ticket&&asterServiceSlots(q)[0]===slots[0]))return null;
 return slots.filter(slot=>!asterPortHasVisitor(port,slot)&&(slot!=='A'||!portCorridorBusy(port,e)&&flight.portRequest?.port!==port.id))
  .sort((a,b)=>dist(e.pos,asterDockFrame(port,a,e).exit)-dist(e.pos,asterDockFrame(port,b,e).exit))[0]||null;
}
function asterPortHolding(port,e){
 const angle=(e.asterGroup*.71+e.asterSlot*.49)*Math.PI,level=(e.asterGroup%3)*135;
 return V.add(port.pos,[760*Math.cos(angle),380+level,760*Math.sin(angle)]);
}
function asterQueueGate(e){
 if(e?.asterLeg!=='gate'||e.deliveryPort||!chartedAster())return;
 const gate=asterTradeGate(e);
 if(gate&&surveyedBuiltGate(gate)&&(dist(e.pos,gate.pos)<1300||p.asterCrossing?.group===e.asterGroup))return gate;
}
function asterFormationOrders(){
 const leader=getE(transit?.formation??(flight.autoMode==='formation'?flight.auto:null));
 if(!leader?.asterTrade||leader.deliveryPort||!chartedAster())return;
 const gate=asterQueueGate(leader);
 if(gate){
  const ahead=world.filter(q=>q.asterGroup===leader.asterGroup&&!q.dead&&!q.docked&&
   q.asterLeg==='gate'&&dist(q.pos,gate.pos)<1800).length;
  return ['Holding off '+gate.name,ahead+(ahead===1?' ship':' ships')+' ahead · Autopilot follows the last ship through'];
 }
 if(leader.asterLeg==='cross'){
  const {occupied,opposed}=asterClearance(leader,asterLaneEnd(leader.asterOutbound,false));
  if(opposed)return [occupied?'Waiting for oncoming freight':'Passing oncoming freight',
   'Autopilot takes the '+(leader.asterOutbound?'upper':'lower')+' route through the junction'];
 }
 if(leader.asterLeg==='north'||leader.asterLeg==='south'){
  const entry=asterLaneEnd(leader.asterLeg==='south',true);
  const seconds=Math.ceil(laneRepairUntil(entry)-simTime-1e-8);
  if(seconds>0)return ['Lane offline · '+seconds+' s to repair','Stay in formation while the convoy flies clear'];
 }
}
// The usual escort seat rotates into the launch corridor when a carrier
// turns to dock. Peel away to the near side of its assigned track instead.
function asterViewingPosition(e){
 // A departing file hands the formation to successively later escorts.
 // Park outside the gate instead of chasing each new slot back across
 // the moving leaves. The final hull will request our own gate clearance.
 const gate=asterQueueGate(e);
 if(gate){
  const approach=lookAt(asterLaneEnd(e.asterOutbound,true).pos,gate.pos).basis;
  return {point:mountToWorld([150,135,-705],gate.pos,approach,1),sight:gate.pos,up:approach[1]};
 }
 const v=e.asterVisit;
 if(v?.phase!=='outer'||v.slot<'E')return null;
 const port=laneRoutePort('Ames Research Station');if(!port)return null;
 const b=asterDockFrame(port,v.slot,e);
 v.viewSide??=V.dot(V.sub(flight.pos,b.exit),b.basis[0])<0?-1:1;
 return {point:mountToWorld([v.viewSide*205,125,-40],b.exit,b.basis,1),sight:V.mix(b.inside,b.exit,.5),up:b.basis[1]};
}
function approachAsterFix(e,point,dt){
 const gap=dist(e.pos,point);
 if(gap<.12&&V.len(e.vel)<1){e.pos=point.slice();e.vel=[0,0,0];return true}
 const dir=V.unit(V.sub(point,e.pos)),detour=npcSceneryDetour(e,null,dir,gap);
 const speed=Math.min(160,Math.sqrt(24*gap),gap*1.6);
 e.vel=V.mix(e.vel,V.mul(detour||dir,speed),1-Math.exp(-dt*3.2));
 e.pos=V.add(e.pos,V.mul(e.vel,dt));
 alignWingSlot(e,dt,gap,lookAt(e.pos,point).basis);
 return false;
}
// The smaller ships need to come around the ends of the two upper
// freight rails. Use the same clearance curve on the way back up.
function asterApronPath(e,b,from,end){
 const delta=V.sub(end,from),length=V.len(delta);
 const side=V.dot(V.sub(e.asterVisit.phase==='outer'?from:end,b.exit),b.basis[0]);
 const bow=e.mooring?0:Math.min(160,length*.31);
 const bend=V.mul(b.basis[0],side<0?-bow:bow);
 return {from:from.slice(),end,delta,bend,age:0,duration:Math.max(2,1.9*Math.hypot(length,2*bow)/160)};
}
function flyAsterApron(e,v,dt){
 const path=v.transfer;
 path.age+=dt;
 const t=Math.min(path.age/path.duration,1);
 const q=t*t*t*(10+t*(-15+6*t)),dq=30*t*t*(1-t)*(1-t)/path.duration;
 e.pos=V.add(V.mix(path.from,path.end,q),V.mul(path.bend,4*q*(1-q)));
 const tangent=V.add(path.delta,V.mul(path.bend,4-8*q));
 e.vel=V.mul(tangent,dq);
 alignWingSlot(e,dt,0,lookAt([0,0,0],tangent).basis);
 if(t<1)return false;
 delete v.transfer;return true;
}
// Keep the manoeuvre with the berth ticket across a save. At the outer
// marker the whole ship can turn without swinging its tail into the lock.
function asterBerthTurn(e,v,basis,dt){
 const turn=v.turn??={from:V.basis(e.yaw,e.pitch,e.roll),age:0};
 turn.age+=dt;
 const t=smoothStep(clamp(turn.age/(e.mooring?3.6:2.4),0,1));
 const frame=basis=>({eye:e.pos,basis,fov:1});
 const pose=blendCamera(frame(turn.from),frame(basis),t).basis,nose=pose[2];
 e.yaw=Math.atan2(nose[0],nose[2]);e.pitch=Math.asin(clamp(nose[1],-1,1));e.roll=deckRoll(pose);
 e.vel=[0,0,0];
 if(t<1)return false;
 delete v.turn;return true;
}
function asterBerthRail(e,v,target,dt){
 // Start at the saved position, including pilots saved on the old straight rail.
 const rail=v.rail??={from:e.pos.slice(),age:0,duration:dist(e.pos,target)/(e.mooring?28:24)};
 rail.age+=dt;
 const q=rail.duration?Math.min(1,rail.age/rail.duration):1;
 e.pos=V.mix(rail.from,target,smoothStep(q));
 e.vel=q<1?V.mul(V.sub(target,rail.from),6*q*(1-q)/rail.duration):[0,0,0];
 if(q<1)return false;
 delete v.rail;return true;
}
function loadAsterFreight(e,port){
 if(e.asterTrade==='hole-trader'){loadAsterHoleFreight(e);return}
 if(!['freighter','transport'].includes(e.asterTrade))return;
 const stock=CommodityMarkets.stock(p.system,port.name)||[],goods=asterFreightGoods[asterCarriers.indexOf(e.faction)].filter(g=>stock.includes(g));
 e.cargo={};e.cargoAge={};
 if(goods.length){
  const seed=hash(e.faction+'/'+e.asterGroup+'/'+e.asterSlot+'/Ames');
  e.cargo[goods[seed%goods.length]]=64+seed%129;
 }
}
function flyAsterPortVisit(e,dt){
 const port=laneRoutePort('Ames Research Station'),v=e.asterVisit??={phase:'inbound'};
 advanceNpcCruise(e,dt,false);
 if(v.phase==='ready'){
  const members=world.filter(q=>q.asterGroup===e.asterGroup&&!q.dead);
  if(members.every(q=>q.asterVisit?.phase==='ready'))for(const q of members){
   delete q.asterVisit;
   if(q.asterHacker){q.asterLeg='hole-trade';q.asterDestination='Galileo'}
   else {q.asterLeg='cross';delete q.asterDestination}
  }
  return;
 }
 if(v.phase==='inbound'||v.phase==='rally'){
  // A pilot saved before clearance curves may already be on the return leg.
  const arrived=v.transfer?flyAsterApron(e,v,dt):approachAsterFix(e,asterPortHolding(port,e),dt);
  if(!arrived)return;
  e.vel=[0,0,0];
  if(v.phase==='rally'){v.phase='ready';return}
  v.phase='queue';v.ticket=p.asterTraffic.portTicket=(p.asterTraffic.portTicket||0)+1;
 }
 if(v.phase==='queue'){
  const slot=asterVisitSlot(port,e);if(!slot)return;
  v.slot=slot;v.phase='outer';
 }
 const b=asterDockFrame(port,v.slot,e);
 if(v.phase==='outer'){
  if(dist(e.pos,b.exit)>.01||v.transfer){
   v.transfer??=asterApronPath(e,b,e.pos,b.exit);
   if(!flyAsterApron(e,v,dt))return;
  }
  if(flight.auto===e.id&&flight.autoMode==='formation'){
   manualFlight();flight.throttle=0;notify('Formation leader docking · hold clear');
  }
  v.phase='approach';v.align=true;e.vel=[0,0,0];
 }
 if(v.phase==='service'){
  v.time=Math.max(0,v.time-dt);if(v.time>0)return;
  loadAsterFreight(e,port);e.docked=false;v.phase='release';
  // A–D have space to turn behind the doors. E/F hold the bow
  // against an exposed socket and must back out along the same axis.
  if(v.slot<'E'){
   e.yaw=Math.atan2(b.axis[0],b.axis[2]);e.pitch=Math.asin(b.axis[1]);e.roll=deckRoll(b.basis);
  }
 }
 if(v.align){
  if(asterBerthTurn(e,v,[V.mul(b.basis[0],-1),b.basis[1],V.mul(b.axis,-1)],dt))delete v.align;
  return;
 }
 if(!v.turn&&!asterBerthRail(e,v,v.phase==='approach'?b.inside:b.exit,dt))return;
 if(v.phase==='approach'){
  if(e.asterReceiptDue){
   delete e.asterReceiptDue;
   unloadAsterDelivery(e,port.name);
  }
  v.phase='service';v.time=6;e.docked=v.slot<'E';return;
 }
 const path=v.departure??=asterApronPath(e,b,e.pos,asterPortHolding(port,e));
 const out=V.add(path.delta,V.mul(path.bend,4));
 if(!asterBerthTurn(e,v,lookAt([0,0,0],out).basis,dt))return;
 delete v.slot;delete v.departure;v.phase='rally';v.transfer=path;
}
function spawnAsterPortArrival(state,roles,fleet,double,outbound,port){
 const ring=asterLaneEnd(!outbound,false),axis=V.unit(V.sub(port.pos,ring.pos));
 const yaw=Math.atan2(axis[0],axis[2]),pitch=Math.asin(axis[1]),basis=V.basis(yaw,pitch);
 for(const drift of [1,-1,2,-2]){
  const lead=mountToWorld([drift*270,180,320],ring.pos,basis,1);
  const places=roles.map((_,slot)=>slot?mountToWorld(asterWingSeat({faction:asterCarriers[fleet],asterSlot:slot,asterDouble:double}),lead,basis,1):lead);
  if(places.some(pos=>asterArrivalExcluded(pos)||dist(flight.pos,pos)<750||world.some(q=>!q.dead&&!q.docked&&dist(q.pos,pos)<(q.r||0)+120)))continue;
  const group=state.next++;
  for(const [slot,pos] of places.entries()){
   const e=createAsterTrader(fleet,roles[slot],slot,group,double,outbound,pos);
   Object.assign(e,{asterLeg:'port-inbound',yaw,pitch,vel:V.mul(axis,90)});
  }
  return;
 }
}
