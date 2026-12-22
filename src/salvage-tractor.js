'use strict';
const tractorReach=1500,tractorReachSpeed=2000,tractorColor='#b3b3ff';
const looseCargoFields=['good','assaySource','amount','cargoAge','unitPaid','repairSupply','equipmentIndex','weaponWear','furnaceVein','frontierPrize','rellTurret','blastHitPoints','dallasTow','scavengerSeekers'];
function ordinarySalvage(e){
 return e?.kind==='salvage'&&!e.mission&&e.burialSlot===undefined&&
  (!!e.good||Number.isInteger(e.equipmentIndex)||!!e.repairSupply);
}
// Loose commercial lots use the original seven crate liveries. The stamp and
// worn edges belong to this particular canister and survive a partly hauled save.
const looseCasePaint={
 '#547a9e':['Optical Chips','Mining Machinery','Construction Machinery','Engine Components','Gate/Lane Parts'],
 '#637f66':['Basic Alloy','Super Alloy','High-Temperature Alloy','Superconductors','Hull Panels','Polymers'],
 '#c3a259':['Toxic Waste','MOX'],
 '#9c574b':['Alien Organisms','Food Rations','Luxury Food','Pharmaceuticals','Consumer Goods','Luxury Consumer Goods','Cardamine','Artifacts'],
 '#808993':['Gold','Silver','Niobium','Diamonds','Optronics','Light Arms'],
 '#c8c7b8':['Oxygen','Water','H-Fuel','Terraforming Gases']
};
const enamelByGood=new Map(Object.entries(looseCasePaint).flatMap(([color,names])=>names.map(name=>[name,color])));
function looseCaseFinish(e){return (e.caseFinish??e.id)&7}
function looseCaseBasis(finish,t){return V.basis(t*.22+finish*.72,.5,finish*.17)}
function looseCaseEnamel(e){return e.repairSupply?'#808993':enamelByGood.get(e.good)||'#858064'}
function drawLooseCase(e,r,t,range){
 const enamel=looseCaseEnamel(e);
 const finish=looseCaseFinish(e);
 const distant=range>150,basis=looseCaseBasis(finish,t);
 r.mesh('loose-case-'+enamel+'-'+finish+'-'+distant,()=>Landmarks.looseCase(finish,enamel,distant),e.pos,e.scale,basis);
 const light=mountToWorld([.47,.56,-.09],e.pos,basis,e.scale);
 r.glow(light,'#a3ddd6',e.scale*(.13+.055*Math.sin(t*2.8+finish)));
}
function tractorOrigin(pos=flight.pos){
 const socket=fixedSocket(ship().model,0,'tractor');
 return mountToWorld(socket.surface,pos,flight.direction,pilotHullScale);
}
function npcTractorOrigin(e){
 return mountToWorld(fixedSocket(e.model,0,'tractor').surface,e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale);
}
// Both field crews and inspectors pay out at the player beam speed. Only
// the time left after contact counts toward the one-second return trip.
function advanceNpcPull(pull,parcel,socket,dt){
 if(pull.haul===null){
  const reachTime=Math.max(0,dist(socket,parcel.pos)-pull.reach)/tractorReachSpeed;
  if(reachTime>dt){pull.reach+=dt*tractorReachSpeed;return false}
  dt-=reachTime;pull.haul=1;
 }
 const step=Math.min(dt,pull.haul);
 // A demand starts at rest and settles into the socket. Use a ratio of
 // remaining distances so a mid-pull save needs no extra starting point.
 const remaining=pull.haul-step;
 const fraction=pull.name&&pull.haul>0?1-smoothStep(remaining)/smoothStep(pull.haul):pull.haul?step/pull.haul:1;
 parcel.pos=V.mix(parcel.pos,socket,fraction);
 pull.haul=remaining;
 return pull.haul<=1e-9;
}
function drawNpcPull(r,owner,parcel,pull){
 const socket=npcTractorOrigin(owner),gap=dist(socket,parcel.pos);
 if(gap<=.01||gap>tractorReach)return;
 const tip=pull.haul===null?V.mix(socket,parcel.pos,Math.min(1,pull.reach/gap)):parcel.pos;
 r.beam(socket,tip,tractorColor,5,{owner,loot:parcel,pull});
 if(!r.glow||dist(socket,tip)<.5)return;
 const locked=pull.haul!==null;
 for(let i=0;i<5;i++){
  const t=(simTime*1.75+i/5)%1;
  r.glow(V.mix(socket,tip,locked?1-t:t),'#bfbfff',Math.min(2.3,gap*.08)*Math.sin(t*Math.PI));
 }
 r.glow(tip,'#e6e6ff',Math.min(3,gap*.13));
}
function wreckSalvage(e){return e?.kind==='salvage'&&Number.isInteger(e.burialSlot)}
function tractorSalvage(e){return !!e?.acousticSample||!!e?.bearerSeal||!!e?.condenser||!!e?.bidCase||!!e?.claimCase||!!e?.wardCase|| !!e?.reliefBox|| !!e?.lairCell&&inLairCore()||!!e?.artifactCase||ordinarySalvage(e)||wreckSalvage(e)||Number.isInteger(e?.recoveryCase)||!!e?.courierPacket||e?.reliefFix==='capsule'||!!e?.yardTow||!!e?.physicalPod||!!e?.surveyRecorder||!!e?.terminalPrisoner||Number.isInteger(e?.boatIndex)}
function inTractorRange(e){
 return tractorSalvage(e)?dist(tractorOrigin(),e.pos)<=tractorReach:dist(flight.pos,e.pos)<=fieldRange(e);
}
function tractorRoom(e){
 if(e.bearerSeal)return bearerLeg(p.mission)&&step()?.kind==='salvage';
 if(e.wardCase||e.condenser||e.claimCase||e.bidCase||e.acousticSample)return recoveryRecord(e)?.aboard===false;
 if(e.reliefBox)return p.mission?.escortRun?.phase==='case';
 if(e.lairCell)return inLairCore()&&lairState().phase==='core'&&!p.mission.cellTaken;
 if(e.artifactCase)return !p.artifacts?.[e.artifactCase]&&load()<holdSize();
 if(e.boatIndex!==undefined){
  const boat=p.mission?.escapeFlight?.boats?.[e.boatIndex];
  return step()?.escapeFlight&&boat&&!boat.aboard;
 }
 if(e.terminalPrisoner)return p.mission?.arrest?.phase==='pod';
 if(e.surveyRecorder)return step()?.phase==='recover'&&load()<holdSize();
 if(e.reliefFix==='capsule')return searchActive()&&p.reliefSearch.phase==='pod';
 if(e.yardTow)return p.mission?.yardPatients?.some(w=>w.name===e.yardPatient&&w.state==='adrift'&&w.oxygen>0);
 if(e.physicalPod)return !!step()?.livePod&&!p.mission.hunt?.recoveryFailed;
 if(e.courierPacket)return !courierPickupBlock(e);
 if(e.recoveryCase!==undefined)return p.mission?.recovery?.phase==='pickup'&&(!!e.criticalId||load()<holdSize());
 if(wreckSalvage(e)){
  if(e.lotKind==='freight')return load()<holdSize();
  if(['mines','warheads','rounds'].includes(e.lotKind)){
   const cartridge=cartridges.get(e.cartridge||(e.lotKind==='mines'?'mine/serration':'null-letter'));
   return cartridge&&roundsAboard(cartridge)<roundLimit;
  }
  return true;
 }
 if(e.repairSupply)return repairSupplyPrice[e.repairSupply]&&(p[e.repairSupply]||0)<ship().repairCapacity;
 if(Number.isInteger(e.equipmentIndex))return !!U.guns[e.equipmentIndex];
 return U.goods.some(g=>g.name===e.good)&&load()<holdSize();
}
function takeLooseSalvage(e,elapsed){
 if(e.bearerSeal){
  e.dead=true;flight.auto=null;sound('tractor');progressStage();return true;
 }
 if(e.wardCase||e.condenser||e.claimCase||e.bidCase||e.acousticSample)return collectRecoveryCase(e);
 if(e.reliefBox)return endToolbox(true);
 if(e.lairCell)return recoverLairCell(e);
 if(e.artifactCase)return collectArtifact(e);
 if(e.boatIndex!==undefined)return rescueResoluteBoat(e);
 if(e.terminalPrisoner)return takeArrestPod(e);
 if(e.surveyRecorder)return recoverSurveyRecorder(e);
 if(e.reliefFix==='capsule')return carryReliefPilot(e);
 if(e.yardTow)return recoverYardPatient(e,elapsed);
 if(e.physicalPod)return collectAshbyPod(e,elapsed);
 if(e.courierPacket)return collectCourier(e);
 if(e.recoveryCase!==undefined)return collectRecovery(e);
 if(wreckSalvage(e))return collectDawnStore(e);
 if(e.repairSupply)return recoverRepairSupply(e,false);
 if(Number.isInteger(e.equipmentIndex))return recoverEquipment(e,false);
 const recovered=recoverCommodity(e,false);
 if(recovered&&e.assaySource)clockSample(e);
 return recovered;
}
function startSalvageTractor(e){
 if(mode!=='flight'||transit||warp||e.dead||e.tractor||e.dallasTow||!inTractorRange(e))return;
 if(demandHasParcel(e)){notify('Cargo locked to '+flight.inspector.name);return}
 if((e.claimCase||e.bidCase||e.acousticSample)&&registerTowBlocked(e,tractorOrigin())){
  notify(e.acousticSample?'Array blocks the beam · Approach the capsule from the side':e.bidCase?'Dish in the beam · Move to the outgoing side and retry':'Wreck in the beam · Move around the casing and retry');return;
 }
 if(e.lairCell&&!clearCoreTowSight(e,tractorOrigin())){notify('The chamber wall blocks the tractor beam');return}
 if(!tractorRoom(e)){notify(e.courierPacket?courierPickupBlock(e):e.repairSupply?'Repair stores full':wreckSalvage(e)&&e.lotKind!=='freight'?'Magazine full':'Cargo hold full');return}
 if(e.repairSupply||Number.isInteger(e.equipmentIndex))flight.auto=null;
 // A remainder resting against the transfer cradle is already in
 // contact. It still needs a full pickup cycle to unload more freight.
 const touching=ordinarySalvage(e)&&e.good&&dist(flight.pos,e.pos)<=freightClearance(e)+1e-8;
 e.tractor={reach:touching?dist(tractorOrigin(),e.pos):0,haul:touching?1:null};
 if((e.claimCase||e.acousticSample)&&!obj()?.tractor)objectiveId=e.id;
 (flight.tractorTargets??=new Set()).add(e);
}
function driftingCaseBeamTime(e,origin,reach){
 // The beam front expands from the hull socket while the boat coasts outward.
 const offset=V.sub(e.pos,origin),gap=V.dot(offset,offset)-reach*reach;
 if(gap<=0)return 0;
 const speed=tractorReachSpeed,closing=speed*speed-V.dot(e.vel,e.vel),radial=V.dot(offset,e.vel)-reach*speed;
 return (radial+Math.sqrt(radial*radial+closing*gap))/closing;
}
// A partly unloaded container remains in space. Transfer at the near
// side of the hull so its centre never comes to rest inside the ship.
function freightClearance(e){return pilotModelRadius()+e.r+.5}
function freightTransferPoint(e,origin){
 if(!e.claimCase&&!e.bidCase&&!e.acousticSample&&e.lotKind!=='freight'&&!(ordinarySalvage(e)&&e.good&&(e.amount??1)>holdSize()-load()))return origin;
 const delta=V.sub(e.pos,flight.pos);
 const axis=V.len(delta)>.001?V.unit(delta):flight.direction[2];
 // A fast manual tow meets the capture cradle one physics step ahead.
 // The next solid sweep happens before the next tow update.
 const lead=e.acousticSample?Math.max(0,V.dot(flight.vel,axis))/120:0;
 return V.add(flight.pos,V.mul(axis,freightClearance(e)+lead));
}
function updateSalvageTractor(dt,worldStep=false){
 const targets=flight.tractorTargets;if(!targets?.size)return;
 const origin=tractorOrigin();
 let prisonerTow;
 for(const e of targets){
  const distance=dist(origin,e.pos),pull=e.tractor;
  if(!pull||e.dead||!world.includes(e)||transit||warp||distance>tractorReach||e.lairCell&&!clearCoreTowSight(e,origin)){
   targets.delete(e);delete e.tractor;continue;
  }
  if((e.claimCase||e.bidCase||e.acousticSample)&&registerTowBlocked(e,origin)){
   targets.delete(e);delete e.tractor;
   notify(e.acousticSample?'Tether lost · Move clear of the array and retry':e.bidCase?'Tether lost · Move clear of the exchange and retry':'Tether lost · Move clear of the wreck and retry');continue;
  }
  let time=dt;
  if(pull.haul===null){
   const drifting=e.reliefBox||e.boatIndex!==undefined||e.yardTow||e.coldStoreCase!=null,reachTime=drifting?driftingCaseBeamTime(e,origin,pull.reach):Math.max(0,distance-pull.reach)/tractorReachSpeed;
   if(reachTime>time){pull.reach+=time*tractorReachSpeed;continue}
   if(drifting){
    const contact=V.add(e.pos,V.mul(e.vel,reachTime));
    if(dist(origin,contact)>tractorReach){delete e.tractor;targets.delete(e);continue}
    e.pos=contact;
   }
   time-=reachTime;pull.reach=drifting?dist(origin,e.pos):distance;pull.haul=1;
  }
  // Once the beam touches the canister, reel it into the changing hull socket.
  // Spending remaining frame time here makes arrival independent of frame rate.
  const step=Math.min(time,pull.haul);
  if(worldStep&&e.physicalPod&&step>0){
   const start=dt-time,end=start+step,arrived=pull.haul-step<=1e-9;
   const air=recoveringAshby()?180-p.mission.hunt.recoveryTime:Infinity;
   prisonerTow={pod:e,from:e.pos,start,end,arrived,until:Math.min(end,air)};
  }
  if(step>0&&wreckSalvage(e))e.reeledFromWreck=true;
  if(step>0&&(e.recoveryCase!==undefined||e.courierPacket||e.surveyRecorder))e.towedCase=true;
  const pickup=freightTransferPoint(e,origin);
  // Brake a sample as it enters the cradle. Use a ratio of remaining
  // times so that saves and split world steps follow the same curve.
  const portion=step/pull.haul;
  e.pos=V.mix(e.pos,pickup,e.acousticSample?1-(1-portion)**1.7:portion);pull.haul-=step;
  if(e.artifactCase)p.looseArtifacts[e.artifactCase]=e.pos.slice();
  if(pull.haul>1e-9)continue;
  e.pos=pickup.slice();targets.delete(e);delete e.tractor;
  if(tractorRoom(e)&&prisonerTow?.pod!==e)takeLooseSalvage(e,dt-time+step);
  else if(e.artifactCase)notify('Cargo hold full · artifact remains outside.');
 }
 return prisonerTow;
}
function drawSalvageTractor(r){
 drawDemandPull(r);
 const targets=flight.tractorTargets;if(!targets?.size)return;
 const origin=tractorOrigin();let arms=0;
 for(const e of targets){
  const pull=e.tractor;if(!pull||e.dead||!world.includes(e))continue;
  const color=e.artifactCase?'#e2a2ff':tractorColor;
  const distance=dist(origin,e.pos);if(!distance)continue;
  const tip=pull.haul===null?V.mix(origin,e.pos,Math.min(1,pull.reach/distance)):e.pos;
  if(dist(tip,origin)<.05)continue;
  r.beam(origin,tip,color,5,{owner:flight,loot:e});
  if(++arms===11)break;
 }
}
// Loose cargo and inventory settle in the same pilot snapshot. Named field rewards
// have their own spawners; reconnect those records to their existing canisters.
function saveLooseSalvage(){
 saveRegisterCases();
 if(activeDepotState()?.cases)for(const e of world)if(e.coldStoreCase!=null)recordColdStoreCase(e);
 if(p.port){
  for(const e of flight?.tractorTargets||[])delete e.tractor;
  flight?.tractorTargets?.clear();delete p.looseSalvage;return;
 }
 const items=[];
 for(const e of world){
  if(e.dead)continue;
  const wreckLot=wreckSalvage(e);
  if(e.artifactCase){
   if(e.tractor&&!transit&&!warp)items.push({artifactCase:e.artifactCase,pos:e.pos.slice(),tractor:{...e.tractor},selected:focusId===e.id});
   continue;
  }
  if(!wreckLot&&!ordinarySalvage(e))continue;
  if(wreckLot&&!e.reeledFromWreck&&!e.tractor)continue;
  const item={name:e.name,pos:e.pos.slice(),r:e.r,scale:e.scale};
  if(e.rellTurret&&p.rellTurret)p.rellTurret.pos=e.pos.slice();
  if(e.coldStoreCase!=null){item.coldStoreCase=e.coldStoreCase;item.selected=focusId===e.id}
  if(wreckLot){
   item.burialSerial=e.burialSerial;item.burialSlot=e.burialSlot;
   if(e.reeledFromWreck){
    item.reeledFromWreck=true;
    if(e.trainBay!==undefined)item.podAngles=[e.yaw,e.pitch,e.roll];
   }
  }else if(e.good||e.repairSupply)item.caseFinish=looseCaseFinish(e);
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
  if(item.artifactCase){
   e=world.find(q=>q.artifactCase===item.artifactCase);
   if(e&&item.selected)focusId=e.id;
  }else if(Number.isInteger(item.burialSlot)){
   // The wreck ledger creates the surviving lots, including the remainder of
   // a partially emptied case. Restore only how far this one has travelled.
   e=world.find(q=>wreckSalvage(q)&&q.burialSerial===item.burialSerial&&q.burialSlot===item.burialSlot);
   if(e&&item.reeledFromWreck){
    e.reeledFromWreck=true;
    if(e.trainBay!==undefined&&Array.isArray(item.podAngles)&&item.podAngles.length===3&&item.podAngles.every(Number.isFinite))
     [e.yaw,e.pitch,e.roll]=item.podAngles;
   }
  }else if(item.coldStoreCase!=null){
   e=world.find(q=>q.coldStoreCase===item.coldStoreCase&&!q.dead);
   if(e&&item.selected)focusId=e.id;
   if(e&&item.dallasTow)e.dallasTow={...item.dallasTow};
  }else if(item.rellTurret)e=world.find(q=>q.rellTurret&&!q.dead);
  else if(item.furnaceVein)e=world.find(q=>q.furnaceVein===item.furnaceVein);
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
  if(Number.isInteger(item.caseFinish))e.caseFinish=item.caseFinish&7;
  if(Number.isFinite(item.blastHitPoints))e.blastHitPoints=item.blastHitPoints;
  restoreTractorPull(e,tractor);
 }
}
function restoreTractorPull(e,tractor){
 if(!tractor||!Number.isFinite(tractor.reach)||tractor.reach<0||
    !(tractor.haul===null||Number.isFinite(tractor.haul)&&tractor.haul>0&&tractor.haul<=1))return;
 e.tractor={reach:tractor.reach,haul:tractor.haul};(flight.tractorTargets??=new Set()).add(e);
}
