'use strict';
function addEquipment(index,count=1){if(!U.guns[index]||!Number.isInteger(count)||count<1)return false;const stock=inventoryCounts();stock[index]=(stock[index]||0)+count;if(!p.gunOwned.includes(index))p.gunOwned.push(index);return true}
function equipmentCanister(index,position,wear=0){
 const gun=U.guns[index];if(!gun)return null;
 return add('salvage',gun.name+' · equipment',position.slice(),{equipmentIndex:index,weaponWear:wear,r:4,scale:2.5});
}
function dropShipEquipment(e,roll){
 if(e.frontierSlot!=null)return releaseFrontierWeapons(e,roll==null?Math.random:()=>roll);
 if(e.model===38&&e.mission)return null;
 roll??=Math.random();
 if(e.structure||e.capital||roll>=.25)return null;
 const mounts=npcWeaponMounts(e).filter(m=>!U.guns[m.index].npcOnly),slot=Math.min(mounts.length-1,Math.floor(Math.max(0,roll)*4*mounts.length)),mount=mounts[slot];
 if(!mount)return null;
 const max=fittingStrength(mount.index),remaining=e.fittingHealth?.[mount.key]??max;
 return equipmentCanister(mount.index,V.add(e.pos,[12,4,0]),max-remaining);
}
function recoverEquipment(e){
 const index=e.equipmentIndex;
 if(e.dead||!Number.isInteger(index)||!addEquipment(index))return false;
 if(e.weaponWear>0){
  p.gunWear??={};(p.gunWear[index]??=[])[inventoryCounts()[index]-1]=e.weaponWear;
 }
 observeWare('gun',index,'Tractor recovery');
 if(e.rellTurret)p.rellTurret.recovered=true;
 e.dead=true;tractorEffect(e);flight.auto=null;sound('tractor');notify('Recovered '+U.guns[index].name+' · equipment locker');save();return true;
}
function jettisonEquipment(index){
 if(!['flight','menu'].includes(mode)||p.port||!U.guns[index])return false;
 const used=gunCopies(mountedGuns(),index);
 if((inventoryCounts()[index]||0)<=used)return false;
 const wear=gunWear(index,used);removeGunCopy(index,used);
 equipmentCanister(index,V.add(flight.pos,V.mul(flight.direction[2],-20)),wear);
 log('Jettisoned equipment · '+U.guns[index].name);save();return true;
}
function equipmentCargoBody(){
 const stock=inventoryCounts(),mounted=mountedGuns(),rows=[];
 for(const [key,count] of Object.entries(stock)){
  const index=Number(key),used=gunCopies(mounted,index),spare=count-used;
  if(spare<=0)continue;
  const wear=gunWear(index,used),condition=wear?' · Next spare '+Math.ceil(100*(1-wear/fittingStrength(index)))+'% integrity':'';
  rows.push('<div class="equiprow"><div><b>'+esc(U.guns[index].name)+'</b><div class="small">'+spare+' spare · class '+U.guns[index].tier+condition+'</div></div>'+
   button('Jettison one','jettisongun:'+index,'smallBtn','',!!p.port)+'</div>');
 }
 return '<div class="section"><h3>Equipment locker</h3><p>Spare weapons are separate from commodity cargo. Fit compatible weapons at an equipment dealer.</p>'+
  (rows.join('')||'<p>No spare weapons.</p>')+'</div>';
}
