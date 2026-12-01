'use strict';
function npcCargo(e){
 if(e.cargo)return e.cargo;
 e.cargo={};if(!['enemy','traffic'].includes(e.kind)||e.structure||e.capital||e.patrol)return e.cargo;
 const exports=(localProfile.exports||[]).map(name=>U.goods.find(g=>g.name===name)).filter(g=>g&&!g.artifact),pool=exports.length?exports:U.goods.filter(g=>!g.artifact);
 const seed=hash(p.system+'/'+e.name+'/'+(e.routeLeg||0)),good=pool[seed%pool.length],hull=U.ships[e.model],capacity=hull?.cargo||20;
 if(good)e.cargo[good.name]=Math.min(capacity,e.personality==='merchant'?8+seed%17:1+seed%4);
 return e.cargo;
}
function npcCargoText(e){const entries=Object.entries(npcCargo(e));return entries.length?entries.map(([name,count])=>count+' × '+name).join(', '):'Empty commodity hold'}
function canScanShip(e){return !!e&&!e.dead&&!e.docked&&['enemy','traffic'].includes(e.kind)&&sensorVisible(e)&&!transit&&!warp&&dist(e.pos,flight.pos)<=700+e.r}
function scanCargoText(report){const rows=Object.entries(report.cargo);return rows.length?rows.map(([name,count])=>count+' × '+name).join(', '):'Empty commodity hold'}
function scanShip(e){
 if(!canScanShip(e)){notify('Scan unavailable · select a ship within 700 m');return false}
 prepareNpc(e);const gun=U.guns[e.gunIndex||0],hull=U.ships[e.model];
 const weapons=npcWeaponMounts(e).map(m=>({label:m.label,index:m.index,name:U.guns[m.index].name,tier:U.guns[m.index].tier}));
 e.scanned=true;e.scanReport={time:simTime,weapons,cargo:{...npcCargo(e)},ship:hull?.name||e.name,role:e.structure?'Installation':e.capital?'Capital ship':hull?.role||'Ship',faction:e.faction||'Unidentified',weapon:gun?.name||'Unidentified',weaponClass:gun?.tier,shield:e.shield||0,shieldType:e.shieldType||'Unidentified',hull:e.health,maxHull:e.maxHealth};
 if(p.ashbyClearance&&e.caseManifest){
  e.scanReport.bond='Ashby consignment · declared as optical components';
  p.mission.bondedReport=e.scanReport.bond;
  log('Customs scan · '+e.name+' · '+e.scanReport.bond);
  delete e.caseManifest;e.mission=false;
  e.routeDestination=world.find(q=>q.name==='Pueblo Station').id;
  progressStage();notify('Bonded manifest decoded · '+e.scanReport.bond,5000);return true;
 }
 say('Cargo: '+scanCargoText(e.scanReport)+'. Weapon: '+e.scanReport.weapon+'. Shield strength '+Math.ceil(e.scanReport.shield)+'.','Scanner');notify('Scan complete · '+scanCargoText(e.scanReport),5000);return true;
}
function scanReportBody(e){
 if(!['enemy','traffic'].includes(e.kind))return '';
 const report=e.scanReport,control=button(report?'Refresh scan':'Scan cargo / equipment','contactscan:'+e.id,'smallBtn','O · Scan selected ship',!canScanShip(e));
 if(!report)return '<div class="section"><h3>Cargo scanner</h3><p>Scan within 700 m to identify cargo and combat equipment.</p>'+control+'</div>';
 const rows=[['Hull',report.ship+' · '+report.role],['Faction',report.faction],...(report.weapons||[{label:'Weapon',name:report.weapon,tier:report.weaponClass}]).map(m=>[m.label,m.name+(m.tier?' · class '+m.tier:'')]),['Shield',Math.ceil(report.shield)+' · '+report.shieldType],['Hull condition',Math.ceil(report.hull)+' / '+Math.ceil(report.maxHull)],['Cargo',scanCargoText(report)]];
 if(report.bond)rows.push(['Customs seal',report.bond]);
 return '<div class="section"><h3>Scan report</h3><p>Recorded '+Math.max(0,Math.floor(simTime-report.time))+' flight seconds ago. Refresh within range for current readings.</p>'+rows.map(([name,value])=>'<div class="equiprow"><b>'+esc(name)+'</b><span>'+esc(value)+'</span></div>').join('')+control+'</div>';
}

function dropNpcCargo(e){if(e.cargoReleased)return;e.cargoReleased=true;let offset=0;for(const [good,count] of Object.entries(npcCargo(e))){if(count<=0)continue;add('salvage',good+' canister',V.add(e.pos,[offset*8,0,0]),{good,amount:count,r:3,scale:2,cargoAge:e.cargoAge?.[good]||0});offset++}e.cargo={}}
function recoverCommodity(e){if(e.dead||!U.goods.some(g=>g.name===e.good))return false;const available=e.amount??1,count=Math.min(available,Math.max(0,holdSize()-load()));if(!count){notify('Cargo hold full');return false}
 if(PERISHABLE_SECONDS[e.good]){p.cargoAge=p.cargoAge||{};p.cargoAge[e.good]=Math.max(p.cargo[e.good]>0?p.cargoAge[e.good]||0:0,e.cargoAge||0)}
 tractorEffect(e);p.cargo[e.good]=(p.cargo[e.good]||0)+count;e.amount=available-count;e.dead=e.amount===0;sound('tractor');notify('Tractored · '+count+' × '+e.good);save();return true;
}
