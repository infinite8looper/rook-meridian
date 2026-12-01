'use strict';
function shipMountLocal(model,slot,turret=false){
 if(turret)return [(Math.floor(slot/2)%2?1:-1)*.75,slot%2?-.65:.65,-.35-Math.floor(slot/4)*.5];
 const socket=Models.ship(model).hardpoints?.[slot];return socket?socket.slice():[(slot%2?1:-1)*.30*Math.floor((slot+1)/2),.28,1.1-Math.floor(slot/2)*.35];
}
function mountToWorld(local,pos,basis,scale){return V.add(pos,V.add(V.mul(basis[0],local[0]*scale),V.add(V.mul(basis[1],local[1]*scale),V.mul(basis[2],local[2]*scale))))}
function playerMountAnchor(slot,turret=false,craft=flight){return mountToWorld(shipMountLocal(ship().model,slot,turret),craft.pos,craft.direction,2.25)}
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
function dampMountAim(state,desired,dt,turret,slot,forwardCos=.5){
 const axis=constrainedMountAxis(desired,turret,slot,forwardCos),yaw=Math.atan2(axis[0],axis[2]),pitch=Math.asin(clamp(axis[1],-1,1)),blend=1-Math.exp(-14*Math.max(0,dt));
 const nextYaw=state.yaw+normAngle(yaw-state.yaw)*blend,nextPitch=state.pitch+(pitch-state.pitch)*blend;
 const limited=constrainedMountAxis([Math.sin(nextYaw)*Math.cos(nextPitch),Math.sin(nextPitch),Math.cos(nextYaw)*Math.cos(nextPitch)],turret,slot,forwardCos);
 return {yaw:Math.atan2(limited[0],limited[2]),pitch:Math.asin(clamp(limited[1],-1,1)),axis:limited};
}
function updatePlayerEquipment(dt){
 const states=flight.mountAim||(flight.mountAim={}),frame=fireFrame();
 for(const mount of weaponMounts()){const turret=mount.key.startsWith('t'),slot=turret?+mount.key.slice(1):+mount.key,anchor=playerMountAnchor(slot,turret),solution=aimAt(frame,U.guns[mount.index],anchor),desired=V.unit(V.sub(solution.hit,anchor));
 states[mount.key]=dampMountAim(states[mount.key]||{yaw:0,pitch:0},localWeaponAxis(desired,flight.direction),dt,turret,slot);
 }
}
function playerMountPose(slot,turret,spec,craft=flight){
 const anchor=playerMountAnchor(slot,turret,craft),state=craft.mountAim?.[turret?'t'+slot:String(slot)],axis=worldWeaponAxis(state?.axis||[0,0,1],craft.direction);
 const key=turret?'t'+slot:String(slot),recoil=mountRecoil(craft,key);
 const center=V.sub(anchor,V.mul(axis,recoil));return {anchor,center,axis,muzzle:V.add(center,V.mul(axis,spec?.splitBeam ? .48 : .72)),basis:equipmentAimBasis(axis,craft.direction,turret&&slot%2===1)};
}
function missileRackPosition(craft=flight){return V.add(craft.pos,V.add(V.mul(craft.direction[0],-2.4),V.add(V.mul(craft.direction[1],-.7),V.mul(craft.direction[2],1.6))))}
function missileRackCapacity(){return U.secondaries[p.secondary].kind==='torpedo'?1:4}
function missileSlotOffset(slot){return missileRackCapacity()===1?[0,0,0]:[slot%2?.115:-.115,slot<2?0:.19,0]}
function missileSlotPosition(slot,feed=1,craft=flight){const local=missileSlotOffset(slot);local[2]-=(1-feed)*.85;return mountToWorld(local,missileRackPosition(craft),craft.direction,1)}
function missileLaunchPosition(){return missileSlotPosition((flight.rackNext||0)%missileRackCapacity())}
function missileRackRounds(craft=flight){
 const capacity=missileRackCapacity(),next=(craft.rackNext||0)%capacity,rounds=[];
 for(let i=0;i<Math.min(capacity,p.missiles);i++){const slot=(next+i)%capacity,shot=craft.rackShot,age=simTime-(shot?.time??-100);let feed=1;
  if(shot?.slot===slot&&shot.secondary===p.secondary&&age<1.4){if(age<.3)continue;feed=smoothStep(clamp((age-.3)/1.1,0,1));}
  rounds.push({slot,feed,pos:missileSlotPosition(slot,feed,craft)});
 }
 return rounds;
}
function renderPlayerEquipment(craft=flight){visitPlayerEquipment(craft,renderer)}
function visitPlayerEquipment(craft,r){
 for(const mount of weaponMounts()){const turret=mount.key.startsWith('t'),slot=turret?+mount.key.slice(1):+mount.key,spec=U.guns[mount.index],pose=playerMountPose(slot,turret,spec,craft);
 r.fitting?.(mount.label);
 renderArticulatedWeapon(mount.index,pose.anchor,pose.axis,pose.center,craft.direction,turret&&slot%2===1,r);
 const age=simTime-(craft.mountFired?.[mount.key]??-100);if(age>=0&&age<.09)r.glow?.(pose.muzzle,spec.color,1.4*(1-age/.09));
 }
 const spec=U.secondaries[p.secondary];if(spec){r.fitting?.('Launcher');r.mesh('mounted-launcher-'+p.secondary,()=>Items.launcherRack(spec),missileRackPosition(craft),.36,craft.direction);for(const round of missileRackRounds(craft))r.mesh('rack-missile-'+spec.kind,()=>missileBody(spec.kind),round.pos,.22,craft.direction);}
}
function missileBody(kind='missile'){return Items.projectile({name:kind,kind})}
function npcMountAnchor(e,mount,mounts){return mountToWorld(shipMountLocal(e.model,mount.slot,mount.turret),e.pos,V.basis(e.yaw,e.pitch||0,e.roll||0),e.scale||2.25)}
function renderNpcEquipment(e){
 if(dist(renderer.cam.eye,e.pos)>650||e.structure||e.capital)return;
 visitNpcEquipment(e,renderer);
}
function visitNpcEquipment(e,r){
 const mounts=npcWeaponMounts(e),basis=V.basis(e.yaw,e.pitch||0,e.roll||0);
 for(const mount of mounts){const spec=U.guns[mount.index],pose=npcMountPose(e,mount,mounts),age=simTime-(e.mountFired?.[mount.key]??-100);
 renderArticulatedWeapon(mount.index,pose.anchor,pose.axis,pose.center,basis,mount.turret&&mount.slot%2===1,r);if(age>=0&&age<.09)r.glow(pose.muzzle,spec.color,1.4*(1-age/.09));
 }
}
