'use strict';

// Source data: FX/fuse_li_cruiser.ini, SHIPS/shiparch.ini (li_cruiser),
// FX/explosions.ini (cap_ship_piece). The model's Root/Cons/Fix offsets
// are mapped from native -Z nose onto the rebuilt Meridian cruiser.
// Fuse::Burn, CArchGroup::Destroy and Client/Debris supply the clocks and drag.
// Li_cruiser_body_fuse ignites the three-second engine fuse at t=.60.
// Its burn window expands both ways. The .75, .25 and 1.0 actions each
// start their own tenth-second fuse. Engine 02 is already burning at t=0.
const recoveryParts=[
 {name:'engine 02',time:.10,seat:[-.17036,-.06874,-2.05],axis:[-8.518,-3.437,-99.987],mass:100,impulse:3000},
 {name:'engine 03',time:1.55,seat:[-.00111,-.18641,-2.05],axis:[-.055,-9.320,-99.977],mass:100,impulse:9000},
 {name:'engine 01',time:2.15,seat:[-.00115,.05088,-2.05],axis:[-.058,2.544,-99.987],mass:100,impulse:1000},
 {name:'engine 04',time:2.30,seat:[.16888,-.06859,-2.05],axis:[8.444,-3.429,-99.987],mass:100,impulse:5000},
 {name:'bow',time:4.95,seat:[0,0,1.65],axis:[0,-4.844,75.373],mass:10,impulse:60}
];
function buildRecoverySection(part,{mesh,body,box,cylinderZ,engine,capital}){
 const m=part==='root'?capital(0,'#8e715d',true):mesh();
 if(part==='root'){
  // Fixed stern bulkhead. The four independently detachable bodies sit on it.
  for(const {seat} of recoveryParts.slice(0,4)){
   const [x,y]=seat;
   cylinderZ(m,x,y,-1.985,-1.92,.108,.122,'gun',16);
   cylinderZ(m,x,y,-1.992,-1.983,.088,.088,'steel',16);
  }
 }else if(part==='bow'){
  body(m,0,[[-.32,.40,.23,0],[.34,.25,.15,.05]],'#b4babd','steel','gun',true);
  // The separating bulkhead carries a pair of steel webs and cut pipe ends.
  box(m,[0,.005,-.322],[.59,.30,.012],'dark');
  for(const x of [-.23,0,.23]){
   box(m,[x,0,-.334],[.018,.28,.024],'edge');
   box(m,[x,.114,-.335],[.080,.024,.024],'steel');
  }
  for(const x of [-.134,.134]){
   cylinderZ(m,x,-.020,-.354,-.324,.055,.062,'gun',12);
   cylinderZ(m,x,-.020,-.356,-.351,.038,.038,'black',12);
   cylinderZ(m,x,.085,-.369,-.328,.018,.022,'steel',10);
  }
 }else{
  cylinderZ(m,0,0,-.057,.081,.104,.102,'steel',16);
  cylinderZ(m,0,0,-.07,-.049,.108,.112,'gun',16);
  engine(m,0,0,-.078,.102,'#8e715d','ice');
  for(const x of [-.076,.076])box(m,[x,0,.067],[.027,.105,.034],'edge');
 }
 return m;
}
function recoveryBreachedHull(e){return e.recoveryCapital&&e.expeditionRole!=='helmstead'}
function visitRecoveryHull(e,visit){
 const axes=V.basis(e.yaw,e.pitch,e.roll),r=p.mission?.expeditionState?.prisonReturn;
 const start=r?.breaches?.[e.expeditionRole],age=start==null?-1:r.clock-start;
 visit('root',e.pos,e.scale,axes);
 for(const part of recoveryParts)if(age+1e-8<part.time)
  visit(part.name,mountToWorld(part.seat,e.pos,axes,e.scale),e.scale,axes);
}
function drawRecoverySection(r,part,pos,size,axes){
 r.mesh('recovery-cruiser-'+part,()=>Models.recoverySection(part),pos,size,axes);
}
function drawRecoveryHull(e,r,t){
 visitRecoveryHull(e,(part,pos,size,axes)=>{
  drawRecoverySection(r,part,pos,size,axes);
  const geometry=Models.recoverySection(part);
  if(part==='root'&&dist(r.cam.eye,pos)<size*340){
   const cycle=(t+(e.model%7)*.13)%2.4,flash=cycle<.08||cycle>.18&&cycle<.24;
   for(const lamp of geometry.runningLights||[])r.glow(mountToWorld(lamp.pos,pos,axes,size),
    lamp.side>0?'#67e4ab':'#ff7663',size*(flash?.24:.065));
  }
  for(const jet of geometry.exhaust){
   const origin=mountToWorld([jet.x,jet.y,jet.z],pos,axes,size),axis=V.mul(axes[2],-1),radius=jet.r*size;
   if(r.jets)queueDriveJet(r,origin,axis,radius,.25,jet.fuel,t*9+e.model);
   const rear=V.dot(V.unit(V.sub(r.cam.eye,origin)),axis);
   if(rear>-.12)r.glow(origin,jet.fuel,radius*(1+.75*Math.max(0,rear)));
  }
 });
}
function recoveryShardBasis(row,t){
 const turn=row.spin*(-25000*Math.expm1(-t/25000));
 const rotation=cameraBasis([...V.mul(row.axis,Math.sin(turn/2)),Math.cos(turn/2)]);
 return rotation.map(v=>worldWeaponAxis(v,row.axes));
}
function placeRecoveryShard(e,clock){
 const row=e.cruiserFragment,age=Math.max(0,clock-(row.motionAt??row.born)),decay=Math.exp(-5*age/row.mass);
 e.pos=V.add(row.origin,V.mul(row.velocity,-row.mass/5*Math.expm1(-5*age/row.mass)));
 e.vel=V.mul(row.velocity,decay);e.fragmentAxes=recoveryShardBasis(row,Math.max(0,clock-row.born));
}
function rememberRecoveryImpact(e){
 const row=e.cruiserFragment;row.origin=e.pos.slice();row.velocity=e.vel.slice();
 row.motionAt=p.mission.expeditionState.prisonReturn.clock;
}
function recoveryShardState(ship,part,born){
 const axes=V.basis(ship.yaw,ship.pitch,ship.roll),rand=seeded(ship.expeditionRole+'/'+part.name+'/'+born);
 const origin=mountToWorld(part.seat,ship.pos,axes,ship.scale);
 const impulse=V.mul(V.unit(part.axis),part.impulse);
 const velocity=V.add(ship.vel||[0,0,0],V.mul(worldWeaponAxis(part.axis,axes),part.impulse/part.mass));
 // The impulse acts at the attachment origin. Estimate the rebuilt part's
 // centre of mass from its envelope and use cap_ship_piece's uniform inertia.
 const envelope=contactTree(Models.recoverySection(part.name));
 const arm=V.mul(V.mix(envelope.lo,envelope.hi,.5),-ship.scale);
 const torque=V.cross(arm,impulse);
 return {part:part.name,role:ship.expeditionRole,born,life:90+90*rand(),mass:part.mass,origin,velocity,axes,
  scale:ship.scale,spin:V.len(torque)/25000,axis:V.unit(torque)};
}
function syncRecoveryDebris(s){
 const r=s.prisonReturn;if(!r.breaches)return;
 // The descriptors live in the mission; the runtime objects alone are replaced on Continue.
 const active=new Map(world.filter(e=>e.cruiserFragment&&!e.dead).map(e=>[e.cruiserFragment,e]));
 for(const [role,start] of Object.entries(r.breaches)){
  const layout=recoveryCapitals.slice(1).find(entry=>entry[0]===role);if(!layout)continue;
  const parts=(r.fragments??={})[role]??={};
  for(const spec of recoveryParts){
   const born=start+spec.time;if(born-r.clock>1e-8)continue;
   let row=parts[spec.name];if(row===null)continue;
   if(!row){
    const frame=surveyFormation(layout[2],layout[3]);
    const ship=expeditionShip(role)||{expeditionRole:role,pos:frame.position([0,0,0]),yaw:frame.yaw,pitch:frame.pitch,roll:0,scale:32};
    row=parts[spec.name]=recoveryShardState(ship,spec,born);
   }
   let e=active.get(row);
   if(r.clock-born>=row.life){
    if(e){effect3D('detonation',e.pos,e.r);e.dead=true}
    parts[spec.name]=null;continue;
   }
   if(!e){
    const mesh=Models.recoverySection(row.part);
    e=add('cruiserDebris',layout[1]+' · '+row.part,row.origin.slice(),{cruiserFragment:row,r:row.scale*contactTree(mesh).radius,scale:row.scale});
   }
   placeRecoveryShard(e,r.clock);
  }
 }
}
