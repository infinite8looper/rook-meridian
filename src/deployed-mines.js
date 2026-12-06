'use strict';

const patrolMineTags=['siltMine','shelfMine','packetMine','claimMine','saffronMine','asterMine'];

function mineFlightRecord(mine){
 const shooter=mine.owner==='npc'&&!mine.damageOwner?getE(mine.ownerId):null;
 const record={pos:mine.pos.slice(),vel:mine.vel.slice(),life:mine.life,
  arm:Math.max(0,(mine.armedAt??simTime)-simTime),safe:Math.max(0,(mine.safeUntil??simTime)-simTime),
  damageOwner:mine.damageOwner??combatAttackerId(shooter)};
 if(mine.owner==='npc'&&(mine.ownerGone||mine.ownerId!=null&&!world.some(e=>e.id===mine.ownerId&&!e.dead)))record.ownerGone=true;
 if(mine.blastHitPoints!=null)record.blastHitPoints=mine.blastHitPoints;
 if(mine.motionLeft>0)record.motionLeft=mine.motionLeft;
 return record;
}

function ordinaryDeployedMine(e){
 return e.kind==='mine'&&!e.mission&&!e.badlandsMine&&!e.passageMine&&e.mineSpec?.cartridge&&
  (e.owner==='player'||e.owner==='npc')&&!patrolMineTags.some(key=>e[key]!=null);
}

// One entry per visited system. Only mines outside the active sector carry
// an away timer. Opening a menu or leaving the browser consumes no fuse time.
function saveDeployedMines(departure=false){
 const items=[];
 for(const e of world){
  if(e.dead||!(e.life>0)||!ordinaryDeployedMine(e))continue;
  items.push({...mineFlightRecord(e),type:e.mineSpec.id,name:e.name,owner:e.owner,r:e.r,scale:e.scale});
 }
 const other=Array.isArray(p.deployedMineFields)?p.deployedMineFields.filter(f=>f.system!==p.system):[];
 if(items.length)other.push({system:p.system,items,...(departure?{away:0}:{})});
 if(other.length)p.deployedMineFields=other;else delete p.deployedMineFields;
}

function ageDistantMineFields(dt){
 const fields=p.deployedMineFields;
 if(!Array.isArray(fields))return;
 for(let i=fields.length-1;i>=0;i--){
  const field=fields[i];
  if(field.away==null||field.system===p.system)continue;
  field.away+=dt;
  if(!field.items.some(m=>m.life>field.away))fields.splice(i,1);
 }
 if(!fields.length)delete p.deployedMineFields;
}

function mineOwnerIdentity(e){
 return e?.regionalSlot!=null?combatAttackerId(e):e?.damageId;
}

function restoreMineCondition(mine,item,away=0){
 mine.armedAt=simTime+Math.max(0,(item.arm||0)-away);
 if(item.blastHitPoints!=null)mine.blastHitPoints=item.blastHitPoints;
 if(item.motionLeft>0)mine.motionLeft=Math.min(minePhysicsStep,item.motionLeft);
 if(item.ownerGone){mine.ownerGone=true;delete mine.ownerId}
}

function restorePatrolMine(spec,item,ownerSlot,group=false){
 const mine=patrolMine(spec,item.pos.slice(),item.vel.slice(),item.life,item.safe,ownerSlot,group,item.damageOwner);
 restoreMineCondition(mine,item);
}

function restoreDeployedMines(restore){
 const fields=p.deployedMineFields;
 if(!Array.isArray(fields))return;
 const index=fields.findIndex(f=>f.system===p.system);
 if(index<0)return;
 const [field]=fields.splice(index,1);
 if(!fields.length)delete p.deployedMineFields;
 if(!restore&&field.away==null)return;
 const away=field.away??0;
 for(const item of field.items||[]){
  const spec=Hardware.mine.find(m=>m.cartridge&&m.id===item.type);
  if(!spec||!Number.isFinite(item.life)||!(away>=0&&away<spec.lifetime&&item.life>away)||
     item.blastHitPoints!=null&&!(item.blastHitPoints>0)||!['player','npc'].includes(item.owner))continue;
  if(![item.pos,item.vel].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)))continue;
  const shooter=!item.ownerGone&&item.owner==='npc'&&item.damageOwner!=null?world.find(e=>!e.dead&&mineOwnerIdentity(e)===item.damageOwner):null;
  const mine=add('mine',item.name||spec.cartridge,item.pos.slice(),{vel:item.vel.slice(),mineSpec:spec,
   owner:item.owner,ownerId:shooter?.id,damageOwner:item.damageOwner,life:item.life-away,
   safeUntil:simTime+Math.max(0,(item.safe||0)-away),
   r:item.r??1.2,scale:item.scale??.65});
  restoreMineCondition(mine,item,away);
  if(away>0)coastRetailMine(mine,spec,away);
 }
}

function savedMineRack(){
 if(!hardwareSpec('mine').cartridge||!flight.mineFeed&&!(flight.mineReady>simTime))return {};
 return {mineFeed:flight.mineFeed||0,mineReload:Math.max(0,(flight.mineReady||0)-simTime)};
}
