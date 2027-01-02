'use strict';
// One number names a hardpoint on the weapon list, Option and the number pad:
// guns first, then turrets, in the order the screen shows them.
function mountShortcut(number){return number<10?altKeyName()+'+'+number:''}
function weaponMounts(){return [...(p.mounts||[p.gun]).map((index,slot)=>({index,key:String(slot),label:'Gun '+(slot+1),shortcut:mountShortcut(slot+1)})),...(p.turretMounts||[]).map((index,slot)=>({index,key:'t'+slot,label:'Turret '+(slot+1),shortcut:mountShortcut(ship().mounts+slot+1)}))].filter(m=>U.guns[m.index])}
// Copies of each weapon are ordered by fitted socket, then by locker
// position. Old pilots and new purchases have zero wear unless recorded.
function gunCopies(bank,index,end=bank.length){
 let count=0;
 for(let i=0;i<end;i++)if(bank[i]===index)count++;
 return count;
}
function gunWear(index,copy){return p.gunWear?.[index]?.[copy]||0}
function gunSocketWear(mount){
 if(!p.gunWear?.[mount.index])return 0;
 const turret=mount.key.startsWith('t'),bank=turret?p.turretMounts:p.mounts||[p.gun];
 const slot=Number(turret?mount.key.slice(1):mount.key);
 return gunWear(mount.index,gunCopies(bank,mount.index,slot));
}
function nextGunSocket(bank){
 const empty=bank.indexOf(null);
 return empty<0?bank.length:empty;
}
function moveGunCopy(index,from,to){
 const wear=p.gunWear?.[index];
 if(!wear||from===to)return;
 const [damage]=wear.splice(from,1);
 while(wear.length<to)wear.push(0);
 wear.splice(to,0,damage||0);
}
function removeGunCopy(index,copy){
 const stock=inventoryCounts(),wear=p.gunWear?.[index];
 if(wear)wear.splice(copy,1);
 stock[index]--;
 if(!stock[index]){
  p.gunOwned=p.gunOwned.filter(i=>i!==index);
  if(wear)delete p.gunWear[index];
 }
}
function damagePilotGun(mount,damage,point){
 if(!mount||damage<=0)return damage;
 const turret=mount.key.startsWith('t'),slot=Number(turret?mount.key.slice(1):mount.key);
 const bank=turret?p.turretMounts:(p.mounts??=[p.gun]);
 if(bank?.[slot]!==mount.index)return damage;
 const index=mount.index,copy=gunCopies(bank,index,slot),scale=gunConditionScale(index);
 const capacity=pilotGunStrength(index),wear=gunWear(index,copy);
 const remaining=capacity*(1-wear/scale);
 const after=caseAfterImpact(remaining,damage,capacity);
 if(after>0){
  p.gunWear??={};(p.gunWear[index]??=[])[copy]=wear+damage*scale/capacity;
 }else{
  removeGunCopy(index,copy);
  bank[slot]=null;
  while(bank.length&&bank[bank.length-1]===null)bank.pop();
  if(!turret)p.gun=bank.find(Number.isInteger)??0;
  delete flight.mountAim?.[mount.key];delete flight.mountShots?.[mount.key];delete flight.mountFired?.[mount.key];
  if(p.weaponStandby)delete p.weaponStandby[mount.key];
  notify(mount.label+' destroyed · '+U.guns[index].name);
 }
 if(point)burst(point,'#ffb879',after<=0?12:4,19);
 return Math.max(0,-after);
}
function hardpointKey(number){
 const slot=number-1;
 if(slot<0||slot>=ship().mounts+ship().turrets)return null;
 return slot<ship().mounts?String(slot):'t'+(slot-ship().mounts);
}
function triggerNumber(code){
 const match=/^(Numpad|Digit)([0-9])$/.exec(code);
 if(!match||match[1]==='Digit'&&!keys.has('Backquote'))return null;
 return hardpointKey(Number(match[2])||10);
}
// Keep range guidance and the dealer's firing trial on the same sockets.
function armedForwardGuns(bank=p.mounts||[p.gun],standby=p.weaponStandby){
 const hull=ship(),guns=[];
 for(const [slot,index] of bank.entries()){
  const g=U.guns[index];
  if(g&&!g.turret&&g.tier<=hull.weaponClass&&slot<hull.mounts&&!standby?.[slot])guns.push(g);
 }
 return guns;
}
function weaponEnabled(key){return !p.weaponStandby?.[key]}
function toggleWeapon(key){key=String(key);if(mode!=='flight'||!weaponMounts().some(m=>m.key===key))return false;p.weaponStandby=p.weaponStandby||{};p.weaponStandby[key]=weaponEnabled(key);save();updateWeaponHUD();notify((weaponMounts().find(m=>m.key===key)?.label||'Weapon')+' · '+(weaponEnabled(key)?'armed':'standby'));return true}
function setWeaponBank(enabled){if(mode!=='flight')return;p.weaponStandby={};if(!enabled)for(const mount of weaponMounts())p.weaponStandby[mount.key]=true;save();updateWeaponHUD()}
function mountTriggerHint(m){
 const turret=m.key.startsWith('t'),number=turret?ship().mounts+Number(m.key.slice(1))+1:Number(m.key)+1;
 return number<=10?' · Numpad '+(number%10):'';
}
function weaponMountStatus(key){
 const limit=flight.mountAim?.[key]?.limit;
 if(weaponEnabled(key))return limit||'ARMED';
 return limit?'STANDBY · '+limit:'STANDBY';
}
function weaponBankHTML(){
 const mounts=weaponMounts(),active=mounts.filter(m=>weaponEnabled(m.key)).length,open=!!flight.weaponPanel;
 const toggle='<button class="bank-toggle" data-action="weaponpanel" aria-expanded="'+open+'">Weapons · '+active+' / '+mounts.length+' armed '+(open?'▾':'▸')+'</button>';
 if(!open)return toggle;
 const rows=mounts.map(m=>{
  const armed=weaponEnabled(m.key),limit=flight.mountAim?.[m.key]?.limit;
  const classes='weapon-mount '+(armed?'armed':'standby')+(limit?' limited':'');
  const wear=gunSocketWear(m),condition=wear?' · '+weaponIntegrity(wear,gunConditionScale(m.index))+'% integrity':'';
  const hint=mountTriggerHint(m);
  return '<button class="'+classes+'" data-action="weapon:'+m.key+'" aria-pressed="'+armed+'" title="'+esc(m.label+(m.shortcut?' · ['+m.shortcut+']':'')+hint)+'"><span>'+
   esc(m.label+' · '+U.guns[m.index].name)+'</span><small>'+(m.shortcut?esc(m.shortcut)+' · ':'')+weaponMountStatus(m.key)+condition+hint+'</small></button>';
 });
 return toggle+'<div class="weapon-list">'+rows.join('')+'</div><div class="bank-actions">'+button('Arm all','weaponall:on','smallBtn')+button('Standby all','weaponall:off','smallBtn')+'</div>';
}
function updateWeaponHUD(){const element=$('#weaponbank');if(!element)return;const html=weaponBankHTML();if(element._weaponMarkup!==html){element.innerHTML=html;element._weaponMarkup=html}}
function weaponBankAction(action,key){if(mode!=='flight')return false;if(action==='weapon'){toggleWeapon(key);return true}if(action==='weaponall'){setWeaponBank(key==='on');return true}if(action==='weaponpanel'){flight.weaponPanel=!flight.weaponPanel;resetFlightPointer();updateWeaponHUD();return true}return false}
