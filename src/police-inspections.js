'use strict';

// faction_prop.ini lists goods in this order. Its 0/1/2 values are scan priorities.
const policeScanGoods={
 'Liberty Navy':[1,2],'Liberty Security Force':[2,null],'Liberty Police, Inc.':[2,2],
 'Bretonia Armed Forces':[1,2],'Bretonia Police':[2,2],'Kusari Naval Forces':[1,2],
 'Kusari State Police':[1,2],'Rheinland Military':[1,2],'Rheinland Police':[2,2]
};
function policeGood(faction){
 const [artifacts,cardamine]=policeScanGoods[faction];
 if(cardamine&&p.cargo.Cardamine>0&&(!(p.cargo.Artifacts>0)||cardamine>artifacts))return 'Cardamine';
 return artifacts&&p.cargo.Artifacts>0?'Artifacts':null;
}
function clearPoliceOrder(){
 if(p.policeWatch)delete p.policeWatch.order;
 delete flight.inspector;delete flight.policeCanister;
}
// A regional officer can be scanned on an ordinary Go To, a lane ride, or
// a port visit. Keep its clearance and physical leg together across Continue.
function savedOfficerRoute(e){
 const lane=e.npcLane;
 return {
  destination:getE(e.routeDestination)?.name,previous:getE(e.routePrevious)?.name,
  next:escortLaneKey(getE(e.routeLane)),used:(e.routeLaneUsed||[]).map(id=>escortLaneKey(getE(id))),
  leg:e.routeLeg,wait:e.routeWait,lane:lane&&{...lane,entry:escortLaneKey(getE(lane.entry)),exit:escortLaneKey(getE(lane.exit))},
  berth:e.npcPort&&{name:getE(e.npcPort.port)?.name,slot:e.harborBay,visit:savedNpcBerth(e)}
 };
}
function restoreOfficerRoute(e,s){
 if(!s)return;
 const port=name=>name&&world.find(q=>['gate','planet','station'].includes(q.kind)&&q.name===name);
 Object.assign(e,{routeDestination:port(s.destination)?.id,routePrevious:port(s.previous)?.id,
  routeLane:escortRing(s.next)?.id,routeLaneUsed:(s.used||[]).map(escortRing).filter(Boolean).map(q=>q.id),
  routeLeg:s.leg,routeWait:s.wait});
 if(s.lane){
  const entry=escortRing(s.lane.entry),exit=escortRing(s.lane.exit);
  if(entry&&exit)e.npcLane={...s.lane,entry:entry.id,exit:exit.id};
 }
 const berth=s.berth&&port(s.berth.name);
 if(berth&&!e.npcPort){e.harborBay=s.berth.slot;restoreNpcBerth(e,berth,s.berth.visit)}
}
// A hostile interceptor can be in pursuit without ever asking for cargo.
// Give it a stable save slot too, without making it eligible for police scans.
function watchSlot(e){return e.ambientRaider?e.pirateSlot:cargoDemandSlot(e)}
function registerRaider(e,watch){
 // A short port visit clears the watch while ships outside keep their slots.
 if(!e.pirateSlot){
  let slot;
  do{
   watch.nextRaider=(watch.nextRaider||0)+1;slot='raider/'+watch.nextRaider;
  }while(watch.ships[slot]||world.some(q=>q.pirateSlot===slot));
  e.pirateSlot=slot;
 }
 watch.ships[e.pirateSlot]??={};
}
function savePoliceWatch(){
 if(!p.port&&!p.mission)for(const e of world){
  if(e.ambientRaider&&!e.dead&&!e.docked)registerRaider(e,p.policeWatch??={system:p.system,ships:{}});
 }
 const watch=p.policeWatch;if(!watch)return;
 if(p.port||p.mission||watch.system!==p.system){delete p.policeWatch;return}
 if(transit||warp||flight.sequence?.kind==='dock')clearPoliceOrder();
 else keepPiratePursuit(watch.order);
 if(watch.order)watch.order.marked=!!flight.inspector&&target()===flight.inspector;
 for(const [slot,record] of Object.entries(watch.ships)){
  const e=world.find(q=>String(watchSlot(q))===slot);
  if((!e||e.dead||e.docked)&&record.raider){
   if(String(watch.order?.slot)===slot)clearPoliceOrder();
   delete watch.ships[slot];continue;
  }
  if(!e||e.dead){record.gone=true;delete record.cargo;if(String(watch.order?.slot)===slot)clearPoliceOrder();continue}
  if(watch.order?.slot===cargoDemandSlot(e)&&(e.docked||e.npcPort||e.npcLane))clearPoliceOrder();
  if(e.ambientRaider){
   record.raider=combatShipSnapshot(e);
   record.relay=escortLaneKey(getE(e.laneTarget))??null;
   record.selected=target()===e&&!warp&&!transit&&!flight.sequence;
  }
  record.drive=npcDriveSnapshot(e);
  if(e.demandReceipt){
   record.receipt={...e.demandReceipt};
   record.tracking=target()===e&&!e.docked&&!warp&&!transit&&!flight.sequence;
  }else if(record.receipt){delete record.receipt;delete record.tracking}
  if(e.regionalSlot!=null)record.route=savedOfficerRoute(e);
  record.damageId=e.damageId;record.damageContributors=e.damageContributors;
  record.cargoAge={...e.cargoAge};
  record.fittingHealth={...e.fittingHealth};record.missileStock=e.missileStock;record.disruptorStock=e.disruptorStock;
  Object.assign(record,{pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,
   seen:e.policeSeen,health:e.health,shield:e.shield,aggressed:e.aggressed,retaliating:e.retaliating,cargo:{...npcCargo(e)}});
 }
}
// Old independent salvagers used a third fixed gun. Preserve its condition
// and next firing time on the replacement turret. Keep the original notebook
// observation, but require another scan to identify the new equipment.
function restoreSalvageFitting(e){
 if(!e.ambientRaider||npcHullSpec(e)?.registry!=='CSV')return;
 const hp=e.fittingHealth,ready=e.weaponBank?.ready;
 const old=e.scanReport?.weapons?.find(m=>m.key==='2');
 if(hp[2]!=null){
  const turret=npcWeaponMounts(e,true).find(m=>m.key==='t0');
  if(!turret)return;
  const scale=npcFittingConditionScale(turret);
  const prior=U.guns[old?.index]?gunConditionScale(old.index):scale;
  hp.t0??=clamp(hp[2]/prior,0,1)*scale;
  delete hp[2];
 }
 if(ready?.[2]!=null){ready.t0??=ready[2];delete ready[2]}
 if(old){delete e.scanReport;e.scanned=false}
}
function restorePoliceWatch(restore,arrival){
 const watch=p.policeWatch;if(!watch)return;
 if(!restore||arrival||p.port||p.mission||watch.system!==p.system){delete p.policeWatch;return}
 for(const [slot,record] of Object.entries(watch.ships)){
  let e=world.find(q=>String(watchSlot(q))===slot);
  if(record.gone){if(e)e.dead=true;continue}
  if(!e&&record.raider){
   e=makeEnemy(record.pos,false,0,{model:record.raider.model});
   Object.assign(e,record.raider,{ambientRaider:true,pirateSlot:slot});
  }
  if(!e)continue;
  Object.assign(e,record.drive);restoreOfficerRoute(e,record.route);
  Object.assign(e,{pos:record.pos.slice(),vel:record.vel.slice(),yaw:record.yaw,pitch:record.pitch,roll:record.roll,
   damageId:record.damageId,damageContributors:record.damageContributors,policeSeen:record.seen,health:record.health,shield:record.shield,aggressed:record.aggressed,retaliating:record.retaliating,cargo:{...record.cargo},cargoAge:{...record.cargoAge}});
  e.fittingHealth={...record.fittingHealth};
  if(record.raider){
   restoreSalvageFitting(e);
   if(record.relay!==undefined)e.laneTarget=escortRing(record.relay)?.id;
   if(record.selected&&sensorVisible(e))focusId=e.id;
  }
  if(record.missileStock!=null)e.missileStock=record.missileStock;
  if(record.disruptorStock!=null)e.disruptorStock=record.disruptorStock;
  if(record.receipt&&record.receipt.hull===npcHullIdentity(e)&&record.receipt.model===e.model){
   e.demandReceipt={...record.receipt};
   if(record.tracking&&sensorVisible(e))focusId=e.id;
  }
  if(watch.order&&watch.order.slot===cargoDemandSlot(e))flight.inspector=e;
 }
 if(!flight.inspector)clearPoliceOrder();
 else if(watch.order?.marked)focusId=flight.inspector.id;
}
function policeReach(e,radius){
 return !e.dead&&!e.docked&&!e.npcLane&&!e.npcPort&&dist(e.pos,flight.pos)<=radius+e.r&&sensorVisible(e);
}
function startPoliceScan(e){
 const watch=p.policeWatch;
 watch.order={slot:e.policeSlot,faction:e.faction,phase:'scan',remaining:3};
 flight.inspector=e;e.cruise=false;e.cruiseCharge=0;
 say(Voices.line(sys(),e.faction,'scan',standing(e.faction)),e.name,1);
 save();
}
function findPoliceScan(){
 if(radio?.time>0||AudioDeck.isSpeaking())return;
 for(const e of world){
  const pirate=pirateScanGoods[e.faction];
  if(e.dead||e.mission||cargoDemandSlot(e)==null&&!(pirate&&e.ambientRaider))continue;
  if(!policeReach(e,shipContactRange)){e.policeSeen=false;continue}
  if(e.policeSeen||isHostile(e)||!policeReach(e,cargoScannerRange)||e.fleeing)continue;
  if(pirate&&(factionDisposition(factionStanding(e.faction))==='Friendly'||npcOpponent(e)||seniorPirate(e)))continue;
  const watch=p.policeWatch??={system:p.system,ships:{}};
  if(e.ambientRaider)registerRaider(e,watch);
  watch.ships[cargoDemandSlot(e)]??={};e.policeSeen=true;
  if(Math.random()>=.30)continue;
  if(!pirate){startPoliceScan(e);break}
  if(startPirateDemand(e,watch))break;
 }
}
function refusePoliceOrder(){
 const order=p.policeWatch.order,e=flight.inspector;
 order.phase='hostile';delete order.remaining;delete order.tow;
 if(order.pirate){
  order.pursuers=world.filter(q=>!q.dead&&!q.docked&&(q===e||pirateWingmate(q,e))).map(cargoDemandSlot);
  for(const slot of order.pursuers)p.policeWatch.ships[slot]??={};
 }
 say(Voices.line(sys(),e.faction,'hostile',standing(e.faction)),e.name,1);
 log('Cargo demand refused · '+e.name);save();
}
function respondPoliceOrder(choice){
 const order=p.policeWatch?.order,e=flight.inspector;
 if(mode!=='flight'||p.mission||order?.phase!=='demand'||!e||!['drop','decline','mark'].includes(choice))return;
 if(!world.includes(e)||!policeReach(e,shipContactRange)||transit||warp||flight.sequence){clearPoliceOrder();save();return}
 if(choice==='mark'){
  focusId=target()===e?null:e.id;
  updateTargetPanel();updateFlightConsole();sound('select');return;
 }
 const count=Math.min(order.pirate?pirateOutstanding(order):order.count,p.cargo[order.good]||0);
 if(count<=0){clearPoliceOrder();save();return}
 if(choice==='decline'){refusePoliceOrder();return}
 if(order.pirate){
  const parcel=ejectCommodity(order.good,count);if(!parcel)return;
  releaseDemandParcel(e,parcel);offerPirateParcel(parcel);log('Jettisoned '+count+' × '+order.good+' for '+e.name);save();return;
 }
 const watch=p.policeWatch;watch.receipt=(watch.receipt||0)+1;
 const name=e.name+' · evidence '+watch.receipt+' · '+order.good;
 const canister=ejectCommodity(order.good,count,name);if(!canister)return;
 releaseDemandParcel(e,canister);
 order.phase='collect';order.canister=name;
 flight.policeCanister=canister;
 log('Surrendered '+count+' × '+order.good+' to '+e.name);save();
}
function takeDemandParcel(e,parcel,limit=parcel.amount){
 const cargo=npcCargo(e),taken=Math.min(parcel.amount,limit,demandHoldSpace(e));if(taken<=0)return 0;
 if(PERISHABLE_SECONDS[parcel.good]){
  e.cargoAge??={};e.cargoAge[parcel.good]=Math.max(cargo[parcel.good]>0?e.cargoAge[parcel.good]||0:0,parcel.cargoAge||0);
 }
 cargo[parcel.good]=(cargo[parcel.good]||0)+taken;parcel.amount-=taken;if(!parcel.amount)parcel.dead=true;
 const order=p.policeWatch?.order;
 if(order&&e===flight.inspector&&(order.pirate?order.parcels.includes(parcel.name):order.canister===parcel.name)){
  e.demandReceipt={hull:npcHullIdentity(e),model:e.model,pirate:!!order.pirate,good:parcel.good,count:(order.received||0)+taken};
 }
 if(e.scanReport&&sensorVisible(e))e.scanReport.beforeTransfer=true;
 return taken;
}
// Send the requested stack out on the receiving ship's side. A standard
// aft drop can drag the canister straight back through a stationary pilot.
function releaseDemandParcel(e,parcel){
 const offset=V.sub(e.pos,flight.pos),distance=V.len(offset);
 const clearance=pilotModelRadius()+parcel.r+2;
 if(distance>clearance+e.r){
  const axis=V.mul(offset,1/distance),reach=Math.max(clearance,Math.min(28,distance*.5));
  const side=V.unit(V.cross(Math.abs(axis[1])>.96?[0,0,1]:[0,1,0],axis));
  parcel.pos=V.add(flight.pos,V.add(V.mul(axis,reach),V.mul(side,reach*.32)));
 }
}
function demandHasParcel(parcel){
 const pull=p?.policeWatch?.order?.tow;
 return !!pull&&pull.haul!==null&&pull.name===parcel.name&&!!flight.inspector;
}
function demandTowParcel(order){
 return world.find(q=>!q.dead&&q.kind==='salvage'&&q.name===order.tow.name&&q.good===order.good);
}
function drawDemandPull(r){
 const order=p?.policeWatch?.order,e=flight.inspector;
 if(!order?.tow||!e||e.dead||e.docked||transit||warp)return;
 const parcel=demandTowParcel(order);
 if(parcel&&!parcel.tractor)drawNpcPull(r,e,parcel,order.tow);
}
function demandReceiver(){
 const order=p.policeWatch?.order,e=flight.inspector;
 if(order?.phase!=='collect'||!e||e.dead)return;
 const parcel=order.tow&&demandTowParcel(order);
 const line=parcel?(order.tow.haul===null?'Acquiring':'Reeling in')+' · '+displayDistance(dist(npcTractorOrigin(e),parcel.pos)):'Closing on cargo';
 return {speaker:e.name,line:line+' · '+DisplayNames.text(order.good)};
}
function reelDemandParcel(e,parcel,order,dt){
 const socket=npcTractorOrigin(e);
 if(parcel.tractor||parcel.dallasTow||dist(socket,parcel.pos)>tractorReach){
  delete order.tow;
  if(!parcel.tractor&&!parcel.dallasTow)steerPatrol(e,parcel.pos,110,dt);
  return false;
 }
 e.vel=[0,0,0];
 if(order.tow?.name!==parcel.name){
  const amount=Math.min(order.count-(order.received||0),demandHoldSpace(e));
  if(!amount)return true;
  // Leave the surplus at the drop site, away from the collector's hull.
  if(parcel.amount>amount){
   add('salvage',order.good+' canister',parcel.pos.slice(),{good:order.good,amount:parcel.amount-amount,
    cargoAge:parcel.cargoAge,unitPaid:parcel.unitPaid,r:parcel.r,scale:parcel.scale});
   order.excess=(order.excess||0)+parcel.amount-amount;
   parcel.amount=amount;
  }
  order.tow={name:parcel.name,reach:0,haul:null};
 }
 if(!advanceNpcPull(order.tow,parcel,socket,dt))return false;
 delete order.tow;
 return true;
}
function flyPoliceOrder(e,dt){
 const order=p.policeWatch?.order;
 if(p.mission||e!==flight.inspector||!order||order.phase==='hostile'||e.aggressed||e.retaliating)return false;
 if(order.pirate&&order.parcels.length&&collectPirateOffer(e,order,dt))return true;
 if(!order.pirate&&order.phase==='collect'){
  const parcel=flight.policeCanister||world.find(q=>!q.dead&&q.kind==='salvage'&&q.good===order.good&&q.name===order.canister);
  if(!parcel||parcel.dead){
   // A pilot who won the race to the loose case still owes the cargo.
   if(p.cargo[order.good]>0){
    delete order.tow;delete order.canister;delete flight.policeCanister;
    order.phase='demand';order.remaining??=30;
   }else clearPoliceOrder();
   save();return false;
  }
  flight.policeCanister=parcel;
  if(!reelDemandParcel(e,parcel,order,dt))return true;
  const taken=takeDemandParcel(e,parcel);
  const left=(order.excess||0)+parcel.amount;
  notify(e.name+' received '+taken+' × '+order.good+(left?' · '+left+' left outside':''));
  clearPoliceOrder();save();return true;
 }
 const away=V.unit(V.sub(e.pos,flight.pos)),point=V.add(flight.pos,V.mul(away,230));
 steerPatrol(e,point,110,dt);return true;
}
function updatePoliceInspection(dt){
 if(p.mission||transit||warp||p.port){if(p.policeWatch?.order)clearPoliceOrder();return}
 const order=p.policeWatch?.order;
 if(order?.pirate&&order.phase==='hostile'){keepPiratePursuit(order);return}
 if(!order){customsTimer-=dt;if(customsTimer<=0){customsTimer=1;findPoliceScan()}return}
 const e=flight.inspector;
 if(!e||!world.includes(e)||!policeReach(e,shipContactRange)||order.phase==='scan'&&!policeReach(e,cargoScannerRange)){
  clearPoliceOrder();return;
 }
 if(order.phase==='hostile')return;
 if(isHostile(e)||order.pirate&&factionDisposition(factionStanding(e.faction))==='Friendly'){clearPoliceOrder();return}
 if(order.phase==='collect')return;
 if(order.phase==='demand'&&!(p.cargo[order.good]>0)&&!(order.pirate&&pirateParcels(order).length)){clearPoliceOrder();save();return}
 order.remaining=Math.max(0,order.remaining-dt);
 if(order.remaining>0)return;
 if(order.phase==='demand'){refusePoliceOrder();return}
 const good=policeGood(e.faction);
 if(!good){
  if(AudioDeck.isSpeaking()||radio?.time>0&&radio.speaker!==e.name)return;
  say('Those are the seals on my register. The receiving port has cleared the shipment. You can proceed.','Lane control',1);
  clearPoliceOrder();save();return;
 }
 Object.assign(order,{phase:'demand',good,count:p.cargo[good],remaining:30});
 say('Jettison the '+DisplayNames.text(good)+' in your hold.',e.name,1);save();
}
function policeHostileTo(faction){
 const order=p?.policeWatch?.order;
 if(p?.mission||order?.pirate||order?.phase!=='hostile'||!flight.inspector||!policeReach(flight.inspector,shipContactRange))return false;
 return faction===order.faction||factionFamilies[faction]?.includes(order.faction)||factionAccord(order.faction,faction)>=65;
}
function policeDemandPanel(){
 return '<section class="police-demand" id="policeDemand" aria-label="Cargo demand" hidden>'+
  button('Select caller','police:mark','smallBtn police-caller')+'<p class="police-cargo"></p><span class="police-time"></span><div>'+
  button('Jettison','police:drop','smallBtn')+button('Decline','police:decline','smallBtn')+'</div></section>';
}
function updatePolicePanel(){
 const panel=document.getElementById('policeDemand');if(!panel)return;
 const order=p.policeWatch?.order;
 panel.hidden=mode!=='flight'||order?.phase!=='demand';if(panel.hidden)return;
 const keyed=taskInput()==='keyboard';
 for(const [id,label,key] of [['drop','Jettison','7'],['decline','Decline','8']]){
  const answer=panel.querySelector('[data-action="police:'+id+'"]');
  if(answer)setTaskText(answer,label+(keyed?' ['+key+']':''));
 }
 const caller=flight.inspector,mark=panel.querySelector('.police-caller');
 const selected=!!caller&&target()===caller;
 const label=(selected?'Tracking · ':'Select · ')+DisplayNames.text(caller?.name||order.faction);
 if(mark.textContent!==label){
  mark.textContent=label;
  mark.setAttribute('aria-pressed',String(selected));
 }
 panel.querySelector('.police-cargo').textContent='Jettison '+Math.min(order.pirate?pirateOutstanding(order):order.count,p.cargo[order.good]||0)+' × '+DisplayNames.text(order.good);
 panel.querySelector('.police-time').textContent=Math.ceil(order.remaining)+' s to respond';
}
