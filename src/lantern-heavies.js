'use strict';

// All four ships at the repair mine use MSN04_Rheinland_Heavy_Fighter_Difficult.
// The third tachyon gun shares the service model but uses the lighter mission munition.
function issueLanternHeavy(saved){
 const hull=U.ships.find(h=>h.registry==='Valkyrie'),factor=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
 const gun=U.guns.findIndex(g=>g.registry==='Stealthblade Mk I'),light=U.guns.findIndex(g=>g.registry==='rh_gun01_mark01_m3');
 const health=5800*.15*factor,shield=821*.15*factor;
 const bounds=contactTree(shipMesh(hull.model)),scale=16.649/(bounds.hi[2]-bounds.lo[2]);
 const rail=interval=>({interval,delay:interval*Math.random()});
 return {model:hull.model,scale,r:scale*Math.max(bounds.hi[2],-bounds.lo[2]),hullIndex:U.ships.indexOf(hull),npcHull:{...hull,powerPlant:texasNpcPower},health,maxHealth:health,shield,maxShield:shield,
  shieldType:'molecular',pilotLevel:4,gunIndex:gun,gunSlots:3,gunLoadout:[gun,gun,light],turretLoadout:[U.guns.findIndex(g=>g.registry==='Stealthblade Mk I Turret')],
  launcherIndex:U.secondaries.findIndex(w=>w.registry==='Javelin'),missileStock:4,torpedoStock:2,disruptorStock:0,mineStock:20,cmStock:20,cargo:{},
  lanternHeavy:saved||{field:{},launcher:rail(60*(.5+Math.random())),torpedo:rail(60*(.8+.4*Math.random()))}};
}
// The rebuilt Sturmkrone has its own plating and proportions. Project the surveyed
// service stations onto that mesh, keeping the original longitudinal and lateral axes.
const lanternHardpoints={
 0:[-3.557,.975],1:[3.576,.975],2:[-1.912,1.808],launcher:[1.893,1.808],
 torpedo:[0,-6.256],t0:[0,4.708],shield:[0,5.721],thruster:[0,7.636],
 mine:[-1.455,6.975],countermeasure:[1.439,6.975]
};
const lanternSeats=new WeakMap();
function lanternSeat(e,key){
 const mesh=vesselHullMesh(e),{lo,hi}=contactTree(mesh);
 let seats=lanternSeats.get(mesh);if(!seats){seats={};lanternSeats.set(mesh,seats)}
 if(seats[key])return seats[key];
 const [nativeX,nativeZ]=lanternHardpoints[key],side=key==='torpedo'?-1:1,down=[0,-side,0];
 const x=lo[0]+(hi[0]-lo[0])*(nativeX+7.528)/15.056,z=lo[2]+(hi[2]-lo[2])*(8.304-nativeZ)/16.649;
 // At the original bow/bridge sockets the rebuilt hull has thin ridges and
 // engine cutouts. Cast a small ring around a station only if its center is open.
 let selected;
 for(const radius of [0,.06,.15,.3,.52]){
  for(let n=0;n<(radius?12:1);n++){
   const a=n*Math.PI/6,from=[x+radius*Math.cos(a),side>0?hi[1]+1:lo[1]-1,z+radius*Math.sin(a)];
   const hit=meshContact(mesh,from,down);
   if(!hit||hit.normal[1]*side<.25)continue;
   const outward=hit.normal,right=V.unit(V.cross(outward,[0,0,1]));
   if(!selected||outward[1]*side>selected.normal[1]*side)
    selected={surface:V.add(from,V.mul(down,hit.distance)),normal:outward,basis:[right,outward,V.cross(right,outward)]};
  }
  if(selected)break;
 }
 if(!selected)return fixedSocket(e.model,0,side<0,mesh);
 // Keep each surveyed station in the same panel, fitting its foot to the
 // local surface via the regular triangle-clipped shoe used by the live hull.
 return seats[key]=selected;
}
function lanternRack(e,key){
 const torpedo=key==='torpedo',mesh=vesselHullMesh(e),spec=U.secondaries[torpedo?depotTorpedoIndex:e.launcherIndex];
 const rack=fitPortableRack(mesh,patrolDefenderFit(e)?commandSeat(e,key):lanternSeat(e,key),e.scale,torpedo?.47:.39,spec,torpedo?.34:.26,false),axes=V.basis(e.yaw,e.pitch,e.roll);
 return {...rack,pos:mountToWorld(rack.offset,e.pos,axes,e.scale),basis:rack.basis.map(v=>worldWeaponAxis(v,axes))};
}
function lanternHeavyStores(e){
 return {lanternHeavy:e.lanternHeavy,mountAim:e.mountAim,missileStock:e.missileStock,torpedoStock:e.torpedoStock,mineStock:e.mineStock,mineDelay:e.mineDelay,cmStock:e.cmStock,cmCooldown:e.cmCooldown,rackFeed:e.rackFeed};
}
function lanternHeavyScan(e){
 inspectPatrolStores(e,'mooring');
 const item=cartridges.get('launcher/'+depotTorpedoIndex);
 e.scanReport.magazines+=', '+e.torpedoStock+' × '+item.name;
 if(e.torpedoStock)observeCartridge(item,'Ship scan');
 observeWare('launcher',item.index,'Ship scan');
}
function lanternTargetRole(target){
 return target===flight?'pilot':target.lanternMine?'mine':target.outlawRole;
}
function advanceLanternHeavy(e,target,dt){
 const state=e.lanternHeavy;
 for(const rail of [state.launcher,state.torpedo])rail.delay=Math.max(0,rail.delay-dt);
 collapseNpcField(e,state.field);rechargeNpcField(e,state.field,.15,dt);
 if(!target||e.cruise||e.docked)return;
 flyWritMine(e,target,dt);
 for(const mount of npcLauncherMounts(e)){
  const torpedo=mount.key==='torpedo',stock=torpedo?'torpedoStock':'missileStock',rail=state[mount.key];
  if(!e[stock]||rail.delay>0||torpedo&&!(target.lanternMine||target.capital||target.structure))continue;
  const rack=npcLauncherRack(e,mount.key),delta=V.sub(target.pos,rack.pos),range=V.len(delta),axis=rack.basis[2];
  const cone=torpedo?Math.PI/32:Math.PI/8;
  if(range>=1000||range===0||V.dot(axis,delta)<range*Math.cos(cone))continue;
  if(e.weaponBank?.company&&companyFighterMasked(e,mount,{muzzle:rack.pos,axis},target))continue;
  const spec=U.secondaries[mount.index],motion=missileFlight(spec,axis,e.vel);
  launchBolt(rack.pos,motion.vel,{...motion,who:'enemy',source:e.id,victim:target.id,missileModel:true,missileIndex:mount.index,
   lanternHeavyRound:e.outlawRole,lanternHeavyTarget:lanternTargetRole(target),
   lanternRaidLeader:e.outlawRole==='wing0',mount:mount.key,roundScale:torpedo?.34:.26,damage:spec.damage,shieldDamage:spec.shieldDamage,
   missileKind:spec.kind,weaponKind:'explosive',track:spec.tracking,col:'#ef9355'});
  e[stock]--;rail.delay=rail.interval;if(!torpedo)e.rackFeed=1.4;
  soundAt('missile',rack.pos,{kind:spec.kind});
  if(target===flight){say('Incoming missile. Deploy countermeasures.','Ship computer');sound('alert')}
 }
}
function saveLanternHeavyRounds(u){
 const rounds=bolts.filter(b=>(b.lanternHeavyRound||b.lanternHeavyLock)&&b.age<b.ttl);
 u.rounds=rounds.map(({source,victim,lock,...b})=>({...b,pos:b.pos.slice(),vel:b.vel.slice()}));
 const diverted=new Set(rounds.map(b=>b.decoy).filter(Boolean));
 u.flares=world.filter(e=>!e.dead&&e.flareSpec&&(e.ownerEntity?.lanternHeavy||diverted.has(e.id))).map(e=>({
  ...fittedFlareSnapshot(e),owner:e.ownerEntity?e.ownerEntity.outlawRole||'departed':'pilot'
 }));
}
function restoreLanternHeavyRounds(s){
 const u=s.raid,flares=new Map();
 for(const f of u.flares||[]){
  const owner=f.owner==='pilot'?null:outlawShip(f.owner)||{id:'lantern/'+f.owner,outlawRole:f.owner};
  const flare=restoreFittedFlare(f,owner);if(flare)flares.set(f.id,flare.id);
 }
 for(const b of u.rounds||[]){
  const role=b.lanternHeavyLock||b.lanternHeavyTarget;
  const target=role==='mine'?raidPort():role==='pilot'?flight:outlawShip(role),decoy=flares.get(b.decoy);
  const current={...b,pos:b.pos.slice(),vel:b.vel.slice(),decoy,track:(b.decoy?decoy:target)?b.track:0};
  if(b.lanternHeavyLock)current.lock=target?.id??-1;
  else{current.source=outlawShip(b.lanternHeavyRound)?.id??'lantern/'+b.lanternHeavyRound;current.victim=role==='pilot'?undefined:target?.id??-1}
  bolts.push(current);
 }
 delete u.rounds;delete u.flares;
}
