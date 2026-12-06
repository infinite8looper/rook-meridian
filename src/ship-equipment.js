'use strict';
// Locate the deck and keel on the same mesh used to draw and collide with the ship.
const turretSockets=new WeakMap();
function turretSocket(model,slot,mesh=shipMesh(model)){
 if(!turretSockets.has(mesh))turretSockets.set(mesh,[]);
 const sockets=turretSockets.get(mesh);if(sockets[slot])return sockets[slot];
 const {lo,hi}=contactTree(mesh),side=slot%2?-1:1,down=[0,-side,0];
 const pair=Math.floor(slot/2),deck=[[0,.23],[-.40,.55],[.42,.63],[-.64,.31],[.64,.36]][pair%5];
 const width=hi[0]-lo[0],depth=hi[2]-lo[2],center=(lo[0]+hi[0])*.5;
 let best=null;
 // Favor a broad, level panel near the desired longitudinal station. Some
 // silhouettes have a gap there (twin booms or cargo pods).
 for(const dz of [0,-.08,.08,-.17,.17])for(const dx of [0,-.11,.11,-.24,.24]){
  const x=center+width*(deck[0]*.5+dx),z=lo[2]+depth*(deck[1]+dz);
  const start=[x,side>0?hi[1]+1:lo[1]-1,z],hit=meshContact(mesh,start,down);
  if(!hit)continue;
  const surface=V.add(start,V.mul(down,hit.distance));
  if(meshContact(mesh,V.add(surface,V.mul(hit.normal,.001)),hit.normal))continue;
  const slope=1-side*hit.normal[1],score=3*(Math.abs(dx)+Math.abs(dz))+slope;
  if(!best||score<best.score)best={surface,normal:hit.normal,score};
 }
 // An imported mesh can consist entirely of disconnected parts far from its center.
 if(!best){
  const points=mesh.p;let outer=0;
  for(let i=3;i<points.length;i+=3)if(side*points[i+1]>side*points[outer+1])outer=i;
  best={surface:points.slice(outer,outer+3),normal:[0,side,0]};
 }
 const up=V.mul(best.normal,side),reference=Math.abs(up[2])>.97?[1,0,0]:[0,0,1];
 const right=V.unit(V.cross(up,reference));
 return sockets[slot]={surface:best.surface,normal:best.normal,basis:[right,up,V.cross(right,up)]};
}
const fixedSockets=new WeakMap();
function fixedSocket(model,slot,launcher=false){
 const mesh=shipMesh(model),id=launcher||slot;
 let sockets=fixedSockets.get(mesh);if(!sockets){sockets=new Map();fixedSockets.set(mesh,sockets)}
 if(sockets.has(id))return sockets.get(id);
 const {lo,hi}=contactTree(mesh),width=hi[0]-lo[0],depth=hi[2]-lo[2];
 const preferred=mesh.hardpoints?.[slot];
 const pad=launcher===true?mesh.launcherPads?.port:launcher==='starboard'?mesh.launcherPads?.starboard:null;
 const x=pad?.[0]??(launcher?lo[0]+width*(launcher==='tractor'||launcher==='thruster'?.5:launcher==='shield'?.70:launcher==='mine'?.28:launcher==='countermeasure'?.75:launcher==='starboard'?.83:.17):preferred?.[0]??lo[0]+width*(slot%2?.68:.32));
 const z=pad?.[1]??(launcher?lo[2]+depth*(launcher==='tractor'?.78:launcher==='thruster'?.15:launcher==='shield'?.4:launcher==='mine'||launcher==='countermeasure'?.22:.66):preferred?.[2]??lo[2]+depth*(.72-.115*Math.floor(slot/2)));
 const sign=launcher?-1:1,down=[0,-sign,0];let best=null;
 // A ventral rack on a thin wing still needs clearance from the gun feet above it.
 const gunCount=launcher?Math.max(0,...U.ships.filter(h=>h.model===model).map(h=>h.mounts)):slot;
 const previous=Array.from({length:gunCount},(_,i)=>fixedSocket(model,i).surface);
 if(launcher==='mine'||launcher==='countermeasure')previous.push(fixedSocket(model,0,'shield').surface);
 if(launcher==='shield'||launcher==='mine'||launcher==='countermeasure')previous.push(fixedSocket(model,0,'thruster').surface,fixedSocket(model,0,true).surface,turretSocket(model,1).surface);
 function probe(px,pz){
  const start=[px,sign>0?hi[1]+1:lo[1]-1,pz],hit=meshContact(mesh,start,down);
  if(!hit)return;
  const surface=V.add(start,V.mul(down,hit.distance)),normal=hit.normal;
  if(meshContact(mesh,V.add(surface,V.mul(normal,.001)),normal,.24))return;
  const seat=meshContact(mesh,V.add(surface,V.mul(normal,.1)),V.mul(normal,-1),.102);
  if(!seat||Math.abs(seat.distance-.1)>.002)return;
  const gap=previous.reduce((near,other)=>Math.min(near,dist(surface,other)),Infinity);
  const score=Math.hypot(px-x,pz-z)+.28*(1-normal[1]*sign)+Math.max(0,.25-gap)*12;
  if(!best||score<best.score)best={surface,normal,score};
 }
 for(const dx of [0,-.06,.06,-.15,.15])for(const dz of [0,-.05,.05,-.12,.12])probe(x+width*dx,z+depth*dz);
 // Imported ships can have disconnected bodies. A vertical ray through a triangle centroid
 // still finds an exterior face if all nominal mounting stations are empty.
 if(!best)for(let i=0;i<mesh.p.length;i+=9)probe((mesh.p[i]+mesh.p[i+3]+mesh.p[i+6])/3,(mesh.p[i+2]+mesh.p[i+5]+mesh.p[i+8])/3);
 if(!best){
  for(let i=0;i<mesh.p.length;i+=9){
   const a=mesh.p.slice(i,i+3),b=mesh.p.slice(i+3,i+6),c=mesh.p.slice(i+6,i+9);
   let normal=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));if(V.len(normal)<.99)continue;
   if(normal[1]*sign<0)normal=V.mul(normal,-1);
   const surface=V.mul(V.add(a,V.add(b,c)),1/3),score=Math.hypot(surface[0]-x,surface[2]-z);
   if(!best||score<best.score)best={surface,normal,score};
  }
 }
 const up=best.normal,right=V.unit(V.cross(up,Math.abs(up[2])>.98?[0,1,0]:[0,0,1]));
 const socket={surface:best.surface,normal:up,basis:[right,up,V.cross(right,up)]};sockets.set(id,socket);return socket;
}
function mountToWorld(local,pos,basis,scale){return V.add(pos,V.add(V.mul(basis[0],local[0]*scale),V.add(V.mul(basis[1],local[1]*scale),V.mul(basis[2],local[2]*scale))))}
function weaponSocketFrame(model,slot,turret,pos,basis,scale,mesh){
 const socket=turret?turretSocket(model,slot,mesh):fixedSocket(model,slot),deck=mountToWorld(socket.surface,pos,basis,scale);
 // The socket is the barrel pivot. The underside of the mount sits on the deck.
 return {anchor:V.add(deck,V.mul(worldWeaponAxis(socket.normal,basis),.19)),basis:socket.basis.map(axis=>worldWeaponAxis(axis,basis))};
}
function turretHullMask(model,slot,scale,localAxis,distance=Infinity,mesh=shipMesh(model)){
 const socket=turretSocket(model,slot,mesh),pivot=V.add(socket.surface,V.mul(socket.normal,.19/scale));
 return !!meshContact(mesh,pivot,localAxis,distance/scale);
}
function playerSocket(slot,turret,craft=flight){return weaponSocketFrame(ship().model,slot,turret,craft.pos,craft.direction,pilotHullScale)}
function equipmentAimBasis(axis,hullBasis,ventral=false){
 const up=V.mul(hullBasis[1],ventral?-1:1);let right=V.cross(up,axis);if(V.len(right)<.001)right=hullBasis[0];right=V.unit(right);return [right,V.unit(V.cross(axis,right)),axis];
}
function renderArticulatedWeapon(index,anchor,axis,center,hullBasis,ventral=false,r=renderer){
 const up=V.mul(hullBasis[1],ventral?-1:1),planar=V.sub(axis,V.mul(up,V.dot(axis,up))),yawAxis=V.len(planar)>.001?V.unit(planar):hullBasis[2];
 const base=ventral?[V.mul(hullBasis[0],-1),up,hullBasis[2]]:hullBasis;
 r.mesh('equipment-base',Items.mountBase,anchor,.36,base);
 r.mesh('equipment-yoke',Items.mountYoke,anchor,.36,equipmentAimBasis(yawAxis,hullBasis,ventral));
 r.mesh('mounted-gun-'+index,()=>Items.mountedWeapon(U.guns[index]),center,.36,equipmentAimBasis(axis,hullBasis,ventral));
}
function markMountFired(owner,key){
 owner.mountFired=owner.mountFired||{};owner.mountShots=owner.mountShots||{};owner.mountFired[key]=simTime;owner.mountShots[key]=(owner.mountShots[key]||[]).filter(time=>simTime-time<.25);owner.mountShots[key].push(simTime);
}
function mountRecoil(owner,key){
 return Math.min(.35,(owner.mountShots?.[key]||[owner.mountFired?.[key]??-100]).reduce((sum,time)=>{const age=simTime-time;return sum+(age>=0&&age<.25?Math.sin(age/.25*Math.PI)*.22:0)},0));
}
function localWeaponAxis(worldAxis,basis){return basis.map(v=>V.dot(worldAxis,v))}
function worldWeaponAxis(local,basis){return V.unit(V.add(V.mul(basis[0],local[0]),V.add(V.mul(basis[1],local[1]),V.mul(basis[2],local[2]))))}
function constrainedMountAxis(axis,turret,slot,forwardCos=.5){
 if(!turret){if(axis[2]>=forwardCos)return axis;const lateral=Math.hypot(axis[0],axis[1]);return lateral>1e-8?[axis[0]/lateral*Math.sqrt(1-forwardCos*forwardCos),axis[1]/lateral*Math.sqrt(1-forwardCos*forwardCos),forwardCos]:[0,0,1];}
 const y=slot%2?Math.min(.06,axis[1]):Math.max(-.06,axis[1]),xz=Math.hypot(axis[0],axis[2]);if(Math.abs(y-axis[1])<1e-10)return axis;return xz>1e-8?[axis[0]/xz*Math.sqrt(1-y*y),y,axis[2]/xz*Math.sqrt(1-y*y)]:[0,y,Math.sqrt(1-y*y)];
}
function dampMountAim(state,desired,dt,turret,slot,forwardCos=.5,turnRate=Infinity){
 const axis=constrainedMountAxis(desired,turret,slot,forwardCos),yaw=Math.atan2(axis[0],axis[2]),pitch=Math.asin(clamp(axis[1],-1,1)),blend=1-Math.exp(-14*Math.max(0,dt));
 const yawDelta=normAngle(yaw-state.yaw),pitchDelta=pitch-state.pitch;
 const distance=Math.hypot(yawDelta,pitchDelta);
 const step=Number.isFinite(turnRate)&&distance>0?Math.min(blend,turnRate*Math.max(0,dt)/distance):blend;
 const nextYaw=state.yaw+yawDelta*step,nextPitch=state.pitch+pitchDelta*step;
 const limited=constrainedMountAxis([Math.sin(nextYaw)*Math.cos(nextPitch),Math.sin(nextPitch),Math.cos(nextYaw)*Math.cos(nextPitch)],turret,slot,forwardCos);
 return {yaw:Math.atan2(limited[0],limited[2]),pitch:Math.asin(clamp(limited[1],-1,1)),axis:limited};
}
function clearTurretBarrel(state,model,slot,scale,mesh=shipMesh(model)){
 const socket=turretSocket(model,slot,mesh);
 const blocked=axis=>turretHullMask(model,slot,scale,worldWeaponAxis(axis,socket.basis),.76,mesh);
 if(!blocked(state.axis))return state;
 const sign=slot%2?-1:1,sin=Math.sin(state.yaw),cos=Math.cos(state.yaw);
 const at=elevation=>[sin*Math.cos(elevation),sign*Math.sin(elevation),cos*Math.cos(elevation)];
 // Raise the barrel over the nearest obstruction as the yoke traverses.
 // Distant armor can still mask the shot without restricting its movement.
 let low=sign*state.pitch,high=low;
 do{low=high;high=Math.min(Math.PI/2,high+Math.PI/36)}while(high<Math.PI/2&&blocked(at(high)));
 for(let i=0;i<5;i++){const mid=(low+high)/2;if(blocked(at(mid)))low=mid;else high=mid}
 return {yaw:state.yaw,pitch:sign*high,axis:at(high)};
}
function updatePlayerEquipment(dt){
 const states=flight.mountAim||(flight.mountAim={}),frame=fireFrame();
 for(const mount of weaponMounts()){
  const turret=mount.key.startsWith('t'),slot=turret?+mount.key.slice(1):+mount.key,socket=playerSocket(slot,turret);
  const solution=aimAt(frame,U.guns[mount.index],socket.anchor),desired=V.unit(V.sub(solution.hit,socket.anchor));
  let state=dampMountAim(states[mount.key]||{yaw:0,pitch:0},localWeaponAxis(desired,socket.basis),dt,turret,slot,.5,U.guns[mount.index].turnRate);
  if(turret){
   state=clearTurretBarrel(state,ship().model,slot,pilotHullScale);
   if(!weaponArcAllows(desired,true,slot,socket.basis))state.limit='OUT OF ARC';
   else if(turretHullMask(ship().model,slot,pilotHullScale,localWeaponAxis(desired,flight.direction)))state.limit='HULL MASK';
  }
  states[mount.key]=state;
 }
}
function playerMountPose(slot,turret,spec,craft=flight){
 const {anchor,basis}=playerSocket(slot,turret,craft),state=craft.mountAim?.[turret?'t'+slot:String(slot)],axis=worldWeaponAxis(state?.axis||[0,0,1],basis);
 const key=turret?'t'+slot:String(slot),recoil=mountRecoil(craft,key);
 const center=V.sub(anchor,V.mul(axis,recoil));return {anchor,center,axis,muzzle:V.add(center,V.mul(axis,spec?.splitBeam ? .48 : .72)),socketBasis:basis,basis:equipmentAimBasis(axis,basis,turret&&slot%2===1)};
}
function missileRackFrame(craft=flight){
 return hullMissileRack(ship().model,craft.pos,craft.direction,pilotHullScale,true);
}
function hullMissileRack(model,pos,direction,scale,side){
 const socket=fixedSocket(model,0,side),surface=mountToWorld(socket.surface,pos,direction,scale);
 // The mounting shoe follows the keel. The feed rails stay parallel to the thrust axis.
 const right=worldWeaponAxis(socket.basis[0],direction),forward=direction[2];
 const up=V.unit(V.cross(forward,right)),basis=[right,up,forward];
 return {pos:V.add(surface,V.mul(up,.20)),surface,basis};
}
function missileRackPosition(craft=flight){return missileRackFrame(craft).pos}
function missileRackCapacity(){const spec=U.secondaries[p.secondary];return spec?(spec.kind==='torpedo'?1:4):0}
function missileSlotOffset(slot){return missileRackCapacity()===1?[0,0,0]:[slot%2?.115:-.115,slot<2?0:.19,0]}
function missileSlotPosition(slot,feed=1,craft=flight){const local=missileSlotOffset(slot);local[2]-=(1-feed)*.85;const rack=missileRackFrame(craft);return mountToWorld(local,rack.pos,rack.basis,1)}
function missileLaunchPosition(){return missileSlotPosition((flight.rackNext||0)%missileRackCapacity())}
function missileRackRounds(craft=flight){
 const capacity=missileRackCapacity(),next=(craft.rackNext||0)%capacity,rounds=[];
 for(let i=0;i<Math.min(capacity,p.missiles);i++){const slot=(next+i)%capacity,shot=craft.rackShot,age=simTime-(shot?.time??-100);let feed=1;
  if(shot?.slot===slot&&shot.secondary===p.secondary&&age<shot.reload){const progress=age/shot.reload;if(progress<.2)continue;feed=smoothStep(clamp((progress-.2)/.8,0,1));}
  rounds.push({slot,feed,pos:missileSlotPosition(slot,feed,craft)});
 }
 return rounds;
}
function ordnanceRack(type,craft=flight){
 const spec=hardwareSpec(type),mesh=Items.hardware(spec,type),size=type==='mine'?.28:.23;
 const socket=fixedSocket(ship().model,0,type),basis=socket.basis.map(a=>worldWeaponAxis(a,craft.direction));
 const foot=mountToWorld(socket.surface,craft.pos,craft.direction,pilotHullScale);
 // The attachment shoe is the positive-Y face of the dispenser. Its tubes
 // eject aft along the hull axis while the shoe seats against the keel.
 const aft=V.mul(craft.direction[2],-1),right=V.unit(V.cross(V.mul(basis[1],-1),craft.direction[2]));
 const axes=[right,V.cross(craft.direction[2],right),craft.direction[2]];
 const center=V.add(foot,V.mul(basis[1],contactTree(mesh).hi[1]*size-.018));
 const index=(craft[type+'Feed']||0)%mesh.feedPorts.length;
 return {spec,mesh,center,size,axes,aft,outlet:mountToWorld(mesh.feedPorts[index],center,axes,size)};
}
function renderPlayerEquipment(craft=flight){visitPlayerEquipment(craft,renderer)}
function visitPlayerEquipment(craft,r){
 if(ship().mooring){
  const socket=freightSocket(ship()),seat=mountToWorld(socket.seat,craft.pos,craft.direction,1);
  r.fitting?.('Freight coupler');
  r.mesh('bow coupler '+socket.length,()=>Landmarks.freightCoupler(socket.length),seat,1,craft.direction);
 }
 for(const mount of weaponMounts()){const turret=mount.key.startsWith('t'),slot=turret?+mount.key.slice(1):+mount.key,spec=U.guns[mount.index],pose=playerMountPose(slot,turret,spec,craft);
 r.fitting?.(mount.label,mount);
 renderArticulatedWeapon(mount.index,pose.anchor,pose.axis,pose.center,pose.socketBasis,turret&&slot%2===1,r);
 const age=simTime-(craft.mountFired?.[mount.key]??-100);if(age>=0&&age<.09)r.glow?.(pose.muzzle,spec.color,1.4*(1-age/.09));
 }
 const generator=hardwareSpec('shield');
 if(generator.frame){
  const mount=fixedSocket(ship().model,0,'shield'),model=Items.hardware(generator,'shield');
  const scale=generator.frame==='freight'?.36:.29,foot=mountToWorld(mount.surface,craft.pos,craft.direction,pilotHullScale);
  const basis=mount.basis.map(axis=>worldWeaponAxis(axis,craft.direction));
  const center=V.add(foot,V.mul(basis[1],-contactTree(model).lo[1]*scale-.02));
  r.fitting?.('Shield generator');r.mesh('mounted-shield-'+generator.id,()=>model,center,scale,basis);
 }
 for(const type of ['mine','countermeasure']){
  if(!hardwareSpec(type).cartridge)continue;
  const rack=ordnanceRack(type,craft);
  r.fitting?.(type==='mine'?'Mine dropper':'Countermeasure dispenser');
  r.mesh('dispenser-'+rack.spec.id,()=>rack.mesh,rack.center,rack.size,rack.axes);
 }
 const boost=hardwareSpec('thruster');
 {
  const rack=hullMissileRack(ship().model,craft.pos,craft.direction,pilotHullScale,'thruster');
  const model=Items.hardware(boost,'thruster'),size=.34;
  const center=V.sub(rack.surface,mountToWorld(model.boostFoot,[0,0,0],rack.basis,size));
  r.fitting?.('Thruster');
  r.mesh('mounted-thruster-'+boost.id,()=>model,center,size,rack.basis);
  if(craft.boost&&r.jets){
   const socket=model.boostNozzle;
   const nozzle=mountToWorld(socket.point,center,rack.basis,size),axis=V.mul(rack.basis[2],-1);
   queueDriveJet(r,nozzle,axis,size*socket.radius,2.6,[.51,.83,1],worldClock*16);
   r.glow(nozzle,'#b6dfff',.52);
  }
 }
 const spec=U.secondaries[p.secondary];if(spec){const rack=missileRackFrame(craft);r.fitting?.('Launcher',{key:'launcher',index:p.secondary,label:'Launcher'});r.mesh('mounted-launcher-'+p.secondary,()=>Items.launcherRack(spec),rack.pos,.36,rack.basis);for(const round of missileRackRounds(craft))r.mesh('rack-round-'+p.secondary,()=>Items.projectile(spec),round.pos,.22,rack.basis);}
}
function missileBody(kind='missile'){return Items.projectile({name:kind,kind})}
function drawRocketPlume(r,pos,axis,mesh,size,kind,burn){
 if(burn<=0)return;
 const heavy=kind==='torpedo',ion=kind==='disruptor'||kind==='emp';
 const nozzle=V.add(pos,V.mul(axis,contactTree(mesh).lo[2]*size)),length=burn*size*(heavy?18:13);
 const core=V.sub(nozzle,V.mul(axis,length*.22)),mid=V.sub(nozzle,V.mul(axis,length*.61)),end=V.sub(nozzle,V.mul(axis,length));
 r.beam(nozzle,core,ion?'#c6efff':'#ffdc94',size*.28*burn);
 r.beam(core,mid,ion?'#8bd5ff':'#ffa362',size*.21*burn);
 r.beam(mid,end,ion?'#6898c7':'#c27558',size*.09*burn);
 r.glow(nozzle,ion?'#d2f5ff':'#fff2c7',size*(heavy?4:3)*burn);
}
function npcSocket(e,mount,basis){return weaponSocketFrame(e.model,mount.slot,mount.turret,e.pos,basis,e.scale||pilotHullScale,e.prisonBatteries?Landmarks.prisonTransport():undefined)}
function renderNpcEquipment(e,r=renderer){
 if(dist(r.cam.eye,e.pos)>(e.claimTrain?2200:650)||e.structure||e.capital)return;
 visitNpcEquipment(e,r);
}
const freightPanelSeats=new WeakMap();
function manifestPanelSeats(e){
 const mesh=shipMesh(e.model);
 if(freightPanelSeats.has(mesh))return freightPanelSeats.get(mesh);
 const bounds=contactTree(mesh),seats=[];
 for(const side of [-1,1])for(const fraction of [.32,.68]){
  const startX=side<0?bounds.lo[0]-1:bounds.hi[0]+1,axis=[-side,0,0];
  // All four panel feet must land on the same portion of the carriage skin.
  let best=null,score=Infinity;
  candidates:for(const dz of [0,-.08,.08,-.16,.16,-.24,.24,-.32,.32])for(const y of [0,.08,-.08,.16,-.16,.24,-.24,.32]){
   const z=bounds.lo[2]+(bounds.hi[2]-bounds.lo[2])*fraction+dz,start=[startX,y,z],hit=meshContact(mesh,start,axis);
   if(!hit||V.dot(hit.normal,axis)>-.70)continue;
   const foot=V.add(start,V.mul(axis,hit.distance)),basis=lookAt([0,0,0],hit.normal).basis;
   let gap=0;
   for(const x of [-2.7,2.7])for(const h of [-.76,.76]){
    const origin=mountToWorld([x/36,h/36,.5],foot,basis,1);
    const backing=meshContact(mesh,origin,V.mul(hit.normal,-1),1);
    gap=Math.max(gap,backing?Math.abs(backing.distance-.5)*36:Infinity);
   }
   if(gap<.12&&gap<score){best={foot,basis};score=gap}
   if(score<.001)break candidates;
  }
  if(best)seats.push(best);
 }
 freightPanelSeats.set(mesh,seats);return seats;
}
function visitFreightPanels(e,r){
 const axes=V.basis(e.yaw,e.pitch,e.roll),visit=e.claimVisit,size=e.scale/36;
 const q=visit?.phase==='unload'?1-visit.age/visit.duration:visit?.phase==='load'?visit.age/visit.duration:1;
 for(const [i,seat] of manifestPanelSeats(e).entries()){
  const pos=mountToWorld(seat.foot,e.pos,axes,e.scale),basis=seat.basis.map(v=>worldWeaponAxis(v,axes));
  const stamp=hash((e.name||e.vesselClass||'freight')+'/'+i)%32;
  r.mesh('manifest panel '+stamp,()=>Landmarks.manifestPanel(stamp),pos,size,basis,17);
  if(!r.glow)continue;
  for(let j=0;j<6*q;j++)r.glow(mountToWorld([-2.18+j*.61,.17,.42],pos,basis,size),visit?.phase==='unload'?'#deaf72':'#8bd7bf',.23*size);
 }
}
function depotTorpedoRack(e){
 return hullMissileRack(e.model,e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale,true);
}
function visitNpcEquipment(e,r){
 if(cedarGunLayout(e)){if(e.cedarMissileBattery)visitCedarMissileTurrets(e,r);visitCedarGunTurrets(e,r);return}
 if(e.claimTrain)visitFreightPanels(e,r);
 if(e.claimTrain&&!e.claimArmored){
  const b=V.basis(e.yaw,e.pitch,e.roll),socket=freightSocket(e),seat=mountToWorld(socket.seat,e.pos,b,1);
  r.mesh('bow coupler '+socket.length,()=>Landmarks.freightCoupler(socket.length),seat,1,b);
 }
 if(e.launcherIndex!=null&&e.torpedoStock>0){
  const tube=hullMissileRack(e.model,e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale,true);
  r.mesh('selvedge-torpedo-rail',()=>Items.launcherRack({kind:'torpedo'}),tube.pos,.47,tube.basis);
  r.mesh('rack-missile-torpedo',()=>missileBody('torpedo'),tube.pos,.34,tube.basis);
 }
 if(e.shearRail){
  const rack=shearRack(e);
  r.mesh('shear-torpedo-rail',()=>Items.launcherRack({kind:'torpedo'}),rack.pos,.69,rack.basis);
  if(!p.mission?.expeditionState?.salvo?.[e.expeditionRole])r.mesh('rack-missile-torpedo',()=>missileBody('torpedo'),rack.pos,.52,rack.basis);
 }
 for(const mount of npcLauncherMounts(e)){
  if(mount.key==='depotTube'){
   const rack=depotTorpedoRack(e),spec=U.secondaries[mount.index];r.fitting?.(mount);
   r.mesh('kiln-torpedo-rail',()=>Items.launcherRack(spec),rack.pos,.47,rack.basis);
   if(e.torpedoStock>0)r.mesh('kiln-starkiller-round',()=>Items.projectile(spec),rack.pos,.34,rack.basis);
   continue;
  }
  const disrupt=mount.key==='disruptor',spec=U.secondaries[mount.index],rack=npcLauncherRack(e,mount.key);
  r.fitting?.(mount);
  const rackModel=disrupt?'disruptor-rail':spec.kind==='torpedo'?'npc-torpedo-rail':'badlands-missile-rail';
  r.mesh(rackModel,()=>Items.launcherRack(spec),rack.pos,.39,rack.basis);
  const stock=disrupt?e.disruptorStock:e.missileStock,delay=disrupt?0:e.rackFeed||0;
  if(stock>0&&delay<=1.1){
   const feed=clamp(delay/1.1,0,1),pos=V.add(rack.pos,V.mul(rack.basis[2],-.72*feed));
   r.mesh('rack-round-'+spec.registry,()=>Items.projectile(spec),pos,.26,rack.basis);
  }
 }
 const mounts=npcWeaponMounts(e);
 for(const mount of mounts){const spec=U.guns[mount.index],pose=npcMountPose(e,mount,mounts),age=simTime-(e.mountFired?.[mount.key]??-100);
 const breakup=foundryBreakupAge(e);
 if(breakup!=null){
  const releasedAt=[2,null,null,0,.25][mount.slot];
  if(releasedAt!=null&&breakup>=releasedAt){
   const t=breakup-releasedAt,normal=pose.socketBasis[2];
   const offset=V.add(V.mul(normal,3.8*t),V.mul(pose.socketBasis[0],.9*t));
   const axis=V.unit(V.add(V.mul(pose.axis,Math.cos(t*.72)),V.mul(pose.socketBasis[1],Math.sin(t*.72))));
   renderArticulatedWeapon(mount.index,V.add(pose.anchor,offset),axis,V.add(pose.center,offset),pose.socketBasis,mount.slot%2===1,r);
   continue;
  }
 }
 r.fitting?.(mount);
 renderArticulatedWeapon(mount.index,pose.anchor,pose.axis,pose.center,pose.socketBasis,mount.turret&&mount.slot%2===1,r);if(age>=0&&age<.09)r.glow?.(pose.muzzle,spec.color,1.4*(1-age/.09));
 }
}
