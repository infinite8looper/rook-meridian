'use strict';

const notebookGroups={ship:'Ships',vessel:'Scanned ships',encounterHull:'Encountered hulls',capital:'Capital ships',installation:'Installations',consignment:'Mission cargo',gun:'Guns',launcher:'Launchers',hardware:'Hardware',cartridge:'Ammunition',goods:'Cargo',artifact:'Artifacts',planet:'Planets',station:'Stations',wreck:'Wrecks',gate:'Passages',hole:'Jump holes',lane:'Trade lanes'};
let notebookGroup='all',notebookChoice='',notebookRows=[];

function recordObservation(type,id,name,source,details={},system=p.system){
 const book=p.notebook??={},key=JSON.stringify([type,id]);
 if(Object.hasOwn(book,key)){
  const entry=book[key];if(source==='Landing clearance')entry.landed=true;
  if(type==='station'&&system==='Tau-29'&&name==='Nago Station'&&details.model===6)entry.model=6;
  if((type==='station'||type==='planet')&&(entry.marketReport||entry.model===undefined)&&details.model!==undefined)Object.assign(entry,details);
  if(type==='station'&&details.carrier){entry.carrier=true;entry.model=details.model}
  if(details.recoveryFerry)entry.recoveryFerry=true;
  if(details.ferryCases)entry.ferryCases=details.ferryCases;
  if(details.sternReckoning||details.sableWatch)Object.assign(entry,details);
  if(details.hullFinish)entry.hullFinish=details.hullFinish;
  if(details.emitterScan)entry.emitterScan=details.emitterScan;
  if(details.builtGateId)entry.builtGateId=details.builtGateId;
  if(details.saffronStacked)entry.saffronStacked=true;
  if(details.gateGunScan)entry.gateGunScan=details.gateGunScan;
  if(details.ringGunScan)entry.ringGunScan=details.ringGunScan;
  if(type==='hole'&&details.destination)entry.destination=details.destination;
  if(details.choirGate)entry.choirGate=true;
  if(details.texasWorld)entry.texasWorld=true;
  if(details.veil19Star!=null)entry.veil19Star=details.veil19Star;
  if(details.texasDepot)entry.texasDepot=true;
  if(details.naritaMask!==undefined){entry.naritaMask=details.naritaMask;entry.depotKey=details.depotKey}
  if(details.cedarRetreat)entry.cedarRetreat=true;
  if(details.shelfBerth)entry.shelfBerth=true;
  if(details.lensDocks)entry.lensDocks=details.lensDocks;
 if(details.winterRig){entry.winterRig=details.winterRig;if(details.fittingHealth)entry.fittingHealth=details.fittingHealth}
 if(details.veil13Rig){entry.veil13Rig=true;delete entry.veilPart}
 if(details.yardCradle)entry.yardCradle=details.yardCradle;
 if(details.veil19Miner!=null)entry.veil19Miner=details.veil19Miner;
 if(details.rift5Docks)entry.rift5Docks=details.rift5Docks;
  if(details.rockPlatform)Object.assign(entry,{shelfBattery:true,rockPlatform:details.rockPlatform,rockSerial:details.rockSerial});
  if(details.fixedTurrets)entry.fixedTurrets=details.fixedTurrets;
  if(details.rackOpen!==undefined)entry.rackOpen=details.rackOpen;
  if(details.detachedPods!==undefined)entry.detachedPods=details.detachedPods;
  if(details.podPaint)entry.podPaint=details.podPaint;
  if(details.walkerWreck){entry.walkerWreck=true;entry.rackOpen=details.rackOpen}
  if(details.havenSection)entry.havenSection=details.havenSection;
  if(details.silverSpire)entry.silverSpire=true;
  if(details.badlandsQuay)entry.badlandsQuay=true;
  if(details.amberRest)entry.amberRest=true;
  if(details.brassSpire)entry.brassSpire=true;
  return false;
 }
 book[key]={type,id,name,system,source,...(source==='Landing clearance'?{landed:true}:{}),...details};return true;
}
function observeWare(type,index,source,system=p.system){
 const item=wares(type)?.[index];if(!item)return false;
 if(type==='goods'&&item.artifact){
  const relic=U.artifacts.find(a=>a.name===item.name);if(!relic||!p.artifacts?.[relic.id])return false;
  return recordObservation('artifact',relic.id,item.name,source,{},system);
 }
 const details=type==='ship'&&index===p.ship&&source==='Pilot registry'?{hullFinish:pilotHullFinish()}:{};
 return recordObservation(type,index,item.name,source,details,system);
}
function observeCargo(name,source){
 const index=U.goods.findIndex(g=>g.name===name);if(index>=0)return observeWare('goods',index,source);
 return false;
}
function observeHardware(type,spec,source='Equipment locker'){
 if(spec&&spec!==emptyShield)recordObservation('hardware',type+'/'+spec.id,spec.name,source,{hardwareType:type});
}
function recordSortingOffice(source,system){
 return recordObservation('installation','greyhaven-post','Greyhaven orbital sorting office',source,{sortingOffice:true},system);
}
function recordPilotInventory(){
 // Earlier pilots can have the receipt without a model in the notebook.
 fileCouplingCard();recordKezTicket();recordLastCar();fileWatchCard();fileLampProof();
 if(p.noonCopy?.mail)recordSortingOffice('Dead letters',p.noonCopy.mail.system);
 observeWare('ship',p.ship,'Pilot registry');
 for(const i of new Set([p.gun,...(p.gunOwned||[]),...mountedGuns()]))if(Number.isInteger(i))observeWare('gun',i,'Equipment locker');
 for(const i of new Set([p.secondary,...(p.launcherOwned||[])]))observeWare('launcher',i,'Equipment locker');
 for(const [name,n] of Object.entries(p.cargo||{}))if(n>0)observeCargo(name,'Cargo hold');
 for(const [kind,items] of Object.entries(Hardware)){
  observeHardware(kind,hardwareSpec(kind));
  for(const spec of items)if(p.hardwareOwned?.[kind]?.includes(spec.id))observeHardware(kind,spec);
 }
 for(const item of cartridges.values())if(roundsAboard(item)>0)observeCartridge(item,'Magazine inventory');
 for(const a of U.artifacts)if(p.artifacts?.[a.id])recordObservation('artifact',a.id,a.name,'Recovered artifact',{},p.artifacts[a.id].system||a.system);
}
// A class sketch survives every sighting. A deliberate scan also keeps the
// individual hull, its paint, the fittings still attached, and their local aim.
// A through ship carries one registration across the gate. The last
// observation still records the actual system, fit and loaded cargo.
function scannedVesselId(e,system=p.system){
 return [e.tern||e.longhand||e.asterSerial!=null||e.packetHome||isTinKettle(e)?hullRegistrySystem(e,system):system,e.model,npcHullIdentity(e)];
}
// Keep the last two legs of this specific hull. A scan is evidence of
// cargo. Seeing it take a berth only confirms the arrival.
function courierScan(e,prior){
 if(!e.walkerPacket)return null;
 const route=packetRoute(e);
 if(!route||!riftPacketLink(e,laneRoutePort(route.fold)))return null;
 const leaving=e.packetOutbound||e.npcPort?.phase==='launch'||e.routePrevious===laneRoutePort(route.hub)?.id;
 const peer=route.id==='east'?furnacePackets[2]:walkerPacketRoutes[1];
 const from=leaving?route.hub:peer.hub,to=leaving?peer.hub:route.hub;
 const logs=Array.isArray(prior)?prior.slice(0,2):[];
 // A roster slot can be reused in another visit. Never pair a stale
 // departure with an unrelated arrival just because the hull looks alike.
 const old=logs[0];
 if(e.packetSeal==null){
  const legacy=e.packetHome&&!leaving&&old?.to===to&&!old.berthed&&old.seal==null;
  e.packetSeal=p.nextPacketSeal=(p.nextPacketSeal||0)+1;
  if(legacy)logs[0]={...old,seal:e.packetSeal};
 }
 if(logs[0]?.to!==to||logs[0].berthed||logs[0].seal!==e.packetSeal)logs.unshift({from,to,seal:e.packetSeal});
 const leg=logs[0],load=scanCargoText(e.scanReport);
 if(leaving)leg.departure=load;
 else leg.arrival=load;
 e.scanReport.destination=DisplayNames.text(to)+(leaving?' via '+DisplayNames.text(laneRoutePort(route.fold).name):'');
 return logs.slice(0,2);
}
function confirmCourierBerth(e,port){
 if(!e.walkerPacket||!e.packetHome||!sensorVisible(e))return;
 const entry=p.notebook?.[JSON.stringify(['vessel',scannedVesselId(e)])],leg=entry?.courier?.[0];
 if(!leg||leg.berthed||leg.to!==port.name||leg.seal!==e.packetSeal)return;
 leg.berthed=true;
 const notice=witnessLetterBag(entry,leg,e);
 if(notice){log(notice);notify(notice,7500);return}
 notify(e.name+' · Berth confirmed at '+DisplayNames.text(port.name)+' · Notebook updated');
}
function courierHistory(entry){
 if(!Array.isArray(entry.courier))return '';
 const rows=entry.courier.map(leg=>'<h4>'+esc(DisplayNames.text(leg.from))+' → '+esc(DisplayNames.text(leg.to))+'</h4>'+
  (leg.departure?'<p>Outbound scan · '+esc(leg.departure)+'</p>':'')+
  (leg.arrival?'<p>Inbound scan · '+esc(leg.arrival)+'</p>':'')+
  (leg.berthed?'<p>Berth confirmed</p>':'')).join('');
 return '<section class="notebook-scan"><h3>Rift courier</h3>'+rows+
  '<p>Select a friendly outbound courier and join Formation ('+esc(pilotKey('F4'))+') to follow through the fold. Scan again on the far side to compare the load. Stay within sensor range to see it berth.</p></section>';
}
function recordScannedVessel(e,hullIndex,system){
 const id=scannedVesselId(e,system),report=e.scanReport;
 p.notebook??={};
 const key=JSON.stringify(['vessel',id]),fresh=!Object.hasOwn(p.notebook,key);
 const guns=npcWeaponMounts(e).map(({index,slot,key,turret})=>({index,slot,key,turret}));
 const launchers=npcLauncherMounts(e).map(({index,key})=>({index,key}));
 const mountAim={};
 for(const mount of guns){
  const pose=npcMountPose(e,mount,guns);
  mountAim[mount.key]={axis:localWeaponAxis(pose.axis,pose.socketBasis),...(pose.fixture?{armoredSeat:true}:{})};
 }
 const fit={scale:e.scale||pilotHullScale,mountAim,guns,launchers};
 for(const flag of ['commandFit','lanternHeavy','writFit','cutterFit','larchFit','cordonFit'])if(e[flag]){
  Object.assign(fit,{[flag]:flag==='larchFit'?{ward:!!e.larchFit.ward}:flag==='cordonFit'?{grade:e.cordonFit.grade}:true,shieldType:e.shieldType,mineStock:e.mineStock,cmStock:e.cmStock});break;
 }
 for(const key of ['shield','mine','countermeasure'])if(e.fittingHealth?.[key]!=null)(fit.fittingHealth??={})[key]=e.fittingHealth[key];
 for(const field of ['launcherIndex','disruptorIndex','missileStock','disruptorStock','torpedoStock','rackFeed','depotTube','selvedgeTube','escortFit']){
  if(e[field]!=null)fit[field]=field==='escortFit'?JSON.parse(JSON.stringify(e[field])):e[field];
 }
 const freight=!!e.driftRun||!!worksCarrier(e)||['transport','freighter'].includes(e.asterTrade);
 const courier=courierScan(e,p.notebook[key]?.courier);
 const waybills=freight?p.notebook[key]?.waybills||[]:null;
 p.notebook[key]={type:'vessel',id,name:e.name,system,source:'Ship scan',hullIndex,model:e.model,
  ...(courier?{courier}:{}),...(freight?{waybills}:{}),...(e.cedarHaul?.shift?{greyLine:e.cedarHaul.shift}:{}),...(e.cedarHaul?.campus?{campusShift:true}:{}),...(e.cedarHaul?.hollow?{hollowShift:e.cedarHaul.hollow}:{}),...(e.driftRun?{driftService:e.saffronPatrol,returning:e.driftRun.returning}:{}),
  hullFinish:npcHullFinish(e).slice(),paint:skinFor(e),fit,faction:report.faction,cargo:scanCargoText(report),
  ...(report.hold?{hold:{...report.hold}}:{}),
  ...(e.demandReceipt?{demandReceipt:{...e.demandReceipt}}:{}),
  ...(hullIndex==null||Models.names[e.model]==='Armored Transport'||e.freightPods||e.driftRun||e.asterTrade==='transport'||e.commandFit||patrolDefenderFit(e)?{shipName:report.ship}:{}),
  fittings:[...report.weapons,...(report.launchers||[]),...(report.dispensers||[]),...(report.generator?[report.generator]:[])].map(m=>({label:m.label,name:m.name,condition:m.condition??100}))};
 return fresh;
}
function observeContact(e,source,system=p.system){
 if(!e||e.dead||e.docked)return false;
 if(e.sortingOffice)return recordSortingOffice(source,system);
 if(e.plasmaFeed)return recordObservation('installation',[system,e.name],e.name,source,{plasmaFeed:true},system);
 if(e.cityGun!=null){
  const report=e.scanReport?.weapons,details={cityGun:e.cityGun};
  if(report?.length===8)details.emitterScan=report.map(gun=>gun.condition??100);
  return recordObservation('installation',[system,e.name],e.name,source,details,system);
 }
 if(e.walkerWreck&&e.burialSerial===1&&p.claimStory?.fix&&system==='Omega-7')confirmFreightWreck(e);
 if(e.foundryBattery)return recordObservation('installation',[system,e.name],e.name,source,{foundryBattery:true,gunIndex:e.gunIndex},system);
 if(e.prisonBatteries){
  return recordObservation('encounterHull','Cinder 19',e.name,source,{model:e.model,prisonBatteries:true,scale:e.scale,turretLoadout:e.turretLoadout},system);
 }
 if(e.driftRun&&(e.ironmereOrbital||Models.names[e.model]==='Four-pod Transport')){
  const added=recordObservation('encounterHull',e.ironmereOrbital?'indigo-bonded-hull':'drift-supply-hull',e.vesselClass,source,
   {driftWorker:true,ironmereOrbital:e.ironmereOrbital,asterTrade:e.ironmereOrbital?undefined:'transport',model:e.model,scale:e.scale,turretLoadout:e.turretLoadout},system);
  return source==='Ship scan'&&e.scanReport?recordScannedVessel(e,e.hullIndex,system)||added:added;
 }
 if(e.evacTransport&&Models.names[e.model]==='Armored Transport')return recordObservation('encounterHull','juniper-survey-lighter',e.name,source,
  {evacTransport:true,model:e.model,scale:e.scale,turretLoadout:e.turretLoadout.slice()},system);
 if(e.ironmereOrbital&&!e.driftWorker){
  const added=recordObservation('encounterHull','ironmere-orbital-carrier',e.vesselClass,source,
   {ironmereOrbital:true,model:e.model,scale:e.scale,turretLoadout:e.turretLoadout},system);
  return source==='Ship scan'&&e.scanReport?recordScannedVessel(e,e.hullIndex,system)||added:added;
 }
 if(e.custodyCarrier)return recordObservation('encounterHull','ironmere-custody-carrier',e.vesselClass,source,
  {custodyCarrier:true,model:e.model,scale:e.scale,turretLoadout:e.turretLoadout},system);
 if(e.asterTrade==='transport'||e.freightPods){
  const details={model:e.model,hullIndex:e.hullIndex,scale:e.scale,turretLoadout:e.turretLoadout};
  if(e.freightPods)details.freightPods=e.freightPods;
  else details.asterTrade=e.asterTrade;
  const added=recordObservation('encounterHull',e.freightPods?e.vesselClass:'aster-corporate-transport',e.vesselClass,source,details,system);
  return source==='Ship scan'&&e.scanReport?recordScannedVessel(e,e.hullIndex,system)||added:added;
 }
 if(e.claimTrain){
  if(e.claimArmored)return recordObservation('encounterHull','bonded-armored-transport','Armored bond carrier',source,{model:e.model,claimTrain:true,claimArmored:true,claimRoute:e.claimRoute},system);
  const run=claimRuns[e.claimRoute],name=run.port?run.name+(e.largeTrain?' long freight train':' freight train'):'Guild weigh train';
  return recordObservation('encounterHull',run.port?run.port+(e.largeTrain?' long train':' train'):'guild-weigh-train',name,source,{model:e.model,claimTrain:true,largeTrain:!!e.largeTrain,claimRoute:e.claimRoute},system);
 }
 if(e.frontierSlot!=null)return recordObservation('encounterHull','choir-interceptor','Choir interceptor',source,{model:e.model},system);
 if(e.arrayInstallation)return recordObservation('installation',[system,e.name],e.name,source,{arrayInstallation:true,yardBattery:!!e.yardBattery},system);
 if(isWalkerRig(e))return recordObservation('installation',[system,e.name],e.name,source,{walkerRig:e.walkerRig,saffronStacked:e.saffronStacked,ashenwaldRig:e.ashenwaldRig,highfellRig:e.highfellRig,berylRig:e.berylRig,cedarRig:e.cedarRig,ironRig:e.ironRig,greyRig:e.greyRig,hollowRig:e.hollowRig,furnaceMiner:e.furnaceMiner,walkerPlatform:e.walkerPlatform,walkerMineral:e.walkerMineral,cutterSeats:e.cutterSeats},system);
 if(e.walkerBuilding)return recordObservation('installation',[system,e.name],e.name,source,{veilPart:e.veilPart,walkerBuilding:true},system);
 if(e.veilPart&&e.kind!=='wreck')return recordObservation('installation',[system,e.name],e.name,source,{veilPart:e.veilPart,...(e.yardCradle?{yardCradle:e.yardCradle}:{})},system);
 if(e.shelfBattery)return recordObservation('installation',[system,e.name],e.name,source,{shelfBattery:true,furnaceWatch:e.furnaceWatch,picket:e.picket,rockPlatform:e.rockPlatform,rockSerial:e.rockSerial},system);
 if(e.spireBattery)return recordObservation('installation',[system,e.name],e.name,source,{spireBattery:true},system);
 if(e.newgatePost)return recordObservation('installation',[system,e.name],e.name,source,{newgatePost:e.newgatePost},system);
 if(e.verdantBattery)return recordObservation('installation',[system,e.name],e.name,source,{verdantBattery:true},system);
 if(e.iceBattery!==undefined)return recordObservation('installation',[system,e.name],e.name,source,{iceBattery:true},system);
 if(e.strikeCore){
  return recordObservation('installation',[system,e.name],e.name,source,{variant:e.variant,result:e.resultText},system);
 }
 if(e.disposalCase!==undefined&&p.mission?.disposal?.cases[e.disposalCase]?.medical&&!p.mission.disposal.cases[e.disposalCase].read)return false;
 if(e.borderSample||e.disposalCase!==undefined||e.warrantDrum||e.strikeEvidence||e.courierPacket||e.recoveryCase!==undefined||e.surveyRecorder||e.arrestPod||e.rescuePod||e.prisoner){
  const name=e.name.split(' · seal ')[0],shape=e.criticalId?'critical':e.borderSample?'assay':e.disposalCase!==undefined?'disposal':e.warrantDrum?'drum':e.surveyRecorder?'timing':e.arrestPod||e.rescuePod||e.prisoner?'pod':'case';
  return recordObservation('consignment',[shape,name],name,source,{shape,variant:e.variant??0,...(e.criticalId?{criticalId:e.criticalId}:{})},system);
 }
 if(e.capital||e.gunboat||e.krellFlag||e.evacHeavy||e.prisonTransport){
  if(e.helmstead){
   const id=['hull',e.model,''],name=e.name,old=p.notebook?.[JSON.stringify(['capital',id])];
   const key=old?.name===name?id:['helmstead',e.model];
   const existing=p.notebook?.[JSON.stringify(['capital',key])];
   if(existing){existing.design='helmstead';if(e.scanned)existing.fittingHealth={...e.fittingHealth};return false}
   return recordObservation('capital',key,name,source,{design:'helmstead',model:e.model,fittingHealth:{...e.fittingHealth}},system);
  }
  if(isCedarDestroyer(e)){
   const legacy=p.notebook?.[JSON.stringify(['capital',['hull',e.model,'']])];
   if(legacy?.name===e.name){legacy.design='cedarDestroyer';return false}
   return recordObservation('capital',['cedarDestroyer',e.model],e.name,source,{design:'cedarDestroyer',model:e.model},system);
  }
  const design=e.veilFlagship?'division':e.krellFlag?'sundial':e.evacHeavy?(e.gunboat?'choirGunboat':'choir'):e.prisonTransport?'prison':e.expeditionRole==='flag'?'flag':e.gunboat?'gunboat':'hull';
  return recordObservation('capital',[design,e.model??0,e.veilFlagship?e.name:e.vesselClass||''],e.veilFlagship?e.name:e.vesselClass||e.name,source,{design,model:e.model??0},system);
 }
 if(['traffic','racer','escort','enemy'].includes(e.kind)){
  if(e.structure||e.capital&&!Number.isInteger(e.hullIndex))return false;
  const index=e.hullIndex??shipyardIndex(e.model);
  if(index<0){
   // A deliberate scan can identify an individual utility hull without
   // granting a discovery for an unrelated buyable ship.
   return source==='Ship scan'&&!!e.scanReport&&!!Models.names[e.model]&&recordScannedVessel(e,undefined,system);
  }
  const added=observeWare('ship',index,source,system);
  const entry=p.notebook?.[JSON.stringify(['ship',index])];
  if(entry&&e.scanReport&&!entry.scan){
   entry.scan={name:e.name,system,registration:JSON.stringify(['vessel',scannedVesselId(e,system)]),faction:e.scanReport.faction,weapon:e.scanReport.weapon,cargo:scanCargoText(e.scanReport)};
  }
  if(entry&&source==='Ship scan'&&e.scanReport)return recordScannedVessel(e,index,system)||added;
  return added;
 }
 if(e.artifact||!['planet','station','wreck','gate','hole','lane'].includes(e.kind))return false;
 const details={model:e.model||0};if(surveyedBuiltGate(e)){
  details.builtGateId=e.builtGate.id;
  if(e.scanned)details.gateGunScan=e.scanReport.weapons.map(w=>w.condition);
 }if(twinLaneRelay(e))details.texasRing=true;if(e.choirGate)details.choirGate=true;
 if(e.recoveryFerry&&e.tidalGuns&&source==='Ship scan')details.ferryCases={...e.fittingHealth};
 if(e.neutronStar)details.neutronStar=true;
 if(e.winterRig){details.winterRig=e.winterRig;if(e.scanned)details.fittingHealth={...e.fittingHealth}}
 if(e.veil13Rig)details.veil13Rig=true;
 if(e.veil19Miner!=null)details.veil19Miner=e.veil19Miner;
 if(e.greySkyBody){details.greySkyBody=true;details.ashwick=e.ashwick}
 if(e.scholarBody){details.scholarBody=true;details.daybell=e.daybell}
 if(e.texasSun)details.texasSun=true;
 if(e.veil19Star!=null)details.veil19Star=e.veil19Star;
 if(e.gammaStar)details.gammaStar=e.gammaStar;
 if(e.texasWorld)details.texasWorld=true;
 if(e.ringBattery&&e.scanned)details.ringGunScan=e.scanReport.weapons.map(w=>w.condition);
 if(e.depotKey){details.naritaMask=depotMask(e);details.depotKey=e.depotKey}
 if(e.texasDepot){details.texasDepot=true;details.rackOpen=e.podHP===0}
 if(e.kind==='planet'){
  const known=p.notebook?.[JSON.stringify(['planet',[system,e.name]])];
  if(known&&e.texture)known.texture=e.texture;
 }
 for(const field of ['texture','uninhabited','gasGiant','carrier','recoveryFerry','wagerShip','prisonWard','yardGantry','shipyardHub','cedarRetreat','shelfBerth','lensDocks','rift5Docks','saffronTerminal','badlandsQuay','amberRest','brassSpire','silverSpire','slateLanding','verdantGate','hollowRelay','bellStation','alborada','havenSection','outerWreck','sternReckoning','sableWatch','fixedTurrets','podPaint','walkerWreck','crownGrave','hunterWreck','burialSerial','collectorFragment','supplyArm','veilPart','veilFighter','destination','laneRoute','wick','beckford'])if(e[field])details[field]=e[field];
 if(e.foundryWreck){details.foundryPart=e.foundryPart;details.paint=e.paint;details.hullFinish=e.hullFinish}
 if(e.walkerWreck||e.fixedTurrets||wreckTrainPods(e)||strippedWreck(e))details.rackOpen=!!graveState(e)?.open||!!e.salvaged;
 if(e.podPaint||wreckTrainPods(e))details.detachedPods=detachedWreckPods(e);
 return recordObservation(fieldGasRefinery(e)?'installation':e.kind,[system,e.laneRoute||e.name],e.laneRoute||e.name,source,details,system);
}
function updateNotebookSightings(){
 if(flight.notebookCheck>worldClock&&flight.notebookCheck-worldClock<2)return;
 flight.notebookCheck=worldClock+1;
 let met=false;
 for(const e of world){
  if(e.dead||e.docked||!e.veilPart&&!notebookGroups[contactKind(e)]&&e.kind!=='salvage'&&!isFlightVessel(e))continue;
  if(p.arrivalStandings&&e.faction&&isFlightVessel(e)&&!e.foundryWreck&&!(e.cloak>=1)&&
     dist(flight.pos,e.pos)<Math.min(shipContactRange,environment.sensorRange)&&sensorVisible(e)){
   met=meetFaction(e.faction)||met;
  }
  const range=e.surveyRange??(e.neutronStar?9200:e.kind==='planet'?e.r+1300:Math.max(850,(e.r||0)+400));
  // A resolved cloud deck can fill the canopy before the receiver reaches
  // the world's centre. Measure the near surface for these optical surveys.
  const ordinaryGlobe=e.kind==='planet'&&e.surveyRange==null&&!e.neutronStar;
  const sensor=environment.sensorRange+(ordinaryGlobe||e.surveySurface?e.r:0);
  const inRange=dist(flight.pos,e.pos)<=Math.min(range,sensor);
  const atRing=e.landingRing&&dist(flight.pos,e.landingRing)<=Math.min(1300,environment.sensorRange);
  if((inRange||atRing)&&sensorVisible(e))observeContact(e,'Visual identification');
 }
 return met;
}
function marketReportKnown(id){
 return !!id&&['station','planet'].some(type=>{
  const e=p.notebook?.[JSON.stringify([type,id])];
  return e?.landed||e?.marketReport;
 });
}
function recordMarketReport(id,port){
 const type=port.type==='planet'?'planet':'station';
 recordObservation(type,id,id[1],'Purchased base information',{},id[0]);
 Object.assign(p.notebook[JSON.stringify([type,id])],{marketReport:true,sector:port.sector,faction:port.owner});
}
function notebookReconcile(){
 recordPilotInventory();
 fileCoatBadge();fileHavenCup();fileReliefStub();fileShoeDrawing();fileQuayCheck();
 // Previous editions filed every purchased directory under Stations. Keep
 // the pilot's own surface survey, including its texture and landing record.
 for(const [key,e] of Object.entries(p.notebook)){
  if(e?.type!=='station'||!e.marketReport)continue;
  const port=systemByName(e.system)?.ports?.find(site=>site.name===e.name);
  if(port?.type!=='planet')continue;
  const target=JSON.stringify(['planet',[e.system,e.name]]);
  const globe=p.notebook[target];
  p.notebook[target]={...e,...globe,type:'planet',marketReport:true};
  if(e.landed)p.notebook[target].landed=true;
  delete p.notebook[key];
  if(notebookChoice===key)notebookChoice=target;
 }
 if(p.port)observeContact(world.find(e=>e.name===p.port),'Landing clearance');
 for(const e of Object.values(p.localDiscoveries||{}))if(!e.bearingOnly&&(e.kind==='hole'||e.kind==='wreck')){
  const live=e.system===p.system&&world.find(q=>q.kind===e.kind&&q.name===e.name);
  if(!live?.artifact&&!e.name.startsWith('Uncharted signal'))observeContact(live||{...e,model:27},'Survey log',e.system);
 }
}
function notebookHoleDestination(e){
 // The earliest notebooks stored the system and contact name in the observation key.
 return e.destination||e.name?.match(/^(.+) jump hole(?: [AB])?$/)?.[1];
}
function notebookNote(e){
 return observationNote(e)+(e.pumpNote?' '+e.pumpNote:'')+(e.payrollNote?' '+e.payrollNote:'');
}
function hasCedarPrint(e){
 return e.cedarRetreat&&p.cedarTagChoice==='photograph'&&p.cedarTagPhoto===true;
}
function cedarNotebookPrint(e){
 if(e.type!=='station'||!hasCedarPrint(e))return '';
 const frame=cedarGalleryFrame('cedarMark');
 return '<figure style="margin:12px 0"><img src="'+esc(Art.url('art/'+frame.art+'.webp'))+'" alt="'+esc(frame.alt)+'" '+
  'width="1672" height="941" style="display:block;width:100%;height:auto;object-fit:contain">'+
  '<figcaption><p>Cedar Spire · Return valve by the steward’s desk. Look just below 08·14. The middle punch sits a little higher than the other two.</p></figcaption></figure>';
}
// A sighting can come before the story introduces the person who explains
// it. Free flight and early visits keep to what Rook can see.
function metInStory(chapter){return p.slot==='classic'&&p.chapter>=chapter}
function observationNote(e){
 if(e.id===quayCheckId)return quayCheckNote(e);
 const beam=yardBellRecord(e);
 if(beam)return 'I took the '+['low','middle','high'][beam.slot]+' note off the test wire. The clock on the beam said '+beam.time+'. You can hear the lift settling before the sound dies away.';
 if(e.id==='night-plates'&&nightClassState())return nightPlateNote();
 if(e.id===cycleStudy&&p.bicycle?.ending)return bicycleNote()+' I drew the bars from Ruth’s description. Left hand for hello, both hands to clear the way.';
 if(e.id==='night-cylinder'&&cylinderState())return cylinderNotes(cylinderState());
 if(e.id==='winter-ring'&&winterOrder()?.use)return winterNotes(winterOrder());
 if(e.id===glassDeckId&&p.lastOrders?.ending)return 'Oren gave me the spare player from the bar. The two brass rings are exactly the size of his parents’ glasses. '+orderNotes();
 if(e.id===lampProofId&&p.thirdLamp?.ending)return lampNotes()+' '+lampReply(p.thirdLamp.ending);
 if(e.id===salChart.id&&salDrawing())return salChartNote();
 if(e.id===watchCard.id&&hasWatchCard())return watchCardNote();
 if(e.id===greyfinProofId)return greyfinBookNote();
 if(e.id===lastCarLog.id)return 'I watched Kez hold his bad hand against his coat. Now I know how he burned it.';
 if(e.id===kezTicket.id)return kezTicketNote();
 if(e.id===schoolModelId&&schoolBench())return schoolBenchNote();
 if(e.id==='bunk-hook')return bunkHookNote();
 if(e.id==='haven-cup')return havenCupNote();
 if(e.id===shoeDrawingId&&shoeEdition())return shoeDrawingNote();
 if(e.id===couplingCardId)return couplingCardNote();
 if(e.id===reliefStubId)return reliefStubNote();
 if(e.id===willowScaleId)return willowChangeNote(p.weighHouse);
 if(e.id==='veil-badge'&&coatState())return coatNotes(coatState());
 if(e.id==='heron-slip'){
  const signer=!p.heronSignerKnown?'Sumi saw a triangle under the lid. I’d have missed it.':p.yardPromise==='roll'?'The apprentice from Onda’s roll left his initials.':'A woman on the scaffold signed it after she saw our lamps.';
  const back=p.heronTagRead?' 18.6 kilos at 05:48, out of A47. A whole ship full of furniture and the one thing I needed fit under a lid.':'';
  const sent=p.yardSlip==='copy'?' Kade rubbed the code onto a scrap. The name stayed here.':p.yardSlip==='lend'?' Hasumi has the original now. I hope he knows what that signature cost.':'';
  return signer+back+sent;
 }
 if(e.id==='onda-pass'){
  const marks=p.ondaMarks?' Five pencil strokes together on the back and a sixth off by itself. I keep wondering who made them wait.':'';
  const reply=p.yardWatchResult==='roll'?' Twelve keys, eleven faces. I’d have signed the sheet. Sumi made me check the radiator.':
   p.yardWatchResult==='warn'?' Two long flashes. I never met Onda’s sister, but every apprentice on that scaffold knew her signal.':
   p.yardPromise==='roll'?' Sumi still counts people by looking them in the face.':p.yardPromise==='warn'?' Two long flashes for the scaffold. I promised him.':'';
  return 'Onda clocked out at 06:12. Six pilots got through the night gate while Sumi kept the next watch talking.'+marks+reply;
 }
 if(e.id==='night-brass')return 'The clerk counted twelve before she let me turn the ring. Number 047 was Voss’s. You can still feel the four with a thumb. He handed it back fourteen years ago. Someone kept drawing his wages.';
 if(e.id==='voss-docket'){
  const note=(p.vossQuestion==='paper'?'Voss held the stair door for a lad with his hands wrapped in a shirt. This was all he gave him.':
    'Mara spoke for Voss at his licence hearing. He says he owes her the ride home.')+
    (p.quillSigned?' Kade knew the second hand on the back. Rowan Quill signed for the finds before they’d come out of the ground.':'');
  const stamps=p.vossStamps?' Two red visitor stamps on the back. Somebody had a head start.':'';
  if(p.docketCustody==='tally')return note+' GA 4716. Nell gave me the blue copy back at the ramp. Six pencil marks under the stamps. Then a gap, then two more. I keep running my thumb over that gap.';
  if(p.docketCustody==='senet')return note+' I handed GA 4716 to Mara across the string at the trench.'+stamps;
  if(p.docketCustody==='rook')return note+' Kade vouched for us at the trench. I kept GA 4716 in my pocket.'+stamps;
  return note+' Ask for GA 4716 at the western trench.'+stamps;
 }
 if(e.sortingOffice){
  const note='Thirty-six bins on the belt. When I was little I thought they had one for each street in Greyhaven. Tobin had me count the streets on our walk home.';
  return p.noonCopy?.mail?note+' '+p.noonCopy.mail.line+birthdayNote():note;
 }
 if(e.ringGunScan)return "My last ring scan recorded four small station turrets. "+e.ringGunScan.map((v,i)=>'Turret '+(i+1)+': '+v+'%').join(' · ')+'.';
 if(e.recoveryFerry&&e.system==='Omicron Beta'){
  const scanned=e.ferryCases?(' My last scan counted '+tidalCarrierLayout.mounts.filter(m=>e.ferryCases[m.key]!==0).length+' working turrets aboard.'):'';
  return 'The launch lamps run straight down the well in her belly. Beyond the hatch, all I could see was cloud.'+scanned+(e.plasmaDeparture?' Her signal went dark here after Orrel gave us the drop fix.':'');
 }
 if(e.winterRig)return 'The four sloping hoses under the forward manifold take medium freighters. The large coupling projects from the tower below the mast. All three Shiden rigs deliver H-fuel for Samura.';
 if(e.veil13Rig)return 'The number is painted on both sides of the pressure hull. Four hoses take medium freighters. I can buy Guild fuel here without running all the way back to the gas yard.';
 if(e.veil19Miner!=null)return e.veil19Miner?'I counted four freight couplings and eight turret seats. Hydrogen leaves through the side hoses. The two end caps are blind.':'I followed the green lamps into the Guild terminal. Fighters use the pressure doors at either end. The four side arms are for medium tankers.';
 if(e.type==='vessel'){
  if(e.demandReceipt){
   const {pirate,count,good}=e.demandReceipt;
   return (pirate?'I watched their beam take ':'They took ')+count+' × '+good+(pirate?'. I kept the lock until I could read their hold.':' as evidence. I copied the hull number while they were still in range.');
  }
  if(e.courier?.[0]){
   const leg=e.courier[0];
   if(leg.departure&&leg.arrival&&leg.departure===leg.arrival)return 'Same hull number, same load on both sides of the fold. Someone has chalked a little envelope on the hatch beside the freight seal.';
   return 'They carry letters in the gap behind the freight hatch. The crew at '+DisplayNames.text(leg.to)+' know which shift to wake by the colour of the chalk.';
  }
  if(e.greyLine)return e.cargo+'. '+(e.greyLine==='rotor'?'Nell marked the crate with a thumbprint in yellow oil. The clerk still tried to turn it round.':p.pumpExchange?.choice==='wash'?'You can hear the water in the tanks before the hatch opens.':'Flour in every seam on the deck. Even the pilot’s boots leave white prints.');
  if(e.campusShift)return campusNote(e);
  if(e.hollowShift)return hollowFreightNote(e);
  if(e.driftService)return driftFreightNote(e);
  const ship=e.shipName||U.ships[e.hullIndex]?.name||Models.names[e.model];
  return 'I picked up '+e.name+' in '+e.system+'. I counted '+e.fit.guns.length+(e.fit.guns.length===1?' working gun mount':' working gun mounts')+' on the '+ship+'. '+(e.cargo==='Empty commodity hold'?'The hold read empty.':'I copied the manifest before we parted. '+e.cargo+'.');
 }
 if(e.builtGateId&&e.gateGunScan){
  const lost=e.gateGunScan.flatMap((condition,i)=>condition===0?[i+1]:[]);
  return 'My scan identified ten turret sockets on the gate.'+(lost.length?' Empty sockets: '+lost.join(', ')+'.':' All ten mounts were present.');
 }
 if(e.plasmaFeed)return 'A shield generator on the outer rim. All three feed the two membranes across the vent.';
 if(e.cityGun!=null){
  const note='I counted four towers from above. Under the spars I found another gun looking straight down at me.';
  if(!e.emitterScan)return note;
  const conditions=e.emitterScan.map((value,slot)=>value===100?null:'Emitter '+(slot+1)+' '+(value?value+'%':'lost')).filter(Boolean);
  const working=e.emitterScan.filter(value=>value>0).length;
  return note+' My last scan showed '+working+' of 8 '+sphereTowerGuns.city.name+'s operational.'+(conditions.length?' '+conditions.join(', ')+'.':'');
 }
 if(e.naritaMask!==undefined)return hoshinDepotNote(e);
 if(e.texasDepot)return e.rackOpen?'The fourth arm of the cross is empty.':'Only the fourth arm of the cross carries anything. Its green enamel is scraped away at the mounting collar.';
 if(e.veil19Star!=null)return veil19Suns[e.veil19Star].note;
 if(e.system==='Sigma-19'&&e.type==='planet'){
  const body=veil19Moons.find(m=>m.name===e.name);if(body)return body.note;
 }
 if(e.system==='Stuttgart'&&e.type==='planet'&&(e.uninhabited||p.copperfieldSurvey)){
  const body=copperfieldWorlds.find(w=>w.name===e.name)||copperfieldSatellites.find(w=>w.name===e.name);
  if(body)return body.note;
 }
 if(e.greySkyBody)return greyhavenSky.find(body=>body.name===e.name)?.note||'Greyhaven survey.';
 if(e.scholarBody&&e.name===chalkMoon.name&&p.chalkClass?.taught)return chalkMoon.note+' '+flightHint(chalkNote());
 if(e.scholarBody)return scholarSky.find(body=>body.name===e.name)?.note||'From Ruth’s observing book.';
 if(e.gammaStar)return gammaStars[e.gammaStar].note;
 if(e.texasSun)return 'The white disk was still small in the glass when the hull alarm sounded. I took the reading from fifteen kilometres out.';
 if(e.texasWorld){
  const body=texasWorlds.find(w=>w.name===e.name);if(body)return body.note;
 }
 if(e.neutronStar)return 'From Cedar Gate the ring looks thin enough to scrape off the glass. Fly south of it and you can see daylight through the middle. The hull counter started ticking well before we reached its rim.';
 if(e.havenSection)return havenNote(e);
 if(e.uninhabited){
  const dawn=e.system==='Omicron Alpha'&&dawnWorlds.find(w=>w.name===e.name);if(dawn)return dawn.note;
  if(e.name==='Reed Crown')return 'A green storm front rolls past the night shift windows.'+(metInStory(8)?' Onda says the rings on the time cards are coffee. They look just like the swirls on this thing.':'');
  if(e.name==='Glass Tern')return 'The little ice moon over the loading bay. Its reflection drifts across the tiles at the noodle counter every shift.';
  if(e.name==='Indigo Sound')return 'The yard pilots watch this blue giant from the northern line. Its storms are big enough to swallow the dock where they built my ship.';
 }
 if(e.gasGiant)return p.metHasumi?'Kade calls it the tide clock. From the ferry lane, the planet’s shadow eats a wedge out of its ice rings. Her father taught her which side to watch.':'From the ferry lane, the planet’s shadow eats a wedge out of its ice rings.';
 if(e.name==='Blue Lantern'&&e.uninhabited)return 'A blue ice moon at the head of the southern line. In the sunlight you can see fractures running clear across the cap.';
 if(e.slateLanding)return 'That line of windows above arrivals is the concourse. You can hear the freight trolley pass under your feet while you wait for a bowl.';
 if(hasCedarPrint(e))return 'Onda showed me his father’s mark on the white tag. I kept the photograph for Sumi.';
 if(e.cedarRetreat&&p.cedarTagChoice)return 'Onda found his father’s mark on the receiving-deck valve. Third pipe past the desk. I promised myself I would remember the way.';
 if(e.cedarRetreat)return (metInStory(8)?'Onda remembered the old heating pipes. ':'Old heating pipes run along the rock. ')+'From the pilot seat they look like handrails, right up to the point where a whole fighter fits underneath one.';
 if(e.ironRig)return 'The cutting heads follow the darker seams in the ice. The separator cages turn under the railings. I could see the vapour bleed from the freight deck.';
 if(e.greyRig)return e.greyRig===2?'Two red lamps over the engines let me pick out the parked transfer hull. The yard is off its bow. It carries the same ten guns as the working excavator.':'The survey clock puts this cut 260 metres high. Two arms press the rock just below the bow. I could see the ore screens from the deck camera.';
 if(e.cedarRig)return e.walkerMineral==='Oxygen'?'Across the insulated cylinders there’s a row of narrow metal plates. The Guild pays well for water at this coupling.':e.cedarRig===5?'The route markings by the water plant carry the reclamation company’s insignia. Their ships go all the way to the planet.':'The Guild runs two melt skids round the same pair of tank banks. One bank hangs upside down above the other.';
 if(e.hollowRig)return e.walkerMineral==='Water'?'The melt valves have dark edges. From the transfer camera I could see the white ice in the groove where the cutter went through the carbon.':'The two big banks sit between the excavators. From a loaded ship I could still pick out the vent hoods on the carbon separator.';
 if(e.ashenwaldRig)return e.walkerMineral==='Diamonds'?'Two heads cut the dark lava. The bright tailings cross the open screens, and the crew seals the concentrate under the assay deck.':'The lids on the assay trays carry the same marking as the freight slip. Four and Nine load cobalt. Six and Seven take copper.';
 if(e.highfellRig)return 'The crew keeps one cutter in the seam while the other feeds the intake. The two tanks below Crimson Crossing hold the clean melt. I can bring a freighter back here for water.';
 if(e.berylRig)return 'The upper freight fix is a full ship’s length above the lower one. A painted mark on the face lets the shift see how much stone the heads have taken since morning.';
 if(e.furnaceMiner)return 'The black stones go up the inside pipe. Everything red comes out of the filters. There is a length of copper wire tied to the bridge rail, pulled into a loop the size of a finger.';
 if(e.walkerPlatform)return 'Seven lifts around the rim. They have painted the clear standing area on each one a different colour. The windows face the lifts.';
 if(e.walkerRig!=null)return e.cutterSeats?'The '+e.walkerMineral.toLowerCase()+' goes dull just before a cutter bites. The other arm takes the load. I could see a shift change through the bridge windows.':'With the heads folded the arms look almost too long for the hull. The crew crosses between pressure drums on a narrow yellow rail.';
 if(e.walkerBuilding)return e.veilPart==='lab'?'Sample canisters go into the office in pairs. The second carries a blank label until the chemist weighs it.':'The transfer pipes wear a pale collar where the repair crew has scraped off the ore dust.';
 if(e.saffronTerminal)return e.saffronTerminal===1?'I counted eight doors round the hub. The light beside ours went green while the other seven stayed amber. Freight goes through the cranes overhead.':'Two receiving doors, a medium loading arm and a heavy moor. The lights in the assay offices stay on between shifts.';
 if(e.shelfBerth)return 'Someone put kitchens behind the amber windows on either side of the dock. Even from outside I could tell which shifts were home. The gun crews have separate stairs.';
 if(e.furnaceWatch)return furnaceWatchPosts[e.furnaceWatch-1].note;
 if(e.picket)return frontierBatteryNote(e);
 if(e.rockPlatform==='ice'||e.iceBattery)return 'White fracture lines run between the steel anchors. I could see the second turret as soon as I dropped below the ice.';
 if(e.rockPlatform==='planetFrag')return 'One twin gun stands on the broad upper face. Below the mounting ring the stone tapers to a fractured point.';
 if(e.rockPlatform==='rock2')return 'One barrel pair stands on the high shoulder of the grey slab. The other follows traffic below the rock.';
 if(e.rockPlatform==='ore'||e.verdantBattery&&e.name.startsWith('Verdant lookout'))return 'One gun above the ore, one below.'+(metInStory(7)?' Shear knew the voice from the upper station before the operator identified herself.':'');
 if(e.shelfBattery)return 'A pair of metal collars set into living-looking stone. I watched one barrel turn while its neighbour kept covering the fold.';
 if(e.silverSpire)return 'You can find Yae’s window by following the ore cage to the top of the rails. When the lift stops, the whole station seems to go quiet.';
 if(e.badlandsQuay)return "Two doors cut into the same rock. The red lamps lead under the crane."+(metInStory(11)?" I saw Strider watching from the machine shop.":"");
 if(e.amberRest)return "Two press halls in a cleft in the ironstone. The ink smells like home heating oil. They take the rollers in through the ship lock.";
 if(e.brassSpire)return 'The watchtower is easier to find than the doors. Three lamps mean someone ashore has put the kettle on. The galleries disappear straight into a cut in the basalt.';
 if(e.spireBattery)return 'Two gun crews share each marked passage. I could see the footing below the barrels before I could see the crew windows in the mist.';
 if(e.verdantGate){
  let note='You can make out the amber line long before you see the doors. Krell’s people built those galleries out of an old mine.';
  if(p.krellShelter)note+=' Rowan and Mara have both keys to the room above the dock.';
  if(p.krellVisits?.spoolVisit)note+=' Three evenings to wind up the courage to play his father’s message. A borrowed screwdriver and half a morning to fix the latch.';
  return note;
 }
 if(e.newgatePost)return 'The prison watch holds the two edges of the channel. Eight police cannon cover each post. I counted two seekers, one on the deck and one underneath.';
 if(e.verdantBattery)return 'Four cannon mounts on each wing. The port missile launcher sits above the deck, and the other one hangs below.';
 if(e.hollowRelay){
  let note='From outside, you can see the dish turning above the sorting decks. The little amber windows belong to the receiving gallery.';
  if(p.juniperReceipt||p.krellWire&&(p.chapter>6||p.mission?.index===6&&p.mission.step>4)){
   note+=' Rowan still has the receipt for the last message he sent his father.';
   note+=p.krellWire==='ink'?' Ingrid turned the card round for Mara. I watched her write the second line from right to left.':' Ingrid held Rowan’s photograph by the two good corners. The other two have worn soft against the lining of his coat.';
   if(p.bellPost?.read)note+=' I tucked the post from Bellwether inside my copy.';
  }
  if(p.krellVisits?.relayVisit)note+=' Ingrid kept his father’s answer dry all that time. I saw the spool go into the Verdant Gate bag tonight.';
  return note;
 }
 if(e.bellStation&&e.oreChart){
  const lane=e.oreApproach==='survey'?'Three broken coils on the inside route. The second one marks the bend.':'Five cold rings to the ore tip. Double back at the channel light.';
  const map='Denny drew this on a corner of the shift map. '+lane;
  if(!p.quillAgreed)return map+' A Directorate gunboat came through with its lights down.';
  if(p.quillProof==='receipt')return map+(p.quillLog?
   ' I handed Rowan the lift receipt and Tobin’s copy of the brake log. Both said 31 April. '+quillLogMemory():
   ' I handed Rowan the lift receipt. He ran a thumbnail under the date twice. When he gave it back, he folded it along the same crease.');
  if(p.quillProof==='print')return map+' I got as far as the third line of Mara’s print. Rowan drew the correction in the dust on his sleeve before I could describe it.';
  return map;
 }
 if(e.veilPart==='Prison yard cradle')return 'You can see through six of these frames from the end of the yard. There are footsteps painted along one rail. From a ship they look like stitches.';
 if(e.veilPart==='Prison laboratory')return 'Someone has etched the test pressure on each of the outer doors. The last figure is in a different hand.';
 if(e.veilPart==='Prison pressure works')return 'Every exposed pipe has two isolation valves. A long way to come for a spare washer.';
 if(e.veilPart==='Tidal fitting hall')return 'The floor of the slip is open to space. The office keeps the two halls at opposite headings so the keel tugs can take a ship out whichever way the freight is coming in.';
 if(e.veilPart==='Tidal guard platform')return 'Six watches around the prison. From the warden’s windows you can see the lamps on two of them at once.';
 if(e.veilPart==='pump')return 'I watched the impeller turn below the pressure bottles. The workboats unload at the guild office. There is nowhere to berth out here.';
 if(e.veilPart)return e.veilPart.startsWith('flag')||e.veilPart.startsWith('cruiser')?'You can see clean through the split frames. The bow and stern have been drifting apart longer than I have been alive.':'The tank bands are still visible through the gas. I kept the bearing with the chart so I could find my way back.';
 if(e.veilFighter)return 'There were eleven fighters out here. A few still had both guns locked to their rails. The rest had been picked clean before we came.';
 if(e.arrayInstallation)return e.yardBattery?'Two gun mounts. When one turned toward Ellis I could see the other one still following me.':'The old scoops are stained brown. Someone ran a fresh cable up past them to a listening dish on the roof.';
 if(e.type==='installation')return e.result||'I took my bearing off the installation itself. The listening buoy is several kilometres back along the approach.';
 if(e.type==='capital')return 'I drew the profile from outside the hull. Its length makes the nearest gun a better range mark than the center of the contact.';
 if(e.choirGate)return 'Three ridges divide the gate mouth. The little lights travel along the green inner edge even when no ships are crossing.'+(metInStory(12)?' Night Ferry had to stay behind.':'');
 if(e.id==='greyhaven-tool-tin')return 'I scraped the gasket on our first engine rebuild. Tobin wrote my name on the work order anyway. The brass chits were still under my old parts tray when I came home.';
 if(e.id==='lantern-ejector-seat')return 'A runner can look straight to the eye and still be eighteen millimetres out. Kade held the clamp while Mair took the bend out of ours. Her hands knew when the ratchet would catch.';
 if(e.type==='consignment'&&e.criticalId){
  const marking=e.criticalId<32?'Amber marks a disposal order.':'The pale bars identify a bonded archive.';
  return 'I copied seal '+e.criticalId+' from the blue transit case. '+marking+' '+criticalFreight[e.criticalId][1];
 }
 if(e.type==='consignment')return e.shape==='assay'?'The depot seal is wired through both handles. The needle was still inside the green band when I brought the tank aboard.':e.shape==='disposal'?['The two igniters share a lifting cage. I could see the bottle collars through the side rails.','The cold boxes carry the same pharmacy mark. The serial on the seal tells me which batch the clinic signed for.','The witness roll fits inside a single spindle. I saw how little room it took to put those people at risk.'][e.variant]:e.shape==='drum'?'The tow rails are scarred. The seal on the recording head still matches the one in my warrant file.':e.shape==='timing'?'I kept the recorder in its field casing until the receiver confirmed the reading.':e.shape==='pod'?'A live transponder inside a sealed pressure shell. Keep a unit of hold space free.':'I copied the seal from the case. Dispatch wants the physical original at the receiving desk.';
 const item=wares(e.type)?.[e.id];
 if(e.type==='ship'){
  if(e.scan)return 'The first one I scanned was '+e.scan.name+' in '+e.scan.system+'. I picked up '+e.scan.weapon+' on the scanner. The manifest that day read '+e.scan.cargo+'.';
  if(e.id===0)return 'I know the Waylark by the view over her nose. She only carries twenty units. I leave one space empty when I take a recovery job. I once had the right case on the tractor and nowhere to put it.';
  if(item.role.toLowerCase().includes('freighter'))return 'The hold takes '+item.cargo+' units. I counted '+item.mounts+' forward mounts. Coming up astern, I look for the turret before I close on a freighter like this.';
  return 'I sketched the '+item.role.toLowerCase()+' profile beside the cargo figures. '+item.cargo+' units in the hold, '+item.mounts+' forward mounts. That is the combination I want to remember at the dealer.';
 }
 if(e.claimTrain){
  const run=claimRuns[e.claimRoute];
  if(e.claimArmored)return 'Six guns of the heavier pattern, three of the lighter. The driver backs the whole ship out of the vault before turning for the gate.';
  if(e.largeTrain)return 'Six sealed pods in three pairs. The longer driver still has to use the same medium moor and wait for the previous train to clear the jaws.';
  if(run?.port)return 'These six-gun trains use the loading arm at '+DisplayNames.text(run.port)+'. At the gate even the escort gives the driver room to line up.';
  return 'I watched the scale lamps count down to an empty hold before the first ore came back. Six guns stay on the train, even when the owner sends a fighter along.';
 }
 if(e.foundryBattery)return 'Two upper carriages swept the cloud. When I dropped below the deck, the other two came around under the hull.';
 if(e.prisonBatteries)return 'Five gun crews stayed at their posts while someone below the window line flashed a hand lamp at us. The whole lower deck was dark.';
 if(e.driftWorker)return e.ironmereOrbital?'The Stonecutters keep the medicine inside the pressure hull. The seals come off at Indigo.':'Four pods coming through the gate with parts for a line that still ends in open space. The same holds go back full of ore.';
 if(e.ironmereOrbital)return 'Orbital Spa crews carry their goods inside the armored hull. The nine turrets leave the last tail mounting bare.';
 if(e.custodyCarrier)return 'One escort takes each side just ahead of the bridge. I counted nine turret cases on the carrier. The police send it through the small door at Golden Harbor.';
 if(e.asterTrade==='transport')return 'Four cargo pods and five turret mounts. The corporate ships run in single file through the lane rings and form up again in open space.';
 if(e.freightPods===4)return 'Alder carries her medicine aft, in the two pods with pale crosses on their sides. I could still make them out after I lost sight of the bridge.';
 if(e.freightPods===2)return 'Rowan and Larch each carry one pod either side of the keel. There is a gun under that keel. Best to give the crew a wide berth when they turn.';
 if(e.type==='encounterHull')return 'The scope showed bare hull on all four returns. Three emitters up front, all on the same one-second beat. The two guns in the hold gave different readings.';
 if(e.type==='gun')return 'My range mark for this '+item.kind+' is '+Math.round(item.range)+' m. '+(item.turret?'The yoke can follow a crossing target.':'I have to point the nose before the barrel can follow.');
 if(e.type==='cartridge')return cartridgeNote(cartridges.get(e.id));
 if(e.type==='launcher')return 'I wrote the reload price on the magazine cover. '+num(item.ammoPrice)+' credits a round for the '+item.name+'.';
 if(e.type==='goods'&&item.name==='Water')return 'A tank of water is an unremarkable thing until you meet a station on short rations. I keep the delivery port beside the price in my freight book.';
 if(e.type==='goods')return 'I copied the freight designation exactly as it appeared on the manifest. '+item.name+' is quoted by the unit at the commodity exchange.';
 if(e.id==='golden-anchor-panels'){
  const reply=p.goldenLampReply==='aboard'&&p.senetPanels==='delivered'&&broughtBlueCopy()&&p.docketCustody==='tally'?
   ' Nell kept the lamp on until the last two came up the ramp.':p.goldenLampReply?' Nell sent six flashes, then two. '+(p.goldenLampReply==='aboard'?'I counted the same gap again as the last two came up the ramp.':'She left the lamp on so we could find the shelf.'):'';
  const field='Mara made me look along the face, with the light low. The shallow stroke inside the third crescent was cut later. Somebody once came back to correct their work. I have made worse mistakes on a freight docket.'+reply;
  if(p.senetPanels!=='delivered')return field;
  const receipt=' At Tobin’s, Mara signed for both panels in the order Nell packed them.';
  const print=p.wickComparison?' I wish I’d held the stone up to the light like that before I saw the print at Wick.':'';
  return field+print+receipt+(broughtBlueCopy()?' I folded her receipt inside GA 4716. '+shopCopyNote():'');
 }
 if(e.id==='kez-stone'){
  const clue=p.havenStone?.evidence;
  const witness=clue==='ticket'?'I keep the torn half of the tailor’s ticket with it. Somewhere the buyer has the other half.':
   clue==='ladder'?'A little girl remembered the bent rung on my ladder. That’s how Kez found me. I’m leaving it bent.':'Kez carried that in a coat pocket.';
  const lamp=p.beckfordOptics?' I held the stage at '+p.beckfordOptics.angle+'°. The violet rim faded with the lamp. The edge was still there.':'';
  return 'Van Esch let me turn it under the lamp. I watched one nick in the outside go all the way past the dark edge inside.'+lamp+' '+(p.wickComparison?wickPrintNote():witness);
 }
 if(e.type==='artifact')return U.artifacts.find(a=>a.id===e.id)?.lore||'I kept a sketch after the recovery.';
 if(e.type==='hardware'){const h=notebookHardware(e);return h?.description||'I kept the factory unit in my equipment record.'}
 if(e.type==='planet'&&e.system==='Unknown Gamma'){
  if(e.name==='Gammu')return 'Ice and cloud all the way to the horizon. Traffic control spoke first, then sent the same clearance again as a column of figures. I kept the figures for the return trip.';
  if(e.name==='Primus')return 'Rust-coloured highlands. There was a light in the landing office long before anybody answered the radio. Across the gap the other world looks almost white.';
 }
 if(e.type==='planet'&&e.texture==='greyhaven'){
  const home='From orbit I can follow the old freight railways by their lights. The ring is out over the western coast. Tobin used to send me up there for parts.';
  const order=p.quayBreakfast;
  return home+(order?' '+order.note:'')+(order?.reply?' A note from Tobin came through at the next port. “'+order.reply+'”':'');
 }
 if(e.type==='planet'&&e.system==='Kyushu'&&e.name==='Kyushu'&&p.metHasumi){
  const note='Kade learned to read the tide boards from orbit. Her father used to make her find their island before he’d point it out.';
  const t=p.tideBook;if(!t)return note;
  return note+' We put the school ferry back on the '+t.time+' sailing. '+(t.card==='boat'?'I left her drawing at the wheel.':'I sent the old sailing card to Kade.')+(t.letter?' '+t.letter:'');
 }
 if(e.type==='planet')return 'I logged a '+(e.texture||'terran')+' surface. When I come back, I need the orbital ring on my scope before I start down.';
 if(isLanternNotebookEntry(e)){
  const course=p.lanternAcknowledged? 'I counted '+p.lanternAcknowledged+' flashes from the hoist bridge and gave her one back. She held her lamp steady for a moment. The collar is below the tower, between the service galleries.':
   'The pale face is the mine itself. I count the ore lift passing the tower before I turn in. The collar is below it, between the two service galleries.';
  return p.lanternInquiry?course+' '+lanternInquiryNote():course;
 }
 if(e.type==='station'&&e.landed)return 'I have landed here. I marked the final approach on the outside of my chart so I can find the berth again on the return leg.';
 if(e.type==='station')return e.carrier?'I took a bearing off the flight deck. The hull extends well beyond the landing mouth.':'I marked the berth approach separately from the station center. The running lights give me the inbound line.';
 if(e.alborada)return p.alboradaRegister?'Two columns on every berth plate. One column for the people who woke here, one for the people who left in the boats. The handwriting was the same in both.':'The aft drive is open all the way to the sleeping decks. The Castaways still call it their first address.';
 if(e.type==='wreck'&&e.burialSerial){
  if(e.outerWreck){
   const site=wreckSurveySite(e);
   if(e.system==='Cortez'&&e.name==='Sinking Fund'&&breakfastPilot()&&breakfastNote()){
    return 'The insurers counted the gold. Dima wanted me to count the breakfasts. '+breakfastNote();
   }
   if(e.system==='Kyushu'&&site?.note&&p.thirdLamp){
    const k=Object.keys(lampWrecks).find(id=>lampWrecks[id]===e.name);
    if(k&&p.thirdLamp[k])return site.note+' '+lampNotes();
   }
   if(site?.note)return site.note;
   const track=p.lastOrders&&orderTracks.find(t=>e.name===t.name&&p.lastOrders[t.key]);
   if(track)return (track.key==='east'?'A wet ring on the survey desk. The high part is still on the cabin tape.':'The list by the latch ends in a blank line. There’s a clink on the tape where he set his glass down.')+' '+orderNotes();
   if(e.name==='Gannet Survey')return 'Two rows of case brackets in the hold. The scientists numbered each one. After all this time in the green dust I could still read the numbers.';
   if(e.name==='Long Winter')return 'The ore lifts are empty. Two turret collars still carry the same foundry stamp. I sketched it beside the fix for Ferrybank.';
   return e.name==='Pearl Diver'?'The ice had grown round the gun sockets. Someone painted a pearl inside the canopy where only the pilot could have seen it.':'A tally of names on the hull beside the service latch. I left the last line blank in my copy, just as I found it.';
  }
  const state=graveState(e);
  if(e.hunterWreck)return 'The hunter died a long way from the other fighters. I copied the number on the turret collar before opening the equipment register.';
  if(e.crownGrave){
   return state?.remaining>0?'The tractor filled my hold before the cradle was empty. I left '+state.remaining+' cases on the fix.':'Every trial ship has the same pair of mounts. Inside the broken rail I could still see the packing marks from the relic trade.';
  }
  if(state?.claimed===15)return 'I took the stores and left the frame where I found it. The nose still points into the ring of dead ships.';
  if(state?.open)return 'The cradle came apart at the clamps. I marked its position so I could come back for the other stores.';
  return 'No engine heat and no running lights. Someone stopped the spin before leaving this fighter beside the fold.';
 }
 if(e.type==='wreck')return 'I kept the silhouette and the system fix. The empty hull will still be here after someone takes the cargo.';
 if(e.type==='lane')return 'I traced this stretch of freight rings. The far end stays on the chart if I have to break out halfway.';
 if(e.type==='hole'){
  const destination=notebookHoleDestination(e),variant=localHoleVariant(e.system||e.id?.[0],destination);
  const sighting={
   standard:'Blue smoke shows through the rust-coloured dust.',
   light:'Pale pink dust at the edges. The smoke inside it looks almost white.',
   red:'There’s red in the smoke as well as in the dust. The white flashes are easier to see from the side.',
   orange:'Amber dust hangs across the approach. I can see stars between the wisps.',
   green:'I marked the green dust on my chart. The brief glints inside it are yellow.'
  };
  return sighting[variant]+' I recorded the exit toward '+(destination||'the far side')+'.';
 }
 return 'The outbound face takes me toward '+(e.destination||'the next system')+'. I marked the ring axis on the chart.';
}
function notebookHardware(e){const kind=e.hardwareType;return Hardware[kind]?.find(h=>kind+'/'+h.id===e.id)||shieldFallback}
function notebookMarketReport(e){
 if((e.type!=='station'&&e.type!=='planet')||(!e.marketReport&&!e.landed))return '';
 const system=systemByName(e.system);
 if(!system)return '';
 const port=system.ports?.find(site=>site.name===e.name)||(p.campaignPorts||[]).find(site=>site.system===e.system&&site.name===e.name);
 if(!port)return '';
 const stock=Regions.dealer(system,port),offered=new Set(stock.goods);
 const rows=(indices,bidsOnly)=>indices.map(i=>{
  const good=U.goods[i],q=quoteAt(good,system,port);
  return '<tr><th scope="row">'+esc(good.name)+'</th>'+(bidsOnly?'':'<td>'+num(q.buy)+'</td>')+'<td>'+num(q.sell)+'</td></tr>';
 }).join('');
 const prices=(heading,indices,bidsOnly)=>'<details class="section"><summary>'+heading+' ('+indices.length+')</summary><table><thead><tr><th scope="col">Commodity</th>'+
  (bidsOnly?'':'<th scope="col">Buy · cr</th>')+'<th scope="col">Sell · cr</th></tr></thead><tbody>'+rows(indices,bidsOnly)+'</tbody></table></details>';
 const listings=(heading,items)=>items.length?'<details class="section"><summary>'+heading+' ('+items.length+')</summary><p>'+items.map(item=>esc(item.name)).join(' · ')+'</p></details>':'<p class="small">'+heading+' · None listed</p>';
 const bids=U.goods.flatMap((g,i)=>!offered.has(i)&&!g.artifact?[i]:[]);
 const fittings=Object.entries(Hardware).flatMap(([type,specs])=>specs.filter(spec=>dealerHardwareOffer(type,spec,system.name,port.name)));
 const location=[system.name,(e.sector||port.sector)&&'Sector '+(e.sector||port.sector),e.faction||port.owner].filter(Boolean);
 return '<section class="notebook-market" aria-label="Base market report"><h3>Base market report</h3><p>'+location.map(esc).join(' · ')+'</p>'+
  prices('Commodity exchange',stock.goods,false)+prices('Other cargo the dealer buys',bids,true)+
  listings('Guns and turrets',stock.guns.map(i=>U.guns[i]))+listings('Launchers',stock.secondaries.map(i=>U.secondaries[i]))+
  listings('Ship hardware',fittings)+listings('Ammunition',Array.from(cartridges.values()).filter(item=>cartridgeCounterOpen(item,system.name,port.name)))+
  listings('Ships',stock.ships.map(i=>U.ships[i]))+'</section>';
}
function validNotebookEntry(e){
 if(!e||!Object.hasOwn(notebookGroups,e.type)||typeof e.name!=='string')return false;
 if(e.type==='consignment'&&e.shape==='critical')return Number.isInteger(e.criticalId)&&!!criticalFreight[e.criticalId];
 if(e.type==='cartridge')return cartridges.has(e.id);
 if(e.type==='vessel')return (!!U.ships[e.hullIndex]||Models.names[e.model]==='Armored Transport'||e.hullIndex==null&&typeof e.shipName==='string'&&!!e.shipName)&&Number.isInteger(e.model)&&!!Models.names[e.model]&&
  Number.isFinite(e.fit?.scale)&&e.fit.scale>0&&Array.isArray(e.fit.guns)&&e.fit.guns.every(m=>U.guns[m?.index]&&Number.isInteger(m.slot))&&
  Array.isArray(e.fit.launchers)&&e.fit.launchers.every(m=>U.secondaries[m?.index]);
 const list=wares(e.type);return !list||Number.isInteger(e.id)&&!!list[e.id];
}
// Reconstruct the historical take from the same per-hull ledger used
// for partial pickups. Selling a gun or leaving this system cannot change it.
function notebookRecoveries(e){
 if(e?.type!=='wreck'||!e.outerWreck||!e.burialSerial)return [];
 const site=wreckSurveySite(e),state=graveState(e);
 if(!state||!site||site.name!==e.name)return [];
 const rows=new Map();
 const manifest=dawnManifest({...e,burialWeapon:site.gun||site.turret?.[0]||site.cargo?.[0]});
 manifest.forEach((lot,i)=>{
  let count=0;
  if(state.claimed&(1<<i))count=lot.count;
  else if(lot.kind==='freight')count=lot.count-(state.bays?.[i]??state.remaining??lot.count);
  else if(['rounds','warheads','mines'].includes(lot.kind))count=lot.count-(state.roundsLeft?.[i]??lot.count);
  if(!(count>0))return;
  let id;
  if(Number.isInteger(lot.index))id=['gun',lot.index];
  else if(lot.kind==='freight')id=['goods',U.goods.findIndex(g=>g.name===lot.name)];
  else if(lot.kind==='mount'){
   const item=cartridges.get(lot.cartridge);
   id=item?.type==='launcher'?['launcher',item.index]:['hardware',lot.cartridge];
  }else id=['cartridge',lot.cartridge||'null-letter'];
  const key=JSON.stringify(id),row=rows.get(key);
  if(row)row.count+=count;
  else rows.set(key,{key,count,name:lot.name});
 });
 return [...rows.values()];
}
function recoveryLinks(e){
 if(e?.type==='wreck')return notebookRecoveries(e);
 if(!['gun','goods','launcher','hardware','cartridge'].includes(e?.type))return [];
 const selected=JSON.stringify([e.type,e.id]),links=[];
 for(const [key,wreck] of Object.entries(p.notebook)){
  if(!wreck.outerWreck)continue;
  const row=notebookRecoveries(wreck).find(r=>r.key===selected);
  if(row)links.push({key,count:row.count,name:wreck.name+' · '+DisplayNames.text(wreck.system)});
 }
 return links;
}
function recoveryNotebook(e){
 const rows=recoveryLinks(e);
 if(!rows.length)return '';
 const title=e.type==='wreck'?'Recovered from this hull':'Wreck recoveries';
 return '<section class="notebook-scan"><h3>'+title+'</h3><div class="actions">'+rows.map(row=>{
  const label=row.count+' × '+row.name;
  return validNotebookEntry(p.notebook[row.key])?button(label,'recoveryentry:'+encodeURIComponent(row.key),'smallBtn'):'<span>'+esc(label)+'</span>';
 }).join('')+'</div></section>';
}
function scannedFittings(e){
 if(e.type!=='vessel')return '';
 const rows=(e.fittings||[]).map(m=>'<tr><th scope="row">'+esc(m.label)+'</th><td>'+esc(m.name)+'</td><td>'+esc(m.condition===0?'Destroyed':m.condition+'%')+'</td></tr>').join('');
 const receipt=e.demandReceipt?'<p>'+esc(e.shipName||U.ships[e.hullIndex]?.name||e.name)+' · Last hold scan</p><p>'+esc(e.cargo)+'</p>':'';
 return courierHistory(e)+freightHistory(e)+'<section class="notebook-scan"><h3>Scanner record</h3>'+receipt+(e.hold?'<p>Trade hold · '+esc(holdReading(e))+'</p>':'')+'<p>'+esc(e.faction)+'</p>'+(rows?'<table><thead><tr><th>Mount</th><th>Equipment</th><th>Condition</th></tr></thead><tbody>'+rows+'</tbody></table>':'')+'</section>';
}
// A loose slip or an inscribed surface should open facing the pilot, even
// when the model in the previous entry was spinning or highly magnified.
let notebookOrbit;
function releaseNotebookOrbit(){
 if(counter.view?.key===glassDeckId||counter.view?.key===cycleStudy)AudioDeck.stopConversation();
 stopWardRoll();
 if(!notebookOrbit)return;
 Object.assign(counter,notebookOrbit);notebookOrbit=null;
}
function frameNotebookEntry(e){
 releaseNotebookOrbit();
 if(e.type!=='artifact'||![wardSpool.id,'golden-anchor-panels',lampProofId,glassDeckId,salChart.id,watchCard.id,kezTicket.id,lastCarLog.id,greyfinProofId,'voss-docket','night-brass','onda-pass','heron-slip','veil-badge','haven-cup',shoeDrawingId,reliefStubId,couplingCardId,willowScaleId,'bunk-hook','winter-ring','night-cylinder','night-plates',cycleStudy,quayCheckId,schoolModelId].includes(e.id))return;
 const {heading,tilt,spin,zoom}=counter;
 notebookOrbit={heading,tilt,spin,zoom};
 if(e.id===wardSpool.id){Object.assign(counter,{heading:.18,tilt:.16,spin:false,zoom:1});return}
 if(e.id===greyfinProofId){Object.assign(counter,{heading:p.greyfinBook?.first==='home'?Math.PI+.06:.06,tilt:.06,spin:false,zoom:1});return}
 if(e.id===glassDeckId){Object.assign(counter,glassDeckAngle);return}
 if(e.id===lampProofId){Object.assign(counter,{heading:.09,tilt:p.thirdLamp?.ending==='bell'?-.24:.09,spin:false,zoom:1});return}
 if(e.id===schoolModelId){Object.assign(counter,{heading:Math.PI,tilt:.46,spin:false,zoom:1});return}
 if(e.id==='night-plates'){Object.assign(counter,{heading:.21,tilt:.20,spin:false,zoom:1});return}
 if(e.id===cycleStudy){Object.assign(counter,{heading:.14,tilt:.35,spin:false,zoom:1});return}
 if(e.id===quayCheckId){Object.assign(counter,{heading:.16,tilt:.11,spin:false,zoom:1});return}
 if(e.id==='night-cylinder'){Object.assign(counter,{heading:.36,tilt:.36,spin:false,zoom:1.1});return}
 if(e.id==='winter-ring'){Object.assign(counter,{heading:.69,tilt:.49,spin:false,zoom:1.08});return}
 if(e.id==='bunk-hook'){Object.assign(counter,{heading:.81,tilt:.15,spin:false,zoom:1});return}
 if(e.id==='haven-cup'){Object.assign(counter,{heading:.2,tilt:.44,spin:false,zoom:.95});return}
 if(e.id===willowScaleId){Object.assign(counter,{heading:.07,tilt:.31,spin:false,zoom:1});return}
 if(e.id==='veil-badge'){Object.assign(counter,{heading:.23,tilt:.14,spin:false,zoom:1});return}
 if(e.id==='night-brass'){Object.assign(counter,{heading:-.605,tilt:.085,spin:false,zoom:1.12});return}
 if(e.id==='onda-pass'){Object.assign(counter,{heading:p.ondaMarks?Math.PI+.08:.08,tilt:.08,spin:false,zoom:1});return}
 if(e.id==='heron-slip'){Object.assign(counter,{heading:p.heronTagRead?Math.PI+.08:.08,tilt:.08,spin:false,zoom:1});return}
 const paper=e.id===couplingCardId||e.id===shoeDrawingId||e.id===reliefStubId||e.id===salChart.id||e.id===watchCard.id||e.id==='voss-docket'||e.id===kezTicket.id||e.id===lastCarLog.id;
 Object.assign(counter,{heading:paper?(e.id==='voss-docket'&&p.docketCustody==='tally'?Math.PI:.06):.13,tilt:paper?.06:.16,spin:false,zoom:paper?1:1.13});
}
function readHookStamp(){
 const rail=p.bunkRail;
 if(!rail?.copy||rail.stamp||rail.found||page!=='notebook')return;
 // Require a readable view of the back, whether turned by touch, key or spin.
 if(Math.cos(counter.heading)*Math.cos(counter.tilt)>-.82)return;
 const note=$('#hook-note');
 if(!note)return;
 rail.stamp=true;
 note.textContent=bunkHookNote();
 save();
}
// The hull page holds Rook's first impression. The vessel page tracks
// later scans, fitting damage and signed loads for that registration.
function relatedShipEntry(e){
 if(e?.type==='vessel'){
  const key=JSON.stringify(['ship',e.hullIndex]),hull=p.notebook[key];
  if(hull?.type==='ship'&&validNotebookEntry(hull))return {key,label:'Hull notes · '+hull.name};
 }
 if(e?.type!=='ship'||!e.scan)return;
 const match=v=>v?.type==='vessel'&&v.hullIndex===e.id&&v.name===e.scan.name&&validNotebookEntry(v);
 let key=e.scan.registration;
 if(key==null){
  // Older logs recorded a name and system only. Never guess between
  // two registrations with the same call sign.
  const rows=Object.entries(p.notebook).filter(([,v])=>match(v)&&v.system===e.scan.system);
  if(rows.length!==1)return;
  key=rows[0][0];
 }
 if(Object.hasOwn(p.notebook,key)&&match(p.notebook[key]))return {key,label:'Latest scan · '+e.scan.name};
}
function shipRecordButton(e){
 const link=relatedShipEntry(e);
 return link?button(link.label,'shiprecord','smallBtn'):'';
}
function notebookPage(){
 notebookReconcile();const entries=Object.entries(p.notebook).filter(([,r])=>validNotebookEntry(r));
 if(!entries.some(([,r])=>r.type===notebookGroup))notebookGroup='all';
 notebookRows=entries.filter(([,r])=>notebookGroup==='all'||r.type===notebookGroup).sort((a,b)=>DisplayNames.text(a[1].name).localeCompare(DisplayNames.text(b[1].name)));
 const selected=notebookRows.find(([k])=>k===notebookChoice)||notebookRows.find(([,r])=>r.type==='ship'&&r.id===p.ship)||notebookRows[0];
 if(!selected)return;
 const [key,e]=selected;notebookChoice=key;
 const school=e.source==='Swimming school'&&e.type==='station';
 const drawing=e.id===salChart.id&&salDrawing();
 const firsthand=!((e.marketReport||school)&&e.model===undefined&&!e.landed);
 const tabs=[['all','All'],...Object.entries(notebookGroups).filter(([type])=>entries.some(([,r])=>r.type===type))];
 const body='<div class="notebook-tabs">'+tabs.map(([id,label])=>button(label,'bookgroup:'+id,'smallBtn '+(notebookGroup===id?'active':''))).join('')+'</div><div class="retail notebook-layout"><aside class="catalog"><div class="eyebrow">'+notebookRows.length+' recorded</div><div class="catalogList">'+notebookRows.map(([k,r],i)=>'<button class="catalogItem '+(k===key?'active':'')+'" data-action="bookentry:'+i+'"><b>'+esc(r.name)+'</b><small>'+esc(notebookGroups[r.type])+'</small></button>').join('')+'</div></aside><article class="product">'+button('↑ Back to list','booklist','smallBtn notebook-return')+'<div class="prodhead"><div class="eyebrow">'+esc(e.source)+' · '+esc(e.system)+'</div><h2>'+esc(e.name)+'</h2></div>'+
 (firsthand?modelViewerControls(drawing?'Verdant Gate · '+drawing.caption:undefined)+
 (e.scholarBody&&e.name===chalkMoon.name?chalkStrips():'')+
 (e.id===quayCheckId?button('Turn the check over','quay:turn','act')+quayMail():'')+
 (e.id===cycleStudy&&p.bicycle?.ending?'<section class="cycle-keys">'+button('Hello · left','bicycle:left','act')+
  button('Clear the way · both','bicycle:both','act')+(prefs.voice?button('Hear Ruth','bicycle:lesson','act primary'):'')+'</section>':'')+
 (e.id===schoolModelId&&schoolBench()?'<section id="school-balance">'+schoolBalancePanel()+'</section>':'')+
 (yardBellRecord(e)?button('Hear this beam','yardbell:beam','act'):'')+
 (e.id===greyfinProofId?'<section id="flyleaf">'+greyfinBookPanel()+'</section>':'')+
 (e.id===willowScaleId?'<section id="willow-balance">'+willowScalePanel()+'</section>':'')+
 (e.id===shoeDrawingId&&shoeEdition()?button('Turn the drawing over','eyelet:turn','act primary'):'')+
 (e.id===couplingCardId?'<section id="shift-card">'+couplingCardControls()+'</section>':'')+
 (e.id===reliefStubId?button('Turn the stub over','weigh:turn','act primary'):'')+
 (e.id===glassDeckId&&p.lastOrders?.ending?orderMixer(p.lastOrders):'')+
 (e.id===lampProofId&&p.thirdLamp?.ending?lampProof(p.thirdLamp):'')+
 (e.type==='artifact'&&e.id===wardSpool.id?'<section id="ward-roll">'+wardTranscript()+'</section>':'')+
 (drawing?button('Turn the drawing over','bellmail:turn-chart','act')+
 '<details class="mine-watch-roll"><summary>Read the inscription</summary><p>'+salInscription().join(' ')+'</p></details>':'')+(e.id===watchCard.id&&hasWatchCard()?'<section id="watch-card-actions">'+watchCardActions()+'</section>':'')+(e.id===kezTicket.id?button('Turn the ticket over','ticket:turn','smallBtn'):e.id===lastCarLog.id?button('Turn the log over','lastcar:turn','smallBtn'):'')+
 '<h3>Rook’s notes</h3><p'+(e.id===shoeDrawingId?' id="shoe-note" aria-live="polite"':e.id===reliefStubId?' id="fare-note" aria-live="polite"':e.id===willowScaleId?' id="brass-note"':e.id===greyfinProofId?' id="flyleaf-note" aria-live="polite"':e.id===kezTicket.id?' id="ticket-note" aria-live="polite"':e.id===schoolModelId?' id="school-note"':e.id==='bunk-hook'?' id="hook-note" aria-live="polite"':'')+'>'+esc(notebookNote(e))+'</p>':school?swimLog():'')+
 cedarNotebookPrint(e)+shipRecordButton(e)+recoveryNotebook(e)+watchNotebook(e)+
 (e.type==='artifact'&&(e.id===lastCarEvidence()||e.id===lastCarLog.id&&p.lastCar?.matched)?'<section id="last-car">'+lastCarContents()+'</section>':'')+
 (e.id===watchCard.id&&hasWatchCard()?bellLandingCard()+bellMailArchive():'')+
 (e.id==='night-cylinder'&&cylinderState()?cylinderPanel(cylinderState()):'')+
 (e.id==='veil-badge'&&coatState()?coatStrip(coatState()):'')+
 pumpArchive(e)+(e.sortingOffice?birthdayOffice():'')+patrolMailArchive(e)+(e.ondaChart?easternChart(e.ondaChart):'')+silverRollCard(e)+notebookMarketReport(e)+scannedFittings(e)+(e.bellStation&&e.oreChart?hollisChartPlot(e.oreChart,true):'')+(e.bellStation?bellLandingCard()+bellMailArchive()+mineWatchNotes(e):'')+freightCorrespondence(e)+(wares(e.type)?'<p>'+esc(infoFor(e.type,wares(e.type)[e.id]))+'</p>':'')+'</article></div>';
 shell('Pilot log','Rook’s notebook',body);frameNotebookEntry(e);mountViewer(e);
 // Direct links from mail and evidence can select an artifact several
 // screens down. Move just the list, leaving the viewer at its own scroll.
 if(e.type==='artifact'){
  const list=$('.notebook-layout .catalogList'),row=list?.querySelector?.('.catalogItem.active');
  if(row&&list.scrollHeight>list.clientHeight)
   list.scrollTop+=Math.max(0,row.getBoundingClientRect().bottom-list.getBoundingClientRect().bottom);
 }
}
function isLanternNotebookEntry(e){
 return e.type==='station'&&e.system==='Magellan'&&e.name==='Mactan Base'&&p.wayfarerSurvey;
}
function notebookModel(e,r){
 if(e.id===greyfinProofId&&greyfinPages())return {key:greyfinProofId+greyfinEdition(),mesh:Landmarks.greyfinProof(greyfinEdition()),extra:readGreyfinProof,mode:33,desk:true,depthTest:true,fitOrbit:true,fov:.40};
 if(e.id===glassDeckId)return glassDeckModel(r);
 if(e.id===schoolModelId&&schoolBench())return schoolBalanceModel(r);
 if(e.type==='artifact'&&e.id===wardSpool.id)return wardMagazine(r);
 if(e.id===lampProofId&&p.thirdLamp?.ending)return lampProofModel(r);
 if(e.id===salChart.id&&salDrawing()){
  const kind=p.bellPost.chart;
  return {key:salChart.id+'-'+kind,mesh:Landmarks.salChart(kind),mode:33,desk:true,depthTest:true,fitOrbit:true,fov:.40};
 }
 if(e.id===watchCard.id&&hasWatchCard()){
  const mask=watchCardMask();
  return {key:watchCard.id+'-'+mask,mesh:Landmarks.watchCard(mask),extra:readWatchLines,mode:33,desk:true,depthTest:true,fitOrbit:true,fov:.40};
 }
 if(e.id===lastCarLog.id)return {key:lastCarLog.id,mesh:Landmarks.havenBrakeLog(),mode:33,desk:true,depthTest:true,fitOrbit:true,fov:.40};
 if(e.id===cycleStudy&&p.bicycle?.ending)return bicycleStudy(r);
 if(e.id===quayCheckId)return {key:quayCheckId,mesh:Landmarks.quayCheck(e),mode:35,desk:true,depthTest:true,fitOrbit:true};
 if(e.id===kezTicket.id)return {key:kezTicket.id,mesh:Landmarks.kezTicket(),mode:33,desk:true,depthTest:true,fitOrbit:true,fov:.40,extra:readTicketStamp};
 if(e.id==='night-plates'&&nightClassState()){
  const mark=nightClassState().window;
  return {key:'night-plates-'+mark,mesh:Landmarks.nightPlates(mark),mode:35,desk:true,depthTest:true,fitOrbit:true};
 }
 if(e.id==='bunk-hook')return {key:'bunk-hook',mesh:Landmarks.bunkHook(),mode:35,desk:true,depthTest:true,fitOrbit:true,extra:readHookStamp};
 if(e.id==='haven-cup')return {key:'haven-cup',mesh:Landmarks.havenCup(),mode:38,depthTest:true,desk:true,fitOrbit:true};
 if(e.id===shoeDrawingId&&shoeEdition())return {key:shoeDrawingId+'-'+shoeEdition(),mesh:Landmarks.shoeDrawing(shoeEdition()),mode:33,depthTest:true,desk:true,fitOrbit:true,fov:.24,extra:readShoeDrawing};
 if(e.id===couplingCardId&&hasCouplingCard())return {key:couplingCardId,mesh:Landmarks.couplingCard(),mode:33,depthTest:true,desk:true,fitOrbit:true,fov:.40};
 if(e.id===reliefStubId&&carriesReliefStub())return {key:reliefStubId,mesh:Landmarks.reliefStub(),mode:33,depthTest:true,desk:true,fitOrbit:true,fov:.24,extra:readReliefStub};
 if(e.id===willowScaleId)return willowScaleModel(r);
 if(e.id==='night-cylinder'&&cylinderState()){
  const call=knockState().call,seam=winterOrder().use==='school';
  const {frame,drum,hammers}=Landmarks.nightCylinder(cylinderScore(),seam);
  const motion={angle:0},key='cylinder-'+call+'-'+seam;
  return {key,mesh:frame,mode:35,desk:true,fitOrbit:true,cylinder:motion,
   extra:()=>{
    const now=performance.now(),angle=cylinderAngle(motion,now);
    r.mesh(key+'-drum',drum,[0,0,0],1,cylinderAxes(angle),35);
    for(let i=0;i<6;i++){
     const bank=i<3?0:1,side=bank?-1:1,offset=[(2.5-i)*.25,.547,.335*side];
     const angle=cylinderHammer(motion,now,i)*side;
     r.mesh('windup-hammer-'+bank,hammers[bank],offset,1,cylinderAxes(angle),35);
    }
   }};
 }
 if(e.id==='winter-ring'){
  const seam=winterOrder()?.use==='school';
  return {key:'winter-ring-'+seam,mesh:Landmarks.winterRing(seam),mode:35,desk:true,fitOrbit:true};
 }
 if(e.id==='veil-badge'){
  const badge=coatState(),outside=badge?.side==='outside';
  // Bound the mesh cache. The log retains the full, unrounded dose.
  const tint=Math.round(8*Math.min(1,(badge?.loss||0)/60));
  return {key:'veil-badge-'+outside+'-'+tint,mesh:Landmarks.passageBadge(outside,tint),mode:35,desk:true,fitOrbit:true};
 }
 if(e.id==='onda-pass')return {key:'onda-pass',mesh:Landmarks.nightGatePass(),mode:36,desk:true,depthTest:true,size:1,position:[0,0,0]};
 if(e.id==='heron-slip')return {key:'heron-slip-'+p.yardPromise,mesh:Landmarks.heronSlip(p.yardPromise==='roll'),mode:36,desk:true,depthTest:true,size:1,position:[0,0,0]};
 if(e.id==='night-brass')return {key:'night-brass',mesh:Landmarks.payTokens(),mode:35,desk:true,size:1.12,position:[0,0,0]};
 if(e.id==='voss-docket'){
  const tally=p.docketCustody==='tally';
  return {key:tally?'blue-docket-tally':'blue-docket',mesh:Landmarks.vossDocket(tally),mode:33,desk:true,depthTest:true,fitOrbit:true,fov:.40};
 }
 if(e.sortingOffice){
  const position=[0,-.27,0],size=.09,texture='art/material-hull.webp';
  return {key:'sorting-office',mesh:Landmarks.sortingOffice(),size,position,texture,
   extra:()=>r.mesh('mail-train',Landmarks.mailTrain,position,size,V.basis(gameClock*.19),0,'#ffffff',texture)};
 }
 if(e.builtGateId){
  const size=4.4/935,position=[0,0,124*size];
  const loadout=builtGateCharts[e.system]?.find(row=>row[1]===e.builtGateId)?.[4];
  const solar={builtGate:{id:e.builtGateId,loadout},fittingHealth:p.builtGateCases?.[e.builtGateId]?.health,pos:position,builtScale:size,yaw:0,pitch:0,roll:0};
  return {mesh:Models.builtGate('body'),size,position,fieldOnly:true,extra:()=>drawBuiltGate(solar,r,gameClock)};
 }
 if(e.plasmaFeed)return {mesh:Landmarks.plasmaGenerator(),size:.032};
 if(e.cityGun!=null){
  const size=.005,platform={...e,spherePart:'cityGun',scale:1,pos:[0,0,0]};
  const visitor={mesh:(key,make,pos,k,basis,...material)=>r.mesh(key,make,V.mul(pos,size),k*size,basis,...material),
   glow:(pos,color,k)=>r.glow?.(V.mul(pos,size),color,k*size)};
  return {mesh:cityPlatformMesh(),size,position:platform.pos,fieldOnly:true,extra:()=>drawSpherePart(platform,visitor,gameClock)};
 }
 if(e.veil19Star!=null){
  const star=veil19Suns[e.veil19Star];return {key:star.name,mesh:veil19Photosphere(star),size:2,position:[0,0,0],mode:28};
 }
 if(e.gammaStar)return {key:'Twin Beacon '+e.gammaStar,mesh:gammaPhotosphere(e.gammaStar),size:2,position:[0,0,0],mode:28};
 if(e.ashwick)return {key:ashwick.name,mesh:ashwickMesh(),size:2,position:[0,0,0],mode:28};
 if(e.daybell)return {key:daybell.name,mesh:daybellMesh(),size:2,position:[0,0,0],mode:28};
 if(e.texasSun)return {key:'Cinder Reach photosphere',mesh:texasPhotosphere(),size:2,position:[0,0,0],mode:28};
 if(e.neutronStar)return {mesh:r.sphere,fieldOnly:true,size:.35,position:[0,0,0],extra:()=>drawRift41Star(r,[0,0,0],.35,gameClock)};
 if(e.type==='capital'&&(e.design==='helmstead'||e.model===36&&e.name==='CNS Helmstead')){
  const hull=Models.helmstead(),box=contactTree(hull),size=2.5/box.radius,position=V.mul(V.mix(box.lo,box.hi,.5),-size);
  const ship={helmstead:true,recoveryCapital:true,pos:position,scale:size,yaw:0,pitch:0,roll:0,fittingHealth:e.fittingHealth};
  return {mesh:hull,key:'helmstead',size,position,texture:'art/material-hull.webp',extra:()=>visitTidalGuns(ship,r)};
 }
 if(e.type==='capital'&&(e.design==='cedarDestroyer'||e.name==='JFS Crown Finch'&&e.model===37)){
  const hull=Landmarks.cedarDestroyer(),bounds=contactTree(hull),size=1.04,position=V.mul(V.mix(bounds.lo,bounds.hi,.5),-size);
  const actor={cedarDefense:true,expeditionRole:'escortCruiser',pos:position,scale:size,yaw:0,pitch:0,roll:0};
  return {mesh:hull,key:'crown-finch',size,position,texture:'art/material-hull.webp',extra:()=>visitCedarGunTurrets(actor,r)};
 }
 if(e.alborada)return {mesh:Landmarks.alborada(),key:'notebook-alborada',mode:21,size:.0044};
 if(e.foundryBattery){
  const size=1.35,hull=Landmarks.foundryBattery(),actor={...e,pos:[0,0,0],scale:size,yaw:0,pitch:0,roll:0,
   batteries:hull.seats.map(s=>V.unit([s[0],s[1]*.45,s[2]]))};
  return {key:'foundry-battery',mesh:hull,size,position:actor.pos,extra:()=>drawDefenseBattery(actor,r,gameClock)};
 }
 if(e.arrayInstallation){
  const actor={...e,pos:[0,0,0],scale:1.65,yaw:0,pitch:0,roll:0};
  return {mesh:e.yardBattery?Landmarks.yardBattery():Landmarks.collectionStation(),size:1.65,position:actor.pos,fieldOnly:true,extra:()=>visitArrayHardware(actor,r,gameClock)};
 }
 if(e.veilPart){
  const mesh=veilSolidMesh(e.veilPart),tree=contactTree(mesh),size=4.4/Math.max(...V.sub(tree.hi,tree.lo)),position=V.mul(V.mix(tree.lo,tree.hi,.5),-size);
  // A long hull plate can be closer on average than a pane at its far end.
  // Resolve fitted windows and pipework at each pixel on the software path.
  return {mesh,size,position,fieldOnly:true,depthTest:!!mesh.canvasDepth,extra:()=>visitVeilSolid({...e,pos:position,scale:size},(key,m,pos,basis,k)=>r.mesh(key,m,pos,k,basis,17),gameClock)};
 }
 if(e.cedarRetreat){
  const port={...e,kind:'station',pos:[49,-1849,-31],yaw:-71*Math.PI/180,pitch:0,roll:2*Math.PI/180},basis=V.basis(port.yaw,port.pitch,port.roll),b=berthFrame(port);
  const size=.0038,visitor={mesh:(key,build,pos,k,axes,...mat)=>r.mesh(key,build,V.mul(V.add(pos,[0,310,0]),size),size*k,axes,...mat)};
  return {mesh:Landmarks.arch(),fieldOnly:true,size,position:[0,0,0],extra:()=>{
   visitCedarRetreat(port,visitor,basis);visitor.mesh(b.key,b.mesh,b.mouth,b.scale,b.basis,9);
   shutterLeaves(port,b,(mesh,pos,axes,k)=>visitor.mesh('cedar-book-shutter',()=>mesh,pos,k,axes,9));
  }};
 }
 if(e.saffronTerminal){
  const spec=saffronHarbors[e.saffronTerminal-1],size=3/spec.radius,entity={...e,pos:[0,0,0],yaw:0,pitch:0,roll:0};
  const visitor={mesh:(key,build,pos,k,axes,...mat)=>r.mesh(key,build,V.mul(pos,size),k*size,axes,...mat)};
  return {mesh:Landmarks.saffronHarbor(spec),size,position:[0,0,0],fieldOnly:true,extra:()=>visitSaffronTerminal(entity,visitor,gameClock)};
 }
 if(e.claimTrain||e.freightPods||e.prisonBatteries||e.custodyCarrier||e.ironmereOrbital||e.evacTransport||e.asterTrade){
  const gun=e.custodyCarrier||e.ironmereOrbital?e.turretLoadout[0]:U.guns.findIndex(w=>w.registry===(e.claimArmored?'Adv. Starbeam Turret':'Freight train turret')),scale=e.freightPods||e.prisonBatteries||e.custodyCarrier||e.ironmereOrbital||e.evacTransport||e.asterTrade?e.scale:e.claimArmored?15:32,size=(e.prisonBatteries ? .78 : 1.7)/scale;
  const turrets=e.turretLoadout??[...Array(6).fill(gun),...(e.claimArmored?Array(3).fill(U.guns.findIndex(w=>w.registry==='Starbeam Turret')):[])];
  const train={...e,kind:'traffic',id:-1,pos:[0,0,0],yaw:0,pitch:0,roll:0,scale,gunSlots:0,gunIndex:gun,turretLoadout:turrets};
  const visitor={mesh:(key,build,pos,k,axes,...mat)=>r.mesh(key,build,V.mul(pos,size),k*size,axes,...mat)};
  return {key:e.prisonBatteries?'cinder-transport':'notebook-freighter-'+e.model,mesh:e.prisonBatteries?Landmarks.prisonTransport():shipMesh(e.model),size:scale*size,position:[0,0,0],extra:()=>visitNpcEquipment(train,visitor)};
 }
 if(isWalkerRig(e)){
  const size=e.walkerPlatform?.048:e.cutterSeats?.022:.031,entity={...e,pos:[0,0,0],scale:1,yaw:0,pitch:0,roll:0};
  const visitor={mesh:(key,build,pos,k,axes,...material)=>r.mesh(key,build,V.mul(V.add(pos,[0,0,e.cutterSeats?48:0]),size),k*size,axes,...material)};
  return {mesh:e.walkerPlatform?Landmarks.walkerServiceDeck():Landmarks.walkerMiner(e.walkerRig,e.saffronStacked),size,position:[0,0,0],fieldOnly:true,extra:()=>visitWalkerRig(entity,visitor,V.basis(),gameClock)};
 }
 // Early notebook entries kept only the installation name and survey flag.
 const oldRock=e.iceBattery?'ice':e.verdantBattery&&e.name.startsWith('Verdant lookout')?'ore':null;
 if(e.newgatePost||e.verdantBattery&&(/^(Construction|Beryllium) guard /.test(e.name))){
  const size=.15,serial=e.newgatePost?Number(e.name.split(' ').at(-1)):0,platform={newgatePost:e.newgatePost,companyPlatform:serial,pos:[0,0,0],yaw:0,pitch:0,roll:0};
  const visitor={mesh:(key,make,pos,k,axes,...material)=>r.mesh(key,make,V.mul(pos,size),k*size,axes,...material)};
  return {mesh:Landmarks.companyPlatform(serial),size,position:[0,0,0],fieldOnly:true,extra:()=>visitCompanyPlatform(platform,visitor,gameClock)};
 }
 if(e.rockPlatform||oldRock){
  const type=e.rockPlatform||oldRock,serial=e.rockSerial||Number(e.name.split(' ').at(-1)),size=.08;
  const entity={rockPlatform:type,rockSerial:serial,shelfBattery:true,pos:[0,0,0],scale:1,yaw:0,pitch:0,roll:0};
  const visitor={mesh:(key,build,pos,scale,axes,...material)=>r.mesh(key,build,V.mul(pos,size),scale*size,axes,...material)};
  return {mesh:Landmarks.rockEmplacement(type,serial).skin,size,position:[0,0,0],fieldOnly:true,
   extra:()=>visitRockEmplacement(entity,visitor,V.basis(),gameClock)};
 }
 if(isGasRefinery(e)){
  const size=2.5/(e.winterRig?395:330),port={...e,id:-1,kind:'station',pos:[0,0,0],scale:1,yaw:0,pitch:0,roll:0};
  const visitor={mesh:(key,build,pos,k,axes,...material)=>r.mesh(key,build,V.mul(pos,size),k*size,axes,...material)};
  return {mesh:e.winterRig?Landmarks.winterGasHull(true):Landmarks.veil19Miner(true),size,position:[0,0,0],fieldOnly:true,extra:()=>visitVeil19Miner(port,visitor,V.basis())};
 }
 if(e.rift5Docks){
  const spec=prepareRift5Docks(e.rift5Docks),size=2.5/spec.radius;
  const port={...e,id:-1,kind:'station',pos:[0,0,0],r:spec.radius,scale:1,yaw:0,pitch:0,roll:0};
  const visitor={mesh:(key,build,pos,k,axes,...material)=>r.mesh(key,build,V.mul(pos,size),k*size,axes,...material)};
  return {mesh:Landmarks.rift5Base(e.rift5Docks,'ice'),size,position:[0,0,0],fieldOnly:true,extra:()=>visitRift5Base(port,visitor,V.basis())};
 }
 if(e.lensDocks){
  const size=.014,port={...e,id:-1,kind:'station',pos:[0,0,0],r:lensBaseTypes[e.lensDocks].radius,scale:1,yaw:0,pitch:0,roll:0};
  const visitor={mesh:(key,build,pos,k,axes,...material)=>r.mesh(key,build,V.mul(pos,size),k*size,axes,...material)};
  return {mesh:Landmarks.lensFragment(e.lensDocks),size,position:[0,0,0],fieldOnly:true,extra:()=>visitLensBase(port,visitor,V.basis())};
 }
 if(e.shelfBattery||e.shelfBerth){
  const base=!!e.shelfBerth,size=e.furnaceWatch?.018:base?.014:.105,entity={...e,kind:base?'station':'traffic',r:base?215:32,scale:1,pos:[0,0,0],yaw:0,pitch:0,roll:0};
  const visitor={mesh:(key,build,pos,scale,axes,...material)=>r.mesh(key,build,V.mul(pos,size),scale*size,axes,...material)};
  return {mesh:e.furnaceWatch?Landmarks.furnaceWatch(e.furnaceWatch).skin:Landmarks.gloamingShell(base),size,position:[0,0,0],fieldOnly:true,extra:()=>{
   visitShelfWorks(entity,visitor,V.basis(),gameClock);
   if(base){const b=berthFrame(entity);visitor.mesh(b.key,b.mesh,b.mouth,b.scale,b.basis,9);
    shutterLeaves(entity,b,(mesh,pos,axes,n)=>visitor.mesh('shelf-book-shutter',()=>mesh,pos,n,axes,9))}
  }};
 }
 if(e.slateLanding||e.hollowRelay||e.verdantGate||e.silverSpire||e.brassSpire||e.badlandsQuay||e.amberRest){
  const scale=e.silverSpire ? .017 : e.brassSpire||e.badlandsQuay||e.amberRest ? .014 : e.verdantGate ? .016 : .026,port={...e,kind:'station',pos:[0,0,0],r:e.silverSpire?228:e.badlandsQuay?266:e.amberRest?242:e.brassSpire?238:e.verdantGate?200:125,yaw:0,pitch:0,roll:0},b=berthFrame(port);
  const visitor={mesh:(key,build,pos,size,basis,...material)=>r.mesh(key,build,V.mul(pos,scale),size*scale,basis,...material)};
  return {mesh:e.badlandsQuay?Landmarks.badlandsRock():e.amberRest?Landmarks.amberRock():e.silverSpire?Landmarks.silverOutcrop():e.brassSpire?Landmarks.spireRock():e.slateLanding?Landmarks.slateLandingWorks():e.verdantGate?Landmarks.verdantColony():Landmarks.hollowProcessingWorks(),size:scale,position:[0,0,0],fieldOnly:true,extra:()=>{
   (e.badlandsQuay?visitBadlandsQuay:e.amberRest?visitAmberRest:e.silverSpire?visitSilverSpire:e.brassSpire?visitBrassSpire:e.slateLanding?visitSlateLanding:e.verdantGate?visitVerdantGate:visitHollowRelay)(port,visitor,V.basis(),gameClock);visitor.mesh(b.key,b.mesh,b.mouth,b.scale,b.basis,9);
   shutterLeaves(port,b,(mesh,pos,basis,size)=>visitor.mesh(mesh.doorKey||'juniper-book-shutter',()=>mesh,pos,size,basis,9));
  }};
 }
 if(isLanternNotebookEntry(e)){
  const scale=.014,port={kind:'station',lanternMine:true,pos:[0,0,0],r:200,scale:18,yaw:0,pitch:0,roll:0},berth=berthFrame(port);
  const visitor={mesh:(key,build,pos,size,basis,...material)=>r.mesh(key,build,V.mul(pos,scale),size*scale,basis,...material)};
  return {mesh:Landmarks.lanternWorks(),size:scale,position:[0,0,0],fieldOnly:true,extra:()=>{
   visitLanternMine(port,visitor,V.basis(),gameClock);visitor.mesh(berth.key,berth.mesh,berth.mouth,berth.scale,berth.basis);
   shutterLeaves(port,berth,(mesh,pos,basis,size)=>visitor.mesh('lantern-book-shutter',()=>mesh,pos,size,basis));
  }};
 }
 const item=wares(e.type)?.[e.id];let mesh,mode=0,texture=null;
 if(e.type==='ship'){
  mesh=shipMesh(item.model,item.livery);
  const finish=e.id===p.ship?pilotHullFinish():e.hullFinish;
  if(finish&&mesh.wearFaces)mode={mode:0,hullFinish:finish};
 }
 else if(e.type==='vessel'){
  mesh=shipMesh(e.model,e.paint);
  if(mesh.wearFaces)mode={mode:0,hullFinish:e.hullFinish};
 }
 else if(e.type==='encounterHull')mesh=shipMesh(e.model);
 else if(e.type==='gun'&&(item===sphereTowerGuns.wall||item===sphereTowerGuns.city)){mesh=Landmarks.choirGunEmitter();mode=7;texture='art/material-choir.webp'}
 else if(e.type==='gun'||e.type==='launcher')mesh=Items.weapon(item);
 else if(e.type==='goods')mesh=Items.commodity(item);
 else if(e.id==='golden-anchor-panels'){mesh=Landmarks.senetPanels();mode=13;texture='art/material-canyon.webp'}
 else if(e.id==='greyhaven-tool-tin'){mesh=Landmarks.tobinTin('box');mode=17}
 else if(e.id==='lantern-ejector-seat'){mesh=Landmarks.lanternSeat();mode=17}
 else if(e.id==='kez-stone'){mesh=Landmarks.kezStone();mode=44}
 else if(e.type==='artifact')mesh=Items.commodity({name:e.name,artifact:true});
 else if(e.type==='consignment')mesh=e.criticalId?Landmarks.criticalCase(e.criticalId):e.shape==='assay'?Landmarks.assayBottle():e.shape==='disposal'?disposalMesh(e.variant):e.shape==='drum'?Landmarks.dispatchDrum():e.shape==='pod'?Landmarks.rescuePod():e.shape==='timing'?Landmarks.timingRecorder():Landmarks.recoveryCase(e.variant);
 else if(e.type==='installation')mesh=e.iceBattery||e.verdantBattery||e.spireBattery?Landmarks.yardBattery():e.variant===3?Landmarks.brokenDepot(-1):strikeCoreMesh(e.variant);
 else if(e.type==='capital'&&e.design==='division'){mesh=Landmarks.veilFlagship(e.name);mode=18}
 else if(e.type==='capital')mesh=({sundial:Landmarks.sundial,choirGunboat:Landmarks.choirGunboat,choir:/gunboat/i.test(e.name)?Landmarks.choirGunboat:Landmarks.choirLaunchVessel,prison:Landmarks.prisonTransport,flag:Landmarks.margravine,gunboat:()=>Landmarks.directorateGunboat(e.name)}[e.design]||(()=>shipMesh(e.model)))();
 else if(e.type==='cartridge')mesh=cartridgeMesh(cartridges.get(e.id));
 else if(e.type==='hardware')mesh=Items.hardware(notebookHardware(e),e.hardwareType);
 else if(e.type==='planet'){mesh=r.sphere;mode=1;texture=planetSurfacePath(e,e.system)}
 else if(e.type==='station'&&e.recoveryFerry){mesh=Models.recoveryFerry();mode=21}
 else if(e.type==='station'&&!e.carrier&&e.name.startsWith('Battleship '))mesh=shipMesh(e.name==='Battleship Night Ferry'?37:36);
 else if(e.type==='station')mesh=e.prisonWard?Landmarks.prisonWard():isResearchBerth(e)?Landmarks.researchLab(false):e.bellStation?Landmarks.bellOreWorks():e.yardGantry?Landmarks.quietLandingYard():e.wick?Landmarks.wickSurvey():e.beckford?Landmarks.collectionStation(-1):e.carrier?shipMesh(e.model):Models.station(e.model);
 else if(e.havenSection){mesh=havenMesh(e);mode=23}
 else if(e.type==='wreck')mesh=e.naritaMask!==undefined?Landmarks.coldStore(depotRackMesh(e,e.naritaMask)):e.texasDepot?Landmarks.coldStore(e.rackOpen?'frame':'loaded'):e.foundryPart?Models.transportPart(e.model,e.foundryPart,e.paint):e.burialSerial?dawnWreckHull(e):e.supplyArm?Landmarks.abandonedLoadingArm():e.collectorFragment?Landmarks.collectionStation(-1):shipMesh(e.model);
 else if(e.type==='lane')mesh=e.texasRing?Landmarks.texasRelay():Models.tradeLane();
 else if(e.type==='hole'){mesh=r.sphere;mode=1;texture='art/sky-plasma.webp'}
 else if(e.choirGate){mesh=Models.choirGate();mode=7;texture='art/material-choir.webp'}
 else mesh=Models.gate();
 const {lo,hi}=contactTree(mesh),center=V.mix(lo,hi,.5),scale=4.4/Math.max(.01,...V.sub(hi,lo));
 if(e.foundryPart&&e.hullFinish)mode={mode:0,hullFinish:e.hullFinish};
 const view={mesh,key:'notebook-'+JSON.stringify([e.type,e.id])+((wreckTrainPods(e)||e.texasDepot)?(e.rackOpen?'-empty':'-loaded'):''),size:scale,position:V.mul(center,-scale),mode,texture};
 if(e.type==='planet')view.globe=true;
 if(e.recoveryFerry){
  view.key+='-ventral';
  const port={...e,kind:'station',model:37,scale:1,r:242,pos:[0,0,0],yaw:0,pitch:0,roll:0,tidalGuns:true,fittingHealth:e.ferryCases},b=recoveryFerryFrame(port);
  const visitor={mesh:(key,build,pos,k,basis,...mat)=>r.mesh(key,build,V.add(view.position,V.mul(pos,scale)),k*scale,basis,...mat)};
  view.extra=()=>{
   visitor.mesh(b.key,b.mesh,b.mouth,1,b.basis,9);
   recoveryFerryShutters(port,b,(mesh,pos,basis,k)=>visitor.mesh(mesh.doorKey,()=>mesh,pos,k,basis,9));
   visitTidalGuns(port,visitor);
  };
 }
 if(e.naritaMask!==undefined)view.key+='-bays-'+e.naritaMask;
 if(e.type==='vessel'){
  const actor={...e.fit,model:e.model,pos:[0,0,0],yaw:0,pitch:0,roll:0},ratio=scale/actor.scale;
  view.key+='-'+(e.paint||'stock');
  view.extra=()=>visitNpcEquipment(actor,{
   mesh:(key,build,pos,size,basis)=>r.mesh(key,build,V.add(view.position,V.mul(pos,ratio)),size*ratio,basis)
  },e.fit);
 }
 if(e.id==='greyhaven-tool-tin'){
  view.extra=()=>{
   for(const [part,at,basis] of [['nameplate',[0,0,0],V.basis()],['receipt',[0,0,0],V.basis()],['tray',[0,.081,0],V.basis()],
     ['lid',[0,.144,-.133],V.basis(0,1.91)],['latch',[.270,.124,.084],V.basis(Math.PI/2,-1.22)]]){
     r.mesh('Apprentice tin '+part,()=>Landmarks.tobinTin(part),V.add(view.position,V.mul(at,scale)),scale,basis,17);
   }
  };
 }
 if(e.id==='golden-anchor-panels'){view.raking=true;view.desk=true}
 if(e.id==='kez-stone'){view.fov=.34;view.fitOrbit=true;view.depthTest=true}
 const lighter=e.type==='wreck'&&e.outerWreck&&Models.names[e.model]==='Armored Transport'&&wreckSurveySite(e)?.turret;
 if(lighter||e.walkerWreck||e.fixedTurrets||wreckTrainPods(e)||strippedWreck(e)){
  const site=castawayFrame(e)?{gun:dawnBurialShips[e.burialSerial-1][3]}:e.walkerWreck?walkerWrecks[e.burialSerial-1]:wreckSurveySite(e),physical=site.scale||pilotHullScale,ratio=scale/physical;
  const actor={...e,pos:[0,0,0],scale:physical,burialWeapon:site.gun||site.turret?.[0]||site.cargo?.[0],salvaged:e.rackOpen};
  if(lighter){
   // Earlier survey notes predate the rack flag. The hold ledger survives
   // departure from this system and distinguishes opened from intact hulls.
   actor.rackOpen=actor.salvaged=!!(e.rackOpen||graveState(e)?.open||p.discovered?.[e.system+'/'+e.name]);
  }
  const fittings=render=>drawWreckFittings(actor,{cam:{eye:[0,0,0]},
   mesh:(key,build,pos,k,axes,...mat)=>render(key,build,V.add(view.position,V.mul(pos,ratio)),k*ratio,axes,...mat)},V.basis());
  view.mode=22;view.extra=()=>fittings((...args)=>r.mesh(...args));
  if(lighter)view.inspectionParts=fittings;
 }
 if(e.gasGiant){
  view.size*=.55;view.extra=()=>drawVesperRings({pos:view.position,r:view.size,polarBasis:vesperPole},r);
 }
 if(e.iceBattery||e.verdantBattery||e.spireBattery)view.extra=()=>drawDefenseBattery({pos:view.position,scale:view.size,yaw:0,pitch:0,roll:0,yardBattery:true},r,gameClock);
 if(e.type==='ship'&&e.id===p.ship){
  const ratio=scale/pilotHullScale;
  // The bow coupling and fitted racks can extend well past the bare
  // hull. Frame them with the same transform used by the actual draw.
  if(ship().mooring){
   const nose=freightSocket(ship()).reach*ratio+view.position[2];
   const tail=contactTree(mesh).lo[2]*scale+view.position[2];
   view.position[2]-=(nose+tail)/2;
  }
  view.inspectionParts=(render,fitting)=>visitPlayerEquipment({pos:[0,0,0],direction:V.basis()},{
   fitting,
   mesh:(key,build,pos,size,basis)=>render(key,build,V.add(view.position,V.mul(pos,ratio)),size*ratio,basis)
  });
  view.extra=()=>view.inspectionParts((...args)=>r.mesh(...args));
 }
 if(['gate','lane','hole'].includes(e.type)){
  const destination=e.type==='hole'?notebookHoleDestination(e):e.destination;
  const passage={kind:e.type,id:1,system:e.system||e.id?.[0],destination,pos:[0,0,0],scale:e.type==='hole'?.14:scale};
  view.fieldOnly=e.type==='hole';view.extra=()=>renderGateField(passage,r,gameClock);
 }
 if(e.type==='installation'&&e.variant===3){
  view.fieldOnly=true;view.extra=()=>visitStrikeCore({variant:3,pos:[0,0,0],scale:scale*.63,siteKey:e.name},(key,part,pos,basis)=>r.mesh(key,part,pos,scale*.63,basis));
 }
 if(e.type==='station'&&!e.carrier&&!e.name.startsWith('Battleship ')&&!e.yardGantry&&!e.bellStation&&!e.wick&&!e.beckford){
  const port={...e,kind:'station',pos:view.position,scale};
  view.extra=()=>{const car=galleryCarPose(port,gameClock);if(car)r.mesh('gallery-car',Models.galleryCar,car.pos,car.scale,car.basis)};
 }
 if(e.type==='station'&&(e.yardGantry||e.bellStation||e.wagerShip||isResearchBerth(e))){
  const port={...e,kind:'station',pos:[0,0,0],scale:1,r:1/.68,yaw:0,pitch:0,roll:0};
  const parts=[];berthBodyContact(port,(part,pos,basis,size)=>{parts.push({part,pos,basis,size});return null});
  if(e.shipyardHub){
   const frame=berthFrame(port);
   parts.push({part:frame.mesh(),pos:frame.mouth,basis:frame.basis,size:frame.scale});
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   for(const {part,pos,basis,size} of parts){
    const bounds=contactTree(part);
    for(const x of [bounds.lo[0],bounds.hi[0]])for(const y of [bounds.lo[1],bounds.hi[1]])for(const z of [bounds.lo[2],bounds.hi[2]]){
     const corner=mountToWorld([x,y,z],pos,basis,size);
     for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],corner[i]);hi[i]=Math.max(hi[i],corner[i])}
    }
   }
   view.size=4.4/Math.max(...V.sub(hi,lo));view.position=V.mul(V.mix(lo,hi,.5),-view.size);
  }
  view.fieldOnly=true;view.extra=()=>parts.forEach(({part,pos,basis,size},i)=>r.mesh(view.key+i,part,V.add(view.position,V.mul(pos,view.size)),size*view.size,basis));
 }
 return view;
}
