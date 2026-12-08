'use strict';

// Hi02_dock_ring_1, docking_ring_pi_01. The four stationary S1 sockets
// use the same sp_turret01 carriage as the constructed gates. The O1 socket is empty.
const planetRingGunSeats=[
 [[198.25756836,1.47046006,3.28067017],[0.69465834,-0.00000034,0.71933985],[-0.71933985,-0.00000027,0.69465834],[-6.28318548,6.28318548]],
 [[-198.68743896,1.47046018,2.92552185],[-0.69465828,-0.00000021,0.71933991],[0.71933991,-0.00000033,0.69465828],[-6.28318548,6.28318548]],
 [[30.5918045,1.47043574,12.38959503],[-0.60181493,-0.00000019,0.7986356],[0.7986356,-0.00000033,0.60181493],[-1.57079995,1.57077992]],
 [[-29.95618439,1.47043574,12.4152832],[0.60181493,-0.00000004,0.7986356],[-0.7986356,0.00000027,0.60181493],[-1.57079995,1.57077992]]
];
const planetRingGunSpec={name:'Small station turret Mk III',grade:3,kind:'laser',hitPoints:23076,munitionHull:263.5,warheadEnergy:0,
 muzzle:1000,lifetime:1.2,range:1200,refire:.5,turnRate:Math.PI/2,trail:['#df2020','#ff2323','#282878',85],...retailGunDamage(263.5)};
const planetRingGunMounts=planetRingGunSeats.map(([point,up,front,yaw],slot)=>({
 point,base:lookAt([0,0,0],front,1,up).basis,yaw,slot,key:'t'+slot,label:'Turret '+(slot+1),spec:planetRingGunSpec,turret:true
}));
const planetRingOutfits={pi:planetRingGunMounts};
function fitPlanetRingBattery(port,id='Hi02_dock_ring_1',crew='hardest',issuer='pi'){
 const frame=planetRingFrame(port);
 const mounts=planetRingOutfits[issuer]??=planetRingGunMounts.map(m=>({...m,spec:{...m.spec,trail:builtGateTrails[issuer]}}));
 port.ringBattery={id,crew,mounts,origin:frame.ringCenter,basis:frame.basis,bound:frame.bound};
 port.damageId='ring/'+port.ringBattery.id;port.faction=port.owner;
 restoreBuiltGateCases(port);
}
function planetRingGunParts(port,visit){
 let mount=null;
 visitBuiltGateGuns(port,{fitting(m){mount=m},mesh(key,make,pos,scale,axes){visit(key,make,pos,axes,scale,mount)}});
}

// The two end pods have a diagonal mounting face through S1_01 and S1_02.
// Build that face into the casing so the level bore, pivot and foundation sit
// on one plane, including after a destroyed gun leaves a bare foundation.
function buildPlanetRingGunPod(m,x,{box,tube,join,cap,plate},detailed){
 const sign=Math.sign(x),[seat,normal]=planetRingGunSeats[x>0?0:1],side=Math.abs(x)+10.5,inner=Math.abs(x)-10.5;
 const zAt=u=>seat[2]-(u-Math.abs(seat[0]))*Math.abs(normal[0])/normal[2];
 const front=15,outerAtFront=Math.abs(seat[0])-(front-seat[2])*normal[2]/Math.abs(normal[0]);
 const section=y=>[[inner,-15],[side,-15],[side,zAt(side)],[outerAtFront,front],[inner,front]].map(([u,z])=>[sign*u,y,z]);
 const low=section(-18.5),high=section(20.5);
 join(m,low,high,'#626e71');cap(m,low,'#525e65',0,[x,1,0]);cap(m,high,'#7c8382',0,[x,1,0]);
 const stripe=(y,z,left,right,color)=>box(m,[sign*(left+right)/2,y,z],[right-left,.8,.7],color);
 for(const z of [-15.3,15.3]){
  const edge=z<0?side:outerAtFront;
  const panel=(u,y)=>[sign*u,y,z];
  plate([panel(inner+.6,-16),panel(edge-.8,-16),panel(edge-.8,17),panel(inner+.6,17)],'#465357',[x,1,0],1);
  for(const y of [-13,15])stripe(y,z,inner+.6,edge-.8,'#9c9c8e');
  if(detailed)for(const y of [-8,-3,2,7,12])stripe(y,z,inner+.9,edge-1.1,'#354248');
 }
 const cheek=(u,y)=>[sign*(u+.09),y,zAt(u)+.09];
 for(const [bottom,top] of [[-16,-7],[10,18]])
  plate([cheek(outerAtFront+.75,bottom),cheek(side-.8,bottom),cheek(side-.8,top),cheek(outerAtFront+.75,top)],'#667172',[x,1,0],2);
 if(detailed)for(const u of [inner+1,side-1]){
  const end=Math.min(12,zAt(u)-1.2);
  for(const z of [-12,end])tube(m,[sign*u,20.3,z],[sign*u,23,z],.38,.38,'#bf9648',6);
  tube(m,[sign*u,23,-12],[sign*u,23,end],.48,.48,'#bf9648',6);
 }
}
