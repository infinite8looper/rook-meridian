'use strict';

// Ward and the five regular relief fighters fly the patrol Defender. The security
// command variant has a taller fin and moves its turret to the top of that fin.
const larchStations={ward:[-100,-100,100],lambda0:[100,-100,100],lambda1:[-100,100,200],lambda2:[100,100,200],flank0:[-200,0,0],flank1:[200,0,0]};
function defenderFormation(origin,q){
 const length=Math.hypot(...q),form=surveyFormation(origin,q.map(n=>n/length));
 const up=V.unit(V.sub(form.position([0,1,0]),form.position([0,0,0]))),base=V.basis(form.yaw,form.pitch);
 return {...form,roll:Math.atan2(-V.dot(up,base[0]),V.dot(up,base[1]))};
}
function larchFormation(){return defenderFormation([-31415,5778,-33458],[.105800,-.034200,.952500,.283400])}
function patrolDefenderFit(e){return e.larchFit||e.cordonFit}
function patrolDefenderAirframe(mounts,turrets){
 const hull=U.ships.find(h=>h.registry==='Defender'),model=Models.shipIndex('Larch Defender');
 const {lo,hi}=contactTree(shipMesh(model)),scale=15.049/(hi[2]-lo[2]);
 return {model,scale,r:scale*Math.max(hi[2],-lo[2]),hullIndex:U.ships.indexOf(hull),
  npcHull:{...hull,model,mounts,turrets,powerPlant:texasNpcPower},pilotLevel:4};
}
function issueLarchFighter(ward){
 const factor=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
 const health=1600*(ward?3.001242:1.368900)*.15*factor,shield=894.890015*.15*factor;
 const names=ward?['Vengeance Mk I','Vengeance Mk I','Vengeance Mk II','Vengeance Mk II','Justice Mk III']:
  ['Justice Mk III','Justice Mk III','Lavablade Mk III','Lavablade Mk II'];
 const guns=names.map(reg=>U.guns.findIndex(g=>g.registry===reg)),interval=ward?60*(.8+.4*Math.random()):10*(.75+.5*Math.random());
 return {...patrolDefenderAirframe(guns.length,1),faction:ward?'Liberty Security Force':'Liberty Navy',
  health,maxHealth:health,shield,maxShield:shield,shieldType:'graviton',shieldRegen:19.9*.15,
  gunLoadout:guns,gunSlots:guns.length,gunIndex:guns[0],turretLoadout:[U.guns.findIndex(g=>g.registry===(ward?'Magma Hammer Turret':'Lavablade Mk I Turret'))],
  ...(ward?{torpedoStock:2,mineStock:20}:{launcherIndex:U.secondaries.findIndex(w=>w.registry==='Javelin'),missileStock:10}),
  cmStock:20,disruptorStock:0,cargo:{},larchFit:{ward,field:{},rail:{delay:Math.random()*interval,interval},bots:ward?40:10,bats:ward?40:10}};
}
function larchProtectedFraction(e){
 const s=p.mission?.escapeFlight;if(!s||!e.escapeRole)return 0;
 if(!s.academyRun?.muster&&['siege','rescue','academy'].includes(s.phase))return .1;
 return e.escapeRole==='ward'||e.escapeRole.startsWith('flank')&&!e.exposedToPursuit? .1:0;
}
function defenderStores(e){
 return {...(e.cordonFit?{cordonFit:e.cordonFit}:{larchFit:e.larchFit}),mountAim:e.mountAim,missileStock:e.missileStock,torpedoStock:e.torpedoStock,
  mineStock:e.mineStock,mineDelay:e.mineDelay,cmStock:e.cmStock,cmCooldown:e.cmCooldown,rackFeed:e.rackFeed};
}
function larchScan(e){
 const fit=e.larchFit;
 inspectPatrolStores(e,fit.ward?'heelhook':null);
 if(fit.ward){
  const torpedo=cartridges.get('launcher/'+depotTorpedoIndex);
  e.scanReport.magazines+=', '+e.torpedoStock+' × '+torpedo.name;
  if(e.torpedoStock)observeCartridge(torpedo,'Ship scan');
 }
 e.scanReport.magazines+=', '+fit.bots+' × Nanobot, '+fit.bats+' × Shield battery';
 e.scanReport.role=fit.ward?'Relief flight leader · D4':'Larch escort · D4';
}
function updateLarchFighter(e,dt){
 if(e.dead||e.docked)return;
 const state=e.larchFit,rail=state.rail;
 rail.delay=Math.max(0,rail.delay-dt);
 collapseNpcField(e,state.field);rechargeNpcField(e,state.field,e.shieldRegen,dt);
 updateNpcCountermeasures(e,dt);
 if(!e.escapeRole||!step()?.escapeFlight||e.cruise||e.npcLane)return;
 const s=escapeState(),target=escapeVictim(e);
 if(state.ward&&target)flyWritMine(e,target,dt);
 const objective=state.ward&&['rescue','siege'].includes(s.phase)?escapeShip('flag'):target;
 if(!objective||objective===flight||!state.ward&&s.phase==='siege'&&!s.larchAllied)return;
 fireDefenderRail(e,objective,state.ward?1000:2000,state.ward?Math.PI/32:Math.PI/12);
}
function fireDefenderRail(e,objective,range,cone){
 const state=patrolDefenderFit(e),rail=state.rail;
 if(objective.dead||rail.delay>0)return;
 const key=state.ward?'torpedo':'launcher',stock=state.ward?'torpedoStock':'missileStock';
 if(!e[stock]||e.fittingHealth?.[key]===0||state.ward&&!(objective.capital||objective.structure))return;
 const mount=npcLauncherMounts(e).find(m=>m.key===key);
 if(!mount)return;
 const spec=U.secondaries[mount.index],rack=npcLauncherRack(e,key),axis=rack.basis[2];
 const delta=V.sub(objective.pos,rack.pos),distance=V.len(delta);
 const limit=(e.larchFit&&!state.ward||state.grade==='ace')?Math.min(range,secondaryLockRange(spec)):range;
 if(!distance||distance>=limit||V.dot(axis,delta)<distance*Math.cos(cone))return;
 if(e.weaponBank?.company&&companyFighterMasked(e,mount,{muzzle:rack.pos,axis},objective))return;
 const motion=missileFlight(spec,axis,e.vel);
 launchBolt(rack.pos,motion.vel,{...motion,who:'enemy',source:e.id,victim:objective.id,missileModel:true,missileIndex:mount.index,
  larchRound:true,companyRound:companyTargetKey(objective),mount:key,roundScale:state.ward?.34:.26,damage:spec.damage,shieldDamage:spec.shieldDamage,
  missileKind:spec.kind,weaponKind:'explosive',track:spec.tracking,col:'#ef9355'});
 e[stock]--;rail.delay=rail.interval;if(!state.ward)e.rackFeed=1.4;
 soundAt('missile',rack.pos,{kind:spec.kind});
 if(objective===flight)sound('alert');
}
