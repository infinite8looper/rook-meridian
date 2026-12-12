'use strict';

// HpTurret_S2_01 onward, in the original base root frame. The weapon bore
// faces native -Z. The mounting normal and forward are independent axes.
const rift5GunSeats={
 cadiz:[
  [[-879.3607178,299.9283752,194.5039215],[-0.7269707,-0.6710103,0.1458043],[-0.6317198,0.7367755,0.2410228]],
  [[-864.7897339,377.1512451,148.9620514],[-0.4754551,0.6353267,-0.6085249],[-0.7654524,0.042184,0.6421084]],
  [[-840.0749512,370.3511047,236.0757599],[-0.0638351,0.5082274,0.8588539],[-0.9843153,0.1097641,-0.1381131]],
  [[452.3537598,-321.7468262,397.4097595],[0.3411059,-0.7551675,0.5597935],[0.4544695,0.6537696,0.6050147]],
  [[407.4420166,-239.9054871,409.7269592],[-0.3645991,0.5550577,0.7476486],[0.8619086,-0.1026896,0.4965565]],
  [[484.8513184,-243.6470032,356.2798767],[0.8696959,0.4830055,-0.1016598],[0.1492884,-0.0610903,0.9869047]],
  [[-119.3380737,-350.4166565,-408.4580383],[0.1305784,-0.9756277,-0.1763514],[-0.2327302,0.142741,-0.9620092]],
  [[-92.0852661,-269.0605164,-443.1397705],[0.5626969,0.3608702,-0.7437371],[-0.4722578,-0.5980915,-0.6475022]],
  [[-181.4298859,-283.7458191,-424.1053772],[-0.8972515,0.1083997,-0.4280061],[0.3370053,-0.4581449,-0.8225148]]
 ],
 ronneburg:[
  [[20.5766678,122.3961258,1.186098],[0.301957,0.9510618,-0.0656007],[-0.9483271,0.3066976,0.0813158]],
  [[-87.3035889,76.6944275,-12.716095],[-0.5599117,0.8283709,-0.0173361],[-0.8201457,-0.5570824,-0.1304617]],
  [[120.4043579,53.7095947,12.9557943],[0.6051506,0.7699748,0.2023156],[0.7398031,-0.6377623,0.214361]],
  [[9.9242172,-88.6507721,20.9392834],[0.2858442,-0.8587806,0.425193],[-0.9520136,-0.3051358,0.0237136]]
 ],
};
const rift5StationSpec={name:'Quarry turret Mk III',kind:'laser',hitPoints:23076,munitionHull:263.5,warheadEnergy:0,
 muzzle:1000,lifetime:1.2,range:1200,refire:.5,turnRate:Math.PI/2,...retailGunDamage(263.5)};
const rift5BatteryMounts={};
function rift5StationMounts(port,all=false){
 const type=port.winterRig?'old refinery':port.veil19Miner!=null?'refinery':port.rift5Docks;
 const seats=port.winterRig?winterGasGunSeats:port.veil19Miner!=null?veil19RefinerySeats:rift5GunSeats[type];
 const mounts=rift5BatteryMounts[type]??=seats.map(([point,up,forward,yawLimits],slot)=>({
  point,yawLimits,base:lookAt([0,0,0],forward,1,up).basis,slot,key:'t'+slot,label:'Turret '+(slot+1),spec:rift5StationSpec,turret:true
 }));
 return all||!port.fittingHealth?mounts:mounts.filter(m=>port.fittingHealth[m.key]!==0);
}
function rift5StationGunPose(port,mount){
 const rot=V.basis(port.yaw,port.pitch,port.roll),base=mount.base.map(v=>worldWeaponAxis(v,rot));
 const seat=mountToWorld(mount.point,port.pos,rot,1),state=port.riftGunState?.[mount.key];
 const x=state?.yaw||0,y=state?.pitch||0,level=V.add(V.mul(base[0],Math.sin(x)),V.mul(base[2],Math.cos(x)));
 const axis=V.add(V.mul(level,Math.cos(y)),V.mul(base[1],Math.sin(y)));
 return stationTurretPose(seat,base,axis);
}
// Ronneburg embeds its four shoes in ice. The larger base seats each group
// on three bosses around its pressure gallery, leaving the ice trench open.
function rift5GalleryLipRadius(x,y){
 // Midline of the twelve-sided gallery lip. Intersect its actual planar
 // edge so every side of the housing lands within the metal ring.
 const corner=i=>{
  const a=i*Math.PI/6;
  return [Math.cos(a),Math.sin(a)].map(v=>53*Math.sign(v)*Math.abs(v)**.65);
 };
 for(let i=0;i<12;i++){
  const a=corner(i),b=corner(i+1),dx=b[0]-a[0],dy=b[1]-a[1],cross=x*dy-y*dx;
  if(cross<=0)continue;
  const t=(a[0]*y-a[1]*x)/cross;
  if(t>=-1e-9&&t<=1+1e-9)return (a[0]*dy-a[1]*dx)/cross;
 }
 return 53;
}
function buildRift5GunFoundations(type,{mesh,tri,tube}){
 const part=mesh(),stone=Landmarks.rift5Base(type,'ice'),spec=rift5Bases[type],rot=V.basis();
 for(const [i,[p,up,forward]] of rift5GunSeats[type].entries()){
  const base=lookAt([0,0,0],forward,1,up).basis,top=[],bottom=[];
  for(let j=0;j<16;j++){
   const a=j*Math.PI/8,r=8.4,ring=mountToWorld([r*Math.cos(a),-.65,r*Math.sin(a)],p,base,1);
   let foot;
   if(type==='cadiz'){
    const h=spec.docks[Math.floor(i/3)],local=localWeaponAxis(V.sub(ring,h.mount),h.basis);
    const angle=Math.atan2(local[1],local[0]),x=Math.cos(angle),y=Math.sin(angle);
    const radius=rift5GalleryLipRadius(x,y);
    foot=mountToWorld([x*radius,y*radius,h.depth+.7],h.mount,h.basis,1);
   }else{
    let d=V.mul(up,-1),hit=orientedMeshContact(stone,[0,0,0],rot,1,ring,d,350);
    if(!hit){d=V.unit(V.mul(ring,-1));hit=orientedMeshContact(stone,[0,0,0],rot,1,ring,d,350)}
    foot=V.add(ring,V.mul(d,(hit?.distance||0)+1.9));
   }
   top.push(ring);bottom.push(foot);
   if(j%4===0)tube(part,ring,foot,.65,.95,'#99a3a0',7);
  }
  for(let j=0;j<16;j++){
   const n=(j+1)%16;
   tri(part,top[j],top[n],bottom[n],'#4c6069',0,p);tri(part,top[j],bottom[n],bottom[j],'#4c6069',0,p);
   tri(part,p,top[n],top[j],'#929a90');
  }
 }
 return part;
}
function visitRift5StationGuns(port,r,rot){
 const type=port.rift5Docks;
 if(!isGasRefinery(port))r.mesh('Rift-5 gun foundations '+type,()=>Landmarks.rift5Base(type,'gun mounts'),port.pos,1,rot,17);
 for(const m of rift5StationMounts(port)){
  const q=rift5StationGunPose(port,m);r.fitting?.(m);
  r.mesh('Lens gun foot',()=>Landmarks.lensStationGun('foot'),q.seat,1,q.cradle,17);
  r.mesh('Lens station gun',()=>Landmarks.lensStationGun('barrel'),q.pivot,1,q.aim,17);
 }
 r.fitting?.(null);
}
function rift5GunClear(port,mount,from,to){
 const delta=V.sub(to,from),range=V.len(delta);if(!range)return false;
 const dir=V.mul(delta,1/range);let blocked=false,part=null;
 const visit=isGasRefinery(port)?visitVeil19Miner:visitRift5Base;
 visit(port,{fitting:m=>{part=m},mesh(key,build,pos,size,basis){
  if(!blocked&&part!==mount&&orientedMeshContact(build(),pos,basis,size,from,dir,range))blocked=true;
 }},V.basis(port.yaw,port.pitch,port.roll));
 return !blocked;
}
function rift5GunBearing(type,to,base,limits){
 const v=localWeaponAxis(to,base),yaw=Math.atan2(v[0],v[2]),pitch=Math.atan2(v[1],Math.hypot(v[0],v[2]));
 if(pitch<0||pitch>1.57077992||limits&&(yaw<limits[0]||yaw>limits[1])||type==='cadiz'&&(yaw< -1.22175002||yaw>1.22171998))return null;
 return {yaw,pitch};
}
function rift5FirePoint(pose,lead,target,cone=Math.PI/90){
 if(target===flight&&V.dot(flight.vel,flight.vel)<10)return lead;
 const spread=Math.random()**(target===flight?1.1:6)*cone;
 if(spread<=.01)return lead;
 const frame=lookAt(pose.center,lead).basis,a=Math.random()*Math.PI*2;
 const offset=V.add(V.mul(frame[0],Math.cos(a)),V.mul(frame[1],Math.sin(a)));
 return V.add(lead,V.mul(offset,dist(lead,pose.center)*Math.tan(spread)));
}
function updateRift5StationGuns(port,dt){
 const range=port.iceFireRange??=1200*1.1*(.7+.6*Math.random()),search=1.2*range;
 port.iceGunScan=(port.iceGunScan||0)+dt;const scan=port.iceGunScan>1;
 if(scan)port.iceGunScan%=1;
 // The per-barrel scan uses distance to the victim. The station-centre
 // bound only culls distant ships before checking its individual guns.
 const states=port.riftGunState??={};
 // Outside scan ticks a battery with no assigned target only advances its
 // firing clocks. A populated refinery field otherwise scans the whole system
 // for every gun battery at every physics tick.
 const tracking=scan||Object.values(states).some(s=>s.target!=null);
 const contacts=tracking?world.filter(e=>isFlightVessel(e)&&e.faction&&!e.dead&&!e.docked&&dist(port.pos,e.pos)<port.r+search&&factionAccord(port.faction,e.faction)<=-65):[];
 if(tracking&&isHostile(port)&&dist(port.pos,flight.pos)<port.r+search)contacts.push(flight);
 for(const m of rift5StationMounts(port)){
  const s=states[m.key]??={yaw:0,pitch:0,reload:0,phase:0,burst:.8+.4*Math.random(),rest:1.6+.8*Math.random()};
  s.reload=Math.max(0,s.reload-dt);s.phase+=dt;if(s.phase>s.burst)s.phase=-s.rest;
  if(scan)delete s.target;if(!contacts.length)continue;
  const q=rift5StationGunPose(port,m);
  if(scan){
   const found=cedarTurretTarget(contacts,q.muzzle,search,e=>rift5GunBearing(port.rift5Docks,V.sub(e.pos,q.center),q.base,m.yawLimits)&&rift5GunClear(port,m,q.muzzle,e.pos));
   if(found)s.target=companyTargetKey(found);
  }
  const target=s.target!=null&&contacts.find(e=>companyTargetKey(e)===s.target);if(!target)continue;
  const lead=intercept(target,1000,q.center)||target.pos,desired=rift5GunBearing(port.rift5Docks,V.sub(lead,q.center),q.base,m.yawLimits);
  if(!desired)continue;
  const limit=dt*rift5StationSpec.turnRate,delta=(port.rift5Docks==='cadiz'||m.yawLimits&&m.yawLimits[1]-m.yawLimits[0]<Math.PI*2)?desired.yaw-s.yaw:normAngle(desired.yaw-s.yaw);
  s.yaw+=clamp(delta,-limit,limit);s.pitch+=clamp(desired.pitch-s.pitch,-limit,limit);
  if(s.reload>1e-9||s.phase<0)continue;
  const aimed=rift5StationGunPose(port,m),course=V.unit(V.sub(lead,aimed.muzzle));
  if(dist(aimed.muzzle,target.pos)>=range||V.dot(aimed.axis,course)<Math.cos(Math.PI/60))continue;
  const point=rift5FirePoint(aimed,lead,target),dir=V.unit(V.sub(point,aimed.muzzle));
  if(!rift5GunClear(port,m,aimed.pivot,aimed.muzzle)||!rift5GunClear(port,m,aimed.muzzle,point))continue;
  launchBolt(aimed.muzzle,V.mul(dir,1000),{who:target===flight?'enemy':'ally',source:port.id,victim:target.id,iceGunSource:port.name,
   iceGunTarget:s.target,mount:m.key,weaponKind:'laser',gunSpec:rift5StationSpec,damage:rift5StationSpec.damage,
   shieldDamage:rift5StationSpec.shieldDamage,col:'#ffc0a1',radius:1.3,ttl:1.2});
  soundAt('laser',aimed.muzzle,{kind:rift5StationSpec.kind});
  s.reload=rift5StationSpec.refire;
 }
}
function saveRift5Battery(port){
 const {riftGunState,iceFireRange,iceGunScan,fittingHealth,scanned,scanReport,aggressed,retaliating,trackedGun}=port;
 return {riftGunState,iceFireRange,iceGunScan,fittingHealth,scanned,scanReport,aggressed,retaliating,trackedGun};
}
function restoreRift5Battery(port,state,resume){
 const {fittingHealth,scanned,scanReport}=state;
 Object.assign(port,{fittingHealth,scanned,scanReport});
 if(resume){
  const {riftGunState,iceFireRange,iceGunScan,aggressed,retaliating,trackedGun}=state;
  Object.assign(port,{riftGunState,iceFireRange,iceGunScan,aggressed,retaliating,trackedGun});
 }
}
function restoreRift5Rounds(rounds){
 for(const b of rounds||[]){
  const owner=laneRoutePort(b.iceGunSource);
  if(!owner?.rift5Docks&&!isGasRefinery(owner))continue;
  const victim=b.iceGunTarget==='pilot'?flight:world.find(e=>e.damageId===b.iceGunTarget||e.regionalSlot!=null&&combatAttackerId(e)===b.iceGunTarget);
  bolts.push({...b,source:owner.id,victim:victim?.id,gunSpec:rift5StationSpec});
 }
}
