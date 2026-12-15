import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function group(south=true){
 const {run}=game();
 run(`arrive('Kepler');spawnClock=1e6;
 const south=${south},destination=south?'Colorado':'Shikoku',portName=south?'Pueblo Station':'Deshima Station';
 const gate=()=>laneRoutePort('gate:'+destination),dock=()=>laneRoutePort(portName);
 const cargo=()=>world.filter(e=>e.asterGroup===16&&!e.dead);
 const lead=()=>cargo()[0],pilot=()=>getE(flight.auto),reload=()=>{save();startPilot('free')};
 const leave=e=>{e.pos=gate().pos.slice();flyAsterTrade(e,.05)};
 const complete=()=>updateTransit(transit.duration-transit.age);
 const cross=()=>{if(!transit)transitStart(gate());complete();complete()};
 p.asterTraffic={heartbeat:3,next:17};
 for(const [i,role] of ['transport','escort'].entries()){
  const e=createAsterTrader(0,role,i,16,false,south,V.add(gate().pos,[0,0,-150-i*160]));
  e.asterLeg='gate';
 }
 flight.pos=V.add(gate().pos,[300,0,-400]);
 flight.vel=[0,0,0];flight.speed=0;
 maneuver('formation',lead())`);
 return run;
}

for(const south of [true,false])test('Aster '+(south?'south':'north')+' freight stays together through clearance, both tunnels and Continue',()=>{
 const run=group(south);
 assert.ok(run(`lead().health-=8;lead().cargo={Oxygen:17};scanShip(lead());
  const before=lead().health,birth=lead().hullBirth,finish=String(npcHullFinish(lead()));
  const shipKey=JSON.stringify(['vessel',scannedVesselId(lead())]),pageForShip=()=>p.notebook[shipKey];
  cargo()[1].mineStock=4;leave(cargo()[1]);reload();
  pilot()===lead()&&cargo().length===1&&p.asterCrossing.ships.length===1`));
 assert.ok(run("leave(lead());reload();pilot()===gate()&&flight.autoMode==='dock'"));
 assert.ok(run("transitStart(gate());reload();transit.passagePhase==='launch'"));
 assert.ok(run("complete();reload();transit.passagePhase==='out'"));
 assert.ok(run("complete();reload();transit.passagePhase==='in'&&cargo().length===2"));
 assert.ok(run("complete();reload();pilot()===lead()&&flight.autoMode==='formation'&&lead().asterSlot===0"));
 assert.ok(run("String(npcHullFinish(lead()))===finish&&String(pageForShip().hullFinish)===finish"));
 assert.ok(run(`p.system===destination&&lead().health===before&&lead().hullBirth===birth&&
  lead().scanReport.destination===portName&&npcCargo(lead()).Oxygen===17&&cargo()[1].mineStock===4&&
  cargo().every(e=>getE(e.routeDestination)===dock())`));
 assert.ok(run(`const entry=berthFrame(dock(),lead()).exit;
  lead().pos=entry;lead().vel=[0,0,0];flyAsterTrade(lead(),.05);reload();
  flight.auto==null&&lead().npcPort.phase==='approach'`));
 assert.ok(run(`const first=lead();for(let i=0;i<600&&!first.docked;i++)updateNpcPort(first,.05);
  first.docked&&!first.dead&&p.log.some(line=>line.includes('Cargo delivered'))`));
 assert.ok(run(`reload();cargo().length===2&&lead().docked&&!lead().scanReport&&!Object.keys(npcCargo(lead())).length`));
 assert.ok(run(`updateNpcPort(lead(),12);reload();lead().npcPort.age===12&&lead().health===before`));
 assert.ok(run(`updateNpcPort(lead(),12);reload();lead().npcPort.phase==='launch'&&!lead().docked&&lead().backhaul`));
 assert.ok(run(`const goods=Object.keys(npcCargo(lead()));
  goods.length===1&&CommodityMarkets.stock(p.system,portName).includes(goods[0])&&
  asterFreightGoods[0].includes(goods[0])&&p.log.filter(line=>line.includes('Cargo delivered')).length===1`));
 assert.ok(run(`const home=()=>laneRoutePort('gate:Kepler');
  updateNpcPort(lead(),12);lead().formedUp=true;cargo()[1].dead=true;
  flight.pos=V.add(home().pos,[250,0,-400]);lead().pos=V.add(home().pos,[240,0,-480]);
  scanShip(lead());maneuver('formation',lead());lead().scanReport.destination===home().name`));
 assert.ok(run(`pageForShip().system===destination&&pageForShip().waybills.length===1&&
  pageForShip().waybills[0].lines[0].seen===17&&pageForShip().cargo.includes(goods[0])&&
  String(notebookModel(pageForShip(),renderer).mode.hullFinish)===finish`));
 assert.ok(run(`departAsterFreight(lead(),home());reload();pilot()===home()&&flight.autoMode==='dock'`));
 assert.ok(run(`transitStart(home());complete();reload();complete();reload();
  p.system==='Kepler'&&transit.passagePhase==='in'&&cargo().length===1`));
 assert.ok(run(`complete();reload();pilot()===lead()&&lead().asterDestination==='freeport'&&
  lead().hullBirth===birth&&lead().health===before&&npcCargo(lead())[goods[0]]>0&&!p.asterCrossing`));
 assert.ok(run("String(npcHullFinish(lead()))===finish"));
 assert.ok(run(`const hub=laneRoutePort('Ames Research Station'),b=asterDockFrame(hub,'E',lead());
  lead().asterLeg='port-inbound';lead().asterVisit={phase:'approach',slot:'E'};
  lead().pos=b.inside.slice();lead().vel=[0,0,0];flyAsterPortVisit(lead(),.05);
  const receipts=()=>p.log.filter(line=>line.includes('Cargo delivered to '+hub.name));
  receipts().length===1&&!lead().asterReceiptDue&&!lead().scanReport&&!Object.keys(npcCargo(lead())).length`));
 assert.ok(run(`reload();flyAsterPortVisit(lead(),6.1);
  receipts().length===1&&Object.keys(npcCargo(lead())).every(g=>CommodityMarkets.stock('Kepler',hub.name).includes(g))`));
});

test('watching from a distance, flying a mission or leaving formation never orders a jump',()=>{
 for(const change of ['manualFlight()','flight.pos=[0,0,0]','p.mission={source:"story"}','recordAggression(lead())']){
  const run=group();
  run(change+';leave(lead());leave(lead());saveAsterDelivery()');
  assert.ok(run('!p.asterCrossing&&!transit&&flight.autoMode!=="dock"'),change);
 }
});

test('a manual break before clearance cancels the escort even after Continue',()=>{
 const run=group();
 assert.ok(run("leave(lead());leave(lead());!!p.asterCrossing?.jump"));
 assert.ok(run("manualFlight();reload();!p.asterCrossing&&flight.auto==null"));
});

test('setting a different arrival order keeps the freight in space and the pilot on the new heading',()=>{
 const run=group(false);
 run(`leave(lead());leave(lead());cross();
  transit.arrivalOrder={target:chartHelmContact(dock()),kind:'goto'};complete()`);
 assert.ok(run("pilot()===dock()&&flight.autoMode==='goto'&&cargo().length===2"));
});

test('a helm override cancels clearance without needing a save or a second command',()=>{
 const run=group();
 run('leave(lead());leave(lead());toggleCruise();updateFlight(.03)');
 assert.ok(run('!p.asterCrossing&&!transit&&flight.auto==null'));
});

test('a dead member stays behind and the surviving formation resumes at cruise speed',()=>{
 const run=group();
 run(`cargo()[1].dead=true;leave(lead());cross();complete();
  flight.vel=[320,0,175];flight.cruise=true;lead().cruise=true;reload()`);
 assert.ok(run('cargo().length===1&&pilot()===lead()&&lead().cruise&&flight.cruise&&flight.speed===V.len([320,0,175])'));
 assert.ok(run('manualFlight();reload();cargo().length===1&&flight.auto==null'));
});

test('each freight station keeps the delivery turning circle clear of generated rocks',()=>{
 const run=group();
 for(const [system,name] of [['Shikoku','Deshima Station'],['Colorado','Pueblo Station']]){
  assert.ok(run(`arrive('${system}');world.filter(e=>e.kind==='rock').every(e=>{
   const port=laneRoutePort('${name}');return dist(e.pos,port.pos)>=port.r+e.r+310;
  })`),name);
 }
});

test('a blackout during the Four Winds ride releases both ships in place and survives Continue',()=>{
 const run=group(false);
 run(`leave(lead());leave(lead());cross();complete();
  const ring=npcRouteLane(lead(),dock()),ref=escortLaneKey(ring);
  lead().pos=ring.pos.slice();flight.pos=V.add(ring.pos,[30,0,0]);startNpcLane(lead(),ring);
  const advance=()=>{updateTransit(.05);updateNpcLane(lead(),.05)};
  for(let i=0;i<80;i++)advance();
  const point=lead().pos.slice();
  reload()`);
 assert.ok(run("flight.autoMode==='formation'&&transit.formation===lead().id&&lead().npcLane===transit.path&&dist(point,lead().pos)<.01"));
 assert.ok(run("damageLane(escortRing(ref),200);advance();!transit&&!lead().npcLane&&dist(point,lead().pos)<.01"));
 assert.ok(run(`simTime+=7;reload();
  const offline=escortRing(ref);
  laneOffline(offline)&&Math.abs(offline.disabledUntil-simTime-23)<1e-6&&flight.auto==null`));
 assert.ok(run('simTime+=24;updateLaneRepairs();!laneOffline(offline)&&offline.laneHull===180'));
});

test('a landed consignment is finite, tied to the receiving port and available only for this visit',()=>{
 const run=group();
 run(`mountViewer=()=>{};renderPortVista=()=>{};
  lead().cargo={Oxygen:5};leave(lead());leave(lead());cross();complete();
  const index=U.goods.findIndex(g=>g.name==='Oxygen'),good=U.goods[index];
  const carrier=lead().name;
  const place=()=>{lead().pos=berthFrame(dock(),lead()).exit;lead().vel=[0,0,0];flyAsterTrade(lead(),.05)};
  place();`);
 assert.ok(run('lead().npcPort.phase==="approach"&&!p.asterReceipt'));
 assert.ok(run(`updateNpcPort(lead(),20);reload();p.asterReceipt.lots.Oxygen.count===5&&lead().docked`));
 assert.ok(run(`dockAt(dock());!p.asterReceipt&&buybackLot(good).count===5&&dealerStock('goods').includes(index)`));
 assert.ok(run(`p.credits=25000;stationPage('concourse');ui.innerHTML.includes('manifestlot:'+index)`));
 assert.ok(run(`counter.stock='hold';counter.qty=12;doAction('manifestlot:'+index);
  const offer=ui.innerHTML,start=p.credits,price=counterQuote(good).buy;
  counter.qty===1&&counter.stock==='dealer'&&counter.selected.goods===index&&p.credits===25000&&
  offer.includes('5 left this visit')&&offer.includes('Offloaded by')&&buybackLot(good).carrier===carrier`));
 assert.ok(run(`!tradeCommodity(index,6,false)&&tradeCommodity(index,2,false)&&p.credits===start-2*price`));
 assert.ok(run(`reload();lead().docked&&buybackLot(good).count===3&&p.cargo.Oxygen===2&&!p.asterReceipt`));
 assert.ok(run(`tradeCommodity(index,3,false)&&!dealerStock('goods').includes(index)&&!tradeCommodity(index,1,false)`));
 assert.ok(run(`!asterLandingCard()&&tradeCommodity(index,1,true)&&buybackLot(good).count===1&&!asterLandingCard()`));
 assert.ok(run(`
  finishLaunch();!p.commodityBuyback&&!p.asterReceipt&&lead().docked`));
});

test('a straggler outside the gate queue stays behind without recalling the pilot',()=>{
 const run=group();
 assert.ok(run(`const escort=cargo()[1];escort.pos=V.add(gate().pos,[0,0,-11000]);leave(lead());
  !escort.dead&&pilot()===gate()&&p.asterCrossing.ships.length===1`));
 assert.ok(run(`reload();cross();complete();cargo().length===1&&pilot()===lead()&&lead().asterSlot===0`));
});

test('regular stock stays unlimited and the desk does not release a destroyed shipment',()=>{
 const run=group(false);
 assert.ok(run(`lead().cargo={Oxygen:8};leave(lead());leave(lead());cross();complete();
  lead().pos=berthFrame(dock(),lead()).exit;flyAsterTrade(lead(),.05);updateNpcPort(lead(),20);
  lead().docked&&!p.asterReceipt`));
 const lost=group();
 assert.ok(lost(`lead().cargo={Oxygen:8};leave(lead());leave(lead());cross();complete();
  lead().dead=true;reload();!p.asterReceipt&&cargo().length===1`));
});

for(const south of [false,true])test('an independent '+(south?'Red Mesa':'Four Winds')+' crossing can catch a working ship without commandeering the helm',()=>{
 const run=group(south);
 assert.ok(run(`lead().cargo={'Luxury Food':9};lead().cargoAge={'Luxury Food':90};
  lead().health-=7;const hull=lead().hullBirth,hp=lead().health;
  scanShip(lead());manualFlight();leave(lead());leave(lead());
  ageAsterDispatches(32);reload();
  !cargo().length&&!flight.auto&&!p.asterCrossing&&p.asterDispatches.length===2&&p.asterDispatches[0].age===32`));
 assert.ok(run(`cross();reload();complete();reload();
  !flight.auto&&!transit&&!p.asterDispatches&&cargo().length===2&&lead().hullBirth===hull&&
  lead().health===hp&&lead().scanReport.destination===portName&&
  npcCargo(lead())['Luxury Food']===8&&lead().cargoAge['Luxury Food']===22&&!p.asterReceipt`));
 assert.ok(run(`dist(lead().pos,flight.pos)>4000&&dist(lead().pos,cargo()[1].pos)>120&&
   (south?lead().cruise:lead().npcLane?.age>0)`));
 assert.ok(run(`const at=lead().pos.slice();reload();dist(lead().pos,at)===0&&cargo().length===2&&!flight.auto`));
});

test('cancelling gate clearance releases the pilot but the file is still there for a later manual crossing',()=>{
 const run=group();
 assert.ok(run(`leave(lead());leave(lead());manualFlight();reload();
   !p.asterCrossing&&p.asterDispatches.length===2`));
 assert.ok(run(`cross();complete();reload();!pilot()&&!p.asterDispatches&&cargo().length===2`));
});

test('separate departures at the same gate retain separate hulls, formation slots and service queues',()=>{
 const run=group();
 assert.ok(run(`manualFlight();leave(lead());leave(lead());
  const next=createAsterTrader(2,'transport',0,17,false,true,gate().pos.slice()),id=next.hullBirth;
  next.asterLeg='gate';maneuver('formation',next);leave(next);cross();complete();reload();
  const all=()=>world.filter(q=>q.deliveryPort&&!q.dead);
  all().length===3&&pilot().hullBirth===id&&pilot().asterGroup===17&&cargo().length===2&&!p.asterDispatches`));
 assert.ok(run(`manualFlight();maneuver('formation',lead());reload();pilot()===lead()&&all().length===3`));
 assert.ok(run(`const lone=all().find(q=>q.asterGroup===17),b=berthFrame(dock(),lone);
  lone.backhaul=true;lone.pos=mountToWorld([250,110,340],b.exit,b.basis,1);
  musterAsterReturn(lone,6.1);lone.formedUp&&!lead().formedUp`));
});

test('homeward freight crossing ahead of the pilot reserves its local serial and uses the Aster lane',()=>{
 const run=group(false);
 assert.ok(run(`leave(lead());leave(lead());cross();complete();manualFlight();
  const returnGate=laneRoutePort('gate:Kepler'),hauler=lead(),mark=hauler.hullBirth;
  hauler.backhaul=true;hauler.cargo={Water:41};hauler.pos=returnGate.pos.slice();departAsterFreight(hauler,returnGate);
  ageAsterDispatches(19);reload();!p.asterCrossing.back&&p.asterDispatches.length===1`));
 assert.ok(run(`transitStart(laneRoutePort('gate:Kepler'));complete();complete();complete();reload();
  !p.asterCrossing&&!p.asterDispatches&&p.asterTraffic.next>16&&cargo().length===1&&!flight.auto&&
  lead().hullBirth===mark&&lead().asterReceiptDue&&lead().asterDestination==='freeport'&&lead().cargo.Water===41`));
});

test('old, hostile and mission traffic cannot turn into a dealer shipment',()=>{
 for(const change of ['','recordAggression(lead())','p.mission={source:"story"}']){
  const run=group();
  run('manualFlight();'+change+';leave(lead())');
  if(change)assert.ok(run('!p.asterDispatches'),change);
  else assert.ok(run('ageAsterDispatches(361);reload();cross();complete();!p.asterDispatches&&!cargo().length&&!p.asterReceipt'));
 }
});

test('the pilot log leads from a scanned departure to the receiving counter without setting the helm',()=>{
 const run=group();
 assert.ok(run(`lead().cargo={Oxygen:7};scanShip(lead());manualFlight();leave(lead());leave(lead());reload();
  openPage('log');ui.innerHTML.includes('Freight watch')&&ui.innerHTML.includes('7 × Oxygen')&&
  ui.innerHTML.includes(DisplayNames.text(asterTraderName(0,'transport',16,0)))&&!ui.innerHTML.includes('undefined')`));
 assert.ok(run(`doAction('freightfix:'+gate().id);page==='map'&&chartSelectedContact()===gate()&&!flight.auto`));
 assert.ok(run(`stack.length=0;enterFlight(true);cross();complete();reload();
  const desk=dock();asterFreightLog().includes('Inbound')&&asterFreightFixes().get(desk.id).dest===desk`));
 assert.ok(run(`lead().pos=berthFrame(desk,lead()).exit;flyAsterTrade(lead(),.05);updateNpcPort(lead(),20);
  asterFreightLog().includes('Just landed')&&asterFreightLog().includes('7 × Oxygen')`));
 assert.ok(run(`mountViewer=()=>{};renderPortVista=()=>{};dockAt(desk);!asterFreightLog()&&!!asterLandingCard()`));
});

test('no freight intel leaks from an unseen shipment and simultaneous hulls arrive clear of each other',()=>{
 const run=group(false);
 assert.ok(run(`manualFlight();leave(lead());leave(lead());!asterFreightLog()`));
 assert.ok(run(`ageAsterDispatches(27);cross();complete();reload();
  !asterFreightLog()&&dist(lead().pos,cargo()[1].pos)>lead().r+cargo()[1].r+65`));
});

test('a pilot using the Red Mesa hole meets the ship at its own gate, never at the player exit',()=>{
 const run=group();
 assert.ok(run(`manualFlight();lead().cargo={Oxygen:7};scanShip(lead());const mark=lead().hullBirth;
  leave(lead());leave(lead());reload();
  const via=key=>{transitStart(laneRoutePort(key));while(transit)complete()};
  via('hole:Colorado');reload();
  const theirGate=laneRoutePort('gate:Kepler'),myHole=laneRoutePort('hole:Kepler');
  p.system===destination&&!flight.auto&&!p.asterDispatches&&cargo().length===2&&lead().hullBirth===mark&&
  dist(lead().pos,theirGate.pos)<2200&&dist(lead().pos,myHole.pos)>30000&&dist(lead().pos,flight.pos)>30000`));
 assert.ok(run(`V.dot(V.basis(lead().yaw,lead().pitch,lead().roll)[2],V.basis(theirGate.yaw,theirGate.pitch,theirGate.roll)[2])<-.999&&
  asterFreightFixes().get(dock().id)?.stage==='Inbound'&&!p.asterReceipt`));
});

test('a detour through Lens Reach keeps a scanned trail and uses the north gate’s lane on arrival',()=>{
 const run=group(false);
 assert.ok(run(`manualFlight();scanShip(lead());const mark=lead().hullBirth;
  leave(lead());leave(lead());ageAsterDispatches(27);
  const via=key=>{transitStart(laneRoutePort(key));while(transit)complete()};
  via('hole:Galileo');reload();p.system==='Galileo'&&p.asterDispatches.length===2&&
  !cargo().length&&!p.asterCrossing&&!flight.auto&&asterFreightFixes().get(gate().id)?.stage==='Connecting route'`));
 assert.ok(run(`via('gate:Shikoku');reload();
  p.system===destination&&!p.asterDispatches&&cargo().length===2&&lead().hullBirth===mark&&
  dist(lead().pos,flight.pos)>30000&&lead().npcLane&&getE(lead().npcLane.entry).laneRoute.includes('Kepler')&&
  asterFreightFixes().has(dock().id)&&!flight.auto`));
});

function delayedFlight(south,seconds){
 const run=group(south);
 run(`manualFlight();lead().cargo={'Construction Machinery':7,'Luxury Food':10};scanShip(lead());
  const birth=lead().hullBirth;
  const signed=()=>p.log.filter(l=>l.includes('Cargo delivered to '+portName));
  leave(lead());leave(lead());ageAsterDispatches(${seconds});reload();cross();complete();reload()`);
 return run;
}

test('catch a freighter in service after approaching independently, with spoilage only up to unloading',()=>{
 const run=delayedFlight(true,180);
 assert.ok(run(`lead().hullBirth===birth&&lead().npcPort.phase==='docked'&&lead().docked&&
  signed().length===1&&signed()[0].includes('9 × Luxury Food')&&p.asterReceipt.lots['Luxury Food'].count===9`));
 assert.ok(run(`for(let i=0;i<600&&lead().npcPort;i++)for(const e of cargo())updateNpcPort(e,.1);
  reload();lead().backhaul&&!lead().scanReport&&signed().length===1&&p.asterReceipt.lots['Luxury Food'].count===9`));
 assert.ok(run(`openPage('log');ui.innerHTML.includes('Signed waybills · 1')&&
  ui.innerHTML.includes('10 scanned · 9 received · 1 short')&&ui.innerHTML.includes(DisplayNames.text(portName))`));
});

test('a long detour can outlast an entire port call and still catch its delivery',()=>{
 const run=delayedFlight(false,390);
 assert.ok(run(`!cargo().length&&!flight.auto&&signed().length===1&&
  p.asterReceipt.lots['Construction Machinery'].count===7&&asterFreightFixes().get(dock().id)?.stage==='Just landed'`));
 assert.ok(run(`reload();p.asterDispatches.length===1&&p.asterDispatches[0].ship.hullBirth===birth&&
  p.asterDispatches[0].to==='Kepler'&&p.asterDispatches[0].age>100&&
  !p.asterDispatches[0].ship.scanReport&&signed().length===1&&p.asterReceipt.lots['Construction Machinery'].count===7`));
});

test('a much older scanned waybill leaves a signature without restocking the counter or respawning the return',()=>{
 const run=delayedFlight(false,650);
 assert.ok(run(`reload();!p.asterDispatches&&!p.asterReceipt&&!cargo().length&&signed().length===1&&
  signed()[0].includes('7 × Construction Machinery')&&!asterFreightFixes().size&&
  asterWaybillLog().includes('closed this lot before you arrived')`));
});

test('waybills require a scan and only keep the six most recent signed counts',()=>{
 const run=group(false);
 assert.ok(run(`const shipper=lead();shipper.cargo={Oxygen:7};
  unloadAsterDelivery(shipper,portName);!asterWaybillLog()`));
 assert.ok(run(`for(let i=1;i<=7;i++){
  shipper.cargo={Oxygen:i};scanShip(shipper);unloadAsterDelivery(shipper,portName)
 }
 reload();p.asterWaybills.map(w=>w.lines[0].received).join(',')==='7,6,5,4,3,2'&&!p.asterReceipt`));
});

test('a newer scanned departure replaces the expired trace only on its own route',()=>{
 const run=group(false);
 assert.ok(run(`manualFlight();scanShip(lead());leave(lead());
  const send=(n,s)=>{const e=createAsterTrader(0,'transport',0,n,false,s,gate().pos.slice());
   scanShip(e);departAsterFreight(e,laneRoutePort(s?'gate:Colorado':'gate:Shikoku'))};
  send(17,true);send(18,false);ageAsterDispatches(400);reload();
  p.asterDispatches.map(z=>z.group).join(',')==='17,18'`));
});

test('an old return signs at the Aster mooring without a phantom ship waiting for the pilot',()=>{
 const run=group(false);
 assert.ok(run(`leave(lead());leave(lead());cross();complete();manualFlight();
  const home=laneRoutePort('gate:Kepler'),hauler=lead();
  hauler.backhaul=true;hauler.cargo={Water:41};hauler.pos=home.pos.slice();flight.pos=V.add(home.pos,[220,0,0]);
  scanShip(hauler);departAsterFreight(hauler,home);ageAsterDispatches(820);reload();
  transitStart(laneRoutePort('gate:Kepler'));while(transit)complete();reload();
  !p.asterDispatches&&!cargo().length&&!p.asterReceipt&&p.asterWaybills.length===1&&
  p.asterWaybills[0].port==='Ames Research Station'&&p.asterWaybills[0].lines[0].received===41`));
});

function revisitFlight(south,seconds){
 const run=delayedFlight(south,seconds);
 run(`const via=key=>{transitStart(laneRoutePort(key));while(transit)complete();reload()};
  const out=()=>via('gate:Kepler'),comeBack=()=>via('gate:'+destination);
  const old=()=>world.find(q=>q.hullBirth===birth&&!q.dead)`);
 return run;
}

test('leaving a moving north lane and coming back keeps its exact phase, scan and hull',()=>{
 const run=revisitFlight(false,27);
 assert.ok(run(`const before=lead().npcLane.age,health=lead().health;
  out();!old()&&p.asterTraffic.next>16&&p.asterCalls.length===1&&
  asterFreightLog().includes('Last seen')&&asterFreightLog().includes('7 × Construction Machinery')`));
 assert.ok(run(`ageAsterDispatches(7);reload();comeBack();
  !flight.auto&&!p.asterCalls&&cargo().length===2&&lead()===old()&&lead().health===health&&
  Math.abs(lead().npcLane.age-before-7)<1e-6&&lead().scanReport.cargo['Luxury Food']===10`));
 assert.ok(run(`out();ageAsterDispatches(2);reload();comeBack();reload();
  Math.abs(old().npcLane.age-before-9)<1e-6&&cargo().length===2&&!p.asterReceipt`));
});

test('a disrupted lane releases the transport in place and its repair clock survives two revisits',()=>{
 const run=revisitFlight(false,27);
 assert.ok(run(`const ring=()=>escortRing(key),key=escortLaneKey(getE(lead().npcLane.exit)),pos=lead().pos.slice();
  damageLane(ring(),181);out();ageAsterDispatches(4);comeBack();
  !old().npcLane&&dist(old().pos,pos)<2300&&laneOffline(ring())&&Math.abs(laneRepairUntil(ring())-simTime-26)<.01`));
 assert.ok(run(`out();ageAsterDispatches(28);comeBack();!laneOffline(ring())&&!!old()`));
 assert.ok(run(`damageLane(ring(),1);ring().laneHull===179`));
});

test('a ship left on final approach signs once, with no new stock or stamp on successive visits',()=>{
 const run=revisitFlight(true,150);
 assert.ok(run(`!signed().length&&!p.asterReceipt`));
 assert.ok(run(`out();ageAsterDispatches(45);reload();comeBack();
  old()&&signed().length===1&&p.asterWaybills.length===1&&p.asterReceipt.lots['Luxury Food'].count===9`));
 assert.ok(run(`out();ageAsterDispatches(2);comeBack();reload();
  signed().length===1&&p.asterWaybills.length===1&&p.asterReceipt.lots['Construction Machinery'].count===7`));
 assert.ok(run(`mountViewer=()=>{};renderPortVista=()=>{};dockAt(dock());
  const good=U.goods.find(g=>g.name==='Construction Machinery');
  buybackLot(good).count===7&&!p.asterReceipt`));
 assert.ok(run(`finishLaunch();out();ageAsterDispatches(12);comeBack();
  !p.asterReceipt&&!p.commodityBuyback&&signed().length===1&&p.asterWaybills.length===1`));
});

test('a lost transport stays lost when its escort returns, with no private manifest on the chart',()=>{
 const run=revisitFlight(true,40);
 assert.ok(run(`const escort=cargo()[1].hullBirth;lead().dead=true;out();
  p.asterCalls[0].ships.length===1&&!asterFreightLog().includes('Construction Machinery')`));
 assert.ok(run(`ageAsterDispatches(35);comeBack();!old()&&cargo().length===1&&lead().hullBirth===escort&&
  !signed().length&&!p.asterReceipt&&!p.asterWaybills`));
});

test('returning in a new formation leaves the old convoy intact and only follows the new leader',()=>{
 const run=revisitFlight(true,40);
 assert.ok(run(`out();const g=p.asterTraffic.next++,newcomer=createAsterTrader(2,'transport',0,g,false,true,gate().pos.slice());
  const mark=newcomer.hullBirth;flight.pos=V.add(gate().pos,[300,0,-400]);
  newcomer.asterLeg='gate';maneuver('formation',newcomer);leave(newcomer);reload();
  cross();complete();reload();old()&&cargo().length===2&&!p.asterCalls&&pilot()?.hullBirth===mark&&
  flight.autoMode==='formation'&&world.filter(e=>e.hullBirth===mark&&!e.dead).length===1`));
});

test('two deliveries of the same good expire independently after repeated trips away',()=>{
 const run=revisitFlight(true,180);
 assert.ok(run(`const lots=()=>p.asterReceipt?.lots['Construction Machinery'];
  for(const e of cargo())e.dead=true;
  out();ageAsterDispatches(215);comeBack();lots().count===7`));
 assert.ok(run(`const another=createAsterTrader(2,'transport',0,313,false,true,dock().pos.slice());
  another.cargo={'Construction Machinery':11};unloadAsterDelivery(another,portName);
  lots().count===18`));
 assert.ok(run(`out();ageAsterDispatches(150);comeBack();reload();
  lots().count===11&&lots().carrier===another.name&&p.asterWaybills.length===1`));
 assert.ok(run(`out();ageAsterDispatches(211);comeBack();!p.asterReceipt&&p.asterWaybills.length===1`));
});

test('a signed waybill opens the scanned transport and only charts live freight from that carrier',()=>{
 const run=group();
 run(`mountViewer=()=>{};lead().cargo={Oxygen:7};scanShip(lead());manualFlight();
  const carrier=lead().name;leave(lead());leave(lead());reload();cross();complete();reload();
  lead().pos=berthFrame(dock(),lead()).exit;flyAsterTrade(lead(),.05);updateNpcPort(lead(),20);
  reload();const desk=dock();openPage('log')`);
 assert.ok(run("ui.innerHTML.includes('freightbook:0')"));
 run("doAction('freightbook:0');const file=()=>p.notebook[notebookChoice]");
 assert.ok(run(`page==='notebook'&&file().name===carrier&&file().fit.guns.length===5&&
  ui.innerHTML.includes('7 scanned')&&ui.innerHTML.includes('7 received')&&
  ui.innerHTML.includes('freightfix:'+desk.id)&&file().shipName===Models.names[lead().model]`));
 run("doAction('freightfix:'+desk.id)");
 assert.ok(run("page==='map'&&chartSelectedContact()===desk&&!flight.auto"));
 run(`stack.length=0;enterFlight(true);openPage('notebook');
  const unrelated={count:4,carrier:'Other carrier'};
  p.asterReceipt.lots.Oxygen=asterLotTotal([unrelated,{count:3,carrier}],carrier);
  const own=asterFreightFixes(carrier).get(desk.id).loads;
  p.asterReceipt.lots.Oxygen=unrelated;
  doAction('freightfix:'+desk.id);notebookPage()`);
 assert.ok(run(`own.join()==='3 × Oxygen'&&page==='notebook'&&!ui.innerHTML.includes('freightfix:')&&
  ui.innerHTML.includes('7 received')&&!flight.auto`));
});
