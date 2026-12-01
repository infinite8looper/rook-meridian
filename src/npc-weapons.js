'use strict';
// Regional opposition follows the equipment economy. A pilot can outgrow an
// early patrol, or enter a frontier system before their ship is ready for it.
const regionalCombatProfiles=new WeakMap(),trainingMarket={shipCatalog:[0],gunCatalog:[0],security:1};
function regionalCombatProfile(region=localProfile||trainingMarket){
 let cached=regionalCombatProfiles.get(region);
 if(cached?.ships===region.shipCatalog&&cached?.guns===region.gunCatalog)return cached;
 const median=(values,fallback)=>values.length?values.sort((a,b)=>a-b)[Math.floor((values.length-1)/2)]:fallback;
 const guns=region.gunCatalog.map(i=>U.guns[i]).filter(g=>g&&!g.turret);
 const ships=region.shipCatalog.map(i=>U.ships[i]).filter(Boolean);
 const market=median(guns.map(g=>g.tier),median(ships.map(s=>s.weaponClass),4));
 const security=region.security??.5;
 const tier=clamp(Math.round(market*(1.18-.64*security)+2*Math.max(0,.65-security)),1,10);
 cached={ships:region.shipCatalog,guns:region.gunCatalog,tier,pools:new Map(),turrets:new Map(),hull:median(ships.map(s=>s.hull),160),shield:median(ships.map(s=>s.shield),110)};
 regionalCombatProfiles.set(region,cached);return cached;
}
function npcCombatTier(e){
 const local=regionalCombatProfile().tier;
 const campaign=e.mission&&p.mission?.source==='story'?1+Math.floor(p.chapter*.65):1;
 return Math.max(local,campaign);
}
function localCombatGuns(e,hull){
 const market=regionalCombatProfile(),cap=Math.min(e.fitClass??10,hull?.weaponClass||1),tier=Math.min(cap,npcCombatTier(e)),key=cap*16+tier;
 if(!market.pools.has(key)){
  const legal=market.guns.filter(i=>U.guns[i]&&!U.guns[i].turret&&U.guns[i].tier<=tier);
  const nearby=legal.filter(i=>U.guns[i].tier>=tier-2);
  // Frontier bases may stock only heavier classes. A light fighter still
  // carries ordinary service weapons compatible with its hardpoints.
  const service=nearby.length?nearby:U.guns.flatMap((g,i)=>!g.turret&&g.kind!=='nomad'&&g.tier<=tier&&g.tier>=tier-1?[i]:[]);
  market.pools.set(key,service.length?service:legal.length?legal:[0]);
 }
 return market.pools.get(key);
}
function fitRegionalFighter(e,hull,difficulty,slot){
 const region=regionalCombatProfile(),tier=npcCombatTier(e),strength=(.42+.062*tier)*difficulty;
 e.maxHealth=e.health=Math.round((.78*hull.hull+.22*region.hull)*strength);
 e.shield=Math.round((.78*hull.shield+.22*region.shield)*strength);
 const guns=localCombatGuns(e,hull);e.gunIndex=guns[(hash(e.name)+slot)%guns.length];
}
function npcSalvoDamage(e,weapon,count){
 // Different guns retain their individual yield. Multiple mounts add firepower
 // while sharing the power supply and recovery time of one ship.
 const output=Math.min(.88,.60+.030*npcCombatTier(e));
 return weapon.damage*output/Math.sqrt(Math.max(1,count)*.65+.35);
}
function npcWeaponMounts(e){
 if(reliefBatteryShip(e))return [0,1].map(slot=>({index:e.gunIndex,slot,key:'t'+slot,turret:true,label:slot?'Port battery':'Starboard battery'}));
 const hull=U.ships[e.hullIndex??e.model],count=e.structure||e.capital?1:Math.max(1,Math.min(e.gunSlots??Infinity,hull?.mounts||1)),primary=U.guns[e.gunIndex||0]?e.gunIndex||0:0;
 const pool=localCombatGuns(e,hull);
 const seed=hash(e.name),indices=Array.from({length:count},(_,slot)=>slot===0||!pool.length?primary:pool[(seed+slot)%pool.length]);
 const mounts=indices.map((index,slot)=>({index,slot,key:String(slot),turret:false,label:'Gun '+(slot+1)}));
 const cache=regionalCombatProfile().turrets,limit=Math.min(e.fitClass??10,hull?.weaponClass||1,npcCombatTier(e));
 if(!cache.has(limit))cache.set(limit,U.guns.flatMap((g,i)=>g.turret&&g.tier<=limit?[i]:[]));
 const turrets=cache.get(limit);
 if(!e.structure&&!e.capital&&turrets.length)for(let slot=0;slot<Math.min(e.turretSlots??Infinity,hull?.turrets||0);slot++)mounts.push({index:e.turretIndex??turrets[(seed+slot)%turrets.length],slot,key:'t'+slot,turret:true,label:'Turret '+(slot+1)});
 return mounts;
}
function updateNpcEquipment(e,axis,dt,targetShip=null){
 if(!['enemy','traffic'].includes(e.kind)||e.structure||e.capital)return;
 const basis=V.basis(e.yaw,e.pitch||0,e.roll||0),states=e.mountAim||(e.mountAim={});
 const mounts=npcWeaponMounts(e),error=.018/(1+npcCombatTier(e)*.19);
 for(const mount of mounts){
  const socket=npcSocket(e,mount,basis);
  let track=axis?localWeaponAxis(axis,socket.basis):[0,0,1];
  if(targetShip){
   const spec=U.guns[mount.index],anchor=socket.anchor;
   const point=spec.beam?targetShip.pos:intercept(targetShip,spec.projectileSpeed,anchor)||targetShip.pos;
   track=localWeaponAxis(V.unit(V.sub(point,anchor)),socket.basis);
   const phase=simTime*2.1+e.id+mount.slot*.37;
   track=V.unit([track[0]+Math.sin(phase)*error,track[1]+Math.sin(phase*.79)*error,track[2]]);
  }
  const state=dampMountAim(states[mount.key]||{yaw:0,pitch:0},track,dt,mount.turret,mount.slot,Math.cos(Math.PI/5));
  states[mount.key]=mount.turret?clearTurretBarrel(state,e.model,mount.slot,e.scale||pilotHullScale):state;
 }
}
function npcMountPose(e,mount,mounts,fallback){
 const basis=V.basis(e.yaw,e.pitch||0,e.roll||0),socket=npcSocket(e,mount,basis),state=e.mountAim?.[mount.key];
 const axis=state?worldWeaponAxis(state.axis,socket.basis):fallback||e.mountAxes?.[mount.key]||socket.basis[2];
 const center=V.sub(socket.anchor,V.mul(axis,mountRecoil(e,mount.key)));
 return {anchor:socket.anchor,center,axis,muzzle:V.add(center,V.mul(axis,.72)),socketBasis:socket.basis};
}
function fireNpcGuns(e,axis,victim,turretsOnly=false){
 if(e.dead||e.docked||e.cruise||e.cruiseCharge>0)return 0;
 let fired=0,firstWeapon;
 const mounts=npcWeaponMounts(e),basis=V.basis(e.yaw,e.pitch||0,e.roll||0);
 for(const mount of mounts){if(!mount.turret&&(turretsOnly||!e.structure&&!e.capital&&V.dot(basis[2],axis)<Math.cos(Math.PI/5)))continue;const spec=U.guns[mount.index],pose=npcMountPose(e,mount,mounts,axis),shotAxis=pose.axis,origin=pose.muzzle,damage=npcSalvoDamage(e,spec,mounts.length);
  if(mount.turret&&!e.capital){
   if(!weaponArcAllows(axis,true,mount.slot,pose.socketBasis)||turretHullMask(e.model,mount.slot,e.scale||pilotHullScale,localWeaponAxis(shotAxis,basis))||turretHullMask(e.model,mount.slot,e.scale||pilotHullScale,localWeaponAxis(axis,basis)))continue;
  }
  markMountFired(e,mount.key);e.mountAxes=e.mountAxes||{};e.mountAxes[mount.key]=shotAxis.slice();
  const shot={who:'enemy',ttl:spec.range/spec.projectileSpeed,radius:1.6,damage,shieldDamage:damage*(spec.shieldDamage||spec.damage)/spec.damage,col:spec.color,weaponKind:spec.kind,victim:victim?.id,source:e.id,weaponIndex:mount.index,mount:mount.key};
  if(spec.beam){const end=V.add(origin,V.mul(shotAxis,spec.range)),hit=projectileImpact(shot,origin,end);beamShots.push({from:origin,to:hit?.point||end,born:simTime,life:spec.beamLife||.18,color:spec.color,width:spec.beamWidth||.3,split:spec.splitBeam?equipmentAimBasis(shotAxis,basis,mount.turret&&mount.slot%2===1)[0]:null,source:e.id,mount:mount.key});if(hit)applyProjectileImpact(shot,hit);}
  else launchBolt(origin,V.mul(shotAxis,spec.projectileSpeed),shot);
  firstWeapon??=spec;fired++;
 }
 if(fired&&dist(e.pos,flight.pos)<2000)soundAt('laser',e.pos,{kind:weaponSound(firstWeapon)});
 return fired;
}

function fireCombatSalvo(e,vec,victim){
 const primary=U.guns[e.gunIndex]||U.guns[0],range=V.len(vec);
 if(range>primary.range||e.fire>0)return;
 const axis=V.unit(vec),tier=npcCombatTier(e);
 const disrupt=!victim&&!e.structure&&!e.capital&&(flight.cruise||flight.charge>0)&&(e.disruptorStock??3)>0;
 const missile=disrupt||!e.burstRemaining&&!e.structure&&victim?.kind!=='lane'&&range<560&&Math.random()<.10;
 if(missile){
  if(disrupt)e.disruptorStock=(e.disruptorStock??3)-1;
  const speed=disrupt?700:190,damage=disrupt?2:12+tier*1.8;
  launchBolt(e.pos,V.mul(axis,speed),{who:'enemy',ttl:4,radius:3,disrupt,damage,col:'#ef9355',weaponKind:'explosive',track:disrupt?2.6:.8,speed,victim:victim?.id,source:e.id});
  soundAt('missile',e.pos,{kind:disrupt?'disruptor':'missile'});
  if(!victim){say('Incoming missile. Deploy countermeasures.','Ship computer');sound('alert')}
 }else if(!fireNpcGuns(e,axis,victim)){
  // Keep acquiring the target when a pass begins outside the forward gun arcs.
  e.fire=.12;return;
 }
 if(!missile&&!e.structure&&!e.capital){
  e.burstRemaining=(e.burstRemaining??(tier>=5?3:2))-1;
  if(e.burstRemaining>0){e.fire=Math.max(.23,1/primary.rate);return;}
 }
 delete e.burstRemaining;
 e.fire=(e.structure?2.3:2.25-.08*tier)+1/primary.rate+Math.random()*.65;
}
function defendNpcRetreat(e,dt){
 updateNpcEquipment(e,V.unit(V.sub(flight.pos,e.pos)),dt,flight);
 e.fire=Math.max(0,(e.fire??1)-dt);
 if(e.fire>0||e.cruise||e.cruiseCharge>0||!isHostile(e))return;
 const delta=V.sub(flight.pos,e.pos);if(V.len(delta)>680)return;
 if(fireNpcGuns(e,V.unit(delta),null,true))e.fire=2.5;
}
