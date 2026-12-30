'use strict';
function addEquipment(index,count=1){if(!U.guns[index]||!Number.isInteger(count)||count<1)return false;const stock=inventoryCounts();stock[index]=(stock[index]||0)+count;if(!p.gunOwned.includes(index))p.gunOwned.push(index);return true}
function equipmentCanister(index,position,wear=0){
 const gun=U.guns[index];if(!gun)return null;
 return add('salvage',gun.name+' · equipment',position.slice(),{equipmentIndex:index,weaponWear:wear,r:4,scale:2.5});
}
// A destroyed ship can leave one of each kind of gun it carried. Nothing is recoverable
// until the pilot is worth twice the figure for the gun's class. A second gun of the same
// kind counts once the pilot is worth three times that figure.
// The figures for classes 5 to 9 follow Meridian's prices: a class has to come loose
// for a pilot who has reached the systems where it is carried. Choir weapons stay rare.
const weaponDropWorth=[0,5000,8000,11000,25396,45000,75000,110000,140000,170000,646965];
function weaponDropChance(gun,carried=1,worth=pilotWorth()){
 const figure=weaponDropWorth[gun?.tier]||0;
 if(!gun||gun.npcOnly||!figure||worth<=figure)return 0;
 const counted=Math.min(Math.floor((worth-figure)/figure),carried,2);
 return counted*(gun.kind==='nomad'?.10:gun.kind==='prototype'?.25:.08);
}
function survivingGun(index,count,worth,random,pos){
 if(random()>=weaponDropChance(U.guns[index],count,worth))return null;
 // The explosion sets surviving equipment to 50–80% condition.
 const status=.5+.3*Math.floor(random()*32768)/32768;
 return equipmentCanister(index,pos,(1-status)*gunConditionScale(index));
}
function dropShipEquipment(e,roll){
 const random=typeof roll==='number'?()=>roll:roll??Math.random;
 if(e.frontierSlot!=null)return releaseFrontierWeapons(e,random);
 if(e.model===38&&e.mission||e.structure||e.capital)return null;
 const kinds=new Map();
 for(const {index} of npcWeaponMounts(e)){
  if(!U.guns[index].npcOnly)kinds.set(index,(kinds.get(index)||0)+1);
 }
 const worth=e.salvageWorth??nearbyPilotWorth(e);let first=null,offset=12;
 for(const [index,count] of kinds){
  const pod=survivingGun(index,count,worth,random,V.add(e.pos,[offset,4,0]));
  if(pod){first??=pod;offset+=9}
 }
 return first;
}
function recoverEquipment(e,instant=true){
 const index=e.equipmentIndex;
 if(e.dead||!Number.isInteger(index)||!addEquipment(index))return false;
 if(e.weaponWear>0){
  p.gunWear??={};(p.gunWear[index]??=[])[inventoryCounts()[index]-1]=e.weaponWear;
 }
 observeWare('gun',index,'Tractor recovery');
 if(e.rellTurret)p.rellTurret.recovered=true;
 e.dead=true;if(instant){tractorEffect(e);flight.auto=null}sound('tractor');notify('Recovered '+U.guns[index].name+' · equipment locker');save();return true;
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
  const wear=gunWear(index,used),condition=wear?' · Next spare '+weaponIntegrity(wear,gunConditionScale(index))+'% integrity':'';
  rows.push('<div class="equiprow"><div><b>'+esc(U.guns[index].name)+'</b><div class="small">'+spare+' spare · class '+U.guns[index].tier+condition+'</div></div>'+
   button('Jettison one','jettisongun:'+index,'smallBtn','',!!p.port)+'</div>');
 }
 return '<div class="section"><h3>Equipment locker</h3><p>Spare weapons are separate from commodity cargo. Fit compatible weapons at an equipment dealer.</p>'+
  (rows.join('')||'<p>No spare weapons.</p>')+thrusterCaseRows()+shieldCaseRows(null,true)+'</div>';
}
