'use strict';

// The four named pilots and eight surviving wing seats keep their own ship
// from the St01 sortie through St03 and St03b. The mission owns their roster.
function sphereEscortFit(role,lair=false){
 const pair=role.startsWith('sortie'),otto=role==='otto',kade=role==='kade';
 const gun=U.guns.findIndex(g=>g.registry===(otto?'HornViper Mk I':"Death's Hand Mk I"));
 const turret=U.guns.findIndex(g=>g.registry===(otto?'Hornviper Turret':"Death's Hand Mk I Turret"));
 const launcher=U.secondaries.findIndex(s=>s.registry===(kade?'Catapult':'Cannonball'));
 const rawHull=otto?5800*1.601613:kade?1600*6.580067:4200*(pair?1:2.192448);
 const lowerShield=lair&&kade;
 return {gun,turret,launcher,guns:otto?3:4,racks:kade?1:2,oldHull:lair?(kade?900:830):pair?(role.startsWith('sortie0')?970:680):990,
  hull:rawHull*.15,shield:(lowerShield?3143.560059:otto?3230:pair?3948:4303.319824)*.15,regen:(lowerShield?69.900002:otto?71.800003:pair?1:95.599998)*.15,
  shieldType:otto?'molecular':'graviton',kits:pair?0:30};
}

function spawnSphereEscort(role,name,type,pos,options,arrival=null){
 const state=expeditionState(),live=expeditionShip(role);
 if(live||state.lost.includes(role))return live;
 const fit=sphereEscortFit(role,options.plasmaEscort),model=Models.shipIndex(type),record=JSON.parse(JSON.stringify(state.ships[role]||arrival||{}));
 const saved=record.escortFit,legacy=Object.keys(record).length>0&&!saved;
 const oldHealth=record.health??(state.gateSortie?p.mission.expeditionHull?.[role]:null);
 const health=oldHealth==null?fit.hull:saved?oldHealth:fit.hull*clamp(oldHealth/fit.oldHull,0,1);
 const shield=record.shield==null?fit.shield:legacy?fit.shield*clamp(record.shield/150,0,1):record.shield;
 // The original cargo records put both launchers' identical rounds in one hold.
 // The old reserve pair carried four torpedoes. Preserve its spent fraction.
 const reserve=legacy&&role.startsWith('sortie0')&&record.torpedoStock!=null;
 const ammunition=reserve?Math.round(40*clamp(record.torpedoStock/4,0,1)):(record.missileStock??20*fit.racks);
 const e=rescueActor(role,name,model,pos,fit.hull,false,options);
 const escortFit=saved||{bots:fit.kits,bats:fit.kits};
 escortFit.role=role;
 // Older lair saves no longer had a diversion order once the feeds unlocked.
 if(options.plasmaEscort&&legacy&&state.plasmaWatch.exitAt==null&&!['start','approach'].includes(state.phase))escortFit.divertComplete=true;
 const ace=!role.startsWith('sortie')&&role!=='otto';
 escortFit.mineInterval??=(ace?10:15)*(.8+.4*Math.random());
 escortFit.mineDelay??=escortFit.mineInterval*Math.random();
 escortFit.rails??=Array.from({length:fit.racks},()=>{
  const interval=ace?7.5+5*Math.random():12+6*Math.random();
  return {interval,delay:interval*Math.random(),feed:0};
 });
 Object.assign(e,{escortFit,escortAce:ace,pilotLevel:options.plasmaEscort?12:13,maxHealth:fit.hull,health,shield,maxShield:fit.shield,shieldType:fit.shieldType,shieldRegen:fit.regen,
  gunIndex:fit.gun,gunSlots:fit.guns,gunLoadout:Array(fit.guns).fill(fit.gun),turretLoadout:[fit.turret],
  npcHull:{...U.ships.find(h=>h.model===model),mounts:fit.guns,turrets:1,powerPlant:{capacity:50000,recharge:50000}},
  launcherIndex:fit.launcher,missileStock:ammunition,torpedoStock:0,disruptorStock:0,
  mineStock:record.mineStock??20,cmStock:record.cmStock??20,cargo:record.cargo||{}});
 for(const key of ['weaponBank','damageId','damageContributors','scanned','scanReport','cmCooldown','rackFeed','mountAim']){
  if(record[key]!=null)e[key]=record[key];
 }
 if(e.weaponBank)e.weaponBank.recharge=npcWeaponRecharge(e);
 if(record.fittingHealth){
  e.fittingHealth={...record.fittingHealth};
  if(legacy&&options.plasmaEscort){
   // A former lair pilot used the regional fittings of model 6/5, with
   // Writ Mk II in its first socket. A saved scan records the actual bank.
   const prior={...e,model:role==='kade'?6:5,escortFit:null,npcHull:null,pilotLevel:undefined,
    gunSlots:undefined,gunIndex:8,gunLoadout:null,turretLoadout:null};
   const previous=record.scanReport?.weapons||npcWeaponMounts(prior,true);
   for(const mount of npcWeaponMounts(e,true)){
    const from=previous.find(m=>m.key===mount.key);
    if(U.guns[from?.index]&&e.fittingHealth[mount.key]!=null)e.fittingHealth[mount.key]*=gunConditionScale(mount.index)/gunConditionScale(from.index);
   }
  }else if(legacy){
   const old=U.guns.findIndex(g=>g.name==='Lucero Mk II');
   const factor=gunConditionScale(fit.gun)/gunConditionScale(old);
   for(let i=0;i<3;i++)if(e.fittingHealth[i]!=null)e.fittingHealth[i]*=factor;
   if(e.fittingHealth.t0!=null){
    const surveyed=record.scanReport?.weapons?.find(w=>w.key==='t0')?.index;
    const prior={...e,escortFit:null,npcHull:null,gunIndex:old,gunSlots:undefined,gunLoadout:[old,old,old],turretLoadout:null};
    const former=surveyed??npcWeaponMounts(prior,true).find(m=>m.key==='t0')?.index;
    if(former!=null)e.fittingHealth.t0*=gunConditionScale(fit.turret)/gunConditionScale(former);
   }
   if(role.startsWith('sortie0')&&e.fittingHealth.launcher!=null){
    const former=U.secondaries.find(s=>s.kind==='torpedo');
    e.fittingHealth.launcher*=U.secondaries[fit.launcher].hitPoints/former.hitPoints;
   }
  }
 }
 if(e.scanReport)updateSphereEscortReport(e);
 return e;
}

function updateSphereEscortReport(e){
 const report=e.scanReport,fit=e.escortFit,rocket=U.secondaries[e.launcherIndex];
 report.magazines=[e.missileStock+' × '+rocket.name,e.mineStock+' × Klaxon',e.cmStock+' × Whitecap',
  fit.bots+' repair nanobots',fit.bats+' shield batteries'].join(' · ');
 report.activity=e.plasmaEscort?'Lair flight · D12':'Sphere assault · D13';
 if(e.plasmaEscort)report.ship=e.npcHull.name;
 report.weapons=scanWeaponRows(e);
 const working=report.weapons.find(m=>m.condition!==0);
 Object.assign(report,{weapon:working?.name||'No operational guns',weaponClass:working?.tier,
  hull:e.health,maxHull:e.maxHealth,shield:e.shield,shieldType:e.shieldType});
 report.launchers=npcLauncherMounts(e,true).map(m=>({key:m.key,index:m.index,name:rocket.name,label:m.label,tier:rocket.tier,
  condition:ceilCaseReading(100*(e.fittingHealth?.[m.key]??npcFittingStrength(m))/npcFittingStrength(m))}));
}

function sphereEscortLaunchers(e){
 const dual=e.escortFit.role!=='kade',slot=e.escortFit.role==='otto'?3:5;
 return Array.from({length:dual?2:1},(_,i)=>({key:i?'launcher2':'launcher',index:e.launcherIndex,
  label:'Missile launcher · HpWeapon0'+(slot+i),launcher:true,slot:slot+i-1}));
}

// Both rails pull from one magazine. Leave the last round on its loaded
// rail even after the other rail's cooling timer expires. For older saves
// prefer a seated round, then the launcher that will be ready first.
function sphereEscortLastRail(e){
 const {rails,lastRail}=e.escortFit;
 if(rails.length===1||e.fittingHealth?.launcher2===0)return 'launcher';
 if(e.fittingHealth?.launcher===0)return 'launcher2';
 if(lastRail)return lastRail;
 const [a,b]=rails;
 return b.feed<a.feed||b.feed===a.feed&&b.delay<a.delay?'launcher2':'launcher';
}

function sphereEscortRack(e,key){
 const mount=sphereEscortLaunchers(e).find(m=>m.key===key);
 const spec=U.secondaries[mount.index],hull=vesselHullMesh(e),basis=V.basis(e.yaw,e.pitch,e.roll);
 const socket=fixedSocket(e.model,mount.slot,false,hull),rack=fitPortableRack(hull,socket,e.scale,.39,spec,.26,false);
 return {...rack,pos:mountToWorld(rack.offset,e.pos,basis,e.scale),basis:rack.basis.map(axis=>worldWeaponAxis(axis,basis))};
}

// The three ace pilots carry supplies but inherit repair_fighter_never.
// Von Claussen alone has both reserves and an active repair_fighter_both.
function sphereEscortRepair(e,type,dt){
 const state=e.escortFit,hull=type==='hull',stock=hull?'bots':'bats',timer=hull?'botTimer':'batteryTimer';
 const armed=hull?'botArmed':'batteryArmed';
 const current=hull?e.health:(state.charge??e.shield),maximum=hull?e.maxHealth:e.maxShield;
 if(state[timer]==null){
  if(state[stock]&&current<=maximum*.2){state[timer]=.2;state[armed]=true}
  return;
 }
 state[timer]-=dt;
 if(state[timer]>1e-8)return;
 delete state[timer];
 if(!state[armed])return;
 delete state[armed];state[timer]=hull?1.5:5;
 if(maximum-current<=(hull?90:45)*.05)return;
 state[stock]--;
 if(e.scanReport)updateSphereEscortReport(e);
 if(hull)e.health=Math.min(e.maxHealth,e.health+90);
 else if(state.charge!=null)state.charge=Math.min(e.maxShield,state.charge+45);
 else e.shield=Math.min(e.maxShield,e.shield+45);
}

// Ordinary regeneration continues behind the collapsed field until its
// twelve-second rebuild and 15% switch-on threshold have both been met.
function updateSphereEscort(e,dt){
 const state=e.escortFit,rate=e.shieldRegen;
 collapseSphereEscortShield(e);
 if(e.escortFit.role==='otto'){sphereEscortRepair(e,'hull',dt);sphereEscortRepair(e,'shield',dt)}
 rechargeNpcField(e,state,rate,dt);
 updateNpcCountermeasures(e,dt,npcLureChance,true);
 const victim=npcOpponent(e);
 updateSphereEscortOrdnance(e,victim,dt);
 fireSphereEscortGuns(e,victim,dt);
}

function rechargeNpcField(e,state,rate,dt){
 const current=state.charge??e.shield,bank=npcWeaponBank(e);
 const draw=1000/ShieldMarkets.reactor(e.npcHull);
 const charging=Math.max(0,Math.min(dt,(e.maxShield-current)/rate,bank.energy/draw));
 bank.energy-=charging*draw;
 if(state.charge==null)e.shield=Math.min(e.maxShield,e.shield+charging*rate);
 else{
  state.rebuild=Math.max(0,state.rebuild-dt);state.charge=Math.min(e.maxShield,state.charge+charging*rate);
  if(!state.rebuild&&state.charge>e.maxShield*.15){e.shield=state.charge;delete state.charge;delete state.rebuild}
 }
}

function collapseSphereEscortShield(e){
 // The lair mission protects a remaining percentage of each active shield.
 if(e.plasmaEscort&&e.shield>0)return;
 collapseNpcField(e,e.escortFit);
}
function collapseNpcField(e,state){
 if(e.fittingHealth?.shield===0){e.shield=e.maxShield=0;delete state.charge;delete state.rebuild;return}
 if(state.charge==null&&e.shield<=.15*e.maxShield){
  state.charge=e.shield;state.rebuild=12;e.shield=0;
 }
}

function sphereDispenserFloor(e,player){
 const s=p.mission?.expeditionState,role=e.escortFit.role;
 if(e.plasmaEscort&&s?.plasmaWatch)return shellWingFloor(s);
 if(role.startsWith('sortie'))return 0;
 // The named officers leave St01 under the pause1 order. Juni retains her
 // earlier protection. Orillion accepts player fire at the St03 moon order.
 if(s?.gateSortie&&role!=='kade'){
  const r=s.gateSortie;
  return r.departAt!=null&&r.clock-r.departAt>=15?.1:0;
 }
 if(role==='orrel'&&s?.outerFlight)return player?0:.1;
 // The new moon order also registers Orillion for the following system if
 // the earlier gate order never registered him. Old saves took the normal run.
 if(e.escortFit.sortieGuard===false)return role==='orrel'&&!player?.1:0;
 return .1;
}
function sphereEscortDispenser(e,type,spec=npcDispenserSpec(e,type)){
 const craft={pos:e.pos,direction:V.basis(e.yaw,e.pitch,e.roll),mineFeed:e.escortFit.mineFeed,countermeasureFeed:e.escortFit.countermeasureFeed};
 return ordnanceRack(type,craft,spec,e.model,e.scale,vesselHullMesh(e));
}

// The mine cone points aft. Retail also tests both ships' speeds and their
// relative heading, so an approaching or stationary contact does not qualify.
function pursuerInMineCone(e,target){
 const forward=V.basis(e.yaw,e.pitch,e.roll)[2],delta=V.sub(target.pos,e.pos),range=V.len(delta);
 return range>0&&range<250&&V.dot(forward,delta)<=-Math.cos(Math.PI/6)*range&&
  V.len(e.vel)>20&&V.len(target.vel||[0,0,0])>10&&
  V.dot(forward,V.basis(target.yaw,target.pitch,target.roll)[2])>.95;
}

function updateSphereEscortOrdnance(e,target,dt){
 const state=e.escortFit;
 if(e.missileStock===1)state.lastRail=sphereEscortLastRail(e);
 for(const rail of state.rails){
  rail.delay=Math.max(0,rail.delay-dt);
  rail.feed=Math.max(0,rail.feed-dt);
 }
 state.mineDelay=Math.max(0,(state.mineDelay||0)-dt);
 if(!target||target===flight||!isHostile(target)||e.docked||e.cruise)return;
 const delta=V.sub(target.pos,e.pos),range=V.len(delta);
 const cosine=V.dot(V.basis(e.yaw,e.pitch,e.roll)[2],V.unit(delta));
 if(e.mineStock>0&&e.fittingHealth?.mine!==0&&!state.mineDelay&&pursuerInMineCone(e,target)){
  const rack=sphereEscortDispenser(e,'mine'),spec=rack.spec;
  add('mine',spec.cartridge,rack.outlet,{owner:'npc',ownerId:e.id,mineSpec:spec,
   vel:V.add(e.vel,V.mul(rack.aft,spec.ejection)),armedAt:simTime,safeUntil:simTime+spec.ownerSafe,life:spec.lifetime,r:1.2,scale:.65});
  state.mineFeed=(state.mineFeed||0)+1;state.mineDelay=state.mineInterval;e.mineStock--;soundAt('mine',e.pos);
  if(e.scanReport)updateSphereEscortReport(e);
 }
 const ace=e.escortAce;
 const spec=U.secondaries[e.launcherIndex],limit=Math.cos((ace?15:8)*Math.PI/180);
 if(!e.missileStock||range>secondaryLockRange(spec)||cosine<limit)return;
 const launchers=npcLauncherMounts(e);
 for(const mount of launchers){
  const rail=state.rails[mount.key==='launcher'?0:1];
  if(rail.delay>0||rail.feed>0||!e.missileStock||e.missileStock===1&&mount.key!==state.lastRail)continue;
  const rack=sphereEscortRack(e,mount.key),axis=rack.basis[2];
  if(V.dot(axis,V.unit(V.sub(target.pos,rack.pos)))<limit)continue;
  const motion=missileFlight(spec,axis,e.vel);
  launchBolt(rack.pos,motion.vel,{...motion,who:'enemy',source:e.id,victim:target.id,missileModel:true,
   railBasis:rack.basis,missileIndex:e.launcherIndex,escortRound:state.role,escortTarget:target.expeditionRole,mount:mount.key,roundScale:.26,damage:spec.damage,shieldDamage:spec.shieldDamage,
   weaponKind:'explosive',missileKind:spec.kind,track:spec.tracking,col:'#ef9355'});
  e.missileStock--;rail.delay=rail.interval;rail.feed=1.4;soundAt('missile',e.pos,{kind:spec.kind});
  if(e.missileStock===1)state.lastRail=launchers.find(other=>other!==mount)?.key??mount.key;
  if(e.scanReport)updateSphereEscortReport(e);
 }
}

// Each barrel gets one randomized burst and rest duration. The gun bank
// owns each weapon's mechanical refire clock and energy draw.
function advanceSphereEscortGuns(e,dt){
 const state=e.escortFit,ace=e.escortAce;
 const jitter=(base,variance)=>base*(1+variance*(2*Math.random()-1));
 if(!state.guns){
  state.guns={};
  for(const m of npcWeaponMounts(e,true)){
   if(e.plasmaEscort&&!m.turret){
    const period=jitter(.3,.5);
    state.guns[m.key]={period,phase:period*(Math.random()-1),burst:jitter(2.5,.5),rest:jitter(1.5,.5)};
    continue;
   }
   const variance=m.turret?(ace?.2:.4):(ace?.25:.2);
   state.guns[m.key]={period:0,phase:0,burst:jitter(m.turret?(ace?1:3):(ace?2:3),variance),
    rest:jitter(m.turret?(ace?2:1.5):(ace?.5:2),variance)};
  }
  state.rangeFactor=jitter(1.1,ace?.3:.15);
 }
 for(const slot of Object.values(state.guns))slot.ready=companyFireTick(slot,false,dt);
 state.aimTime=(state.aimTime||0)-dt;
}

function fireSphereEscortGuns(e,victim,dt){
 const state=e.escortFit,bank=e.weaponBank;
 if(!state.guns||!bank||!victim||!isHostile(victim)||state.lastEvaluation===bank.time)return;
 state.lastEvaluation=bank.time;
 const gun=U.guns[e.gunIndex],turret=U.guns[e.turretLoadout[0]],range=dist(victim.pos,e.pos);
 if(range>=state.rangeFactor*Math.max(gun.range,turret.range))return;
 const ace=e.escortAce;
 const point=intercept(victim,gun.projectileSpeed,e.pos)||victim.pos;
 const frame=V.basis(victim.yaw,victim.pitch,victim.roll),key=victim.expeditionRole||victim.id;
 if(state.aimTime<=0||state.target!==key){
  const result=companyAimPoint(e,victim,point,(e.plasmaEscort?8:ace?2:3)*Math.PI/180,e.pos,1,e.plasmaEscort?0.3:ace?6:4);
  state.aimOffset=localWeaponAxis(V.sub(result,point),frame);
  state.target=key;state.aimTime=e.plasmaEscort?0.75:ace?0.25:1;
 }
 const aim=mountToWorld(state.aimOffset,point,frame,1),axis=V.unit(V.sub(aim,e.pos));
 updateNpcEquipment(e,axis,dt,e.plasmaEscort?null:victim);
 fireNpcGuns(e,axis,victim,false,aim,dt);
}

// Resolve the live owner, target and decoy IDs after the sector is rebuilt.
// A shot whose target has died keeps coasting until contact or expiry.
function saveSphereEscortFire(run){
 const rounds=bolts.filter(b=>(b.escortRound||b.sphereLockRole)&&b.age<b.ttl);
 run.escortRounds=rounds.map(({source,victim,...b})=>({...b,pos:b.pos.slice(),vel:b.vel.slice()}));
 const diverted=new Set(rounds.map(b=>b.decoy).filter(Boolean));
 run.escortFlares=world.filter(e=>!e.dead&&e.flareSpec&&(e.ownerEntity?.escortFit||e.escortOwnerRole||diverted.has(e.id))).map(e=>({
  ...fittedFlareSnapshot(e),escortOwnerRole:e.ownerEntity?.escortFit?.role||e.escortOwnerRole,
  owner:e.ownerEntity?.expeditionRole||e.escortOwnerRole||(e.ownerEntity?'departed':'pilot')
 }));
}

function restoreSphereEscortFire(run){
 if(!run.escortRounds&&!run.escortFlares)return;
 const flares=new Map();
 for(const f of run.escortFlares||[]){
  const owner=f.owner==='pilot'?null:expeditionShip(f.owner)||{id:'sphere/'+f.owner,expeditionRole:f.owner};
  const flare=restoreFittedFlare(f,owner);
  if(flare){flare.escortOwnerRole=f.escortOwnerRole;flares.set(f.id,flare.id)}
 }
 for(const b of run.escortRounds||[]){
  const role=b.sphereLockRole||b.escortTarget,victim=role&&expeditionShip(role),decoy=flares.get(b.decoy);
  if(b.sphereLockRole){
   bolts.push({...b,pos:b.pos.slice(),vel:b.vel.slice(),lock:victim?.id??-1,decoy,track:(b.decoy?decoy:victim)?b.track:0});
   continue;
  }
  const tracking=(b.decoy?decoy:victim)?b.track:0;
  bolts.push({...b,pos:b.pos.slice(),vel:b.vel.slice(),source:expeditionShip(b.escortRound)?.id??'sphere/'+b.escortRound,
   victim:victim?.id??-1,decoy,track:tracking});
 }
 delete run.escortRounds;delete run.escortFlares;
}
