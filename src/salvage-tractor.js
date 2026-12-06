'use strict';
const tractorReach=1500,tractorReachSpeed=2000,tractorColor='#b3b3ff';
const looseCargoFields=['good','amount','cargoAge','repairSupply','equipmentIndex','weaponWear','furnaceVein','frontierPrize','blastHitPoints'];
function ordinarySalvage(e){
 return e?.kind==='salvage'&&!e.mission&&e.burialSlot===undefined&&!e.rellTurret&&
  (!!e.good||Number.isInteger(e.equipmentIndex)||!!e.repairSupply);
}
function tractorOrigin(pos=flight.pos){
 const socket=fixedSocket(ship().model,0,'tractor');
 return mountToWorld(socket.surface,pos,flight.direction,pilotHullScale);
}
function inTractorRange(e){
 return ordinarySalvage(e)?dist(tractorOrigin(),e.pos)<=tractorReach:dist(flight.pos,e.pos)<=fieldRange(e);
}
function tractorRoom(e){
 if(e.repairSupply)return repairSupplyPrice[e.repairSupply]&&(p[e.repairSupply]||0)<ship().repairCapacity;
 if(Number.isInteger(e.equipmentIndex))return !!U.guns[e.equipmentIndex];
 return U.goods.some(g=>g.name===e.good)&&load()<holdSize();
}
function takeLooseSalvage(e){
 if(e.repairSupply)return recoverRepairSupply(e,false);
 if(Number.isInteger(e.equipmentIndex))return recoverEquipment(e,false);
 return recoverCommodity(e,false);
}
function startSalvageTractor(e){
 if(mode!=='flight'||transit||warp||e.dead||e.tractor||!inTractorRange(e))return;
 if(!tractorRoom(e)){notify(e.repairSupply?'Repair stores full':'Cargo hold full');return}
 if(e.repairSupply||Number.isInteger(e.equipmentIndex))flight.auto=null;
 e.tractor={reach:0,haul:null};(flight.tractorTargets??=new Set()).add(e);
}
function updateSalvageTractor(dt){
 const targets=flight.tractorTargets;if(!targets?.size)return;
 const origin=tractorOrigin();
 for(const e of targets){
  const distance=dist(origin,e.pos),pull=e.tractor;
  if(!pull||e.dead||!world.includes(e)||transit||warp||distance>tractorReach){
   targets.delete(e);delete e.tractor;continue;
  }
  let time=dt;
  if(pull.haul===null){
   const gap=Math.max(0,distance-pull.reach);
   if(gap>time*tractorReachSpeed){pull.reach+=time*tractorReachSpeed;continue}
   time-=gap/tractorReachSpeed;pull.reach=distance;pull.haul=1;
  }
  // Once the beam touches the canister, reel it into the changing hull socket.
  // Spending remaining frame time here makes arrival independent of frame rate.
  const step=Math.min(time,pull.haul);
  e.pos=V.mix(e.pos,origin,step/pull.haul);pull.haul-=step;
  if(pull.haul>1e-9)continue;
  e.pos=origin.slice();targets.delete(e);delete e.tractor;
  if(tractorRoom(e))takeLooseSalvage(e);
 }
}
function drawSalvageTractor(r){
 const targets=flight.tractorTargets;if(!targets?.size)return;
 const origin=tractorOrigin();
 for(const e of targets){
  const pull=e.tractor;if(!pull||e.dead)continue;
  const distance=dist(origin,e.pos);if(!distance){r.glow(origin,tractorColor,2);continue}
  const tip=pull.haul===null?V.mix(origin,e.pos,Math.min(1,pull.reach/distance)):e.pos;
  if(dist(tip,origin)<.05)continue;
  r.beam(origin,tip,tractorColor,.65,true);
  r.glow(tip,tractorColor,2);
  if(pull.haul!==null)for(let i=0;i<7;i++)r.glow(V.mix(tip,origin,(simTime*1.7+i/7)%1),tractorColor,1.5);
 }
}
// Loose cargo and inventory settle in the same pilot snapshot. Named field rewards
// have their own spawners; reconnect those records to their existing canisters.
function saveLooseSalvage(){
 if(p.port){
  for(const e of flight?.tractorTargets||[])delete e.tractor;
  flight?.tractorTargets?.clear();delete p.looseSalvage;return;
 }
 const items=[];
 for(const e of world){
  if(e.dead||!ordinarySalvage(e))continue;
  const item={name:e.name,pos:e.pos.slice(),r:e.r,scale:e.scale};
  for(const key of looseCargoFields){
   if(e[key]!==undefined)item[key]=e[key];
  }
  if(e.tractor&&!transit&&!warp)item.tractor={...e.tractor};
  items.push(item);
 }
 if(items.length)p.looseSalvage={system:p.system,items};else delete p.looseSalvage;
}
function restoreLooseSalvage(restore,arrival){
 const saved=p.looseSalvage;
 if(!restore||arrival||p.port||saved?.system!==p.system){delete p.looseSalvage;return}
 const frontier=world.filter(e=>e.frontierPrize);
 for(const item of Array.isArray(saved.items)?saved.items:[]){
  if(!item||!Array.isArray(item.pos)||item.pos.length!==3||!item.pos.every(Number.isFinite))continue;
  const {name,pos,tractor}=item;
  let e;
  if(item.furnaceVein)e=world.find(q=>q.furnaceVein===item.furnaceVein);
  else if(item.frontierPrize){
   const i=frontier.findIndex(q=>q.equipmentIndex===item.equipmentIndex&&dist(q.pos,pos)<.001);
   if(i>=0)e=frontier.splice(i,1)[0];
  }else{
   const goods={r:item.r,scale:item.scale};
   for(const key of looseCargoFields)if(item[key]!==undefined)goods[key]=item[key];
   e=add('salvage',name,pos.slice(),goods);
  }
  if(!e)continue;
  e.pos=pos.slice();
  if(Number.isFinite(item.blastHitPoints))e.blastHitPoints=item.blastHitPoints;
  if(tractor&&Number.isFinite(tractor.reach)&&tractor.reach>=0&&
     (tractor.haul===null||tractor.haul>0&&tractor.haul<=1)){
   e.tractor={reach:tractor.reach,haul:tractor.haul};(flight.tractorTargets??=new Set()).add(e);
  }
 }
}
