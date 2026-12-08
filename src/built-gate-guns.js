'use strict';

// All ten sockets are on the stationary root component, including the four
// back-to-back pairs on the far side of the rotating drum.
const builtGateGunSeats=[
 [[160.6721344,159.2027588,-412.4752502],[0.5171452,0.5171452,-0.6819984],[-0.4822457,-0.4822457,-0.7313536],[-6.2831855,6.2831855]],
 [[-159.3737946,-160.8432159,-412.4753113],[-0.5171451,-0.517145,-0.6819986],[0.4822459,0.4822457,-0.7313535],[-6.2831855,6.2831855]],
 [[165.5783234,179.1195221,94.6008377],[-0.7071068,0.7071067,2e-07],[1e-07,-2e-07,1.0],[-0.17454,2.9670398]],
 [[178.9739532,165.7238922,94.6008377],[0.707107,-0.7071065,-2e-07],[1e-07,-2e-07,1.0],[-2.9670599,0.17452]],
 [[-181.0852966,-167.5441284,94.6007919],[-0.7071068,0.7071067,2e-07],[1e-07,-2e-07,1.0],[-2.9670599,0.17452]],
 [[-167.6896667,-180.939743,94.6007919],[0.707107,-0.7071065,-2e-07],[1e-07,-2e-07,1.0],[-0.17454,2.9670398]],
 [[-169.4454498,182.6498871,94.6008148],[0.7071067,0.7071068,4e-07],[-2e-07,-3e-07,1.0],[-2.9670599,0.17452]],
 [[-182.6244354,169.470932,94.6008072],[-0.7071066,-0.7071069,-4e-07],[-2e-07,-3e-07,1.0],[-0.17454,2.9670398]],
 [[165.5521393,-178.7055969,94.6008224],[-0.7071066,-0.7071069,3e-07],[2e-07,2e-07,1.0],[-2.9670599,0.17452]],
 [[178.7310944,-165.5266266,94.6008224],[0.7071065,0.7071071,-2e-07],[2e-07,2e-07,1.0],[-0.17454,2.9670398]],
];
// Mark by physical hardpoint, beginning at HpTurret_S1_01. Only the two
// earlier corporate packages mix grades on the same gate.
const builtGateGrades={
 jumpgate:'0000000000',jumpgate_li_01:'1111111111',jumpgate_li_02:'2222222222',jumpgate_li_03:'3333333333',
 jumpgate_br_01:'2222222222',jumpgate_br_02:'3333333333',jumpgate_ku_01:'2222222222',jumpgate_ku_02:'3333333333',
 jumpgate_rh_01:'3333333333',jumpgate_co_01:'2221112121',jumpgate_co_02:'2323232323',jumpgate_co_03:'3333333333'
};
// BeamSpear tip, core, tail and length. Kusari's orange Photon is a particle
// projectile with no BeamSpear. It changes to ochre as the sprite ages.
const builtGateTrails={
 br:['#004080','#ffffff','#002d64',75],li:['#153aff','#323cff','#ea2281',85],
 co:['#151ceb','#323cff','#ea2281',85],rh:['#0d730d','#2daf2d','#f0f08c',85],ku:['#ff8040','#f3bc14']
};
const builtGateBatteries={};
function armedDockSolar(e){return e?.ringBattery||(surveyedBuiltGate(e)?e.builtGate:null)}
function builtGateGunMounts(e,all=false){
 if(e.ringBattery){
  const mounts=e.ringBattery.mounts;
  return all||!e.fittingHealth?mounts:mounts.filter(m=>e.fittingHealth[m.key]!==0);
 }
 const load=e.builtGate.loadout,grades=builtGateGrades[load];if(!grades)return [];
 const mounts=builtGateBatteries[load]??=builtGateGunSeats.map(([point,up,front,yaw],slot)=>{
  const grade=+grades[slot],munitionHull=[81.5,102,158,263.5][grade],hitPoints=[4800,6576,12312,23076][grade];
  const trail=builtGateTrails[load.split('_')[1]||'li'];
  const spec={trail,name:'Gate turret'+(['',' Mk I',' Mk II',' Mk III'][grade]),grade,hitPoints,munitionHull,warheadEnergy:0,
   kind:'laser',muzzle:1000,range:1200,lifetime:1.2,refire:.5,turnRate:Math.PI/2,...retailGunDamage(munitionHull)};
  return {point,base:lookAt([0,0,0],front,1,up).basis,yaw,slot,key:'t'+slot,label:'Turret '+(slot+1),spec,turret:true};
 });
 return all||!e.fittingHealth?mounts:mounts.filter(m=>e.fittingHealth[m.key]!==0);
}
const builtGateGunBore=[.00156612,.01170765,11.52807713];
function builtGateGunPose(e,m,scale=1){
 const rot=e.ringBattery?.basis||V.basis(e.yaw,e.pitch,e.roll),base=m.base.map(v=>worldWeaponAxis(v,rot));
 const seat=mountToWorld(m.point,e.ringBattery?.origin||e.pos,rot,scale),s=e.gateGunState?.[m.key],x=s?.yaw||0,y=s?.pitch||0;
 const level=V.add(V.mul(base[0],Math.sin(x)),V.mul(base[2],Math.cos(x)));
 const cradle=[V.unit(V.cross(base[1],level)),base[1],level],axis=V.add(V.mul(level,Math.cos(y)),V.mul(base[1],Math.sin(y)));
 const pivot=mountToWorld([-.01814780,4.99510670,.17473790],seat,cradle,scale),aim=[cradle[0],V.unit(V.cross(axis,cradle[0])),axis];
 return {seat,base,cradle,pivot,axis,aim,center:pivot,anchor:seat,muzzle:mountToWorld(builtGateGunBore,pivot,aim,scale)};
}
function visitBuiltGateGuns(e,r,scale=1){
 if(e.ringBattery){
  for(const m of builtGateGunMounts(e,true)){
   const q=builtGateGunPose(e,m,scale);
   r.mesh('planet ring turret foundation',()=>Models.builtGateGun('ring foundation'),q.seat,scale,q.base);
  }
 }else r.mesh('gate turret foundations',()=>Models.builtGateGun('foundations'),e.pos,scale,V.basis(e.yaw,e.pitch,e.roll));
 for(const m of builtGateGunMounts(e)){
  const q=builtGateGunPose(e,m,scale);r.fitting?.(m);
  r.mesh('gate turret shoe',()=>Models.builtGateGun('shoe'),q.seat,scale,q.cradle);
  r.mesh('gate turret barrel',()=>Models.builtGateGun('barrel'),q.pivot,scale,q.aim);
 }
 r.fitting?.(null);
}
function builtGateGunContact(e,hit,first=null,skip=null){
 let mount=null;
 visitBuiltGateGuns(e,{fitting(value){mount=value},mesh(key,make,pos,scale,axes){
  if(skip&&mount===skip)return;
  const contact=hit(make(),pos,axes,scale);
  if(contact&&(!first||contact.distance<first.distance))first={...contact,mount};
 }});
 return first;
}
function builtGateGunClear(e,m,from,to){
 const path=V.sub(to,from),range=V.len(path);if(range<.01)return true;
 const dir=V.mul(path,1/range);
 const hit=(mesh,pos,basis,scale)=>orientedMeshContact(mesh,pos,basis,scale,from,dir,range);
 if(e.ringBattery){
  const ground=raySphere(from,dir,e.pos,e.r);
  return (ground==null||ground>range)&&!planetRingSurface(e,berthFrame(e),hit,m);
 }
 return !builtGateContact(e,hit,m);
}
function builtGateGunBearing(m,to,base){
 const v=localWeaponAxis(to,base),yaw=Math.atan2(v[0],v[2]),pitch=Math.atan2(v[1],Math.hypot(v[0],v[2]));
 if(yaw<m.yaw[0]||yaw>m.yaw[1]||pitch<0||pitch>1.57077992)return null;
 return {yaw,pitch};
}
function rememberBuiltGateCases(e){
 const registry=p.builtGateCases??={};
 registry[armedDockSolar(e).id]={health:e.fittingHealth,scanned:!!e.scanned};
}
function restoreBuiltGateCases(e){
 const item=p.builtGateCases?.[armedDockSolar(e).id];if(!item)return;
 if(item.health)e.fittingHealth={...item.health};
 if(item.scanned)readBuiltGateGuns(e);
}
function readBuiltGateGuns(e){
 const weapons=builtGateGunMounts(e,true).map(m=>{
  const max=npcFittingStrength(m),left=e.fittingHealth?.[m.key]??max;
  return {key:m.key,label:m.label,name:m.spec.name,rate:2,range:m.spec.range,condition:ceilCaseReading(100*left/max)};
 });
 e.scanned=true;e.scanReport={ship:e.name,role:e.ringBattery?'Planetary docking ring':'Constructed jump gate',faction:e.faction||'Unaffiliated',shield:0,
  shieldType:'Structural armour',weapons,weapon:weapons.find(m=>m.condition>0)?.name||'Disarmed',cargo:{}};
}
function scanBuiltGate(e){
 readBuiltGateGuns(e);e.scanStarted=simTime;e.scanReport.time=simTime;rememberBuiltGateCases(e);
 observeContact(e,'Installation scan');say(e.ringBattery?'Four turret positions identified.':'Ten turret positions identified.','Scanner');save();return true;
}
function hitBuiltGateGun(e,m,damage,point,player,attacker){
 if(!m||!(damage>0))return;
 hitNpcFitting(e,m,damage,point,player,attacker);
 if(e.scanned){readBuiltGateGuns(e);observeContact(e,'Installation scan')}
 rememberBuiltGateCases(e);
}
function savedBuiltGateGuns(){
 const guns={};
 for(const e of world)if(armedDockSolar(e)&&(e.gateGunState||e.trackedGun)){
  guns[armedDockSolar(e).id]={state:e.gateGunState,scan:e.gateGunScan,range:e.gateFireRange,tracked:e.trackedGun};
 }
 const rounds=bolts.filter(b=>b.builtGateSource&&b.age<b.ttl).map(({source,victim,gunSpec,...b})=>b);
 return Object.keys(guns).length||rounds.length?{builtGateGuns:{guns,rounds}}:{};
}
function restoreBuiltGateGuns(){
 const saved=p.loc?.builtGateGuns;if(!saved)return;
 const solar=new Map(world.filter(armedDockSolar).map(e=>[armedDockSolar(e).id,e]));
 for(const [id,s] of Object.entries(saved.guns||{})){
  const e=solar.get(id);if(e)Object.assign(e,{gateGunState:s.state,gateGunScan:s.scan,gateFireRange:s.range,trackedGun:s.tracked});
 }
 for(const b of saved.rounds||[]){
  const owner=solar.get(b.builtGateSource),mount=owner&&builtGateGunMounts(owner,true).find(m=>m.key===b.mount);
  if(!mount)continue;
  const target=b.gateGunTarget==='pilot'?flight:world.find(e=>e.damageId===b.gateGunTarget||e.regionalSlot!=null&&combatAttackerId(e)===b.gateGunTarget);
  bolts.push({...b,source:owner.id,victim:target?.id,gunSpec:mount.spec});
 }
}
const builtGateCrews={easiest:[5,.5,.2],easy:[4,.5,.2],hard:[3,.2,0],hardest:[2,.2,0]};
function updateBuiltGateGuns(e,dt){
 const battery=armedDockSolar(e),crew=builtGateCrews[battery.crew];if(!crew||!e.faction)return;
 const range=e.gateFireRange??=1320*(.7+.6*Math.random()),search=1.2*range;
 const origin=battery.origin||e.pos,bound=battery.bound||e.r;
 const contacts=world.filter(q=>q!==e&&!q.dead&&!q.docked&&isFlightVessel(q)&&dist(origin,q.pos)<bound+search&&
  q.faction&&factionAccord(e.faction,q.faction)<=-60);
 if((factionStanding(e.faction)<=-60)&&dist(origin,flight.pos)<bound+search)contacts.push(flight);
 e.gateGunScan=(e.gateGunScan||0)+dt;const scan=e.gateGunScan>1;
 if(scan)e.gateGunScan%=1;
 const states=e.gateGunState??={};
 for(const m of builtGateGunMounts(e)){
  let s=states[m.key];
  if(!s){
   const jitter=()=>1+crew[1]*(2*Math.random()-1),interval=(.75+.5*Math.random())*crew[2];
   s=states[m.key]={yaw:0,pitch:0,reload:0,phase:-interval*Math.random(),interval,burst:jitter(),rest:2*jitter()};
  }
  const prior=s.phase;s.phase+=dt;
  const opportunity=!s.interval||prior%s.interval>s.phase%s.interval;
  if(s.phase>s.burst)s.phase=-s.rest;
  s.reload=Math.max(0,s.reload-dt);
  if(scan)delete s.target;
  if(!contacts.length)continue;
  const q=builtGateGunPose(e,m);
  if(scan){
   const target=cedarTurretTarget(contacts,q.muzzle,search,other=>
    builtGateGunBearing(m,V.sub(other.pos,q.pivot),q.base)&&builtGateGunClear(e,m,q.muzzle,other.pos));
   if(target)s.target=companyTargetKey(target);
  }
  const target=s.target!=null&&contacts.find(other=>companyTargetKey(other)===s.target);
  if(!target)continue;
  const lead=intercept(target,m.spec.muzzle,q.pivot)||target.pos,desired=builtGateGunBearing(m,V.sub(lead,q.pivot),q.base);
  if(!desired)continue;
  const limit=m.spec.turnRate*dt,delta=desired.yaw-s.yaw;
  s.yaw+=clamp(m.yaw[1]>Math.PI?normAngle(delta):delta,-limit,limit);
  s.pitch+=clamp(desired.pitch-s.pitch,-limit,limit);
  if(s.reload>1e-9||s.phase<0||!opportunity)continue;
  const aim=builtGateGunPose(e,m),dir=V.unit(V.sub(lead,aim.muzzle));
  if(dist(aim.muzzle,target.pos)>=range||V.dot(aim.axis,dir)<Math.cos(Math.PI/60))continue;
  const goal=rift5FirePoint(aim,lead,target,crew[0]*Math.PI/180);
  if(!builtGateGunClear(e,m,aim.pivot,aim.muzzle)||!builtGateGunClear(e,m,aim.muzzle,goal))continue;
  launchBolt(aim.muzzle,V.mul(V.unit(V.sub(goal,aim.muzzle)),m.spec.muzzle),{who:target===flight?'enemy':'ally',source:e.id,
   damageOwner:e.damageId,victim:target.id,builtGateSource:battery.id,gateGunTarget:s.target,mount:m.key,weaponKind:m.spec.kind,
   gunSpec:m.spec,damage:m.spec.damage,shieldDamage:m.spec.shieldDamage,col:m.spec.trail[0],radius:1.8,ttl:m.spec.lifetime});
  soundAt('laser',aim.muzzle,{kind:m.spec.kind});s.reload=m.spec.refire;
 }
}
