'use strict';

// Root-component HpDockMount, HpDockPoint01/02, and the mount's local Y/Z axes.
const cobaltHardpoints=[
 {mount:[-29.879,-37.653,7.475],p1:[-85.110,-55.564,7.457],p2:[-116.502,-65.926,7.458],up:[-.306307,.949509,-.067883],out:[-.951696,-.307042,-.000421]},
 {mount:[46.949,-12.282,-1.697],p1:[89.610,-49.937,9.858],p2:[113.781,-71.515,16.412],up:[.640436,.756915,.130084],out:[.731178,-.652736,.198280]},
 {mount:[-124.162,3.066,5.615],p1:[-374.403,2.487,4.599],p2:[-425.112,2.370,4.393],up:[-.002205,.999640,-.026744],out:[-.999989,-.002315,-.004060]}
];
function isFragmentDock(port){return !!(isGasRefinery(port)||port?.cobaltDocks||port?.lensDocks||port?.rift5Docks)}
const cobaltSocketSeats=[];
function cobaltSocketSeat(i,type){
 if(type)return lensDockSeat(i);
 if(cobaltSocketSeats[i])return cobaltSocketSeats[i];
 const h=cobaltHardpoints[i],basis=lookAt([0,0,0],h.out,1,h.up).basis,skin=Landmarks.gloamingShell(true);
 // Seat the gallery against this fragment's actual rock across its whole width.
 let surface=-Infinity;
 for(const x of [-18,0,18])for(const y of [-10,0,10]){
  const from=mountToWorld([x,y,500],h.mount,basis,1),hit=orientedMeshContact(skin,[0,0,0],V.basis(),1,from,V.mul(basis[2],-1),700);
  if(hit)surface=Math.max(surface,500-hit.distance);
 }
 const local=V.add(h.mount,V.mul(basis[2],(Number.isFinite(surface)?surface:0)+(i===2?18:14)));
 return cobaltSocketSeats[i]={local,basis};
}
function fighterBayCount(port){return port?.rift5Docks?rift5Bases[port.rift5Docks].bays:2}
function externalBay(port,slot){return slot>=fighterBayCount(port)}
function fragmentShutterTime(port){return port.rift5Docks==='cadiz'?8:10/3}
function cobaltBaySlot(craft=flight,port=null){
 if(isGasRefinery(port))return veil19Slot(port,craft);
 const count=fighterBayCount(port),mooring=(craft===flight?ship():craft).mooring;
 if(mooring==='medium')return count;
 if(mooring==='large'&&port?.rift5Docks)return count+1;
 const slot=craft===flight?p.cobaltBay:craft.harborBay;
 return Number.isInteger(slot)&&slot>=0&&slot<count?slot:0;
}
function cobaltDockFrame(port,i,craft=flight){
 const h=port.winterRig?winterGasDocks[i-2]:isGasRefinery(port)?veil19MinerDocks[i]:port.rift5Docks?rift5Bases[port.rift5Docks].docks[i]:cobaltHardpoints[i];
 const seat=isGasRefinery(port)?{local:h.mount,basis:lookAt([0,0,0],h.out,1,h.up||[0,1,0]).basis}:port.rift5Docks?{local:h.mount,basis:h.basis}:cobaltSocketSeat(i,port.lensDocks),rot=V.basis(port.yaw,port.pitch,port.roll);
 const basis=seat.basis.map(v=>worldWeaponAxis(v,rot)),axis=basis[2],mount=mountToWorld(seat.local,port.pos,rot,1);
 const moor=externalBay(port,i),body=isGasRefinery(port)?berthBodyRadius(port):port.r,mouth=moor?mount:V.add(mount,V.mul(axis,isGasRefinery(port)?(i===0?35.657:32.932):port.rift5Docks?h.depth:19));
 let offset=[0,0,0];
 if(moor&&craft){
  const s=freightSocket(craft===flight?ship():craft);
  offset=V.add(V.mul(axis,s.reach),V.sub(V.mul(basis[0],s.seat[0]),V.mul(basis[1],s.seat[1])));
 }
 const inside=V.add(mount,offset),fix=point=>mountToWorld(V.sub(point,h.mount),inside,rot,1);
 const entry=fix(h.p1),exit=fix(h.p2);
 // The orbit must clear the fragment before it turns onto the outer approach ray.
 const radius=V.dot(V.sub(exit,port.pos),axis),origin=V.sub(exit,V.mul(axis,radius));
 return {planet:false,basis,axis,body,origin,mouthRadius:radius,mouth,inside,entry,exit,mount,slot:i,
  scale:1,bound:moor?6:66,mesh:null,key:(port.winterRig||port.lensDocks||port.rift5Docks?port.name:'Cobalt')+' '+('ABCDEFG'[i]),trigger:port.winterRig&&i===6?2:isGasRefinery(port)?(moor?2.5:5):moor?(i===fighterBayCount(port)?5:10):2.5};
}
function cobaltBayOccupied(port,slot,craft){
 if(craft!==flight&&(flight.sequence?.port===port||flight.portRequest?.port===port.id||p.port===port.name)&&cobaltBaySlot(flight,port)===slot)return true;
 return world.some(e=>e!==craft&&!e.dead&&e.npcPort?.port===port.id&&cobaltBaySlot(e,port)===slot);
}
function assignCobaltBay(port,craft){
 if(craft!==flight&&craft.npcPort||craft===flight&&(flight.portRequest?.port===port.id||flight.sequence?.port===port||p.port===port.name))return;
 let slot=cobaltBaySlot(craft,port);
 if(isGasRefinery(port)||!externalBay(port,slot)){
  const score=i=>dist(craft.pos,cobaltDockFrame(port,i,craft).exit)+(cobaltBayOccupied(port,i,craft)?1e6:0);
  const slots=isGasRefinery(port)?veil19MinerSlots(port,craft):Array.from({length:fighterBayCount(port)},(_,i)=>i);
  slot=slots[0];let best=score(slot);
  for(const i of slots.slice(1)){const cost=score(i);if(cost<best){slot=i;best=cost}}
 }
 if(craft===flight)p.cobaltBay=slot;else craft.harborBay=slot;
}
function cobaltCorridorBusy(port,craft){
 const pilot=!craft,slot=cobaltBaySlot(craft||flight,port),req=flight.portRequest;
 // An occupied external clamp must release its resident before an earlier arrival can move.
 const vacatingMoor=externalBay(port,slot)&&(pilot?p.port===port.name:craft.npcPort?.phase==='launchqueue');
 const ticket=pilot?req?.ticket:craft.npcPort?.ticket;
 if(!pilot&&cobaltBaySlot(flight,port)===slot){
  if(flight.sequence?.port===port||externalBay(port,slot)&&p.port===port.name)return true;
  if(!vacatingMoor&&req?.port===port.id&&req.ticket<(ticket??Infinity))return true;
 }
 return world.some(e=>{
  const s=e.npcPort;if(e===craft||e.dead||s?.port!==port.id||cobaltBaySlot(e,port)!==slot)return false;
  return s.phase==='approach'||s.phase==='launch'||externalBay(port,slot)&&['docked','launchqueue'].includes(s.phase)||!vacatingMoor&&['queue','launchqueue'].includes(s.phase)&&s.ticket<(ticket??Infinity);
 });
}
function freightLatchSecure(closure){return closure>.92}
function cobaltJawClosure(port,slot=2){
 const s=flight.sequence;
 if(cobaltBaySlot(flight,port)===slot){
  if(s?.port===port)return smoothStep(clamp((s.kind==='dock'?s.t-s.berthRoute.duration:freightLatchTime-s.t)/freightLatchTime,0,1));
  if(mode==='station'&&p.port===port.name)return 1;
 }
 const e=world.find(q=>!q.dead&&q.npcPort?.port===port.id&&q.npcPort.phase!=='queue'&&cobaltBaySlot(q,port)===slot);
 if(!e)return 0;
 const v=e.npcPort;
 if(v.phase==='approach')return smoothStep(clamp((v.age-v.berthRoute.duration)/freightLatchTime,0,1));
 if(v.phase==='launch')return 1-smoothStep(clamp(v.age/freightLatchTime,0,1));
 return ['docked','launchqueue'].includes(v.phase)?1:0;
}
const cobaltLiftTravel=43.69029;
function visitCobaltGallery(r,b,lift){
 r.mesh('Cobalt pressure gallery',Landmarks.berthGallery,b.mouth,1,b.basis,9);
 for(const side of [-1,1]){
  const leaf=mountToWorld([side*8.6,lift,-1],b.mouth,b.basis,1);
  r.mesh('Cobalt lift door',Landmarks.harborShutter,leaf,.8,b.basis,17);
 }
}
// The inner tunnel is 18.2 m high. The leaves overlap the sill by 2.5 m.
// While sealed, draw its actual inner surfaces immediately, giving the
// station worker the first part of the lift stroke to finish the exterior.
function drawClosedCobaltBay(port,r,camera){
 const s=flight.sequence;
 if(s?.kind!=='launch'||s.port!==port||s.mooring||flight.view!=='cockpit')return false;
 const slot=cobaltBaySlot(flight,port),lift=cobaltLiftTravel*shutterOpening(port,slot);
 if(lift>=2)return false;
 const bay=cobaltDockFrame(port,slot,null);
 if(dist(camera.eye,bay.mount)>5||V.dot(camera.basis[2],bay.axis)<.99)return false;
 visitCobaltGallery(r,bay,lift);
 return true;
}
function visitCobaltDocks(port,r){
 for(const slot of [0,1])visitCobaltGallery(r,cobaltDockFrame(port,slot,null),cobaltLiftTravel*shutterOpening(port,slot));
 const c=cobaltDockFrame(port,2,null),root=V.sub(c.mount,V.mul(c.axis,40));
 r.mesh('Cobalt mooring boom',()=>Landmarks.freightCoupler(10),root,4,c.basis,17);
 const closure=cobaltJawClosure(port),locked=freightLatchSecure(closure);
 r.mesh('Cobalt pressure face',()=>Landmarks.freightFace(),c.mount,1,c.basis,23,'#ffffff','art/material-hull.webp');
 r.mesh('Cobalt indicator '+locked,()=>Landmarks.freightFace(locked),c.mount,1,c.basis,17);
 visitFreightJaws(r,'Cobalt medium jaw',c.mount,c.basis,3.8,closure);
}
function cobaltMoorCamera(port){
 const b=cobaltDockFrame(port,cobaltBaySlot(flight,port));
 return lookAt(mountToWorld([44,18,55],b.mount,b.basis,1),V.add(b.mount,V.mul(b.axis,13)),.98,b.basis[1]);
}

function savedLanternApproach(port,sequence){
 return port?.lanternMine&&sequence?.kind==='dock'&&step()?.refugeRoom==='lantern'&&!!p.mission?.outlaw?.ice;
}
function saveCobaltClearance(){
 const port=flight.sequence?.port||getE(flight.portRequest?.port??flight.auto);
 const lantern=savedLanternApproach(port,flight.sequence);
 const storyDock=lantern||azurePier(port)||greyhavenLanding(port,flight.sequence?.kind);
 if(!isFragmentDock(port)&&!port?.planetRing&&!port?.recoveryFerry&&!port?.newgatePrison&&!guildMoor(port)&&!storyDock&&!flight.sequence?.iceLift){delete p.cobaltClearance;return}
 const s=flight.sequence?.port===port?flight.sequence:null,r=flight.portRequest?.port===port.id?flight.portRequest:null;
 if(!s&&!r&&(port.newgatePrison||!(flight.auto===port.id&&flight.autoMode==='dock'))){delete p.cobaltClearance;return}
 const record={system:p.system,portName:port.name,bay:port.planetRing?planetRingSlot(port):isFragmentDock(port)?cobaltBaySlot(flight,port):undefined,kind:s?.kind||r?.kind||'dock',pos:flight.pos.slice(),vel:flight.vel.slice(),
  yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll,ticket:r?.ticket};
 if((port.recoveryFerry||port.newgatePrison||lantern)&&port.shutterCycle){
  const c=port.shutterCycle;record.shutter={from:c.from,start:c.start-worldClock,until:c.until-worldClock};
 }
 if(s){
  const {port,done,berthRoute,...sequence}=s;
  if(s.iceLift)sequence.iceLift={...s.iceLift,frame:undefined};
  record.sequence={...sequence,berthRoute:berthRoute?{...berthRoute,frame:undefined}:undefined};
 }
 p.cobaltClearance=record;
}
function resumeCobaltClearance(){
 const r=p.cobaltClearance,port=r&&(!r.system||r.system===p.system)&&(laneRoutePort(r.portName||'Nome Base')||world.find(e=>guildMoor(e)&&e.name===r.portName));
 const lantern=savedLanternApproach(port,r?.sequence);
 const storyDock=lantern||azurePier(port)||greyhavenLanding(port,r?.sequence?.kind);
 if(!isFragmentDock(port)&&!port?.planetRing&&!port?.recoveryFerry&&!port?.newgatePrison&&!guildMoor(port)&&!storyDock&&!(r?.sequence?.iceLift&&port&&hasCopperWorks(port)))return false;
 if(port.planetRing)p.planetRingBay=r.bay===1?1:0;
 if(isFragmentDock(port))p.cobaltBay=r.bay;
 if((port.recoveryFerry||port.newgatePrison||lantern)&&r.shutter)port.shutterCycle={from:r.shutter.from,start:worldClock+r.shutter.start,until:worldClock+r.shutter.until};
 if(r.kind==='dock')enterFlight();else if(!r.sequence)stationPage('concourse');
 Object.assign(flight,{pos:r.pos,vel:r.vel,yaw:r.yaw,pitch:r.pitch,roll:r.roll,direction:V.basis(r.yaw,r.pitch,r.roll)});
 if(r.sequence){
  const s=r.sequence,berthRoute=s.berthRoute?{...s.berthRoute,frame:berthFrame(port)}:undefined;
  flight.sequence={...s,berthRoute,port,done:r.kind==='dock'?()=>dockAt(port):finishLaunch};
  if(s.iceLift){
   flight.sequence.iceLift={...s.iceLift,frame:berthFrame(port)};
   approachPose(flight.sequence,s.t/s.duration);
  }
  mode='approach';page='';focusId=port.id;
  if(s.kind==='launch'&&s.surfaceAge==null){
   // Older saves may be partway through a reverse departure.
   if(s.mooring){
    Object.assign(flight.sequence,{yaw:s.endYaw,pitch:s.endPitch,roll:deckRoll(berthFrame(port).basis)});
    approachPose(flight.sequence,s.t/s.duration);
   }
   startLaunchSeat(s.t+(s.climbElapsed||0));
  }else if(s.surfaceAge!=null)flight.projectorLaunchAt=null;
  // showHUD immediately updates instruments and touch controls. Give them
  // the saved projector phase and forward pose on the very first update.
  showHUD();ui.classList.add('approaching');
  if(s.surfaceAge!=null)openCopperfieldLanding(flight.sequence);
 }else{
  if(r.ticket!=null){portQueueTicket=Math.max(portQueueTicket,r.ticket);flight.portRequest={port:port.id,kind:r.kind,ticket:r.ticket}}
  if(r.kind==='dock'){
   flight.auto=port.id;flight.autoMode='dock';focusId=port.id;
   if(r.ticket!=null)flight.dockingWait=port.id;
  }
 }
 return true;
}
function saveCobaltDoors(port){
 if(!isFragmentDock(port)||!port.harborCycles)return;
 return Object.fromEntries(Object.entries(port.harborCycles).map(([slot,c])=>[slot,{from:c.from,start:c.start-worldClock,until:c.until-worldClock}]));
}
function restoreCobaltDoors(port,records){
 if(!isFragmentDock(port)||!records)return;
 port.harborCycles=Object.fromEntries(Object.entries(records).map(([slot,c])=>[slot,{from:c.from,start:worldClock+c.start,until:worldClock+c.until}]));
}

function saveCobaltVisitors(port){
 if(!isFragmentDock(port)&&!port?.planetRing)return [];
 return world.filter(e=>!e.dead&&!e.asterTrade&&e.regionalSlot!=null&&e.npcPort?.port===port.id).map(e=>({
  slot:e.regionalSlot,visit:savedNpcBerth(e),actor:{...combatShipSnapshot(e),harborBay:e.harborBay,routeLeg:e.routeLeg,
   cargo:e.cargo,cargoAge:e.cargoAge,aggressed:e.aggressed,retaliating:e.retaliating,missileStock:e.missileStock,mineStock:e.mineStock}
 }));
}
function restoreCobaltVisitors(port,records){
 if(!isFragmentDock(port)&&!port?.planetRing)return;
 for(const {slot,visit,actor} of records||[]){
  const e=world.find(q=>q.regionalSlot===slot);
  if(e){Object.assign(e,actor);restoreNpcBerth(e,port,visit)}
 }
}
