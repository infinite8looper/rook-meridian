'use strict';
function weaponMounts(){return [...(p.mounts||[p.gun]).map((index,slot)=>({index,key:String(slot),label:'Gun '+(slot+1),shortcut:String(slot+1)})),...(p.turretMounts||[]).map((index,slot)=>({index,key:'t'+slot,label:'Turret '+(slot+1),shortcut:'Shift+'+(slot+1)}))].filter(m=>U.guns[m.index])}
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
  const hint=mountTriggerHint(m);
  return '<button class="'+classes+'" data-action="weapon:'+m.key+'" aria-pressed="'+armed+'" title="'+esc(m.label+' · '+m.shortcut+hint)+'"><span>'+
   esc(m.label+' · '+U.guns[m.index].name)+'</span><small>'+esc(m.shortcut)+' · '+weaponMountStatus(m.key)+hint+'</small></button>';
 });
 return toggle+'<div class="weapon-list">'+rows.join('')+'</div><div class="bank-actions">'+button('Arm all','weaponall:on','smallBtn')+button('Standby all','weaponall:off','smallBtn')+'</div>';
}
function updateWeaponHUD(){const element=$('#weaponbank');if(!element)return;const html=weaponBankHTML();if(element._weaponMarkup!==html){element.innerHTML=html;element._weaponMarkup=html}}
function weaponBankAction(action,key){if(mode!=='flight')return false;if(action==='weapon'){toggleWeapon(key);return true}if(action==='weaponall'){setWeaponBank(key==='on');return true}if(action==='weaponpanel'){flight.weaponPanel=!flight.weaponPanel;resetFlightPointer();updateWeaponHUD();return true}return false}
