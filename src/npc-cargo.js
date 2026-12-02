'use strict';
function npcCargo(e){
 if(e.cargo)return e.cargo;
 e.cargo={};if(!['enemy','traffic'].includes(e.kind)||e.structure||e.capital||e.patrol)return e.cargo;
 const exports=(localProfile.exports||[]).map(name=>U.goods.find(g=>g.name===name)).filter(g=>g&&!g.artifact),pool=exports.length?exports:U.goods.filter(g=>!g.artifact);
 const seed=hash(p.system+'/'+e.name+'/'+(e.routeLeg||0)),good=pool[seed%pool.length],hull=U.ships[e.hullIndex??e.model],capacity=hull?.cargo||20;
 if(good)e.cargo[good.name]=Math.min(capacity,e.personality==='merchant'?8+seed%17:1+seed%4);
 return e.cargo;
}
function npcCargoText(e){const entries=Object.entries(npcCargo(e));return entries.length?entries.map(([name,count])=>count+' × '+name).join(', '):'Empty commodity hold'}
function hasShipManifest(e){return !!e&&(e.boardHauler||e.boardTender||['enemy','traffic'].includes(e.kind))}
function canScanShip(e){return hasShipManifest(e)&&!e.dead&&!e.docked&&e.watchArrival==null&&sensorVisible(e)&&!transit&&!warp&&dist(e.pos,flight.pos)<=700+e.r}
function scanCargoText(report){const rows=Object.entries(report.cargo);return rows.length?rows.map(([name,count])=>count+' × '+name).join(', '):'Empty commodity hold'}
function scanShip(e){
 if(!canScanShip(e)){notify('Scan unavailable · select a ship within 700 m');return false}
 prepareNpc(e);const hull=U.ships[e.hullIndex??e.model];
 const heavy=twinBatteryShip(e);
 const weapons=npcWeaponMounts(e,true).map(m=>{
  const g=U.guns[m.index],rate=heavy?Number((1/batteryRefireTime(e,g)).toFixed(2)):g.rate;
  const remaining=e.fittingHealth?.[m.key];
  return {key:m.key,label:m.label,index:m.index,name:g.name,tier:g.tier,rate,range:g.range,condition:remaining==null?undefined:Math.ceil(100*remaining/fittingStrength(m.index))};
 });
 const gun=weapons.find(m=>m.condition!==0);
 e.scanned=true;e.scanReport={time:simTime,weapons,capacitor:heavy?null:Math.round(e.weaponBank?.energy??100),cargo:{...npcCargo(e)},ship:heavy?e.vesselClass||e.name:hull?.name||e.name,role:e.structure?'Installation':e.capital?'Capital ship':hull?.role||'Ship',faction:e.faction||'Unidentified',weapon:gun?.name||'No operational guns',weaponClass:gun?.tier,shield:e.shield||0,shieldType:e.shieldType||'Unidentified',hull:e.health,maxHull:e.maxHealth};
 observeContact(e,'Ship scan');
 for(const m of weapons)observeWare('gun',m.index,'Ship scan');
 for(const name of Object.keys(e.scanReport.cargo))observeCargo(name,'Cargo scan');
 if(e.recoveryRole==='carrier'){
  const st=step();
  p.mission.recovery.identified=true;recoveryCall('challenge');notify('Matched '+st.units+' contract seals · '+e.name);save();return true;
 }
 if(step()?.barrera&&e.passageRole==='wing'){p.passageScanned=true;save()}
 if(scanWatchShip(e))return true;
 say('Cargo: '+scanCargoText(e.scanReport)+'. Weapon: '+e.scanReport.weapon+'. Shield strength '+Math.ceil(e.scanReport.shield)+'.','Scanner');notify('Scan complete · '+scanCargoText(e.scanReport),5000);clearEscortInspection(e);return true;
}
function scanReportBody(e){
 if(!hasShipManifest(e))return '';
 const report=e.scanReport,control=button(report?'Refresh scan':'Scan cargo / equipment','contactscan:'+e.id,'smallBtn','O · Scan selected ship',!canScanShip(e));
 if(!report)return '<div class="section"><h3>Cargo scanner</h3><p>Scan within 700 m to identify cargo and combat equipment.</p>'+control+'</div>';
 const rows=[['Hull',report.ship+' · '+report.role],['Faction',report.faction]];
 for(const m of report.weapons||[{label:'Weapon',name:report.weapon,tier:report.weaponClass}]){
  const details=[m.name];
  if(m.tier)details.push('class '+m.tier);
  if(m.rate)details.push(m.rate+'/s',m.range+' m');
  if(m.condition!=null)details.push(m.condition===0?'DESTROYED':m.condition+'% integrity');
  const track=m.key!=null&&m.condition!==0&&hasTargetableFittings(e);
  rows.push([m.label,details.join(' · '),track?m.key:null]);
 }
 if(report.capacitor!=null)rows.push(['Weapon charge',report.capacitor+'%']);
 rows.push(['Shield',Math.ceil(report.shield)+' · '+report.shieldType],['Hull condition',Math.ceil(report.hull)+' / '+Math.ceil(report.maxHull)],['Cargo',scanCargoText(report)]);
 if(report.bond)rows.push(['Customs seal',report.bond]);
 const contents=rows.map(([name,value,key])=>{
  const label=key==null?'<b>'+esc(name)+'</b>':button(name,'trackgun:'+e.id+':'+key,'smallBtn','Track '+name+' in the flight HUD');
  return '<div class="equiprow">'+label+'<span>'+esc(value)+'</span></div>';
 }).join('');
 return '<div class="section"><h3>Scan report</h3><p>Recorded '+Math.max(0,Math.floor(simTime-report.time))+' flight seconds ago. Refresh within range for current readings.</p>'+contents+control+'</div>';
}

function dropNpcCargo(e){if(e.cargoReleased)return;e.cargoReleased=true;let offset=0;for(const [good,count] of Object.entries(npcCargo(e))){if(count<=0)continue;add('salvage',good+' canister',V.add(e.pos,[offset*8,0,0]),{good,amount:count,r:3,scale:2,cargoAge:e.cargoAge?.[good]||0});offset++}e.cargo={}}
function recoverCommodity(e){if(e.dead||!U.goods.some(g=>g.name===e.good))return false;const available=e.amount??1,count=Math.min(available,Math.max(0,holdSize()-load()));if(!count){notify('Cargo hold full');return false}
 if(PERISHABLE_SECONDS[e.good]){p.cargoAge=p.cargoAge||{};p.cargoAge[e.good]=Math.max(p.cargo[e.good]>0?p.cargoAge[e.good]||0:0,e.cargoAge||0)}
 tractorEffect(e);p.cargo[e.good]=(p.cargo[e.good]||0)+count;e.amount=available-count;e.dead=e.amount===0;sound('tractor');notify('Tractored · '+count+' × '+e.good);save();return true;
}
