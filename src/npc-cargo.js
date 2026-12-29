'use strict';
// Report only the volume in commodity bays. Spare equipment, magazines
// and job-specific identifiers can also appear in a scanner manifest.
function tradeHold(e,cargo){
 const used=Object.values(cargo).reduce((sum,n)=>sum+n,0);
 const capacity=npcHullSpec(e)?.cargo;
 if(!Number.isFinite(capacity)||used>capacity)return null;
 return {used,capacity};
}
function holdReading(report){
 const hold=report?.hold;
 return hold?num(hold.used)+' / '+num(hold.capacity)+' units · '+num(hold.capacity-hold.used)+' free':'';
}
function npcCargo(e){
 if(storyUsesAssignedCargo(e)){
  // Preserve manifests seen in older pilots. A new scripted fighter with only ammunition has an empty trade hold.
  if(!e.cargo||e.generatedCargo&&!e.scanReport?.cargo)e.cargo={...e.scanReport?.cargo};
  delete e.generatedCargo;
  return e.cargo;
 }
 if(e.cargo)return e.cargo;
 e.cargo={};if(!['enemy','traffic'].includes(e.kind)||e.structure||e.capital||e.patrol)return e.cargo;
 const exports=(localProfile.exports||[]).map(name=>U.goods.find(g=>g.name===name)).filter(g=>g&&!g.artifact),pool=exports.length?exports:U.goods.filter(g=>!g.artifact);
 const seed=hash(p.system+'/'+e.name+'/'+(e.routeLeg||0)),good=pool[seed%pool.length],hull=npcHullSpec(e),capacity=hull?.cargo??20;
 if(good&&capacity>0){e.cargo[good.name]=Math.min(capacity,e.personality==='merchant'?8+seed%17:1+seed%4);e.generatedCargo=true}
 return e.cargo;
}
function npcCargoText(e){const entries=Object.entries(npcCargo(e));return entries.length?entries.map(([name,count])=>count+' × '+name).join(', '):'Empty commodity hold'}
function hasShipManifest(e){return !!e&&(armedDockSolar(e)||e.tidalGuns||e.depotTube||e.freightSlot!==undefined||e.prisonBatteries||e.stationGuns||e.shelfBerth||e.boardHauler||e.boardTender||['enemy','traffic'].includes(e.kind))}
// Both original scanner models read ship cargo at 2,000 m. Contract instruments
// that authenticate a permit, seal or drive serial still require a close reading.
const cargoScannerRange=2000;
function inInspectionRange(e){return dist(e.pos,flight.pos)<=700+e.r}
function canScanShip(e){return hasShipManifest(e)&&!e.dead&&!e.docked&&e.watchArrival==null&&sensorVisible(e)&&!transit&&!warp&&dist(e.ringBattery?.origin||e.pos,flight.pos)<=cargoScannerRange+(e.ringBattery?.bound||e.r)}
function scanCargoText(report){const rows=Object.entries(report.cargo);return rows.length?rows.map(([name,count])=>count+' × '+name).join(', ')+(report.seal?' · '+report.seal:''):'Empty commodity hold'}
function scanWeaponRows(e,heavy=twinBatteryShip(e)){
 return npcWeaponMounts(e,true).map(m=>{
  const g=m.spec||U.guns[m.index],rate=m.spec?1/g.refire:heavy?Number((1/batteryRefireTime(e,g,flight)).toFixed(2)):g.rate;
  const remaining=e.fittingHealth?.[m.key];
  return {key:m.key,label:m.label,index:m.index,name:g.name,tier:g.tier,rate,range:g.range,condition:remaining==null?undefined:ceilCaseReading(100*remaining/npcFittingConditionScale(m))};
 });
}
// Mesh numbers and shipyard indices diverge after the original hulls.
// Keep authored identities, including the service craft with no dealer page.
function scannedHull(e){
 const hull=npcHullSpec(e);
 if(e.vesselClass&&hull&&hull===serviceFrames.get(e.model))return {...hull,name:e.vesselClass};
 if(hull)return hull;
 return {name:e.vesselClass||e.name,role:contactClass(e)};
}
function cargoReading(e){
 const report=e.scanReport;
 if(report?.beforeTransfer)return 'Before transfer · '+scanCargoText(report)+' · Refresh scan';
 return scanCargoText(report);
}
function scanShip(e){
 if(!canScanShip(e)){notify('Scan unavailable · select a ship within '+displayDistance(cargoScannerRange));return false}
 if(armedDockSolar(e))return scanBuiltGate(e);
 if(isWalkerRig(e))return scanWalkerRig(e);
 if(e.stationGuns||e.shelfBattery||e.shelfBerth)return scanShelfWorks(e);
 if(!e.tidalGuns)prepareNpc(e);
 const hull=scannedHull(e);
 const heavy=twinBatteryShip(e);
 const weapons=scanWeaponRows(e,heavy);
 const gun=weapons.find(m=>m.condition!==0);
 e.scanStarted=simTime;e.scanned=true;e.scanReport={time:simTime,weapons,capacitor:heavy?null:Math.round(e.weaponBank?.energy??100),cargo:{...npcCargo(e)},ship:isCedarDestroyer(e)?e.name+' · Naval destroyer':heavy?e.vesselClass||e.name:hull?.name||e.name,role:e.structure?'Installation':e.capital?'Capital ship':hull?.role||'Ship',faction:e.faction||'Unidentified',weapon:gun?.name||'No operational guns',weaponClass:gun?.tier,shield:e.shield||0,shieldType:e.shieldType||'Unidentified',hull:e.health,maxHull:e.maxHealth};
 // Capture the reading with the manifest. A later pickup must not silently
 // rewrite the inventory that Rook actually saw.
 if(!e.capital&&!e.structure&&(e.npcHull||hull?.model===e.model)){
  const hold=tradeHold(e,e.scanReport.cargo);
  if(hold)e.scanReport.hold=hold;
 }
 if(hasTargetableFittings(e)||cedarGunLayout(e)){
  e.scanReport.launchers=npcLauncherMounts(e,true).map(m=>{
   const spec=m.spec||U.secondaries[m.index],strength=npcFittingStrength(m),hp=e.fittingHealth?.[m.key]??strength;
   if(m.index!=null)observeWare('launcher',m.index,'Ship scan');
   return {key:m.key,index:m.index,name:spec.name,label:m.label,tier:spec.tier,condition:ceilCaseReading(100*hp/strength),
    ...(m.spec?{rate:1/spec.refire,range:spec.seekerRange}:{})};
  });
 }
 const dispensers=npcDispenserMounts(e);
 if(dispensers.length)e.scanReport.dispensers=dispensers.map(m=>{
  const strength=npcFittingStrength(m),hp=e.fittingHealth?.[m.key]??strength;
  return {key:m.key,label:m.label,name:m.spec.name,condition:ceilCaseReading(100*hp/strength)};
 });
 const generator=npcShieldMount(e);
 if(generator){
  const strength=npcFittingStrength(generator),hp=e.fittingHealth?.shield??strength;
  e.scanReport.generator={key:generator.key,label:generator.label,name:generator.spec.name,condition:ceilCaseReading(100*hp/strength)};
  if(!hp)e.scanReport.shieldType='No shield fitted';
 }
 if(e.siltRole||e.shelfRole||e.walkerPacket||e.claimEscort)inspectPatrolStores(e,e.walkerPacket||e.claimEscort?'mooring':e.shelfMineType||siltFleets[e.siltRole].mine);
 if(e.writFit||e.cutterFit)inspectPatrolStores(e,e.writFit?'mooring':null);
 if(e.lanternHeavy)lanternHeavyScan(e);
 if(e.commandFit)commandScan(e);
 if(e.larchFit)larchScan(e);
 if(e.cordonFit){inspectPatrolStores(e,null);e.scanReport.role=(e.academyWing?'Academy '+e.academyWing:e.collectorWing?collectorWingNames[e.collectorWing]:e.cordonWing)+' patrol · D4'}
 if(e.depotTube)e.scanReport.magazines=e.torpedoStock+' × '+cartridges.get('launcher/'+depotTorpedoIndex).name;
 if(e.saffronPatrol){
  inspectPatrolStores(e,'mooring');const route=currentPatrolRoute(e.saffronPatrol);
  e.scanReport.destination=route.area?furnaceAreaLabel(route.area):route.name+' · leg '+(e.patrolLeg+1)+'/'+route.legs.length;
  e.scanReport.activity=route.area?({scavenger:'Working the wreck field',scout:'Scouting',hunterScout:'Scouting'})[route.kind]||(e.patrolPlace?'Area wing':'Area leader'):e.patrolPlace?'Patrol wing':'Patrol leader';
  if(e.newgateDuty){e.scanReport.ship=e.vesselClass;e.scanReport.role=e.newgateDuty==='scout_job'?'Channel scout':(route.defenseArea?'Local':'Prison')+(e.patrolPlace?' defense wing':' defense leader');e.scanReport.activity=e.npcPort?'Berth · '+e.npcPort.phase:e.scanReport.role}
  else if(e.driftWorker)describeDriftWorker(e,route);
  else if(e.ironmereScavenger)describeIronmereScavenger(e,route);
  else if(e.ironmereAssault){e.scanReport.ship=e.vesselClass;e.scanReport.role=(e.ironmereHunter?'Guild assault':'Mining patrol')+(e.patrolPlace?' wing':' leader');e.scanReport.activity=e.fleeing?'Breaking off':e.ironmereEngaged?'Engaging a contact':'Searching '+route.area.label}
  else if(e.cedarHaul?.shift)Object.assign(e.scanReport,{ship:e.vesselClass,role:shiftService(e).role,destination:e.cedarHaul.to,seal:e.cedarHaul.seal,
   activity:e.npcPort?'Berth · '+e.npcPort.phase:e.cedarHaul.pump?'Pump transfer':'Scheduled freight'});
  else if(e.cedarHaul?.campus)Object.assign(e.scanReport,{ship:e.vesselClass,role:'Clinic shuttle',destination:e.cedarHaul.to,
   activity:e.npcPort?'Berth · '+e.npcPort.phase:e.patrolReverse?'Optics delivery':'Dispensary delivery'});
  else if(route.freightKind&&e.cedarHaul)describeIronmereConvoy(e,route);
  else if(e.cedarHaul){e.scanReport.ship=e.vesselClass;e.scanReport.role=e.cedarHaul.job==='transport'?'Mining freight transport':'Mining convoy escort';e.scanReport.destination=e.cedarHaul.to;e.scanReport.activity=e.npcPort?'Berth · '+e.npcPort.phase:'Mining freight path'}
  else if(route.aldrinDuty)describeAldrinPilot(e,route);
  else if(e.hudsonOrder){
   e.scanReport.ship=e.vesselClass;
   const roles={custody:'Armored prisoner transfer',armored:'Armored freight pilot',freighter:'Freighter pilot',transport:'Transport pilot',escort_leader:'Escort leader',
    escort:route.freightKind==='custody'?'Custody escort':'Trade escort'};
   e.scanReport.role=roles[e.hudsonOrder.job];
   e.scanReport.destination=hudsonGateActor(e)?.name;e.scanReport.activity=e.npcLane?'Trade lane':e.npcPort?'Berth · '+e.npcPort.phase:'Trading';
  }else if(route.hole&&e.thetaJob){
   e.scanReport.role=({trader_job:'Independent trader',freighter_job:'Freight pilot',escort_leader_job:'Escort leader',escort_job:'Trade escort'})[e.thetaJob];
   e.scanReport.destination=thetaPatrolDestination(e,route)?.name;
   e.scanReport.activity=e.npcPort?'Berth · '+e.npcPort.phase:'Trade path';
  }else if(route.patrolHole){
   e.scanReport.role=(route.patrolDuty==='patrol'?'Field patrol':'Assault')+(e.patrolPlace?' wing':' leader');
   if(e.thetaTerminal)e.scanReport.destination=thetaPatrolDestination(e,route)?.name;
  }else if(e.gikkaTrade){
   e.scanReport.role='Independent trader';e.scanReport.destination=gikkaTradeEndpoint(e.gikkaTrade.portward).name;
   e.scanReport.activity=e.npcPort?'Berth · '+e.npcPort.phase:route===gikkaTradePath?'Trade path':'Trading';
  }else if(route===gikkaWatch){e.scanReport.role='Hole defense';e.scanReport.activity='Wandering patrol'}
  e.scanReport.activity+=' · D'+e.pilotLevel;
 }
 if(e.asterTrade&&e.asterTrade!=='transport')inspectPatrolStores(e,'mooring');
 if(e.asterCobalt){
  const trader=e.asterTrade==='cobalt-trader',scout=e.asterTrade==='cobalt-scout',place=e.asterDestination==='Nome Base'||!trader?'Nome Base':'hole:Colorado';
  Object.assign(e.scanReport,{ship:e.vesselClass||e.name,role:trader?'Independent trader':scout?'Area scout':'Base defense',destination:laneRoutePort(place).name,
   activity:(e.npcPort?'Port clearance · '+e.npcPort.phase:trader?'Trading':scout?'Scouting':'Wandering patrol')+' · D'+e.pilotLevel});
 }else if(e.asterHacker)Object.assign(e.scanReport,{ship:e.vesselClass,role:e.asterTrade==='hole-trader'?'Independent trader':'Hole defense',
  destination:laneRoutePort(e.asterDestination==='freeport'?'Ames Research Station':'hole:Galileo').name,activity:(e.asterTrade==='hole-trader'?'Trading':'Wandering patrol')+' · D'+e.pilotLevel});
 else if(e.asterTrade)Object.assign(e.scanReport,{ship:e.vesselClass,role:e.asterTrade==='transport'?'Freight transport':e.asterTrade==='freighter'?'Freeport trader':'Trade escort',destination:asterTradeGate(e).name,activity:'Shipping lane · D'+e.pilotLevel});
 if(e.asterLeg==='port-inbound'||!e.asterHacker&&e.asterDestination==='freeport'){
  const v=e.asterVisit,phase=v?.phase,at=laneRoutePort('Ames Research Station');
  Object.assign(e.scanReport,{destination:at.name,activity:phase==='service'?'Cargo transfer · '+v.slot:phase==='queue'?'Waiting for docking clearance':phase==='outer'||phase==='approach'?'Docking approach · '+v.slot:phase==='release'||phase==='rally'||phase==='ready'?'Clearing the freeport':'Inbound freight formation'});
 }
 if(e.asterTrade==='naval')Object.assign(e.scanReport,{role:'Naval patrol',destination:laneRoutePort('gate:'+e.asterGate).name,activity:'Gate defense · D'+e.pilotLevel});
 if(e.claimTrain){
  e.scanReport.ship=e.claimArmored?'Armored transport':e.largeTrain?'Long freight train':'Freight train';e.scanReport.role=e.claimArmored?'Bonded cargo carrier':'Ore carrier';e.scanReport.destination=claimFreightPort(e)?.name;
  const phase=e.claimVisit?.phase;e.scanReport.activity=phase?({dock:e.claimArmored?'Entering receiving bay':'Coupling',unload:'Discharging cargo',load:'Taking on cargo',release:e.claimArmored?'Backing out of receiving bay':'Clearing the moor'})[phase]:e.claimPassage?'Crossing the jump gate':'Hauling on the claim route';
 }
 if(e.tidalGuns||e.tidalPursuit||e.recoveryCapital&&cedarGunLayout(e))Object.assign(e.scanReport,{ship:e.vesselClass,role:'Capital ship',shieldType:e.shield>0?e.scanReport.shieldType:'No shield fitted',capacitor:null});
 if(e.prisonBatteries)Object.assign(e.scanReport,{ship:e.vesselClass,role:'Prison transport',shieldType:'No shield fitted'});
 if(e.freightPods)Object.assign(e.scanReport,{ship:e.vesselClass,role:e.convoy||e.freightSlot!==undefined?'Convoy transport':'Freight transport',destination:DisplayNames.text(getE(e.routeDestination)?.name||'Pittsburgh')});
 if(e.riftLine){
  const line=riftRoute(e);
  e.scanReport.role=line.loads?'Freight pilot':'Route patrol';
  e.scanReport.pilot=line.speaker||e.name;
  e.scanReport.destination=riftDestination(e)?.name;
 }
 if(e.freightCrew)e.scanReport.pilot=freightCrews[e.freightCrew].speaker;
 if(e.walkerPacket)e.scanReport.destination=e.packetOutbound||e.npcPort?.phase==='launch'?laneRoutePort(packetRoute(e).fold)?.name:packetRoute(e).hub;
 if(e.plasmaFeed)describePlasmaFeed(e);
 if(e.cityGun!=null)Object.assign(e.scanReport,{ship:e.name,shieldType:'No shield fitted',capacitor:null});
 if(e.cityPatrol)Object.assign(e.scanReport,{role:e.passSlot?'Assault wing':'Assault leader',activity:(e.cruise?'Cruise approach':e.outerRaid!=null?'Outer sphere patrol':'City defense')+' · D10',magazines:sphereInterceptorStores(e)});
 if(e.escortFit)updateSphereEscortReport(e);
 if(e.outerGuard!=null)Object.assign(e.scanReport,outerGuardReport(e));
 if(e.gatePatrol)Object.assign(e.scanReport,outerGuardReport(e),{activity:'Home gate patrol · D13'});
 if(e.frontierSlot!=null){
  Object.assign(e.scanReport,{ship:'Choir interceptor',role:'Assault fighter',activity:'Frontier patrol · D19',magazines:'No shield batteries or repair nanobots',shieldType:'No shield fitted'});
  for(const registry of ['Nomad Energy Blaster','Nomad Energy Cannon']){
   const index=U.guns.findIndex(g=>g.registry===registry);
   e.scanReport.cargo[U.guns[index].name]=1;observeWare('gun',index,'Scanned interceptor hold');
  }
 }
 if(inInspectionRange(e)&&e.arrestRole==='subject'&&p.mission?.arrest?.phase==='contact'&&arrestJob().variant===1)e.scanReport.cargo['Occupied custody capsule']=1;
 if(inInspectionRange(e)&&e.disposalRole&&p.mission?.disposal?.phase==='carrier'&&e.disposalRole===p.mission.disposal.owner){
  e.scanReport.cargo[disposalItem(step())]=1;
  if(step().variant===1)e.scanReport.cargo.Pharmaceuticals=(e.scanReport.cargo.Pharmaceuticals||0)+1;
 }
 if(e.evacTransport&&Models.names[e.model]==='Armored Transport')Object.assign(e.scanReport,{ship:'Armored survey lighter',role:'Evacuation transport'});
 observeContact(e,'Ship scan');
 if((e.claimArmored||e.evacTransport||e.custodyCarrier)&&Models.names[e.model]==='Armored Transport')recordScannedVessel(e,e.hullIndex,p.system);
 if(e.huntRole==='freight0'&&reachPatrol())e.scanReport.locator='Verdant Reach tug · one short pulse, two long';
 for(const m of weapons)observeWare('gun',m.index,'Ship scan');
 for(const name of Object.keys(e.scanReport.cargo))observeCargo(name,'Cargo scan');
 if(interceptPatrolCall(e))return true;
 if(inInspectionRange(e)){
  if(scanBorderShip(e))return true;
  if(scanWarrantShip(e))return true;
  if(e.recoveryRole==='carrier'){
   const st=step();
   p.mission.recovery.identified=true;recoveryCall('challenge');notify('Matched '+st.units+' contract seals · '+e.name);save();return true;
  }
  if(step()?.barrera&&e.passageRole==='wing'){p.passageScanned=true;save()}
  if(scanWatchShip(e))return true;
 }
 say('Cargo: '+scanCargoText(e.scanReport)+'. Weapon: '+e.scanReport.weapon+'. Shield strength '+Math.ceil(e.scanReport.shield)+'.','Scanner');notify('Scan complete · '+scanCargoText(e.scanReport),5000);if(inInspectionRange(e))clearEscortInspection(e);return true;
}
function scanReportBody(e){
 if(!hasShipManifest(e))return '';
 const report=e.scanReport,control=button(report?'Refresh scan':'Scan cargo / equipment','contactscan:'+e.id,'smallBtn',pilotKey('KeyO')+' · Scan selected ship',!canScanShip(e));
 if(!report)return '<div class="section"><h3>Cargo scanner</h3><p>Scan within '+displayDistance(cargoScannerRange)+' to identify cargo and combat equipment.</p>'+control+'</div>';
 const rows=[['Hull',report.ship+' · '+report.role],['Faction',report.faction]];
 if(report.pilot)rows.push(['Pilot',report.pilot]);
 if(report.destination)rows.push(['Declared destination',report.destination]);
 if(report.magazines)rows.push(['Ammunition aboard',report.magazines]);
 if(report.borderPermit)rows.push(['Border permit',report.borderPermit]);
 for(const m of [...(report.weapons||[{label:'Weapon',name:report.weapon,tier:report.weaponClass}]),...(report.launchers||[]),...(report.dispensers||[]),...(report.generator?[report.generator]:[])]){
  const details=[m.name];
  if(m.tier)details.push('class '+m.tier);
  if(m.rate)details.push(Number(m.rate.toFixed(2))+'/s',Math.round(m.range)+' m');
  if(m.condition!=null)details.push(m.condition===0?'DESTROYED':m.condition+'% integrity');
  const track=m.key!=null&&m.condition!==0&&(hasTargetableFittings(e)||cedarGunLayout(e));
  rows.push([m.label,details.join(' · '),track?m.key:null]);
 }
 if(report.capacitor!=null)rows.push(['Weapon charge',report.capacitor+'%']);
 rows.push(['Shield',Math.ceil(report.shield)+' · '+report.shieldType]);
 if(report.maxHull!=null)rows.push(['Hull condition',Math.ceil(report.hull)+' / '+Math.ceil(report.maxHull)]);
 if(report.activity)rows.push(['Work order',report.activity]);
 if(!isWalkerRig(e)&&!e.shelfBattery&&!e.shelfBerth)rows.push(['Cargo',cargoReading(e)]);
 if(report.hold)rows.push([report.beforeTransfer?'Previous hold':'Trade hold',holdReading(report)]);
 if(report.locator)rows.push(['Hull transmitter',report.locator]);
 if(report.driveSerial)rows.push(['Drive registration',report.driveSerial]);
 if(report.bond)rows.push(['Customs seal',report.bond]);
 const contents=rows.map(([name,value,key])=>{
  const label=key==null?'<b>'+esc(name)+'</b>':button(name,'trackgun:'+e.id+':'+key,'smallBtn','Track '+name+' in the flight HUD');
  return '<div class="equiprow">'+label+'<span>'+esc(value)+'</span></div>';
 }).join('');
 return '<div class="section"><h3>Scan report</h3><p>Recorded '+Math.max(0,Math.floor(simTime-report.time))+' flight seconds ago. Refresh within range for current readings.</p>'+contents+control+'</div>';
}

// mLootProps gives all 38 trade goods one initial unit and one more per
// interval of nearby pilot worth, up to 150 units or the actual manifest.
const freightDropWorth={
 'Food Rations':2963,Water:1852,Oxygen:741,'H-Fuel':8424,Pharmaceuticals:5260,'Consumer Goods':3432,
 'Scrap Metal':185,'Hull Panels':2222,'Engine Components':6250,Optronics:4667,'Mining Machinery':4167,
 'Construction Machinery':2778,Diamonds:10476,Niobium:5926,Gold:7870,Silver:5185,Copper:741,
 Cobalt:3333,Beryllium:3333,Boron:3333,'Basic Alloy':1111,'Super Alloy':2222,'High-Temperature Alloy':1778,
 Hydrocarbons:1111,Superconductors:2222,Polymers:1667,'Optical Chips':2222,'Gate/Lane Parts':3889,
 'Light Arms':7671,'Luxury Consumer Goods':4000,'Luxury Food':4444,Fertilizer:1111,'Terraforming Gases':139,
 MOX:5333,'Toxic Waste':56,'Alien Organisms':1587,Artifacts:8571,Cardamine:11905
};
function survivingFreight(good,carried,worth){
 const interval=freightDropWorth[good];
 return interval&&worth>=0?Math.min(carried,150,1+Math.floor(worth/interval)):0;
}
function dropNpcCargo(e,eligible=playerEarnedPhantomLoot(e)){
 if(e.cargoReleased)return;
 e.cargoReleased=true;
 const contents=npcCargo(e);e.cargo={};
 if(!eligible)return;
 const worth=e.salvageWorth??nearbyPilotWorth(e);
 let offset=0;
 for(const [good,carried] of Object.entries(contents)){
  const amount=survivingFreight(good,carried,worth);
  if(amount<=0)continue;
  add('salvage',good+' canister',V.add(e.pos,[offset*8,0,0]),{good,amount,r:3,scale:2,cargoAge:e.cargoAge?.[good]||0});
  offset++;
 }
}
function recoverCommodity(e,instant=true){if(e.dead||!U.goods.some(g=>g.name===e.good))return false;const available=e.amount??1,count=Math.min(available,Math.max(0,holdSize()-load()));if(!count){notify('Cargo hold full');return false}
 if(PERISHABLE_SECONDS[e.good]){p.cargoAge=p.cargoAge||{};p.cargoAge[e.good]=Math.max(p.cargo[e.good]>0?p.cargoAge[e.good]||0:0,e.cargoAge||0)}
 if(instant)tractorEffect(e);
 // Salvage costs nothing to acquire. Our own jettisoned lots keep their
 // original cost, even when the hold has room for only part of a canister.
 receiveCommodity(e.good,count,e.unitPaid===undefined?0:e.unitPaid);
 e.amount=available-count;e.dead=e.amount===0;
 if(e.furnaceVein&&e.dead){delete p.furnaceDiamonds[e.furnaceVein];observeCargo(e.good,'Cinder Assay prospecting')}
 sound('tractor');notify('Tractored · '+count+' × '+e.good);save();return true;
}

// The scanner illuminates the slice of the hull facing the observer. Clipping
// each intersecting triangle preserves gaps between wings, engines and booms.
function drawHullScan(e,r,basis,now){
 const age=now-e.scanStarted;
 if(!(age>=0&&age<1.45)||!isFlightVessel(e))return;
 const tree=contactTree(vesselHullMesh(e)),z=tree.hi[2]+(tree.lo[2]-tree.hi[2])*age/1.45;
 const offset=V.sub(r.cam.eye,e.pos),eye=basis.map(axis=>V.dot(offset,axis)/e.scale),color=e.scanReport?.driveSerial?'#ffd088':'#8ee9ef';
 function visit(node){
  if(z<node.lo[2]||z>=node.hi[2])return;
  if(node.children){for(const child of node.children)visit(child);return}
  for(const tri of node.faces){
   if(z<tri.lo[2]||z>=tri.hi[2])continue;
   const normal=V.unit(V.cross(V.sub(tri[1],tri[0]),V.sub(tri[2],tri[0])));
   if(V.dot(normal,V.sub(eye,tri[0]))<=0)continue;
   let first;
   for(let i=0;i<3;i++){
    const a=tri[i],b=tri[(i+1)%3];if((a[2]<=z)===(b[2]<=z))continue;
    const local=V.add(V.mix(a,b,(z-a[2])/(b[2]-a[2])),V.mul(normal,.018));
    const pt=mountToWorld(local,e.pos,basis,e.scale);
    if(first){r.beam(first,pt,color,e.scale*.028);break}first=pt;
   }
  }
 }
 visit(tree);
}
