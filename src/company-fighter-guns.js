'use strict';

// The same civilian paint can carry a different pilot depending on the fitted
// hull and NPC ship class. These are the Startracker and Hawk rows in faction_prop.
const companyFighterOwners=new Set(['ALG Waste Disposal','Border World Exports','Bretonia Mining and Manufacturing',
 'Gateway Shipping','Cryer Pharmaceuticals','Kishiro Technologies','Kruger Minerals','Deep Space Engineering',
 'Synth Foods','Orbital Spa and Cruise','Republican Shipping','Samura Industries','Universal Shipping',
 'Planetform, Inc.','Independent Miners Guild','Gas Miners Guild']);
const companyForwardGuns={
 easy:{period:.2,rest:2,angle:7*Math.PI/180,hold:.75},
 medium:{period:.1,rest:1.5,angle:6*Math.PI/180,hold:.5},
 command:{period:0,rest:.5,burst:2,burstVariance:.25,angle:Math.PI/90,accuracy:.7,hold:.25,turret:{period:0,burst:1,rest:2,burstVariance:.2},npcPower:6},
 militaryEasy:{period:.2,rest:2,burst:2,angle:Math.PI/36,hold:.75,npcPower:6},
 militaryHard:{period:0,rest:1,burst:2,angle:Math.PI/60,hold:.5,turret:{period:0,burst:1,rest:2,burstVariance:.2},npcPower:6},
 directorate:{period:.1,rest:1.5,burst:2,angle:Math.PI/45,hold:.5,turret:{period:.2,burst:1,rest:2},npcPower:6}
};
function companyFighterGrade(e){
 if(e.cordonFit)return {easy:'militaryEasy',medium:'directorate',difficult:'militaryHard',ace:'command'}[e.cordonFit.grade];
 if(e.commandFit||e.larchFit)return 'command';
 if(e.lanternHeavy)return 'directorate';
 if(e.mission||!(e.saffronPatrol||e.claimEscort||e.walkerPacket||e.asterTrade==='escort'||e.asterTrade==='wing')||
    !companyFighterOwners.has(e.faction)||!e.gunLoadout?.length||e.turretLoadout?.length)return;
 const hull=U.ships[e.hullIndex]?.registry,level=e.pilotLevel,owner=e.faction;
 if(hull==='Startracker'&&owner!=='Gas Miners Guild'&&owner!=='Kruger Minerals'){
  const first=owner==='Independent Miners Guild'||owner==='Bretonia Mining and Manufacturing'?1:4;
  if(level>=first&&level<=4)return 'easy';
  if(level===5||owner==='Cryer Pharmaceuticals'&&level>=6&&level<=9)return 'medium';
 }
 if(hull==='Hawk'&&owner!=='Cryer Pharmaceuticals'){
  if(level===8||owner==='Gas Miners Guild'&&level>=1&&level<8)return 'easy';
  if(level===9||owner==='Planetform, Inc.'&&level>=10&&level<=19)return 'medium';
 }
}
function advanceCompanyFighterGuns(e,dt){
 let state=e.weaponBank?.company;
 if(!state){
  const grade=companyFighterGrade(e);if(!grade)return;
  const profile=companyForwardGuns[grade],slots={},jitter=base=>base*(.5+Math.random());
  for(const mount of npcWeaponMounts(e,true)){
   const fit=mount.turret?profile.turret:profile;
   const burst=(fit.burst??1.5)*(1+(2*Math.random()-1)*(fit.burstVariance??.5)),rest=jitter(fit.rest),period=mount.turret?fit.period*(.75+.5*Math.random()):jitter(fit.period);
   slots[mount.key]={burst,rest,period,phase:period*(Math.random()-1)};
  }
  const longest=Math.max(...[...e.gunLoadout,...(e.turretLoadout||[])].map(i=>U.guns[i].range));
  state=npcWeaponBank(e).company={grade,range:longest*1.1*(.7+.6*Math.random()),slots,hold:0};
 }
 for(const slot of Object.values(state.slots))slot.ready=companyFireTick(slot,false,dt);
 state.hold-=dt;
 const sight=state.sight;
 if(sight)for(let i=sight.length-1;i>=0;i--){
  const row=sight[i];row.age+=dt;
  if(row.age>10)sight.splice(i,1);
  else row.refresh=Math.max(0,row.refresh-dt);
 }
}
function fireCompanyFighter(e,target,dt){
 const state=e.weaponBank.company,profile=companyForwardGuns[state.grade];
 if(e.dead||e.cruise||e.cruiseCharge>0||e.docked)return;
 const id=companyTargetKey(target),frame=V.basis(target.yaw||0,target.pitch||0,target.roll||0);
 if(state.hold<=0||state.target!==id){
  const displaced=companyAimPoint(e,target,target.pos,profile.angle,e.pos,profile.accuracy??1.1,profile.npcPower??3);
  state.offset=localWeaponAxis(V.sub(displaced,target.pos),frame);
  state.hold=profile.hold;state.target=id;
 }
 const axis=V.unit(V.sub(target.pos,e.pos));
 fireNpcGuns(e,axis,target===flight?null:target,false,target.pos,dt,mountToWorld(state.offset,[0,0,0],frame,1));
}
const companySightSolids=new Set(['enemy','traffic','escort','planet','station','wreck','gate','lane','hole','lairHull','kesselFrame','kesselWreck']);
function companyFighterMasked(e,mount,pose,target){
 const state=e.weaponBank.company,sight=state.sight??=[],id=companyTargetKey(target);
 let row=sight.find(s=>s.target===id&&s.mount===mount.key);
 // Retail's first request claims one of sixteen slots and returns clear. A
 // subsequent observation is reused for a second, and unused slots expire.
 if(!row){
  if(sight.length<16)sight.push({target:id,mount:mount.key,age:0,refresh:0,blocked:false});
  return false;
 }
 if(row.refresh>0)return row.blocked;
 row.age=0;row.refresh=1;row.blocked=false;
 const limit=Math.min(2000,dist(pose.muzzle,target.pos))-20;
 if(limit<=0)return false;
 const from=V.add(pose.muzzle,V.mul(pose.axis,20));
 if(target!==flight&&pilotShotContact(from,V.add(from,V.mul(pose.axis,limit))))return row.blocked=true;
 // The AI tests other ships and solars. Asteroids can still intercept the
 // emitted projectile through the ordinary physical impact calculation.
 for(const other of world){
  if(other===e||other===target||other.dead||other.docked||!companySightSolids.has(other.kind))continue;
  const hit=weaponRayContact(from,pose.axis,other,limit);
  if(hit&&hit.distance<limit)return row.blocked=true;
 }
 return false;
}
function companyFighterShotAxis(e,mount,pose,target,offset){
 const state=e.weaponBank.company;
 if(!state.slots[mount.key].ready||dist(target.pos,pose.muzzle)>=state.range)return;
 const gun=U.guns[mount.index],lead=gun.beam?target.pos:intercept(target,gun.projectileSpeed,pose.muzzle)||target.pos;
 const direct=V.unit(V.sub(lead,pose.muzzle));
 if(V.dot(pose.axis,direct)<Math.cos(Math.PI/60))return;
 if(companyFighterMasked(e,mount,pose,target))return;
 return V.unit(V.sub(V.add(lead,offset),pose.muzzle));
}
function savedCompanyFighterRounds(){
 const rounds=bolts.filter(b=>b.companyRound&&b.age<b.ttl).map(({source,victim,...b})=>b);
 return rounds.length?{companyRounds:rounds}:{};
}
function restoreCompanyFighterRounds(restore,arrival){
 if(!restore||arrival)return;
 for(const b of p.loc?.companyRounds||[]){
  const owner=world.find(e=>mineOwnerIdentity(e)===b.damageOwner);
  const target=b.companyRound==='pilot'?null:world.find(e=>mineOwnerIdentity(e)===b.companyRound);
  const round={...b,source:owner?.id,victim:target?.id};
  if(b.larchRound&&!target&&b.companyRound!=='pilot'){round.victim=-1;if(!b.decoy)round.track=0}
  bolts.push(round);
 }
}
