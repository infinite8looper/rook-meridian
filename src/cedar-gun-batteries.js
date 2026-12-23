'use strict';
const cedarMainGun={name:'Morning Bell main turret',kind:'laser',color:'#efac79',hitPoints:23076,
 muzzle:1222.199951,lifetime:.9,refire:.5,turnRate:Math.PI/2,...retailGunDamage(263.5)};
const cedarDefenseGun={...cedarMainGun,name:'Morning Bell defense turret',color:'#f2ac92',...retailGunDamage(131.800003)};
const cedarFlakGun={name:'Morning Bell flak turret',kind:'missile',color:'#ffc185',hitPoints:23076,
 muzzle:83.300003,motorAccel:166.666702,motorBurn:1,lifetime:5,refire:.5,turnRate:Math.PI/2,
 fuse:.5,blast:2,warheadEnergy:0,...retailGunDamage(263.5)};
for(const spec of [cedarMainGun,cedarDefenseGun,cedarFlakGun]){
 spec.range=spec.muzzle*spec.lifetime+(spec.motorAccel||0)*(spec.motorBurn||0)*(spec.lifetime-(spec.motorBurn||0)/2);
}

// Match the 1.25 by 1.05 mountBase shoe. A point seat can land on a rail
// or the side of a deckhouse with the barrel buried in the outer hull.
const cedarCapitalGunSize=.042;
const cedarCapitalGunFoot=[.625*cedarCapitalGunSize,.525*cedarCapitalGunSize];

// Native CMP hardpoint positions and neutral axes, transformed through each
// Cmpnd/Cons/Fix parent to the root. The current hull faces positive Z.
const cedarGunLayouts={capital:{bounds:cedarCapitalBounds,size:cedarCapitalGunSize,mounts:[
 ['k101','K1-01',cedarMainGun,[-45.866,-26.87,20.294],[-0.951,0,0.309],[-0.262,0.53,-0.807],[-50,135]],
 ['k102','K1-02',cedarMainGun,[-45.866,35.475,20.294],[-0.951,0,0.309],[-0.262,-0.53,-0.807],[-135,50]],
 ['k103','K1-03',cedarMainGun,[-45.824,-26.737,-34.186],[-0.957,-0.009,-0.29],[-0.255,0.5,0.828],[-135,50]],
 ['k104','K1-04',cedarMainGun,[-45.824,35.492,-34.186],[-0.957,-0.009,-0.29],[-0.247,-0.5,0.83],[-50,135]],
 ['k105','K1-05',cedarMainGun,[45.824,-26.737,-34.186],[0.959,-0.01,-0.282],[0.257,0.438,0.862],[-50,135]],
 ['k106','K1-06',cedarMainGun,[45.824,35.492,-34.186],[0.955,-0.006,-0.296],[0.265,-0.428,0.864],[-135,50]],
 ['k107','K1-07',cedarMainGun,[45.846,35.478,20.311],[0.965,0.036,0.261],[0.249,-0.459,-0.853],[-50,135]],
 ['k108','K1-08',cedarMainGun,[45.846,-26.87,20.312],[0.961,-0.005,0.277],[0.249,0.459,-0.853],[-135,50]],
 ['k301','K3-01',cedarDefenseGun,[-0.009,53.058,-214.014],[0,1.0,0],[0,0,-1.0],[-165,165]],
 ['k302','K3-02',cedarDefenseGun,[-0.009,-28.881,-237.013],[0,-0.924,-0.383],[0,0.383,-0.924],[-115,115]],
 ['k303','K3-03',cedarDefenseGun,[-18.194,-37.389,-7.157],[0,-1.0,0],[-1.0,0,0],[-50,50]],
 ['k304','K3-04',cedarDefenseGun,[18.545,-37.389,-7.157],[0,-1.0,0],[1.0,0,0],[-50,50]],
 ['k305','K3-05',cedarFlakGun,[-37.908,26.843,218.521],[-1.0,0,0],[0,0,1.0],[-40,170]],
 ['k306','K3-06',cedarFlakGun,[37.91,26.843,218.521],[1.0,0,0],[0,0,1.0],[-170,40]],
 ['k307','K3-07',cedarDefenseGun,[-0.009,-80.991,73.266],[0,-0.956,0.292],[0,-0.292,-0.956],[-90,90]],
 ['k308','K3-08',cedarDefenseGun,[-0.009,-75.643,158.786],[0,-0.966,0.259],[0,0.259,0.966],[-10,10]],
 ['k309','K3-09',cedarDefenseGun,[-0.009,-48.941,-133.204],[0,-0.267,-0.964],[0,-0.964,0.267],[-20,20]],
 ['k310','K3-10',cedarDefenseGun,[-0.009,-65.611,-70.094],[0,-0.701,0.713],[0,-0.713,-0.701],[-20,20]]
].map(([key,label,spec,origin,up,forward,yaw])=>({key,label,spec,origin,up,forward,yaw,turret:true,foot:cedarCapitalGunFoot}))}};
function cedarGunLayout(e){
 if(e?.helmstead)return helmsteadLayout;
 if(e?.recoveryCapital&&typeof recoveryCruiserLayout!=='undefined')return recoveryCruiserLayout;
 return e?.tidalGuns?tidalCarrierLayout:e?.tidalPursuit?soundingLayout:e?.cedarDefense&&cedarGunLayouts[e.expeditionRole]}


function cedarBatteryMounts(e,all=false){
 const layout=cedarGunLayout(e);
 return layout.mounts.filter(m=>(!layout.available||layout.available(e,m))&&(all||e.fittingHealth?.[m.key]!==0));
}
const cedarBarrelShapes=new WeakMap();
function cedarBarrelShape(spec){
 if(cedarBarrelShapes.has(spec))return cedarBarrelShapes.get(spec);
 const body=Items.mountedWeapon({...spec,kind:spec.meshKind||(spec.blast?'plasma':'laser'),splitBeam:spec===cedarDefenseGun,turret:true});
 const tip=contactTree(body).hi[2],vertices=body.p,groups=spec===cedarDefenseGun?[[],[]]:[[]];
 for(let i=0;i<vertices.length;i+=3){
  if(vertices[i+2]<tip-.0001)continue;
  groups[groups.length===2&&vertices[i]>0?1:0].push([vertices[i],vertices[i+1],vertices[i+2]]);
 }
 const muzzles=groups.filter(g=>g.length).map(g=>g[0].map((_,i)=>{
  const coords=g.map(p=>p[i]);return (Math.min(...coords)+Math.max(...coords))/2;
 }));
 const shape={body,muzzles};cedarBarrelShapes.set(spec,shape);return shape;
}
function cedarGunPose(e,mount){
 if(e.tidalGuns||e.tidalPursuit||e.recoveryCapital)return tidalGunPose(e,mount);
 const layout=cedarGunLayout(e),hull=V.basis(e.yaw,e.pitch,e.roll),seat=cedarHullSeat(e.model,layout.bounds,mount,vesselHullMesh(e));
 const size=e.scale*(mount.size??layout.size),base=seat.basis.map(a=>worldWeaponAxis(a,hull));
 const foot=mountToWorld(seat.surface,e.pos,hull,e.scale),anchor=V.add(foot,V.mul(base[1],size*.55));
 const state=e.cedarGunStates?.[mount.key],yaw=state?.yaw||0,pitch=state?.pitch||0;
 const traverse=V.add(V.mul(base[0],Math.sin(yaw)),V.mul(base[2],Math.cos(yaw)));
 const bore=mount.forward;
 const axis=mount.fixed?worldWeaponAxis(V.unit([bore[0],bore[1],-bore[2]]),hull):
  V.add(V.mul(traverse,Math.cos(pitch)),V.mul(base[1],Math.sin(pitch)));
 const yoke=equipmentAimBasis(traverse,base),right=yoke[0],basis=[right,V.unit(V.cross(axis,right)),axis];
 const center=V.add(anchor,V.mul(base[1],size*.45)),shape=cedarBarrelShape(mount.spec);
 const muzzles=shape.muzzles.map(offset=>mountToWorld(offset,center,basis,size));
 return {foot,anchor,center,muzzle:muzzles[0],muzzles,axis,basis,base,yoke,size,body:shape.body};
}
function visitCedarGunTurrets(e,r){
 for(const mount of cedarBatteryMounts(e)){
  const pose=cedarGunPose(e,mount),state=e.cedarGunStates?.[mount.key];
  r.fitting?.(mount);
  r.mesh('equipment-base',Items.mountBase,pose.anchor,pose.size,pose.base);
  r.mesh('equipment-yoke',Items.mountYoke,pose.anchor,pose.size,pose.yoke);
  r.mesh('cedar-gun-'+mount.spec.name,()=>pose.body,pose.center,pose.size,pose.basis);
  if(state?.flash>0)for(const muzzle of pose.muzzles)r.glow?.(muzzle,mount.spec.color,pose.size*(.3+state.flash*8));
 }
 r.fitting?.(null);
}
function cedarGunBearing(mount,pose,point){
 const dir=V.unit(V.sub(point,pose.center));
 if(mount.fixed)return V.dot(dir,pose.axis)>.995?{yaw:0,pitch:0}:null;
 const local=localWeaponAxis(dir,pose.base),yaw=Math.atan2(local[0],local[2]),pitch=Math.asin(clamp(local[1],-1,1));
 // Mirroring the donor Z axis reverses rotation about the hardpoint's up axis.
 const [low,high]=mount.yaw,rad=Math.PI/180;
 return pitch>=-1e-6&&yaw>=-high*rad-1e-6&&yaw<=-low*rad+1e-6?{yaw,pitch:Math.max(0,pitch)}:null;
}
function cedarGunClear(e,pose,point){
 const axis=V.unit(V.sub(point,pose.center));
 return !orientedMeshContact(vesselHullMesh(e),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale,pose.center,axis,dist(point,pose.center))&&cedarWatchClear(e,pose.muzzle,point);
}
function cedarGunLead(e,mount,pose,target){
 const spec=mount.spec,relative={pos:target.pos,vel:V.sub(target.vel||[0,0,0],e.vel||[0,0,0])};
 if(!spec.motorAccel)return intercept(relative,spec.muzzle,pose.center);
 // The flak shell accelerates for one second and then coasts. Find the
 // earliest time it can reach the moving target within its five-second life.
 function gap(t){
  const burn=Math.min(t,spec.motorBurn);
  const travel=spec.muzzle*t+spec.motorAccel*burn*(t-burn/2);
  return dist(V.add(relative.pos,V.mul(relative.vel,t)),pose.center)-travel;
 }
 let before=0;
 for(let i=1;i<=20;i++){
  const end=spec.lifetime*i/20;
  if(gap(end)<=0){
   let after=end;
   for(let j=0;j<16;j++){
    const middle=(before+after)/2;
    if(gap(middle)>0)before=middle;else after=middle;
   }
   return V.add(relative.pos,V.mul(relative.vel,after));
  }
  before=end;
 }
 return null;
}
function cedarGunContacts(e,assigned,recoveryRun){
 if(recoveryRun)return recoveryBattleContacts(e,recoveryRun,laneRoutePort(ferryName));
 if(Array.isArray(assigned))return assigned;
 if(e.tidalPursuit&&assigned===flight)return [flight,...expeditionShips().filter(q=>q.expeditionRole==='otto'&&!q.docked)];
 if(assigned)return [assigned];
 return [flight,...expeditionShips().filter(q=>!q.expeditionFoe&&!q.docked&&!q.cloak)];
}
function updateCedarGunBattery(e,engaged,dt,assigned=null,recoveryRun=null){
 const states=e.cedarGunStates??={};
 e.cedarGunScan=engaged?(e.cedarGunScan||0)+dt:0;
 const scan=e.cedarGunScan>1;if(scan)e.cedarGunScan%=1;
 const contacts=scan?cedarGunContacts(e,assigned,recoveryRun):null;
 for(const mount of cedarBatteryMounts(e)){
  const spec=mount.spec,state=states[mount.key]??={yaw:0,pitch:0,reload:0};
  state.reload=Math.max(0,state.reload-dt);state.flash=Math.max(0,(state.flash||0)-dt);
  const fireTick=!(assigned||recoveryRun)||tidalGunTick(state,dt,e.tidalPursuit);
  if(!engaged){delete state.target;continue}
  const pose=cedarGunPose(e,mount);
  const followsShip=recoveryRun&&mount.fixed;
  if(scan||followsShip){
   const target=followsShip?assigned:cedarTurretTarget(contacts,pose.muzzle,spec.range,v=>cedarGunBearing(mount,pose,v.pos)&&cedarGunClear(e,pose,v.pos));
   state.target=target===flight?'pilot':target&&(target.tidalGuns||e.recoveryCapital&&target===laneRoutePort(ferryName))?'ferry':target?.expeditionRole;
  }
  const victim=state.target==='pilot'?flight:state.target==='ferry'?laneRoutePort(ferryName):state.target&&expeditionShip(state.target);
  if(!victim||victim.dead||victim.docked||victim.cloak||e.tidalPursuit&&assigned?.tidalGuns&&victim!==assigned||dist(pose.muzzle,victim.pos)>spec.range)continue;
  const lead=cedarGunLead(e,mount,pose,victim),want=lead&&cedarGunBearing(mount,pose,lead);
  if(!want)continue;
  const step=spec.turnRate*dt;
  // With unrestricted traverse the closest bearing may cross the -π/+π seam.
  if(mount.yaw[0]<=-180&&mount.yaw[1]>=180)
   want.yaw=state.yaw+Math.atan2(Math.sin(want.yaw-state.yaw),Math.cos(want.yaw-state.yaw));
  state.yaw+=clamp(want.yaw-state.yaw,-step,step);state.pitch+=clamp(want.pitch-state.pitch,-step,step);
  if(!fireTick||state.reload>1e-9||Math.abs(want.yaw-state.yaw)>.015||Math.abs(want.pitch-state.pitch)>.015)continue;
  const aim=cedarGunPose(e,mount),point=e.tidalPursuit?soundingFirePoint(aim.center,lead,victim):lead;
  if(!cedarGunClear(e,aim,point))continue;
  const options={...(e.recoveryCapital?{who:'enemy',recoveryGun:true,victim:victim.id,victimRole:state.target,cedarGunRole:e.expeditionRole}:e.tidalPursuit?{who:'enemy',victim:victim.id,tidalPursuitGun:true,victimRole:state.target}:assigned?{who:'ally',victim:victim.id,victimRole:state.target,tidalGun:true}:{who:'enemy',cedarGun:true,cedarGunRole:e.expeditionRole}),
   source:e.id,mount:mount.key,weaponKind:spec.blast?'explosive':spec.kind,col:spec.color,
   ...(spec.blast?{}:{gunSpec:spec}),damage:spec.damage,shieldDamage:spec.shieldDamage,ttl:spec.lifetime};
  for(const muzzle of aim.muzzles){
   const direction=mount.fixed?aim.axis:V.unit(V.sub(point,muzzle));
   if((assigned||recoveryRun)&&orientedMeshContact(vesselHullMesh(e),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale,muzzle,direction,dist(muzzle,point)))continue;
   if(spec.blast){
    const {vel,...motion}=missileFlight(spec,direction,e.vel);
    launchBolt(muzzle,vel,{...options,...motion,warhead:spec,missileModel:true,missileKind:'flak',roundScale:aim.size*.13,...(spec.seeker?recoveryCruiserSeekerShot(e,mount,victim,{...aim,muzzle}):{})});
   }else launchBolt(muzzle,V.add(e.vel||[0,0,0],V.mul(direction,spec.muzzle)),options);
  }
  state.reload=spec.refire;state.flash=.09;soundAt(spec.blast?'missile':'laser',aim.muzzle,{kind:spec.kind});
 }
}
function snapshotCedarGunRounds(battle){
 battle.gunRounds=bolts.filter(b=>b.cedarGun&&b.age<b.ttl).map(b=>{
  const {gunSpec,warhead,source,...shot}=b;
  return {...shot,pos:b.pos.slice(),vel:b.vel.slice()};
 });
}
function restoreCedarGunRounds(battle){
 if(!battle.gunRounds)return;
 bolts=bolts.filter(b=>!b.cedarGun);
 for(const shot of battle.gunRounds){
  const owner=expeditionShip(shot.cedarGunRole),layout=cedarGunLayouts[shot.cedarGunRole];
  const spec=layout?.mounts.find(m=>m.key===shot.mount)?.spec;
  if(spec)bolts.push({...shot,pos:shot.pos.slice(),vel:shot.vel.slice(),source:owner?.id,...(spec.blast?{warhead:spec}:{gunSpec:spec})});
 }
 delete battle.gunRounds;
}
