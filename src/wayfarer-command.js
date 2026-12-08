'use strict';

// M04 uses two spawn names for the same D4 security command variant. The pilot
// arriving from Beckford and the one dispatched by Lantern have separate stores.
const commandMounts={
 0:[[.890,-.426,3.351],[.924,-.383,0]],
 1:[[-.968,-.437,3.351],[-.924,-.383,0]],
 2:[[4.996,-1.799,-4.962],[0,1,0]],
 3:[[-5.050,-1.794,-4.985],[0,1,0]],
 4:[[-.042,1.430,3.377],[0,1,0]],
 t0:[[-.042,6.280,-7.260],[0,1,0]],
 shield:[[-.040,4.151,-8.874],[0,-.233,-.972]],
 thruster:[[-.041,-2.365,-6.742],[0,-1,0]],
 mine:[[-.570,2.291,-7.616],[-1,0,0]],countermeasure:[[.494,2.292,-7.617],[1,0,0]]
};
const defenderMounts={
 ...commandMounts,0:[[.932,-.426,3.351],[.924,-.383,0]],1:[[-.926,-.437,3.351],[-.924,-.383,0]],
 2:[[5.052,-1.799,-4.963],[0,1,0]],3:[[-5.008,-1.794,-4.986],[0,1,0]],
 4:[[0,1.430,3.377],[0,1,0]],launcher:[[0,1.430,3.377],[0,1,0]],torpedo:[[0,-1.117,4.163],[0,-1,0]],
 t0:[[.005,2.298,-7.361],[0,1,0]],shield:[[.005,2.309,-4.692],[0,1,0]],
 thruster:[[.001,-2.365,-6.742],[0,-1,0]],mine:[[-2.769,1.443,-7.331],[-1,0,0]],countermeasure:[[2.773,1.444,-7.332],[1,0,0]]
};
const commandSeatCache=new WeakMap();
function commandSeat(e,key){
 const mesh=vesselHullMesh(e);let seats=commandSeatCache.get(mesh);
 if(!seats){seats={};commandSeatCache.set(mesh,seats)}
 if(seats[key])return seats[key];
 const {lo,hi}=contactTree(mesh),[native,normal]=(patrolDefenderFit(e)?defenderMounts:commandMounts)[key];
 const low=patrolDefenderFit(e)?[-6.919,-3.501,-8.572]:[-6.961,-3.501,-9.114],span=patrolDefenderFit(e)?[13.922,5.974,15.049]:[13.908,9.781,15.591];
 const point=native.map((n,i)=>lo[i]+(hi[i]-lo[i])*(n-low[i])/span[i]);
 const radial=V.unit(normal),inward=V.mul(radial,-1);
 const u=V.unit(V.cross(radial,Math.abs(radial[2])>.9?[0,1,0]:[0,0,1])),v=V.cross(radial,u);
 let hit,from;
 for(const radius of [0,.045,.10,.18,.28,.45]){
  for(let n=0;n<(radius?12:1);n++){
   const a=n*Math.PI/6,off=V.add(V.mul(u,radius*Math.cos(a)),V.mul(v,radius*Math.sin(a)));
   const start=V.add(V.add(point,off),V.mul(radial,4));
   const surface=meshContact(mesh,start,inward);
   if(surface&&V.dot(surface.normal,radial)>.23){hit=surface;from=start;break}
  }
  if(hit)break;
 }
 if(!hit)return fixedSocket(e.model,0,key==='thruster',mesh);
 const up=hit.normal,right=V.unit(V.cross(up,Math.abs(up[2])>.98?[0,1,0]:[0,0,1]));
 return seats[key]={surface:V.add(from,V.mul(inward,hit.distance)),normal:up,basis:[right,up,V.cross(right,up)]};
}
function issueKadeCommand(){
 const base=U.ships.find(h=>h.registry==='Defender'),model=Models.shipIndex('Breakwater Command');
 const bounds=contactTree(shipMesh(model)),scale=15.591/(bounds.hi[2]-bounds.lo[2]);
 const factor=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
 const health=1600*2.565164*.15*factor,shield=1539*.15*factor;
 const gunLoadout=['Vengeance Mk I','Vengeance Mk I','Magma Hammer Mk I','Lavablade Mk II','Lavablade Mk I'].map(reg=>U.guns.findIndex(g=>g.registry===reg));
 return {model,scale,r:scale*Math.max(bounds.hi[2],-bounds.lo[2]),vesselClass:'Breakwater Command',hullIndex:U.ships.indexOf(base),
  npcHull:{...base,model,name:'Breakwater Command',mounts:5,turrets:1,powerPlant:texasNpcPower},
  pilotLevel:4,gunSlots:5,gunIndex:gunLoadout[0],gunLoadout,turretLoadout:[U.guns.findIndex(g=>g.registry==='Justice Mk I Turret')],
  health,maxHealth:health,shield,maxShield:shield,shieldType:'graviton',shieldRegen:34.200001*.15,
  mineStock:20,cmStock:20,missileStock:0,disruptorStock:0,cargo:{},commandFit:{field:{},bots:20,bats:20}};
}
function commandStores(e){
 return {commandFit:e.commandFit,mineStock:e.mineStock,cmStock:e.cmStock,mineDelay:e.mineDelay,cmCooldown:e.cmCooldown,mountAim:e.mountAim};
}
function rememberCommandCrossing(e){
 // RelocateShip at Beckford and the Magellan gate keep Juni's hardware.
 // The workshop instead launches the separate Juni_mactan with a fresh loadout.
 if(!e?.commandFit)return;
 p.mission.commandCrossing={...storyCombatCondition(e),health:e.health,shield:e.shield};
}
function commandScan(e){
 inspectPatrolStores(e,'heelhook');
 e.scanReport.magazines+=', '+e.commandFit.bots+' × Nanobot, '+e.commandFit.bats+' × Shield battery';
}

function updateKadeCommand(e,dt){
 if(e.dead||e.docked)return;
 const field=e.commandFit.field;
 collapseNpcField(e,field);rechargeNpcField(e,field,e.shieldRegen,dt);
 updateNpcCountermeasures(e,dt);
 const target=e.escapeRole?escapeVictim(e):e.outlawRole?outlawVictim(e):null;
 if(target)flyWritMine(e,target,dt);
}

function airborneCommandShip(){return world.find(e=>e.commandFit&&!e.dead&&!e.docked)}
function savedCommandDefense(){
 const ice=p.mission?.outlaw?.ice;
 if(!p.mission?.commandVariant&&!p.mission?.escapeFlight?.larchFittings&&!p.mission?.escapeFlight?.academyRun?.fittedPatrol&&!p.mission?.outlaw?.collector?.fittedPatrol&&!ice)return {};
 const fleet=new Map(world.filter(e=>(e.commandFit||patrolDefenderFit(e)&&(e.escapeRole||e.collectorWing)||ice&&(e.writFit||e.cutterFit))&&!e.dead&&!e.docked).map(e=>[e.id,e]));
 if(!fleet.size&&!bolts.some(b=>b.larchRound&&b.age<b.ttl))return {};
 const ownerName=e=>e.commandFit?'command':e.escapeRole||e.outlawRole||e.lanternGuide;
 const rounds=[];
 for(const b of bolts){
  const target=fleet.get(b.who==='player'?b.lock:b.victim);
  if(b.age>=b.ttl||!b.track||!target||b.lanternHeavyRound||b.lanternHeavyLock||b.companyRound)continue;
  const {source,victim,lock,...round}=b;
  rounds.push({...round,protectedRole:ownerName(target)});
 }
 const diverted=new Set([...rounds,...bolts.filter(b=>b.larchRound&&b.age<b.ttl)].map(b=>b.decoy).filter(Boolean));
 const flares=world.filter(e=>e.flareSpec&&!e.dead&&(fleet.has(e.ownerEntity?.id)||diverted.has(e.id))).map(e=>({
  ...fittedFlareSnapshot(e),owner:fleet.has(e.ownerEntity?.id)?ownerName(e.ownerEntity):e.ownerEntity?combatAttackerId(e.ownerEntity):'pilot'
 }));
 return flares.length||rounds.length?{commandDefense:{flares,rounds}}:{};
}
function restoreCommandDefense(saved){
 if(!saved){
  for(const b of bolts)if(b.larchRound&&b.decoy){delete b.decoy;b.track=0}
  return;
 }
 const actor=role=>role==='command'?airborneCommandShip():world.find(e=>!e.dead&&(patrolDefenderFit(e)&&(e.escapeRole===role||e.collectorWing&&e.outlawRole===role)||(e.writFit||e.cutterFit)&&(e.outlawRole===role||e.lanternGuide===role)));
 const flares=new Map();
 for(const f of saved.flares){
  // A Directorate missile diverted by this same flare restores it in its own salvo.
  const existing=world.find(e=>e.flareSpec&&e.savedFlareId===f.id);
  const owner=actor(f.owner)||(f.owner==='pilot'?null:world.find(e=>mineOwnerIdentity(e)===f.owner)||{id:'departed/'+f.owner,damageId:f.owner});
  const flare=existing||restoreFittedFlare(f,owner);if(flare)flares.set(f.id,flare.id);
 }
 // Company rounds were restored first. A seeker lured off its intended target
 // must follow this session's flare rather than an obsolete world entity ID.
 for(const b of bolts)if(b.larchRound&&b.decoy){
  b.decoy=flares.get(b.decoy);if(!b.decoy)b.track=0;
 }
 for(const b of saved.rounds){
  const ship=actor(b.protectedRole||'command');if(!ship)continue;
  const source=b.damageOwner!=null?world.find(e=>mineOwnerIdentity(e)===b.damageOwner):null;
  const decoy=flares.get(b.decoy);
  bolts.push({...b,decoy,source:source?.id,track:b.decoy&&!decoy?0:b.track,...(b.who==='player'?{lock:ship.id}:{victim:ship.id})});
 }
}
