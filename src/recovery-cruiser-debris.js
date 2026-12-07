'use strict';

// Source data: FX/fuse_li_cruiser.ini, SHIPS/shiparch.ini (li_cruiser),
// FX/explosions.ini (cap_ship_piece). The model's Root/Cons/Fix offsets
// are mapped from native -Z nose onto the rebuilt Meridian cruiser.
// Fuse::Burn, CArchGroup::Destroy and Client/Debris supply the clocks and drag.
// Li_cruiser_body_fuse ignites the three-second engine fuse at t=.60.
// Its burn window expands both ways. The .75, .25 and 1.0 actions each
// start their own tenth-second fuse. Engine 02 is already burning at t=0.
const recoveryParts=[
 ['engine 02',.10,[8.5179,-3.4368,99.9868],100,3000],
 ['engine 03',1.55,[.0554,-9.3205,99.9767],100,9000],
 ['engine 01',2.15,[.0577,2.544,99.9868],100,1000],
 ['engine 04',2.30,[-8.4441,-3.4293,99.9868],100,5000],
 ['bow',4.95,[-.000436,-4.8441,-75.37284],10,60]
].map(([name,time,origin,mass,impulse])=>({name,time,seat:recoveryLocal(origin).map(v=>v/32),axis:recoveryLocal(origin),mass,impulse}));
// Local coordinates are metres in Meridian's +Z-nose frame. The two rails and
// four open nose rings leave the prismatic forward gun a clear shot down the bore.
function recoveryLocal(native){return [-native[0],native[1],-native[2]]}
function buildRecoverySection(part,tools){
 const {mesh,body,box,quad,cylinderZ,engine}=tools;
 if(part.startsWith('legacy '))return legacyRecoverySection(part.slice(7),tools);
 const m=mesh(),u=a=>a.map(v=>v/32),loft=(rings,plate='steel',side='gun',plated=true)=>body(m,0,rings.map(u),plate,side,'dark',plated);
 const block=(pos,size,color,emit=0)=>box(m,u(pos),u(size),color,emit);
 if(part==='root'){
  loft([[-96.85,13.90,10.63,-3.40],[-92,10.42,5.90,-3.40],[-83,10.62,8.36,-3.41],[-73,9.79,7.29,-3.40],
   [-53,10.05,7.26,-3.40],[-40,9.98,7.95,-2.68],[-30,9.84,7.79,-2.84],[-21,9.31,10.71,-2.22],
   [-15,10.53,12.46,-2.68],[-6,7.65,10.49,-.52],[5,8.04,10.49,-.52],[12.4,7.59,12.77,-2.79],[13,7.6,13,-3.02]]);
  loft([[13,7.6,5.63,4.35],[24,7.57,5.63,4.35],[32,6.58,5.63,4.35],[39,5.20,5.63,4.35],[52,5.19,4.20,5.78],[61.30,5.19,3.70,6.28]],'#a4afb2');
  loft([[13,7.6,4.77,-13.17],[25,7.64,5.75,-14.15],[38,6.67,6.14,-14.54],[45,6.67,6.29,-15.88],
   [52,5.19,4.47,-15.38],[61.30,5.19,3.69,-15.97]],'steel');
  // Integral fixed gun recess and upper conning tower. The gun hardpoint is
  // on the sliding inner carriage, with its projectile leaving the front face.
  for(const x of [-2.25,2.25])block([x,-4.906,30.5],[1.7,3.64,37.1],'gun');
  cylinderZ(m,-.1213/32,-4.9058/32,12.9/32,50.18/32,2.60/32,2.13/32,'steel',16);
  loft([[-1.67,4.11,1.39,11.36],[2,6.14,2.7135,12.69],[12.81,6.14,2.7135,12.69],[16.37,4.19,1.76,11.74]],'#bbc3c4','gun',false);
  for(const x of [-5.5,5.5])block([x,13.39,7.25],[.82,.72,10.3],'glass',.21);
  for(const x of [-9.12,9.12])for(let i=0;i<8;i++)block([x,-3.35,-38.1-i*4.45],[1.70,4.75,2.65],i%3?'steel':'edge');
  // Native turret hardpoints 06/07 stay on Root when the engine groups
  // break. Short permanent housings carry them over the detachable bells.
  for(const y of [6.81,-13.59])block([.043,y,-97.54],[4.36,.88,7.10],'steel');
  block([.043,10.64,38.38],[5.18,1.62,6.1],'steel');
  block([.043,4.65,-39.13],[4.9,1.37,5.3],'steel');
  for(const x of [-8.36,8.36])block([x,-1.03,11.935],[1.48,5.03,5.91],'steel');
  m.runningLights=[[.02773,15.4191,5.0153],[.02773,-19.7676,-10.4216],[10.8714,-3.2901,-74.2558],[-10.8441,-3.2901,-74.2558]].map(pos=>({pos:u(pos),color:'#769fff'}));
 }else if(part==='bow'){
  for(const y of [-11.11,11.11]){
   loft([[-14.0777,5.19,3.70,y],[-8.5,5.19,3.70,y],[7.6,5.19,3.70,y],[12.6,5.19,3.70,y],[14.81385,2.94,1.49,y]],'#b4babd','gun',false);
  }
  // Each hoop has its own front and rear walls, plus a lined inner bore.
  const at=(i,r,z)=>u([r*Math.cos(i*Math.PI/12),r*Math.sin(i*Math.PI/12),z]);
  for(const z of [-7.86,-1.10,5.54,12.24])for(let i=0;i<24;i++){
   const a=z-.37,b=z+.37,j=i+1,R=18.02514,r=15.3,mid=at(i+.5,(R+r)/2,z);
   quad(m,at(i,R,a),at(j,R,a),at(j,R,b),at(i,R,b),'edge',0,mid);
   quad(m,at(i,r,b),at(j,r,b),at(j,r,a),at(i,r,a),'gun',0,mid);
   for(const depth of [a,b])quad(m,at(i,r,depth),at(j,r,depth),at(j,R,depth),at(i,R,depth),i%6?'steel':'#ad957e',0,mid);
  }
  m.runningLights=[[.0273,12.456,14.885],[.0273,-12.371,14.885]].map(pos=>({pos:u(pos),color:'#e7f0fa'}));
 }else{
  cylinderZ(m,0,0,-.88/32,3.20/32,4.22/32,4.70/32,'steel',16);
  engine(m,0,0,(-3.1987+.13*4.45)/32,4.45/32,'#897669','ice');
  for(const x of [-4.69,4.69])block([x,0,1.06],[1.45,3.40,3.91],'edge');
 }
 return m;
}
function legacyRecoverySection(part,{mesh,body,box,cylinderZ,engine}){
 const m=mesh();
 if(part==='bow'){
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
// MSN11_Nomad_Liberty_Cruiser, li_cruiser.cmp and li_cruiser_{forward_gun,
// turret,missile_turret}01. The forward gun's HpFire is coincident with
// HpConnect on an integral sliding carriage. Its five twin turrets and two
// launchers are owned by Root, including the two seats over the engine bells.
const recoveryCruiserGunSpecs=[
 {meshId:'return-spinal',name:'Cruiser axial cannon',kind:'laser',hitPoints:16860,width:.066,pivot:[0,0,0],muzzles:[[0,0,0]],
  muzzle:500,lifetime:2,range:1000,...retailGunDamage(202)},
 {meshId:'return-twin',name:'Cruiser twin turret',kind:'laser',hitPoints:4800,width:2,pivot:[.00776,1.64066,.08136],
  muzzles:[[-1.44799,.01255,3.63046],[1.42706,.01255,3.63046]],
  muzzle:1222.199951,lifetime:.9,range:1099.979956,...retailGunDamage(40.799999)},
 {meshId:'return-seeker',name:'Cruiser missile turret',kind:'missile',hitPoints:4800,width:2,pivot:[.01848,1.66932,.01122],
  muzzles:[[-.01717,.01134,3.61856]],muzzle:66.699997,lifetime:9.375,motorAccel:71.111099,motorBurn:1.875,range:1500,
  seeker:true,seekerFov:35,seekerRange:1500,track:2.903330,fuse:4,blast:16,warheadEnergy:0,...retailGunDamage(81.5)}
].map(s=>({...s,color:'#acb3ff',turnRate:Math.PI/2,refire:.5}));
const recoveryCruiserLayout={bounds:[[-18.0256,-22.8692,-90.1867],[18.0247,15.4035,103.1855]],foundation:recoveryCruiserFoundation,mounts:[
 ['axial','Fixed axial',10,[.12133,-4.90580,-50.18499],[0,1,0],[0,0,-1],0],
 ['l501','L5-01',11,[-.04251,11.45071,-38.37921],[0,1,0],[0,0,-1],160],
 ['l502','L5-02',11,[-.04251,5.34336,39.12881],[0,1,0],[0,0,1],135],
 ['l503','L5-03',12,[-9.10017,-1.03345,-11.93491],[-1,0,0],[0,0,1],150],
 ['l504','L5-04',12,[9.09050,-1.03345,-11.93491],[1,0,0],[0,0,1],150],
 ['l505','L5-05',11,[-.04251,-22.15941,-45.00298],[0,-1,0],[0,0,-1],360],
 ['l506','L5-06',11,[-.04251,7.25372,100.18758],[0,1,0],[0,0,1],165],
 ['l507','L5-07',11,[-.04252,-14.03577,100.18758],[0,-1,0],[0,0,1],170]
].map(([key,label,type,origin,up,forward,limit])=>({key,label,type,origin,up,forward,yaw:[-limit,limit],fixed:type===10,turret:type!==10,spec:recoveryCruiserGunSpecs[type-10]}))};
function recoveryCruiserSeekerShot(e,mount,victim,aim){
 const spec=mount.spec,delta=V.sub(victim.pos,aim.muzzle);
 return {missileKind:'missile',track:V.len(delta)<=spec.seekerRange&&V.dot(aim.axis,V.unit(delta))>=secondarySeekerCos(spec)?spec.track:0,victim:victim.id};
}
const recoveryCruiserBeds=new Map();
function recoveryCruiserFoundation(e,m){
 if(recoveryCruiserBeds.has(m))return recoveryCruiserBeds.get(m);
 const unit=1/32,anchor=V.mul(recoveryLocal(m.origin),unit),basis=cedarSeatBasis(recoveryLocal(m.up),recoveryLocal(m.forward));
 // The socket stays at its surveyed height. Vary the skirt depth around
 // its perimeter so its lower edge meets the neighboring plates.
 const root=Models.recoverySection('root'),w=m.spec.width,heights=[];
 for(let i=0;i<24;i++){
  const angle=i*Math.PI/12,point=mountToWorld([w*Math.cos(angle),10,w*Math.sin(angle)],anchor,basis,unit);
  const hit=meshContact(root,point,V.mul(basis[1],-1),20*unit);
  heights.push(hit?Math.min(0,10-hit.distance/unit):-.24);
 }
 const result={unit,anchor,basis,model:Landmarks.tidalFoundation(w,heights)};
 recoveryCruiserBeds.set(m,result);return result;
}
const recoveryCruiserShells=new Map();
function recoveryCruiserHullMesh(e){
 const r=p.mission?.expeditionState?.prisonReturn,start=r?.breaches?.[e.expeditionRole],age=start==null?-1:r.clock-start;
 let stage=0;while(stage<recoveryParts.length&&age+1e-8>=recoveryParts[stage].time)stage++;
 if(recoveryCruiserShells.has(stage))return recoveryCruiserShells.get(stage);
 const joined={p:[],n:[],c:[],e:[],exhaust:[]};
 for(const {name,seat} of [{name:'root',seat:[0,0,0]},...recoveryParts.slice(stage)]){
  const geometry=Models.recoverySection(name);
  for(let i=0;i<geometry.p.length;i++)joined.p.push(geometry.p[i]+seat[i%3]);
  for(const key of ['n','c','e'])for(const value of geometry[key])joined[key].push(value);
 }
 recoveryCruiserShells.set(stage,joined);return joined;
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
  if(geometry.runningLights&&dist(r.cam.eye,pos)<size*340){
   const cycle=(t+(e.model%7)*.13)%2.4,flash=cycle<.08||cycle>.18&&cycle<.24;
   for(const lamp of geometry.runningLights||[])r.glow(mountToWorld(lamp.pos,pos,axes,size),
    lamp.color,size*(flash?.24:.065));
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
 return {part:part.name,nativeHull:1,role:ship.expeditionRole,born,life:90+90*rand(),mass:part.mass,origin,velocity,axes,
  scale:ship.scale,spin:V.len(torque)/25000,axis:V.unit(torque)};
}
function recoveryFragmentModel(row){return row.nativeHull?row.part:'legacy '+row.part}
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
    const heading=layout[3],frame=surveyFormation(layout[2],heading.map(v=>v/Math.hypot(...heading)));
    const ship=expeditionShip(role)||{expeditionRole:role,pos:frame.position([0,0,0]),yaw:frame.yaw,pitch:frame.pitch,roll:0,scale:32};
    row=parts[spec.name]=recoveryShardState(ship,spec,born);
   }
   let e=active.get(row);
   if(r.clock-born>=row.life){
    if(e){effect3D('detonation',e.pos,e.r);e.dead=true}
    parts[spec.name]=null;continue;
   }
   if(!e){
    const mesh=Models.recoverySection(recoveryFragmentModel(row));
    e=add('cruiserDebris',layout[1]+' · '+row.part,row.origin.slice(),{cruiserFragment:row,r:row.scale*contactTree(mesh).radius,scale:row.scale});
   }
   placeRecoveryShard(e,r.clock);
  }
 }
}
