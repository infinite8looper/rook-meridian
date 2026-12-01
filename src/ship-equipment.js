'use strict';
function shipMountLocal(model,slot,turret=false){
 if(turret)return [(Math.floor(slot/2)%2?1:-1)*.75,slot%2?-.65:.65,-.35-Math.floor(slot/4)*.5];
 const socket=Models.ship(model).hardpoints?.[slot];return socket?socket.slice():[(slot%2?1:-1)*.30*Math.floor((slot+1)/2),.28,1.1-Math.floor(slot/2)*.35];
}
function mountToWorld(local,pos,basis,scale){return V.add(pos,V.add(V.mul(basis[0],local[0]*scale),V.add(V.mul(basis[1],local[1]*scale),V.mul(basis[2],local[2]*scale))))}
function playerMountAnchor(slot,turret=false){return mountToWorld(shipMountLocal(ship().model,slot,turret),flight.pos,flight.direction,2.25)}
function equipmentAimBasis(axis,hullBasis,ventral=false){
 const up=V.mul(hullBasis[1],ventral?-1:1);let right=V.cross(up,axis);if(V.len(right)<.001)right=hullBasis[0];right=V.unit(right);return [right,V.unit(V.cross(axis,right)),axis];
}
function renderArticulatedWeapon(index,anchor,axis,center,hullBasis,ventral=false){
 const up=V.mul(hullBasis[1],ventral?-1:1),planar=V.sub(axis,V.mul(up,V.dot(axis,up))),yawAxis=V.len(planar)>.001?V.unit(planar):hullBasis[2];
 const base=ventral?[V.mul(hullBasis[0],-1),up,hullBasis[2]]:hullBasis;
 renderer.mesh('equipment-base',Items.mountBase,anchor,.36,base);
 renderer.mesh('equipment-yoke',Items.mountYoke,anchor,.36,equipmentAimBasis(yawAxis,hullBasis,ventral));
 renderer.mesh('mounted-gun-'+index,()=>Items.mountedWeapon(U.guns[index]),center,.36,equipmentAimBasis(axis,hullBasis,ventral));
}
function playerMountPose(slot,turret,spec,frame=fireFrame()){
 const anchor=playerMountAnchor(slot,turret),solution=aimAt(frame,spec,anchor);let axis=V.unit(V.sub(solution.hit,anchor));if(!weaponArcAllows(axis,turret,slot))axis=flight.direction[2];
 const key=turret?'t'+slot:String(slot),age=simTime-(flight.mountFired?.[key]??-100),recoil=age>=0&&age<.25?Math.sin(age/.25*Math.PI)*.22:0;
 const center=V.sub(anchor,V.mul(axis,recoil));return {anchor,center,axis,muzzle:V.add(center,V.mul(axis,.72)),basis:lookAt(center,V.add(center,axis)).basis};
}
function missileRackPosition(){return V.add(flight.pos,V.add(V.mul(flight.direction[0],-2.4),V.add(V.mul(flight.direction[1],-.7),V.mul(flight.direction[2],1.6))))}
function renderPlayerEquipment(){
 const r=renderer;for(const mount of weaponMounts()){const turret=mount.key.startsWith('t'),slot=turret?+mount.key.slice(1):+mount.key,spec=U.guns[mount.index],pose=playerMountPose(slot,turret,spec);
 renderArticulatedWeapon(mount.index,pose.anchor,pose.axis,pose.center,flight.direction,turret&&slot%2===1);
 const age=simTime-(flight.mountFired?.[mount.key]??-100);if(age>=0&&age<.09)r.glow(pose.muzzle,spec.color,1.4*(1-age/.09));
 }
 const spec=U.secondaries[p.secondary];if(spec)r.mesh('mounted-launcher-'+p.secondary,()=>Items.weapon(spec),missileRackPosition(),.36,flight.direction);
}
function missileBody(kind='missile'){return Items.projectile({name:kind,kind})}
function npcMountAnchor(e,mount,mounts){return mountToWorld(shipMountLocal(e.model,mount.slot,mount.turret),e.pos,V.basis(e.yaw,e.pitch||0,e.roll||0),e.scale||2.25)}
function renderNpcEquipment(e){
 if(dist(renderer.cam.eye,e.pos)>650||e.structure||e.capital)return;
 const mounts=npcWeaponMounts(e),basis=V.basis(e.yaw,e.pitch||0,e.roll||0);
 for(const mount of mounts){const spec=U.guns[mount.index],anchor=npcMountAnchor(e,mount,mounts),age=simTime-(e.mountFired?.[mount.key]??-100),axis=age<2.5&&e.mountAxes?.[mount.key]||basis[2],recoil=age>=0&&age<.25?Math.sin(age/.25*Math.PI)*.22:0,center=V.sub(anchor,V.mul(axis,recoil));
 renderArticulatedWeapon(mount.index,anchor,axis,center,basis,mount.turret&&mount.slot%2===1);if(age>=0&&age<.09)renderer.glow(V.add(anchor,V.mul(axis,.72)),spec.color,1.4*(1-age/.09));
 }
}
