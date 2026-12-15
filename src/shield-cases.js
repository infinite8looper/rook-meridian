'use strict';

// The field rebuilds in flight. Its physical generator follows the individual
// copy through the locker. Key zero belongs to this hull and cannot be sold.
function shieldModel(id){
 return id===shieldFallback.id?shieldFallback:ShieldMarkets.models.get(id)||Hardware.shield.find(o=>o.id===id);
}
function restoreShieldCases(){
 // Ownership comes from the pilot inventory. A condition record must never
 // grant a free generator or replace an incompatible, paid preference.
 const old=p.shieldCases,id=hullShieldKit().id;
 const wear=c=>Number.isFinite(c?.wear)?clamp(c.wear,0,1):0;
 const locker=p.shieldCases={next:1,paid:[],kit:{key:0,id,wear:old?.kit?.id===id?wear(old.kit):0}};
 rememberSelectedShield();
 const counts=new Map();
 for(const id of new Set(p.hardwareOwned?.shield||[])){
  if(!shieldModel(id)||id===shieldFallback.id)continue;
  const count=paidShieldCopies(id);
  if(Number.isSafeInteger(count)&&count>0)counts.set(id,count);
 }
 const keys=new Set();
 for(const c of Array.isArray(old?.paid)?old.paid:[]){
  if(!counts.get(c?.id)||!Number.isSafeInteger(c.key)||c.key<=0||keys.has(c.key))continue;
  keys.add(c.key);locker.next=Math.max(locker.next,c.key+1);
  locker.paid.push({id:c.id,key:c.key,wear:wear(c)});
  counts.set(c.id,counts.get(c.id)-1);
  if(old.selected===c.key&&p.hardware?.shield===c.id)locker.selected=c.key;
 }
 if(Number.isSafeInteger(old?.next))locker.next=Math.max(locker.next,old.next);
 // Only old saves lack individual records. Bound expansion of an invalid
 // imported count instead of allocating an arbitrary number of objects.
 for(const [id,count] of counts)for(let i=0;i<Math.min(count,4096);i++)locker.paid.push({key:locker.next++,id,wear:0});
 if(shieldCaseOffline())resetShieldField();
 return locker;
}
function shieldLocker(){
 const locker=p.shieldCases;
 if(!locker)return restoreShieldCases();
 locker.kit??={key:0,id:hullShieldKit().id,wear:0};
 return locker;
}
function fittedShieldCase(spec=hardwareSpec('shield')){
 if(spec===emptyShield)return null;
 const {selected,kit,paid}=shieldLocker();
 if(selected&&spec.id===p.hardware?.shield){
  const chosen=paid.find(c=>c.key===selected&&c.id===spec.id);
  if(chosen)return chosen;
 }
 return kit.id===spec.id?kit:paid.find(c=>c.id===spec.id);
}
function shieldCaseOffline(spec=hardwareSpec('shield')){
 return !!p.shieldCases&&fittedShieldCase(spec)?.wear>=1;
}
function resetShieldField(){
 p.shield=0;p.shieldRecovery=0;delete p.shieldCharge;
}
function wearPilotShield(fraction){
 if(!(fraction>0))return;
 const c=fittedShieldCase();
 if(!c||c.wear>=1)return;
 const before=c.wear;
 c.wear=Math.min(1,c.wear+fraction);
 if(c.wear>=1){
  resetShieldField();
  say('Shield failure.','Ship computer');
  log('Shield generator offline · repair the case or fit a spare at the next port');
  notify('Generator failed · dock for repairs. Batteries cannot restore it.',5500);
 }else if(before<.75&&c.wear>=.75)notify('Shield generator at or below 25% integrity · service at next port',4000);
}
function shieldCaseIntegrity(c){
 return c.wear>=1?0:Math.max(1,Math.floor(100*(1-c.wear)));
}
function shieldRepairCost(c){
 if(!c?.wear)return 0;
 const price=shieldModel(c.id).price||1000;
 return Math.max(1,Math.trunc(Math.fround(Math.trunc(price*.3)*c.wear)));
}
function shieldResale(c){
 if(!c.key)return 0;
 return Math.max(0,Math.floor(shieldModel(c.id).price*.6)-shieldRepairCost(c));
}
function shieldCaseList(){
 const {kit,paid}=shieldLocker();
 return [kit,...paid];
}
function shieldCaseOrder(command,key){
 if(mode!=='station'||!p.port)return false;
 const c=shieldCaseList().find(o=>String(o.key)===key);
 if(!c)return false;
 if(command==='swap')return shieldCaseOffline()&&installShield(c.id,false,c,true);
 if(command==='mount')return installShield(c.id,false,c);
 if(command==='sell')return sellLooseShield(c.id,c);
 if(command!=='repair')return false;
 const cost=shieldRepairCost(c);
 if(!cost||cost>p.credits)return false;
 const title=shieldModel(c.id).name;
 payServiceDesk(cost,'Generator repair · '+title,'repairs');
 c.wear=0;
 if(c===fittedShieldCase()){resetShieldField();p.shield=maxShield()}
 log('Repaired generator · '+title);save();return true;
}
function shieldCaseRows(spec=null,manifest=false){
 if(!manifest&&!spec&&!p.shieldCases)return '';
 const fitted=fittedShieldCase(),rows=[];
 for(const c of shieldCaseList()){
  if(!manifest&&(spec?c.id!==spec.id:!c.wear))continue;
  const model=shieldModel(c.id),mounted=c===fitted,cost=shieldRepairCost(c);
  const state=c.wear>=1?'Offline':shieldCaseIntegrity(c)+'% integrity';
  const label=(c.key?'Unit '+c.key:'Hull kit')+' · '+(mounted?'Mounted':'Locker')+' · '+state;
  let actions='';
  if(cost&&!manifest)actions+=button('Repair · '+num(cost)+' cr','shieldcase:repair/'+c.key,'smallBtn','',p.credits<cost);
  if(spec&&!mounted){
   const reason=shieldInstallRestriction(model,false);
   actions+=button('Mount','shieldcase:mount/'+c.key,'smallBtn',reason||'Mount this generator',!!reason||c.wear>=1);
   if(c.key)actions+=button('Sell · '+num(shieldResale(c))+' cr','shieldcase:sell/'+c.key,'smallBtn');
  }
  rows.push('<div class="equiprow"><span>'+esc(spec?label:model.name+' · '+label)+'</span>'+actions+'</div>');
  if(!manifest&&!spec&&mounted&&c.wear>=1){
   const spare=shieldCaseList().filter(q=>q.wear<1&&!shieldInstallRestriction(shieldModel(q.id),false,true))
    .sort((a,b)=>a.wear-b.wear||shieldStrength(shieldModel(b.id))-shieldStrength(shieldModel(a.id)))[0];
   if(spare)rows.push('<div class="equiprow"><span>'+esc(shieldModel(spare.id).name)+' · '+shieldCaseIntegrity(spare)+
    '% integrity<br>Keep the failed unit in your locker.</span>'+button('Fit spare · free','shieldcase:swap/'+spare.key,'smallBtn')+'</div>');
  }
 }
 const header=manifest?'<h3>Shield generators</h3><p>Dock to repair a case or fit a spare. Batteries only restore field charge.</p>':
  !spec&&rows.length?'<h2>Shield generator repairs</h2>':'';
 return header+rows.join('');
}
