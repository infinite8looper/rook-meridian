'use strict';

// Positions and headings of the 23 dead ships around the passage to Uncharted
// Dawn. Four of the airframes retain the sealed stores from their last flight.
const dawnBurialShips=[
 [27030,-6256,-15],[26565,-6936,-70],[26224,-7648,-125],[27712,-8230,105],
 [27899,-7065,25],[27774,-6418,40],[27247,-6741,-25],[27092,-7842,175],
 [26906,-8522,170],[26162,-8716,115],[26007,-7907,105],[26007,-6968,-75],
 [26565,-5997,135],[27619,-5867,30],[28519,-6126,45],[28891,-6579,60,'CERBERUS'],
 [28922,-7615,135,'GUARDIAN'],[28705,-8457,135,'Wyrm Type 2'],[27743,-9169,145],
 [27092,-8910,160],[26968,-8230,-175],[27774,-7874,105],[28023,-7195,45,'Wyrm Type 2']
];
const crownBurialShips=[
 [26249,-40376],[22129,-42348],[21665,-44547],[23028,-47231],
 [24762,-47296],[26868,-43610],[26125,-42995],[24762,-42607],
 [23988,-42413],[23244,-43157],[23306,-44386],[24019,-45517],
 [25660,-43868],[25381,-42478],[25381,-40537],[23988,-38662]
];
function graveState(wreck){
 const ledger=wreck.outerWreck?p.outerWreckStores?.[wreck.system||p.system]:wreck.crownGrave?p.crownStores:p.dawnStores;
 return ledger?.[wreck.burialSerial];
}
function addBurialShip(name,pos,model,serial,weapon,extra={}){
 const wreck=add('wreck',name,pos,{model,scale:pilotHullScale,r:contactTree(shipMesh(model)).radius*(extra.scale||pilotHullScale),entry:p.system+'/'+name,
  burialSerial:serial,burialWeapon:weapon,...extra});
 if(wreck.podPaint||wreckTrainPods(wreck))wreck.wreckFuseDamage??=retailGunDamage(10).damage;
 if(wreckTransportPlan(wreck)||castawayFrame(wreck))wreck.r=contactTree(wreckContactMesh(wreck)).radius*wreck.scale;
 let state=graveState(wreck);
 wreck.salvaged=!weapon||!!p.discovered?.[wreck.entry];
 if(wreck.salvaged&&extra.outerWreck&&frontierSurveys[p.system]?.[serial-1]?.ordnance){
  // Older pilots could empty this wreck before the ordnance rack was restored.
  // Keep the original gun and freight claims, and expose only the remaining lots.
  const lots=dawnManifest(wreck),firstMount=lots.findIndex(lot=>lot.kind==='mount');
  if(!state){
   const ledger=(p.outerWreckStores??={})[p.system]??={};
   state=ledger[serial]={open:true,claimed:(1<<firstMount)-1};
  }
  wreck.salvaged=state.claimed===(1<<lots.length)-1;
 }
 if((state?.open||state?.detachedPods)&&!wreck.salvaged)spawnDawnStores(wreck);
 return wreck;
}
function placeDawnGraveyard(restore,arrival){
 const crown=p.system==='Omicron Gamma';
 if((!crown&&p.system!=='Omicron Alpha')||(p.slot!=='free'&&p.chapter<13))return;
 const survey=crown?'crownBurialChart':'dawnBurialChart';
 if(!p[survey]&&(p.mission||restore&&p.loc&&!p.port&&!arrival))return;
 const hole=laneRoutePort(crown?'hole:Unknown Gamma':'hole:Unknown Alpha');
 if(!hole)return;
 p[survey]=1;hole.pos=crown?[24336,0,-44216]:[27360,0,-7431];
 hole.yaw=(crown?130:125)*Math.PI/180;hole.chartedFold=true;
 const charted=p.localDiscoveries?.[locationKey(hole)];
 if(charted)charted.position=hole.pos.slice();
 if(crown){
  const model=U.ships.find(h=>h.registry==='Legionnaire').model;
  crownBurialShips.forEach(([x,z],i)=>addBurialShip('Trial flight · '+String(i+1).padStart(2,'0'),
   [x,0,z],model,i+1,'Salamanca 1',{crownGrave:true}));
  addBurialShip('Last Wager',[-21295,0,3134],U.ships.find(h=>h.registry==='Hammerhead').model,17,
   'GUARDIAN',{hunterWreck:true,crownGrave:true,pitch:-Math.PI/6,yaw:Math.PI/4,roll:50*Math.PI/180});
  return;
 }
 const model=U.ships.find(h=>h.registry==='Sabre').model;
 dawnBurialShips.forEach(([x,z,heading,weapon],i)=>addBurialShip('Castaway fighter · '+String(i+1).padStart(2,'0'),
  [x,0,z],model,i+1,weapon,{yaw:heading*Math.PI/180}));
 addBurialShip('Sounding Line',[-8164,50,24762],U.ships.find(h=>h.registry==='Hammerhead').model,24,
  'PROMETHEUS',{hunterWreck:true,pitch:20*Math.PI/180,yaw:40*Math.PI/180,roll:20*Math.PI/180});
}
function dawnManifest(wreck){
 if(!wreck.burialWeapon)return [];
 function gunLot(registry,count){
  const index=U.guns.findIndex(g=>g.registry===registry);
  return {name:U.guns[index].name,count,index};
 }
 if(wreck.outerWreck)return outerWreckManifest(wreck,gunLot);
 const rounds={name:'Null Letter warheads',count:10,kind:'warheads'};
 if(wreck.hunterWreck){
  const transferred=wreck.crownGrave&&p.discovered?.['Omicron Gamma/Lost expedition'];
  return [gunLot(wreck.burialWeapon,transferred?1:2),gunLot('Gunslinger Mk I Turret',1),rounds];
 }
 if(wreck.crownGrave)return [gunLot('Salamanca 1',2),{name:'Artifacts',count:20,kind:'freight'}];
 const transferred=wreck.burialWeapon==='CERBERUS'&&p.discovered?.['Omicron Alpha/Outcast wreck'];
 return [gunLot(wreck.burialWeapon,transferred?1:2),
  {name:'Serration homing dropper',count:1,kind:'dropper',cartridge:'mine/serration',socket:'mine'},
  {name:'Serration mines',count:5,kind:'mines'},rounds];
}
function wreckTransportPlan(e){
 return e.outerWreck&&frontierSurveys[e.system||p.system]?.[e.burialSerial-1]?.transport;
}
function transportPodPosition(wreck,bay,age){
 const plan=wreckTransportPlan(wreck);if(plan)return plan.podPosition(bay,age);
 const seats=shipMesh(wreck.model).podSeats,side=bay%2?1:-1;
 const seat=seats[(bay%2)*seats.length/2+Math.floor(bay/2)];
 const release=smoothStep(clamp((age-.1*bay)/1.6,0,1));
 return V.add(seat,[side*1.05*release,0,0]);
}
// The exposed train wagons share four longitudinal seats. Other wreck manifests
// may contain freight inside the hull; only externally rendered groups have sights.
function wreckTrainPods(wreck){
 return wreck.model===34&&!!(wreck.walkerWreck||wreck.outerWreck&&wreckSurveySite(wreck)?.pods);
}
function wreckPodLocal(wreck,bay){
 return wreck.podPaint?transportPodPosition(wreck,bay,0):[bay%2?.65:-.65,.035,bay<2?-.715:.465];
}
function detachedWreckPods(wreck){
 return (wreck.type==='wreck'?wreck.detachedPods:graveState(wreck)?.detachedPods)||0;
}
function wreckPodFrame(wreck,bay,basis){
 const side=bay%2?1:-1,paint=wreckSurveySite(wreck)?.trainPaint;
 const anchor=mountToWorld(wreckPodLocal(wreck,bay),wreck.pos,basis,wreck.scale);
 if(wreck.podPaint)return {key:'loose freight pod '+side+' '+wreck.podPaint,anchor,
  model:()=>wreckTransportPlan(wreck)?.pod()||Models.transportPod(side,wreck.podPaint)};
 return {key:'engine component pod '+side+(paint||''),anchor,model:()=>Models.trainPod(side,paint)};
}
function poseTransportPod(pod,wreck,age){
 pod.pos=mountToWorld(transportPodPosition(wreck,pod.trainBay,age),wreck.pos,V.basis(wreck.yaw,wreck.pitch,wreck.roll),wreck.scale);
 pod.yaw=wreck.yaw;pod.pitch=wreck.pitch;pod.roll=wreck.roll;
}
function updateTransportPods(dt){
 const ledger=p.outerWreckStores?.[p.system];if(!ledger)return;
 for(const wreck of world){
  if(wreck.kind!=='wreck'||!(wreck.podPaint||wreckTrainPods(wreck)))continue;
  const state=ledger[wreck.burialSerial];if(state?.bayReleaseAge==null||state.bayReleaseAge>=2)continue;
  state.bayReleaseAge=Math.min(2,state.bayReleaseAge+dt);
  for(const pod of world)if(!pod.dead&&!pod.reeledFromWreck&&pod.trainBay!==undefined&&pod.burialSerial===wreck.burialSerial)
   (wreck.podPaint?poseTransportPod:poseWalkerPod)(pod,wreck,state.bayReleaseAge);
 }
}
function spawnDawnStores(wreck,onlySlot){
 const state=graveState(wreck),axes=V.basis(wreck.yaw, wreck.pitch, wreck.roll);
 dawnManifest(wreck).forEach((lot,slot)=>{
  const broken=lot.bay!==undefined&&!!(state.detachedPods&(1<<lot.bay));
  if(onlySlot!==undefined&&onlySlot!==slot)return;
  if(state.claimed&(1<<slot)||!state.open&&!broken)return;
  if(world.some(e=>!e.dead&&e.kind==='salvage'&&e.burialSerial===wreck.burialSerial&&e.burialSlot===slot))return;
  const offset=lot.bay!==undefined?[lot.bay%2?1.45:-1.45,.15,lot.bay<2?-.715:.465]:[slot%2?8:-8,5,-5+10*Math.floor(slot/2)];
  let pos=mountToWorld(offset,wreck.pos,axes,lot.bay!==undefined?wreck.scale:1);
  if(lot.mountSlot!==undefined){
   const turret=!!U.guns[lot.index].turret;
   const body=wreckContactMesh(wreck);
   const mount=nativeWreckCharts[p.system]?.gunSockets?.[Models.names[wreck.model]]?.(body,lot.mountSlot)||(turret?turretSocket(wreck.model,lot.mountSlot,body):fixedSocket(wreck.model,lot.mountSlot,false,body));
   const surface=mountToWorld(mount.surface,wreck.pos,axes,wreck.scale);
   pos=V.add(surface,V.mul(worldWeaponAxis(mount.normal,axes),6));
  }else if(lot.socket){
   const rack=wreckOrdnanceFrame(wreck,axes,lot);
   pos=V.add(rack.pos,V.mul(rack.normal,6));
  }else if(lot.kind==='freight'&&nativeWreckCharts[p.system]?.individualFittings){
   // Release the chest clear of the rolled hull, including a full-sized armoured transport.
   pos=V.add(wreck.pos,V.mul(axes[1],wreck.r+4));
  }
  const count=lot.kind==='freight'?state.bays?.[slot]??state.remaining??lot.count:state.roundsLeft?.[slot]??lot.count;
  const pod=add('salvage',lot.name+' × '+count,pos,{burialSerial:wreck.burialSerial,burialSlot:slot,crownGrave:wreck.crownGrave,outerWreck:wreck.outerWreck,
   trainBay:broken?undefined:lot.bay,podPaint:wreck.podPaint,trainPaint:wreckSurveySite(wreck)?.trainPaint,burialGun:lot.index,lotKind:lot.kind,cartridge:lot.cartridge,good:lot.kind==='freight'?lot.name:undefined,r:lot.bay!==undefined&&!broken?(wreckTransportPlan(wreck)?.podRadius||.65)*wreck.scale:2.3,scale:lot.bay!==undefined&&!broken?wreck.scale:.75});
  if(broken){
   const released={trainBay:lot.bay};
   (wreck.podPaint?poseTransportPod:poseWalkerPod)(released,wreck,2);
   pod.pos=released.pos;
  }else if(lot.bay!==undefined){
   if(wreck.podPaint)poseTransportPod(pod,wreck,state.bayReleaseAge??2);
   else poseWalkerPod(pod,wreck,state.bayReleaseAge??2);
  }
 });
}
function damageDawnStores(wreck,point,damage,mount){
 if(!(damage>0))return;
 if(mount?.wreckBay!=null){
  const bay=mount.wreckBay,bit=1<<bay;
  if(wreck.salvaged||graveState(wreck)?.open||detachedWreckPods(wreck)&bit)return;
  const lots=wreck.sealedRack??=dawnManifest(wreck),slot=lots.findIndex(l=>l.bay===bay);
  if(slot<0)return;
  const ledger=(p.outerWreckStores??={})[p.system]??={},state=ledger[wreck.burialSerial]??={claimed:0};
  const wear=state.podDamage??={},capacity=retailGunDamage(4000).damage;
  wear[bay]=Math.min(capacity,(wear[bay]||0)+damage);
  if(wear[bay]+1e-10>=capacity){
   state.detachedPods=(state.detachedPods||0)|bit;
   if(wreck.trackedGun==='wreck-pod-'+bay)delete wreck.trackedGun;
   spawnDawnStores(wreck,slot);burst(point,'#d9985e',10,18);notify('Freight pod ruptured · B to tractor');
  }
  save();return;
 }
 if(wreck.wreckFuseDamage){
  if(graveState(wreck)?.open||wreck.salvaged)return;
  const ledger=(p.outerWreckStores??={})[p.system]??={};
  const state=ledger[wreck.burialSerial]??={};
  state.fuseDamage=(state.fuseDamage||0)+damage;
  if(state.fuseDamage+1e-10<wreck.wreckFuseDamage){save();return}
 }
 openDawnStores(wreck,point);
}
function openDawnStores(wreck,point){
 if(!wreck.burialWeapon||wreck.salvaged||graveState(wreck)?.open)return;
 const ledger=wreck.outerWreck?((p.outerWreckStores??={})[p.system]??={}):wreck.crownGrave?(p.crownStores??={}):(p.dawnStores??={});
 const state=ledger[wreck.burialSerial]??={};state.claimed??=0;state.open=true;delete state.fuseDamage;
 if(wreck.trackedGun!=='wreck-rack')delete wreck.trackedGun;
 if(wreck.podPaint||wreckTrainPods(wreck))ledger[wreck.burialSerial].bayReleaseAge=0;
 spawnDawnStores(wreck);burst(point,'#d9985e',10,18);
 notify('Freight clamps released · B to tractor');save();
}
function inspectDawnWreck(wreck){
 if(!wreck.burialWeapon){notify('Cold frame · missing freight clamps and empty rails');return}
 if(wreck.salvaged){notify('The freight cradle is empty');return}
 if(graveState(wreck)?.open)notify('Open cradle · tractor the loose stores',4500);
 else if(wreck.podPaint||wreckTrainPods(wreck))notify('Fire on a freight pod to spill its cargo, or the hull to release the remaining clamps.',5000);
 else notify('Sealed freight cradle · fire on the hull to release its stores',4500);
}
function collectDawnStore(pod){
 const state=graveState(pod),slot=pod.burialSlot,bit=1<<slot;
 if(!state||state.claimed&bit||pod.dead)return;
 const wreck=world.find(e=>e.kind==='wreck'&&e.burialSerial===pod.burialSerial);
 if(!wreck)return;
 const manifest=dawnManifest(wreck),lot=manifest[slot];
 if(!state.open&&!(lot.bay!==undefined&&state.detachedPods&(1<<lot.bay)))return;
 let count=lot.count,complete=true;
 if(Number.isInteger(lot.index)){addEquipment(lot.index,count);observeWare('gun',lot.index,'Burial flight salvage')}
 if(lot.kind==='freight'){
  const remaining=state.bays?.[slot]??state.remaining??count;count=Math.min(remaining,holdSize()-load());
  if(count<=0){notify('Make space in your cargo hold.');return}
  receiveCommodity(lot.name,count,0);observeCargo(lot.name,'Burial flight salvage');
  if(lot.bay!==undefined)(state.bays??={})[slot]=remaining-count;else state.remaining=remaining-count;
  complete=count===remaining;
  if(!complete)pod.name=lot.name+' × '+(remaining-count);
 }
 const item=lot.cartridge?cartridges.get(lot.cartridge):null;
 if(lot.kind==='mount'&&item.type==='launcher'){
  p.launcherOwned.push(item.index);
  observeWare('launcher',item.index,'Burial flight salvage');
 }else if(lot.kind==='dropper'||lot.kind==='mount'){
  const type=item?.type||'mine',spec=item?.spec||Hardware.mine.find(o=>o.id==='serration');
  const owned=(p.hardwareOwned??={})[type]??=[];
  if(owned.includes(spec.id)){
   const spares=p.hardwareSpares??={};spares[spec.id]=(spares[spec.id]||0)+1;
  }else owned.push(spec.id);
  observeHardware(type,spec,'Burial flight salvage');
 }
 if(lot.kind==='mines'||lot.kind==='warheads'||lot.kind==='rounds'){
  const item=cartridges.get(lot.cartridge||(lot.kind==='mines'?'mine/serration':'null-letter'));
  const remaining=state.roundsLeft?.[slot]??count,aboard=roundsAboard(item);
  count=Math.min(remaining,roundLimit-aboard);
  if(count<=0){notify('Magazine full · '+item.name);return}
  writeRounds(item,aboard+count);observeCartridge(item,'Burial flight salvage');
  (state.roundsLeft??={})[slot]=remaining-count;complete=count===remaining;
  if(!complete)pod.name=lot.name+' × '+(remaining-count);
 }
 if(complete){state.claimed|=bit;pod.dead=true}
 sound('tractor');flight.auto=null;
 if(state.claimed===(1<<manifest.length)-1){
  wreck.salvaged=true;(p.discovered??={})[wreck.entry]=true;
  const mark=world.find(q=>q.wreckLead===wreck.name);
  if(mark)removeWaypoint(mark.id);
 }
 log('Recovered '+count+' × '+lot.name+' · '+wreck.name);notify(lot.name+' × '+count+' aboard');save();
}
function nullRoundTrade(sale){
 if(!tradeRounds('null-letter',1,sale))return;
 sound('select');refreshStation();
}
function nullRoundCounter(){
 if(!p.nullRounds&&pilotRank()<30)return '';
 const open=!!OrdnanceMarkets.stock(p.system,p.port)?.size;
 return '<div class="equiprow"><div><b>Null Letter warheads</b><div class="small">'+(p.nullRounds||0)+' aboard · experimental EMP ammunition</div></div><div class="actions">'+button('Buy one · 7,229 cr','nullround:buy','smallBtn','',!open||pilotRank()<30||p.credits<7229||p.nullRounds>=roundLimit)+button('Sell one · 7,229 cr','nullround:sell','smallBtn','',!open||!p.nullRounds)+'</div></div>';
}

const burialHullCache=new WeakMap();
function hasNullLetterRack(wreck){
 return Models.names[wreck.model]==='Hammerhead'&&
  (wreck.sealedRack??=dawnManifest(wreck)).some(l=>l.kind==='warheads');
}
function nullLetterRack(wreck,basis){
 return portableRackFrame(wreck.model,wreck.pos,basis,wreck.scale,'starboard',.39,{kind:'emp',tier:10},.26);
}
function wreckOrdnanceFrame(wreck,basis,lot){
 const item=cartridges.get(lot.cartridge),body=wreckContactMesh(wreck);
 if(item.type==='launcher'){
  const size=.36,rack=portableRackFrame(wreck.model,wreck.pos,basis,wreck.scale,lot.socket==='starboard'?'starboard':lot.socket==='keel'?'tractor':true,size,item.spec,.22,false,body);
  return {key:rack.key,model:rack.model,pos:rack.pos,size,axes:rack.basis,normal:rack.basis[1]};
 }
 const rack=ordnanceRack(item.type,{pos:wreck.pos,direction:basis},item.spec,wreck.model,wreck.scale,body);
 return {key:'wreck-'+lot.cartridge,model:()=>rack.mesh,pos:rack.center,size:rack.size,axes:rack.axes,normal:rack.normal};
}
function wreckGunSeat(wreck,basis,lot,slot){
 const mount=lot.mountSlot??slot,turret=!!U.guns[lot.index].turret;
 const body=lot.mountSlot===undefined&&!castawayFrame(wreck)?undefined:wreckContactMesh(wreck);
 const seat=body&&nativeWreckCharts[wreck.system||p.system]?.gunSockets?.[Models.names[wreck.model]]?.(body,mount);
 const socket=weaponSocketFrame(wreck.model,mount,turret,wreck.pos,basis,wreck.scale,body,seat);
 return {socket,direction:seat?basis[2]:socket.basis[2],ventral:seat?.ventral||turret&&mount%2===1};
}
function wreckSelectableFittings(wreck){
 if(wreck.cargoDepot)return depotSockets.map((_,i)=>({
  key:'store-'+i,label:'Bay 0'+(i+1),depotBay:i,
  name:depotBayHP(wreck,i)>0?(wreck.depotKey?depotRackSite(wreck).good:'Superconductors'):'Empty cradle',
  integrity:Math.ceil(100*depotBayHP(wreck,i)/coldStorePodHP)
 }));
 if(!wreck.burialWeapon)return [];
 const rows=[];
 if(hasNullLetterRack(wreck))rows.push({key:'wreck-rack',label:'Experimental launcher',name:'Null Letter launcher',rack:true});
 if(wreck.salvaged||graveState(wreck)?.open)return rows;
 const lots=wreck.sealedRack??=dawnManifest(wreck);
 for(const [i,lot] of lots.entries()){
  if(lot.bay!==undefined&&(wreck.podPaint||wreckTrainPods(wreck))&&!(detachedWreckPods(wreck)&(1<<lot.bay)))
   rows.push({key:'wreck-pod-'+lot.bay,label:'Freight pod '+(lot.bay+1),name:'Sealed freight pod',bay:lot.bay,
    integrity:ceilCaseReading(100*(1-(graveState(wreck)?.podDamage?.[lot.bay]||0)/retailGunDamage(4000).damage))});
  if(lot.socket)rows.push({key:'wreck-socket-'+i,label:lot.socket==='mine'?'Mine dropper':'External rack',name:lot.name,lot});
  if(Number.isInteger(lot.index)){
   for(let slot=0;slot<lot.count;slot++){
    const mount=lot.mountSlot??slot;
    rows.push({key:'wreck-gun-'+i+'-'+slot,label:(U.guns[lot.index].turret?'Turret ':'Gun ')+(mount+1),name:lot.name,lot,slot});
   }
  }
 }
 return rows;
}
function wreckFittingPosition(wreck,mount){
 if(mount.depotBay!=null)return coldStorePodPosition(wreck,mount.depotBay);
 const basis=V.basis(wreck.yaw, wreck.pitch, wreck.roll);
 if(mount.bay!==undefined)return mountToWorld(wreckPodLocal(wreck,mount.bay),wreck.pos,basis,wreck.scale);
 if(mount.rack)return nullLetterRack(wreck,basis).pos;
 if(mount.slot==null)return wreckOrdnanceFrame(wreck,basis,mount.lot).pos;
 return wreckGunSeat(wreck,basis,mount.lot,mount.slot).socket.anchor;
}
function drawWreckFittings(wreck,r,basis,includePods=true){
 if(!wreck.burialWeapon)return;
 if(includePods&&(wreck.podPaint||wreckTrainPods(wreck))&&!(wreck.type==='wreck'?wreck.rackOpen:graveState(wreck)?.open)){
  for(const lot of wreck.sealedRack??=dawnManifest(wreck)){
   if(lot.bay===undefined||detachedWreckPods(wreck)&(1<<lot.bay))continue;
   const frame=wreckPodFrame(wreck,lot.bay,basis);
   r.mesh(frame.key,frame.model,frame.anchor,wreck.scale,basis,22);
  }
 }
 if(dist(wreck.pos,r.cam.eye)>400)return;
 const lots=wreck.sealedRack??=dawnManifest(wreck);
 if(wreck.fixedTurrets||wreck.walkerWreck)drawFixedWreckTurrets(wreck,r,basis);
 // The original loot fuse never reaches the sixth weapon hardpoint.
 const held=wreck.outerWreck&&wreckSurveySite(wreck);
 if(held?.fixedGun!==undefined){
  const index=U.guns.findIndex(g=>g.registry===held.gun);
  const {socket,direction}=wreckGunSeat(wreck,basis,{index,count:1,mountSlot:held.fixedGun},0);
  renderArticulatedWeapon(index,socket.anchor,direction,socket.anchor,socket.basis,false,r,socket.shoe);
 }
 // The fixed experimental rack stays on its wing when the warhead lot releases.
 if(hasNullLetterRack(wreck)){
  const seat=nullLetterRack(wreck,basis);
  r.mesh(seat.key,seat.model,seat.pos,.39,seat.basis);
 }
 if(wreck.salvaged||(wreck.type==='wreck'?wreck.rackOpen:graveState(wreck)?.open))return;
 for(const lot of lots){
  if(lot.socket){
   const rack=wreckOrdnanceFrame(wreck,basis,lot);
   r.mesh(rack.key,rack.model,rack.pos,rack.size,rack.axes);
  }
  if(!Number.isInteger(lot.index))continue;
  for(let slot=0;slot<lot.count;slot++){
   const {socket,direction,ventral}=wreckGunSeat(wreck,basis,lot,slot);
   renderArticulatedWeapon(lot.index,socket.anchor,direction,socket.anchor,socket.basis,ventral,r,socket.shoe);
  }
 }
}
function castawayFrame(wreck){return !wreck.outerWreck&&wreck.burialSerial>=1&&wreck.burialSerial<=23&&Models.names[wreck.model]==='Sabre'&&(wreck.system||p.system)==='Omicron Alpha'}
function strippedWreck(wreck){
 if(castawayFrame(wreck))return 'wings'; // The solar's 3601-HP appearance fuse removes both port and both starboard wing groups.
 const site=wreck.outerWreck&&wreckSurveySite(wreck);
 if(site?.damage)return site.damage;
 if(site?.strippedWings&&site.strippedFins)return 'wingsAndTail';
 return site?.strippedWings?'wings':site?.strippedFins?'fins':null;
}
function wreckContactMesh(wreck){
 const damage=strippedWreck(wreck);
 if(damage)return Models.strippedFighter(wreck.model,damage);
 if(wreck.podPaint){
  const empty=!!(wreck.type==='wreck'?wreck.rackOpen:graveState(wreck)?.open);
  return wreckTransportPlan(wreck)?.mesh(empty)||Models.wreckTransport(wreck.model,wreck.podPaint,empty);
 }
 if(wreckTrainPods(wreck))return Models.wreckTrain(!(wreck.type==='wreck'?wreck.rackOpen:graveState(wreck)?.open),wreckSurveySite(wreck)?.trainPaint);
 return shipMesh(wreck.model);
}
function derelictSurface(e,against){
 if(e.cargoDepot)return coldStoreSurface(e,against);
 const basis=V.basis(e.yaw,e.pitch,e.roll);
 const pods=e.podPaint||wreckTrainPods(e);
 if(!pods&&!e.walkerWreck&&!e.fixedTurrets&&!strippedWreck(e)&&!hasNullLetterRack(e))return against(wreckContactMesh(e),e.pos,basis,e.scale);
 const frame=pods?bareWreckFreighter(e):wreckContactMesh(e);
 let first=against(frame,e.pos,basis,e.scale);
 if(pods&&!graveState(e)?.open&&!e.salvaged){
  for(const lot of e.sealedRack??=dawnManifest(e)){
   if(lot.bay===undefined||detachedWreckPods(e)&(1<<lot.bay))continue;
   const pod=wreckPodFrame(e,lot.bay,basis),hit=against(pod.model(),pod.anchor,basis,e.scale);
   if(hit&&(!first||hit.distance<first.distance))first={...hit,mount:{wreckBay:lot.bay}};
  }
 }
 const inspector={cam:{eye:e.pos},mesh(key,build,pos,scale,axes){
  const hit=against(build(),pos,axes,scale);
  if(hit&&(!first||hit.distance<first.distance))first=hit;
 }};
 drawWreckFittings(e,inspector,basis,false);return first;
}
function bareWreckFreighter(wreck){
 return wreck.podPaint?(wreckTransportPlan(wreck)?.mesh(true)||Models.wreckTransport(wreck.model,wreck.podPaint,true)):Models.wreckTrain(false);
}
// The bow lamp follows a confirmed search contact. Its light comes from
// the ship even in an external camera. The wreck itself stays unpowered.
function dawnWreckBeam(wreck){
 if(!wreck.outerWreck||mode!=='flight'||target()!==wreck||!wreckSurveySite(wreck)?.search||
    !locationKnown(wreck)||!sensorVisible(wreck))return null;
 const delta=V.sub(wreck.pos,flight.pos),range=V.len(delta);
 if(range<1||range>=300)return null;
 const axis=V.mul(delta,1/range),forward=V.dot(axis,flight.direction[2]);
 if(forward<=.88)return null;
 // Check only to the near edge of the wreck. The lamp cannot shine
 // through a crossing hull or a piece of the surrounding debris field.
 const reach=range-wreck.r;
 for(const e of world){
  if(e===wreck||e.dead||e.docked||!e.r||e.kind==='waypoint'&&!e.oreAid||e.kind==='hole')continue;
  if(e.kind!=='planet'&&dist(e.pos,flight.pos)>range+Math.max(160,2*e.r))continue;
  if(weaponRayContact(flight.pos,axis,e,reach))return null;
 }
 const beam=smoothStep(clamp((forward-.88)/.10,0,1))*smoothStep(clamp((300-range)/150,0,1));
 return {axis:V.mul(axis,-1),power:beam/(1+(range/135)**2)};
}
function drawDawnWreck(e,r,rot){
 const beam=dawnWreckBeam(e),sector=r.systemLighting;
 // Light the stripped fuselage and the guns still bolted to it together.
 // WebGL consumes linear irradiance, Canvas uses display-space gains.
 if(beam)r.systemLighting={sample(pos,linear){
  const sky=sector?.sample(pos,linear);
  const lamp={axis:beam.axis,rgb:V.mul(linear?[4.2,4.9,5.6]:[2.35,2.75,3.1],beam.power)};
  return {ambient:sky?.ambient||[.24,.26,.29],rays:[...(sky?.rays||[]),lamp],weight:sky?1:Math.min(1,2*beam.power)};
 }};
 try{
  r.mesh('burial-hull-'+(e.podPaint?e.entry:e.model)+'-'+e.burialSerial+(strippedWreck(e)||'')+(e.podPaint||e.walkerWreck&&e.model===34?(graveState(e)?.open?'-empty':'-loaded'):''),()=>dawnWreckHull(e),e.pos,e.scale,rot,e.walkerWreck?22:0);
  drawWreckFittings(e,r,rot);
 }finally{if(beam)r.systemLighting=sector}
}
function dawnWreckHull(wreck){
 const hull=wreck.podPaint||wreckTrainPods(wreck)?bareWreckFreighter(wreck):wreckContactMesh(wreck),serial=wreck.burialSerial;
 let variants=burialHullCache.get(hull);
 if(!variants)burialHullCache.set(hull,variants=new Map());
 if(variants.has(serial))return variants.get(serial);
 const color=new Float32Array(hull.c.length),emission=new Float32Array(hull.e.length);
 const scar=(serial%7-3)*.42,breakLine=((serial*7)%17-8)*.24;
 for(let i=0;i<hull.p.length;i+=3){
  const x=hull.p[i],y=hull.p[i+1],z=hull.p[i+2];
  const scorch=Math.exp(-Math.abs(x-scar)*1.8-Math.abs(z-breakLine)*.65);
  const wear=.65+.09*Math.sin(z*2.8+serial)+.06*Math.cos(x*6.8-y*4.4);
  const grey=(hull.c[i]*.32+hull.c[i+1]*.52+hull.c[i+2]*.16)*wear;
  color[i]=grey*(1-.71*scorch)+.047;
  color[i+1]=grey*(1-.83*scorch)+.035;
  color[i+2]=grey*(1-.86*scorch)+.033;
 }
 const mesh={...hull,c:color,e:emission};
 variants.set(serial,mesh);return mesh;
}
function drawDawnLot(e,r,t){
 if(e.trainBay!==undefined){
  const side=e.trainBay%2?1:-1;
  r.mesh('loose freight pod '+side+' '+(e.podPaint||e.trainPaint||''),()=>freightCaseMesh(e),e.pos,e.scale,V.basis(e.yaw,e.pitch,e.roll),22);
  r.glow(V.add(e.pos,[0,7,0]),'#a6d4e9',.65);return;
 }
 const slot=e.burialSlot,item=cartridges.get(e.cartridge),spec=item?.spec||Hardware.mine.find(o=>o.id==='serration');
 const build=()=>{
  if(Number.isInteger(e.burialGun))return Items.weapon(U.guns[e.burialGun]);
  if(e.lotKind==='freight')return Items.commodity(e.good);
  if(e.lotKind==='mount')return item.type==='launcher'?Items.weapon(spec):Items.hardware(spec,item.type);
  if(e.lotKind==='dropper')return Items.hardware(spec,'mine');
  if(e.lotKind==='mines'||item?.type==='mine')return Items.mine(spec);
  if(item?.type==='countermeasure')return Items.flare(spec);
  return Items.projectile(item?.spec||{name:'Null Letter',kind:'emp'});
 };
 r.mesh('burial-lot-'+(e.lotKind||'gun')+'-'+(e.cartridge??e.burialGun??e.good??''),build,e.pos,e.scale,V.basis(e.burialSerial+t*.085,.25));
 r.glow(V.add(e.pos,[0,e.scale,0]),'#9be9c7',.44+.13*Math.sin(t*2+slot));
}
