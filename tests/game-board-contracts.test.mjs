import test from 'node:test';
import assert from 'node:assert/strict';
import {game as pilotGame} from '../scripts/play/seed-chapter.mjs';
import {game} from './helpers/legacy-game.mjs';
import {warrant, takeRecovery, openDisposal} from './helpers/flight-fixtures.mjs';

function acceptBounty(run,legs){
 run(`const home=world.find(e=>e.kind==='station');p.port=home.name;mode='station';
 let contract;for(boardSeed=0;!contract&&boardSeed<300;boardSeed++)contract=jobs().find(j=>j.kind==='Bounty'&&j.steps.length===${legs});
 const preview=bountyLayout(contract);startMission('job',0,contract);finishApproach();
 const wing=()=>world.filter(e=>e.bountyLeg===step()?.leg&&e.kind==='enemy'&&!e.dead);
 const reach=()=>{flight.pos=V.add(obj().pos,[0,0,-2100]);updateBounty(.05)};`);
}

test('bounty dispatch charts fixed sectors and real lane travel before it paints targets',()=>{
 const run=game();acceptBounty(run,2);
 assert.ok(run('JSON.stringify(preview)===JSON.stringify(p.mission.bounty.sites)&&dist(home.pos,obj().pos)>11000'));
 assert.ok(run("obj().bountyFix&&wing().length===0&&plotLocalCourse(obj())&&flight.localCourse.itinerary.length>0"));
 run('flight.pos=obj().pos.slice();transit={};updateBounty(.1)');
 assert.ok(run('!p.mission.bounty.active'));run('transit=null;reach();updateBounty(.1)');
 assert.ok(run("p.mission.bounty.active&&wing().length===1&&obj().bountySlot===0&&!flight.localCourse&&!flight.cruise"));
 run("hurt(makeEnemy(forwardPoint(200)),1e6,1e6,'laser');hurt(obj(),1e6,1e6,'laser')");
 assert.ok(run('p.mission.step===1&&!p.mission.bounty.active&&wing().length===0&&dist(obj().pos,preview[0])>8000'));
 run("reach();const pair=wing();hurt(pair[0],1e6,1e6,'laser');const last=pair[1];last.health=12;last.shield=0;last.cmStock=0;last.fittingHealth={g0:0,g1:.45};last.weaponBank={time:3,ready:{g0:6},energy:32};const pose=last.pos.slice();snapshotBounty();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);buildStage(false)");
 assert.ok(run("wing().length===1&&obj().bountySlot===1&&obj().model===last.model&&obj().health===12&&obj().shield===0&&obj().cmStock===0&&obj().fittingHealth.g0===0&&obj().weaponBank.energy===32&&dist(obj().pos,pose)<.001"));
 run("hurt(obj(),1e6,1e6,'laser');const relief=wing();if(relief.length!==2||!p.mission.bounty.relief||dist(relief[0].pos,flight.pos)<1800)throw Error('Missing inbound relief flight');hurt(relief[0],1e6,1e6,'laser');buildStage(false);const credits=p.credits,contracts=p.contracts;const lastShip=obj();hurt(lastShip,1e6,1e6,'laser');const paid=p.credits;hurt(lastShip,1e6,1e6,'laser')");
 assert.ok(run("!p.mission&&!p.port&&p.contracts===contracts+1&&paid===credits+contract.reward+85+p.chapter*12&&p.credits===paid&&radio.line===bountyRadio.clear"));
});

test('bounty abandonment warns, permits a return to the sector and recalls an abandoned fight',()=>{
 const run=game();acceptBounty(run,1);
 run('reach();const fix=preview[0];flight.pos=V.add(fix,[8500,0,0]);updateBounty(25)');
 assert.ok(run('p.mission.bounty.away===25&&radio.line===bountyRadio.recall'));
 run('flight.pos=fix.slice();updateBounty(1);const timer=p.mission.bounty.away;flight.pos=V.add(fix,[8500,0,0]);updateBounty(34)');
 assert.ok(run('timer===0&&p.mission'));run('updateBounty(1)');
 assert.ok(run('!p.mission&&!p.contracts&&!world.some(e=>e.mission)'));
});

test('a bounty can detour before contact and is recalled if the pilot jumps out of an active fight',()=>{
 const run=game();acceptBounty(run,1);
 run('const region=p.system,away=sys().links[0];arrive(away);arrive(region);');
 assert.ok(run("!p.mission.bounty.active&&obj().bountyFix&&dist(obj().pos,preview[0])<.01"));
 run('reach();arrive(away)');assert.ok(run('!p.mission&&!p.contracts&&!world.some(e=>e.bountyLeg!==undefined)'));
});

test('bounty sector fixes are reachable and clear of local bodies at every issuing port',()=>{
 const run=game();
 assert.ok(run(`(()=>{for(const system of systems){
  p.system=system.name;spawnLocal();
  for(const port of world.filter(e=>['planet','station'].includes(e.kind))){
   const def={issuer:port.name,bountySeed:system.name+port.name,steps:bountySteps(3)};
   const sites=bountyLayout(def),bodies=world.filter(e=>['planet','station','gate','lane','rock'].includes(e.kind));
   if(sites.length!==2||dist(port.pos,sites[0])<9000||dist(...sites)<8400)return false;
   for(const site of sites)if(!site.every(Number.isFinite)||bodies.some(e=>dist(site,e.pos)-(e.kind==='planet'?e.r:hasFixedBerth(e)?berthBodyRadius(e):Math.max(e.r,e.scale*2))<1800))return false;
  }
 }return true})()`));
});

test('center cockpit instruments follow the fitted hull and keep radio and console inputs separate',()=>{
 const run=game();
 run(`flight.view='cockpit';radio=null;let opened=[];openPage=name=>opened.push(name);setConsolePage=name=>opened.push(name);
 showSchematic=contact=>opened.push(contact===flight?'Own schematic':contact?.name);
 const touch=id=>operateDeckInstrument(id);
 for(const [role,[action]] of Object.entries(deckRoleActions)){
  ui.deck={fit:{role}};touch('role');if(opened.pop()!==action)throw Error(role);
 }
 ui.deck={fit:{role:'survey'}};touch('radar');touch('hull');
 p.mission={fieldSurvey:{}};touch('role');radio={time:2};touch('hull');
 radio=null;flight.consolePage='Mounts';touch('radar');flight.consolePage=null;flight.view='chase';touch('role');`);
 assert.equal(run("opened.join(',')"),'contacts,Own schematic,Receiver');
});

test('freight recovery reads a specific wreck, identifies the carrier, and releases a sealed load on surrender',()=>{
 const run=game();takeRecovery(run,0);
 assert.ok(run("obj().recoveryLog&&dist(home.pos,obj().pos)>9000&&plotLocalCourse(obj())&&cases().length===0"));
 run('const wreck=obj();scanTarget();searchWreck(wreck)');
 assert.ok(run("state().phase==='log'&&!p.cargo.undefined&&!p.discovered.undefined"));
 run("approach();const carrier=actor('carrier'),escort=actor('escort');flight.pos=V.add(carrier.pos,[0,0,-300]);focusId=carrier.id;hail();scanShip(carrier);hail()");
 assert.ok(run("state().identified&&state().phase==='intercept'&&carrier.scanReport.cargo['Flight recorder']===step().units"));
 run("kill(escort);hail();const n=step().units;const position=cases()[0].pos.slice();updateRecovery(2);const moved=dist(cases()[0].pos,position);p.cargo.Water=holdSize();pull(cases()[0]);");
 assert.ok(run("carrier.fleeing&&!isHostile(carrier)&&Object.keys(npcCargo(carrier)).length===0&&moved>5&&cases().length===n&&recoveryLoad()===0"));
 run("p.cargo.Water=0;pull(cases()[0]);const saved=JSON.stringify(state().sites),offset=cases()[0].pos.slice();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);buildStage(false);");
 assert.ok(run('recoveryLoad()===1&&load()===1&&cases().length===n-1&&dist(offset,cases()[0].pos)<.01&&JSON.stringify(state().sites)===saved&&!actor("carrier")&&!actor("escort")'));
 run("for(const e of cases())pull(e);const contracts=p.contracts,credits=p.credits;stationPage=tab=>{mode='station';lastPortTab=tab};const wrong=world.find(e=>e.kind==='planet'&&e.name!==home.name);dockAt(wrong)");
 assert.ok(run("p.mission&&step().kind==='dock'&&load()===n&&p.credits===credits"));
 run("AudioDeck.unlock=()=>{};dockAt(world.find(e=>e.name===home.name));doAction('recoveryhandoff:call')");
 assert.ok(run("atFreightDesk()&&lastPortTab==='dispatch'&&state().heardReply&&radio.speaker==='Merrit Fenn'&&p.credits===credits"));
 run("doAction('recoveryhandoff:deliver');doAction('recoveryhandoff:deliver')");
 assert.ok(run('!p.mission&&recoveryLoad()===0&&load()===0&&p.credits===credits+offer.reward&&p.contracts===contracts+1'));
});
test('contract freight drifts during beam extension, restores an interrupted haul, and respects the last free cargo unit',()=>{
 const run=game(true);
 run(`const storage=new Map();localStorage.setItem=(k,v)=>storage.set(k,v);localStorage.getItem=k=>storage.get(k)??null;`);
 takeRecovery(run,0);
 run(`approach();kill(actor('escort'));kill(actor('carrier'));p.cargo.Water=holdSize()-1;
 const sealed=i=>cases().find(e=>e.recoveryCase===i);const origin=sealed(0).pos.slice();
 flight.pos=V.sub(origin,[0,0,1100]);focusId=sealed(0).id;collect(true);updateRecovery(.2);updateSalvageTractor(.2);
 const extended=sealed(0).tractor.reach===400&&dist(origin,sealed(0).pos)>0&&!recoveryLoad();
 save();startPilot('free');const restoredExtension=sealed(0).tractor.reach===400&&sealed(0).tractor.haul===null;
 updateRecovery(.7);updateSalvageTractor(.7);const point=sealed(0).pos.slice(),time=sealed(0).tractor.haul;
 save();startPilot('free');const resumed=dist(point,sealed(0).pos)<1e-8&&sealed(0).tractor.haul===time;
 flight.pos=V.add(point,[0,0,-1700]);updateSalvageTractor(.01);updateRecovery(.01);
 const interrupted=!sealed(0).tractor&&dist(point,sealed(0).pos)<1&&!recoveryLoad();
 save();startPilot('free');const coasted=dist(point,sealed(0).pos)<1;
 flight.pos=V.add(point,[0,0,-70]);collect();updateSalvageTractor(2);const left=cases().length;
 save();startPilot('free');`);
 assert.ok(run('extended&&restoredExtension&&time>0&&time<1&&resumed&&interrupted&&coasted'));
 assert.ok(run('recoveryLoad()===1&&load()===holdSize()&&left===state().units-1&&cases().length===left'));
});
test('carrier destruction releases freight immediately while its surviving escort retains damage',()=>{
 const run=game();takeRecovery(run,2);
 run("approach();actor('escort').health=18;actor('escort').fittingHealth={g0:0};kill(actor('carrier'));const pos=cases()[0].pos.slice();buildStage(false)");
 assert.ok(run("state().phase==='pickup'&&cases().length===step().units&&dist(cases()[0].pos,pos)<.01&&actor('escort').health===18&&actor('escort').fittingHealth.g0===0"));
 run("const e=cases()[0],axis=[0,0,1];fireBeam(V.sub(e.pos,[0,0,20]),axis,{damage:40,range:50,kind:'laser',beamLife:.2,beamWidth:.2,color:'#fff'},0)");
 assert.ok(run("!p.mission&&!p.contracts&&!world.some(e=>e.recoveryCase!==undefined)"));
});
test('unrecovered cold cases keep their cooling deadline after reload and release hold space on failure',()=>{
 const run=game();takeRecovery(run,1);
 run("approach();kill(actor('carrier'));pull(cases()[0]);updateRecovery(159);p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);buildStage(false);updateRecovery(20)");
 assert.ok(run('state().age===179&&recoveryLoad()===1'));run('updateRecovery(1)');
 assert.ok(run("!p.mission&&load()===0&&!p.contracts"));
});

test('a board escort must muster and protect both freighters until the receiving berth is clear',()=>{
 const run=game(true);
 run(`const home=world.find(e=>e.kind==='station'&&hasFixedBerth(e)),st=boardEscortStep(home,2);
  p.mission={source:'job',system:p.system,step:0,n:0,def:{title:'Convoy watch',reward:2700,steps:[st]}};
  var hudDuringLaunch=boardEscortOrders();buildStage(false);
  const lead=escortHauler(),tail=escortTender(),destination=escortBerth(st.destination),before=p.credits;
  let pos=lead.pos.slice();moveBoardEscort(lead,20);`);
 assert.match(run('hudDuringLaunch[1]'),/Launch/);
 assert.equal(run('dist(pos,lead.pos)'),0);
 assert.ok(run('dist(home.pos,destination.pos)')>8000);
 run(`const s=p.mission.escortRun;flight.pos=V.add(lead.pos,[60,10,0]);maneuver('formation',lead);moveBoardEscort(lead,.05);
  const entry=world.find(e=>e.kind==='lane'&&getE(e.mate));lead.pos=entry.pos.slice();flight.pos=V.add(lead.pos,[30,0,0]);
  startNpcLane(lead,entry);lead.npcLane.age=lead.npcLane.duration*.47;moveBoardEscort(lead,.05);`);
 assert.equal(run("s.phase==='ambush'&&laneOffline(entry)&&!transit&&world.filter(e=>e.escortRaider!==undefined).length===2"),true);
 run(`const threat=world.find(e=>e.escortRaider===1);damageEscort(tail,80);hurt(threat,10000);
  rememberBoardEscort();const snapshot=JSON.stringify(p.mission);p.mission=JSON.parse(snapshot);buildStage(false);`);
 assert.equal(run("escortTender().health"),280);
 assert.equal(run("world.filter(e=>e.escortRaider!==undefined&&!e.dead).length"),1);
 run(`for(const e of world.filter(q=>q.escortRaider!==undefined))hurt(e,10000);moveBoardEscort(escortHauler(),.05);`);
 assert.equal(run("p.mission.escortRun.phase"),'regroup');
 run(`const h=escortHauler(),t=escortTender();p.mission.escortRun.phase='approach';
  flight.pos=h.pos.slice();h.npcPort={phase:'docked'};h.docked=true;moveBoardEscort(h,.05)`);
 assert.equal(run('p.contracts'),0);
 run('t.docked=true;moveBoardEscort(h,.05)');
 assert.equal(run('p.contracts===1&&p.credits>=before+2700&&!p.mission'),true);
});

test('losing the second transport or abandoning cover cancels the whole escort',()=>{
 for(const loss of ['tender','desertion']){
  const run=game();
  run(`const origin=world.find(e=>e.kind==='station'),st=boardEscortStep(origin,2);
   p.mission={source:'job',system:p.system,step:0,n:0,def:{title:'Convoy watch',reward:2700,steps:[st]}};
   buildStage(false);p.mission.escortRun.phase='inbound';`);
  if(loss==='tender')run('damageEscort(escortTender(),10000)');
  else run('flight.pos=V.add(escortHauler().pos,[3900,0,0]);monitorBoardEscort(20);monitorBoardEscort(16)');
  assert.equal(run('!p.mission&&p.contracts===0&&!world.some(e=>e.boardHauler||e.boardTender)'),true);
 }
});

test('convoy formation waits for coupling, accepts a hold and preserves the freight scan',()=>{
 const run=game(true);
 run(`const origin=world.find(e=>e.kind==='station'),st=boardEscortStep(origin,2);
  p.mission={source:'job',system:p.system,step:0,n:0,def:{title:'Convoy watch',reward:2700,steps:[st]}};
  buildStage(false);const h=escortHauler(),entry=world.find(e=>e.kind==='lane'&&getE(e.mate)),port=escortBerth(st.destination);
  h.pos=entry.pos.slice();h.routeLane=entry.id;flight.pos=V.add(entry.pos,[400,0,0]);maneuver('formation',h);
  updateNpcRoute(h,.05,port);`);
 assert.equal(run('h.waitingForSlot&&!h.npcLane&&!transit'),true);
 run(`flight.pos=V.add(entry.pos,[50,0,0]);updateNpcRoute(h,.05,port)`);
 assert.equal(run('!!h.npcLane&&transit.formation===h.id'),true);
 run(`transit=null;h.npcLane=null;p.mission.escortRun.phase='inbound';focusId=h.id;
  flight.pos=h.pos.slice();flight.auto=h.id;flight.autoMode='formation';scanTarget();hail();`);
 assert.equal(run("p.mission.escortRun.phase==='hold'&&!flight.auto&&h.scanReport.cargo['Spinning frames']===10"),true);
 run('rememberBoardEscort();const data=JSON.stringify(p);p=JSON.parse(data);spawnLocal(true)');
 assert.equal(run("p.mission.escortRun.phase==='hold'&&escortHauler().scanReport.cargo['Spinning frames']===10"),true);
 run("const restored=escortHauler();flight.pos=V.add(restored.pos,[70,0,0]);maneuver('formation',restored);moveBoardEscort(restored,.05)");
 assert.equal(run("p.mission.escortRun.phase==='inbound'"),true);
});

test('short-port escorts need a remote seal check before they can enter the receiving berth',()=>{
 const run=game(true);
 run(`p.system='Colorado';spawnLocal();const home=escortOrigin('Pueblo Station'),st=boardEscortStep(home,0);
  p.mission={source:'job',system:p.system,step:0,n:0,def:{title:'Precious freight',reward:2700,steps:[st]}};
  buildStage(false);const h=escortHauler(),buoy=world.find(e=>e.escortCheckpoint),s=p.mission.escortRun;
  flight.pos=h.pos.slice();focusId=h.id;scanTarget();`);
 assert.equal(run('st.inspection&&dist(home.pos,buoy.pos)>8000&&!s.inspected'),true);
 run(`s.phase='inbound';h.pos=V.add(buoy.pos,[50,0,0]);flight.pos=V.add(h.pos,[40,0,0]);moveBoardEscort(h,.05);
  interact(buoy);moveBoardEscort(h,30)`);
 assert.equal(run("s.phase==='inspection'&&!buoy.dead&&focusId===h.id"),true);
 run('scanTarget();rememberBoardEscort();const record=JSON.stringify(p);p=JSON.parse(record);spawnLocal(true)');
 assert.equal(run("p.mission.escortRun.inspected&&p.mission.escortRun.phase==='regroup'&&!world.some(e=>e.escortCheckpoint)"),true);
 assert.equal(run("world.filter(e=>e.kind==='lane').every(e=>escortRing(escortLaneKey(e))===e)"),true);
});

test('the three original titles in each contract family still rotate alongside named consignments',()=>{
 const run=game();
 const counts=run(`(()=>{p.port=world[0].name;const offers=new Map();
  for(boardSeed=0;boardSeed<700;boardSeed++)for(const job of jobs()){
   if(job.steps[0].criticalId)continue;
   if(!offers.has(job.kind))offers.set(job.kind,new Set());
   offers.get(job.kind).add(job.title);
  }
  return [...offers.values()].map(titles=>titles.size);
 })()`);
 assert.equal(counts.length,12);assert.ok(counts.every(count=>count===3));
});

function acceptCourier(run,variant){
 run(`mountViewer=()=>{};AudioDeck.unlock=()=>{};const home=world.find(e=>e.kind==='station');p.port=home.name;mode='station';let offer;
  for(boardSeed=0;!offer&&boardSeed<800;boardSeed++)offer=jobs().find(j=>j.kind==='Courier'&&j.steps[0].variant===${variant});
  startMission('job',0,offer);finishApproach();
  const state=()=>p.mission?.courier,packet=()=>world.find(e=>e.courierPacket&&!e.dead);
  const near=e=>{flight.pos=V.add(e.pos,[0,0,-45]);focusId=e.id};
  const cross=()=>{updateCourier(1);near(packet());collect(true);updateSalvageTractor(1.1);arrive(offer.system);enterFlight();};`);
}

test('courier Orders respect the release clamps, tow, lane route and receiving desk',()=>{
 const run=game(true);acceptCourier(run,0);
 run(`const helm=()=>courierHelmControl(),tap=()=>doAction(helm().action);
   const lighter=obj();near(lighter);const call=helm().action;tap();doAction(call)`);
 assert.ok(run("!!state().release&&!helm()&&packet()===obj()"));
 assert.match(run('assignmentText()'),/clamps opening/);
 run("updateCourier(.8);near(packet());tap()");
 assert.ok(run("!!packet().tractor&&!helm()"));
 assert.match(run('assignmentText()'),/Tractor attached/);
 run('updateSalvageTractor(1.1)');
 assert.ok(run('state().aboard&&p.system!==p.mission.system'));
 assert.match(run('assignmentText()'),/gate course/);
 run("const route=helm().action;tap();doAction(route)");
 assert.ok(run("flight.localCourse.destination===obj().id&&!helm()"));
 run("arrive(offer.system);enterFlight();near(obj());updateCourier(.1)");
 assert.equal(run("helm().key"),'KeyO');
 run("tap();const dest=escortOrigin(step().targetName);near(dest)");
 assert.equal(run("helm().key"),'F3');
 run("dockAt(dest)");
 assert.match(run('assignmentText()'),/Call Jonah Garrick/);
 run("doAction('courierdesk:call')");
 assert.ok(run("assignmentText().includes(state().counterfoil)"));
});

test('the roster helm joins formation once and the witness helm cannot submit a seal',()=>{
 const roster=game(true);acceptCourier(roster,1);
 roster(`near(obj());hail();cross();near(obj());updateCourier(.1);
   const wing=courierHelmControl().action;doAction(wing);doAction(wing)`);
 assert.ok(roster("flight.autoMode==='formation'&&!courierHelmControl()"));
 const run=game(true);acceptCourier(run,2);
 run(`near(obj());hail();cross();near(obj());updateCourier(.1);
  const helm=()=>courierHelmControl(),launches=world.filter(e=>e.courierRole?.startsWith('witness'))`);
 assert.equal(run('helm().key'),'KeyL');
 run("near(launches[0]);const first=helm().action;near(launches[1]);doAction(first)");
 assert.ok(run("!state().heard.some(Boolean)&&helm().key==='KeyP'"));
 run("doAction(helm().action);doAction(first)");
 assert.ok(run("state().heard.filter(Boolean).length===1&&!state().verified&&helm().key==='KeyL'&&p.mission.step===1"));
 run("near(launches[0]);doAction(helm().action)");
 assert.ok(run("helm().key==='nav'&&!state().verified&&p.mission.step===1"));
});

test('a bonded weighbill ejects once, retains its damage and needs the correct receiving register',()=>{
 const run=game(true);acceptCourier(run,0);
 run(`const lighter=obj(),stowed=packet().pos.slice();near(packet());collect(true);const heldInRack=packet().stowed&&!load();near(lighter);hail();const launchPos=packet().pos.slice();near(packet());collect(true);const clamped=!!packet()&&!load();updateCourier(2);
  const moved=dist(launchPos,packet().pos);damageCourierPacket(packet(),11);near(lighter);hail();
  const held=JSON.stringify(p);p=JSON.parse(held);spawnLocal(true);enterFlight();`);
 assert.ok(run('heldInRack&&clamped&&dist(launchPos,stowed)===0&&moved>10&&world.filter(e=>e.courierPacket).length===1&&packet().health===25'));
 run(`p.cargo={grain:holdSize()};near(packet());collect(true);`);assert.ok(run('!!packet()&&!courierLoad()'));
 run(`p.cargo={};cross();const old=JSON.stringify(p);p=JSON.parse(old);spawnLocal(true);enterFlight();
  let port=escortOrigin(offer.steps[2].targetName);dockAt(port);doAction('courierdesk:sign');`);
 assert.ok(run('courierLoad()===1&&load()===1&&p.mission.step===1&&!p.contracts'));
 run(`launch();finishApproach();near(obj());scanTarget();const code=state().counterfoil,credits=p.credits;
  dockAt(world.find(e=>e.kind==='planet'&&e.name!==port.name));doAction('courierdesk:call');doAction('courierdesk:'+code);`);
 assert.ok(run('p.mission&&!state().called&&load()===1&&p.credits===credits'));
 run(`launch();finishApproach();dockAt(escortOrigin(offer.steps[2].targetName));doAction('courierdesk:'+code);doAction('courierdesk:call');doAction('courierdesk:wrong');`);
 assert.ok(run('state().called&&p.credits===credits&&courierDeskReady()'));
 assert.ok(run("courierDeskBody().split('courierdesk:F-').length===2&&courierDeskBody().includes('courierdesk:'+code)"));
 run("doAction('courierdesk:'+code);doAction('courierdesk:'+code)");
 assert.ok(run('!p.mission&&p.contracts===1&&load()===0&&p.credits===credits+offer.reward'));
});

test('medical formation requires four continuous seconds and the sailing deadline includes a skipped landing',()=>{
 const run=game(true);acceptCourier(run,1);
 run(`near(obj());hail();cross();const tender=()=>world.find(e=>e.courierRole==='medical');
 near(tender());updateCourier(.1);maneuver('formation',tender());updateCourier(2);
 flight.pos=V.add(tender().pos,[400,0,0]);updateCourier(.2);`);
 assert.equal(run('state().lock'),0);
 run(`near(tender());maneuver('formation',tender());updateCourier(2);save();
 const data=JSON.stringify(p);p=JSON.parse(data);spawnLocal(true);enterFlight();resumeCourierFormation();updateCourier(1.99);`);
 assert.equal(run('p.mission.step'),1);
 run('updateCourier(.02);const first=state().remaining;updateCourier(10);save();');
 assert.ok(run('step().courierReceipt&&first>30&&state().remaining===first-10&&load()===1'));
 run(`const port=escortOrigin(step().targetName);near(port);stationTransition('dock',port,()=>dockAt(port));state().remaining=.25;finishApproach();`);
 assert.ok(run('!p.mission&&!p.contracts&&load()===0'));
});

test('a diplomatic interview keeps its reply, target and course without choosing a recipient',()=>{
 const {run}=pilotGame();acceptCourier(run,2);
 run(`near(obj());hail();cross();near(obj());updateCourier(.05);
 const witness=i=>world.find(e=>e.courierRole==='witness'+i);
 const select=i=>{focusId=witness(i).id;flight.pos=V.add(target().pos,[620,0,0])};
 const press=()=>doAction(courierHelmControl().action);
 const reload=()=>{save();startPilot(p.slot)};
 select(1);press();reload()`);
 assert.ok(run("target()===witness(1)&&courierHelmControl().key==='KeyL'"));
 assert.match(run('assignmentText()'),/Seven replied.*hail registry launch Four/);
 assert.match(run('contactSummary(witness(0))'),/No reply recorded/);
 assert.match(run('contactSummary(witness(1))'),/Reply · /);
 assert.doesNotMatch(run('courierCargoBody()'),/Launch Four/);
 run('select(0);press();press();reload()');
 assert.ok(run("getE(flight.auto)===witness(0)&&target()===witness(0)&&!state().verified"));
 assert.match(run('courierCargoBody()'),/Launch Four.*Launch Seven/);
 assert.match(run('assignmentText()'),/Four replied.*Close to 500 m/);
 run("near(witness(0));press()");
 assert.ok(run("flight.consolePage==='Nav'&&!state().verified&&target()===witness(0)"));
 assert.match(run('assignmentText()'),/transmit if matched/);
});

test('the diplomatic signature requires the heard countersign, proximity and the accredited launch',()=>{
 for(const legit of [false,true]){
  const run=game(true);acceptCourier(run,2);
  run(`near(obj());hail();cross();let i=${legit?'state().accredited':'1-state().accredited'};
   let witness=world.find(e=>e.courierRole==='witness'+i);near(witness);doAction('courierseal');`);
  assert.ok(run('p.mission.step===1&&!state().verified'));
  run('hail();const reply=radio.line;flight.pos=V.add(witness.pos,[550,0,0]);doAction("courierseal");');
  assert.equal(run('p.mission.step'),1);
  run('near(witness);doAction("courierseal")');
  if(legit)assert.ok(run("state().verified&&step().courierReceipt&&reply.toLowerCase().includes(courierCover(state()).split(' · ')[1].toLowerCase())"));
  else assert.ok(run('!p.mission&&!p.contracts&&!load()'));
 }
});

test('destroying a courier case fails the job and an older accepted dock-only courier still pays on landing',()=>{
 const run=game();acceptCourier(run,0);
 run(`near(obj());hail();updateCourier(5);const item=packet(),axis=state().ejectAxis;fireBeam(V.add(item.pos,V.mul(axis,12)),V.mul(axis,-1),{range:24,damage:120,shieldDamage:0,color:'#fff',beamWidth:1,beamLife:.2},'nose');`);
 assert.ok(run('!p.mission&&!load()&&!p.contracts'));
 run(`const old={kind:'dock',system:p.system,targetName:home.name,text:'Deliver a sealed packet.'};p.mission={source:'job',system:p.system,step:0,n:0,def:{kind:'Courier',title:'Priority courier',reward:1800,steps:[old]}};
 const money=p.credits;buildStage(false);dockAt(escortOrigin(home.name))`);
 assert.ok(run('!p.mission&&p.contracts===1&&p.credits===money+1800'));
});

function acceptStrike(run,variant){
 run(`mountViewer=()=>{};AudioDeck.unlock=()=>{};const home=world.find(e=>e.kind==='station');p.port=home.name;mode='station';p.credits=70000;
 let offer;for(boardSeed=0;!offer&&boardSeed<900;boardSeed++)offer=jobs().find(j=>j.kind==='Installation strike'&&j.steps[0].variant===${variant});
 startMission('job',0,offer);finishApproach();
 const state=()=>p.mission?.strike,near=e=>{flight.pos=V.add(e.pos,[0,0,-100]);focusId=e.id};
 const atSite=()=>{near(obj());scanTarget();near(obj());updateStrike(.05)};
 const destroy=role=>{const e=strikeActor(role);hurt(e,10000,10000,'laser')};
 const restore=()=>{save();p=JSON.parse(JSON.stringify(p));spawnLocal(true);enterFlight()};`);
}

test('strike route requires a bearing, both batteries and safe passage of the occupied shift launch',()=>{
 const run=game(true);acceptStrike(run,0);
 run('const credit=p.credits;scanTarget();');assert.ok(run("state().phase==='bearing'&&!strikeActor('west')&&dist(obj().pos,flight.pos)>5000"));
 run("atSite();const hp=strikeActor('east').health;hurt(strikeActor('east'),19,80,'laser');damageEscort(strikeActor('support'),22);const after=strikeActor('east').health;destroy('west');restore()");
 assert.ok(run("state().screen&&after<hp&&strikeActor('east').health===after&&!strikeActor('west')&&strikeActor('support').health===223&&world.filter(e=>e.strikeRole==='lead').length===1"));
 run("destroy('east');destroy('lead');destroy('wing');near(strikeActor('support'));hail();updateStrike(34);");
 assert.ok(run("!!p.mission&&strikeActor('support').pos[2]>state().sites[1][2]+2000"));
 run("near(strikeActor('support'));for(let i=0;i<121;i++){near(strikeActor('support'));updateStrike(.1)}");
 assert.ok(run("!p.mission&&p.contracts===1&&p.credits>=credit+offer.reward&&world.some(e=>e.kind==='traffic'&&e.name==='Keel shift launch'&&!e.mission)"));
});

test('an armored depot requires the demolition flight and retains a launched torpedo across reload',()=>{
 const run=game(true);acceptStrike(run,1);
 run("atSite();const core=strikeActor('core');strikeImpact(core,9999);destroy('west');destroy('east');destroy('lead');destroy('wing');");
 assert.ok(run("!core.dead&&!state().destroyed&&!!p.mission"));
 run("near(strikeActor('core'));scanTarget();for(let i=0;i<1200&&!bolts.some(b=>b.strikeTorpedo);i++)updateStrike(.05);const shot=bolts.find(b=>b.strikeTorpedo);updateProjectile(shot,.15);const before=shot.pos.slice();restore();");
 assert.ok(run("bolts.filter(b=>b.strikeTorpedo).length===1&&dist(bolts.find(b=>b.strikeTorpedo).pos,before)<.001"));
 run("const inbound=bolts.find(b=>b.strikeTorpedo);for(let i=0;i<200&&!state().destroyed;i++)updateProjectile(inbound,.05);");
 assert.ok(run("state().destroyed&&p.mission&&!strikeActor('core')&&strikeCameraActive()"));
 run(`const remnant=world.find(e=>e.strikeResult);
 const fragments=()=>{const pieces=[];visitStrikeCore(remnant,(key,mesh,pos,basis)=>pieces.push({mesh,pos,basis}));return pieces};
 const initial=fragments();updateStrike(2);const later=fragments();
 const damaged=weaponRayContact(V.add(later[0].pos,[0,140,0]),[0,-1,0],remnant,300);
 const opening=weaponRayContact(V.add(remnant.pos,[0,140,0]),[0,-1,0],remnant,300);`);
 assert.ok(run('dist(initial[0].pos,later[0].pos)>5&&dist(later[1].pos,later[0].pos)>dist(initial[1].pos,initial[0].pos)&&!!damaged&&!opening'));
 run('leaveFlightBroadcast()');assert.ok(run('!strikeCameraActive()&&state().manualCamera'));
 run('updateStrike(6.1);restore()');assert.ok(run('!p.mission&&p.contracts===1&&p.strikeSites.length===1&&world.filter(e=>e.strikeResult&&e.variant===3).length===1'));
 run("const wreck=world.find(e=>e.strikeResult);near(wreck);scanTarget()");
 assert.ok(run("chartContactVisible(wreck)&&plotLocalCourse(wreck)&&dist(navigationPoint(wreck),wreck.pos)>strikeRadius(wreck)"));
});

test('the archive releases a single destructible recorder and only the commissioning port pays for it',()=>{
 const run=game(true);acceptStrike(run,2);
 run("atSite();near(strikeActor('core'));scanTarget();");assert.ok(run("!state().released&&!strikeActor('book')"));
 run("destroy('west');destroy('east');near(strikeActor('core'));scanTarget();scanTarget();strikeImpact(strikeActor('book'),13);restore()");
 assert.ok(run("world.filter(e=>e.strikeEvidence).length===1&&strikeActor('book').health===29"));
 run("near(strikeActor('book'));p.cargo={grain:holdSize()};collect(true);");
 assert.ok(run("!state().book&&!!strikeActor('book')"));
 run("p.cargo={};collect(true);destroy('lead');destroy('wing');updateStrike(.05);restore();const fee=p.credits;const other=world.find(e=>e.kind==='planet'&&e.name!==home.name);dockAt(other)");
 assert.ok(run("step().kind==='dock'&&state().book&&load()===1&&!p.contracts&&p.credits===fee"));
 run("launch();finishApproach();dockAt(escortOrigin(home.name))");assert.ok(run('strikeReceiptReady()&&load()===1&&p.credits===fee'));run("doAction('strikereceipt');doAction('strikereceipt')");assert.ok(run('!load()&&!p.mission&&p.contracts===1&&p.credits===fee+offer.reward'));
});

test('occupied infrastructure, a lost relief ship, and withdrawing from an active strike have consequences',()=>{
 for(const [variant,action] of [[0,"strikeImpact(strikeActor('core'),999)"],[1,"damageEscort(strikeActor('support'),999)"],[2,"arrive(sys().links[0])"]]){
  const run=game();acceptStrike(run,variant);run('atSite();'+action);
  assert.ok(run("!p.mission&&!p.contracts&&!load()&&p.log.some(s=>s.includes('Contract failed'))"));
 }
});

test('forward weapons and launcher feet meet the rendered skin of every registered hull',()=>{
 const run=game();assert.ok(run(`U.ships.every(hull=>{
  const points=[];
  for(let i=0;i<=hull.mounts;i++){
   const rack=i===hull.mounts,s=fixedSocket(hull.model,rack?0:i,rack);
   const seat=meshContact(shipMesh(hull.model),V.add(s.surface,V.mul(s.normal,.1)),V.mul(s.normal,-1),.102);
   if(!seat||Math.abs(seat.distance-.1)>.002||points.some(other=>dist(s.surface,other)<.12))return false;
   points.push(s.surface);
  }
  return true;
 })`));
});

test('notebook records encountered objects and scanned fittings and retains sold cargo in a pilot backup',()=>{
 const run=game(true);run(`const disk=new Map();localStorage.setItem=(k,v)=>disk.set(k,v);localStorage.getItem=k=>disk.get(k)??null;
  const remote=world.find(e=>e.kind==='planet');flight.pos=V.add(remote.pos,[remote.r+70,0,0]);
  worldClock+=3;updateDiscoveries();const merchant=add('traffic','Test freighter',V.add(flight.pos,[40,0,0]),{model:7,cargo:{Water:4}});
  prepareNpc(merchant);scanShip(merchant);p.cargo.Water=2;save();delete p.cargo.Water;save();startPilot('free');notebookReconcile();
  const entries=Object.values(p.notebook),has=(type,name)=>entries.some(e=>e.type===type&&e.name===name);`);
 assert.ok(run("has('planet',remote.name)&&has('goods','Water')&&has('ship',U.ships[7].name)&&entries.some(e=>e.type==='gun'&&e.source==='Ship scan')"));
 assert.ok(run("entries.every(e=>e.system===p.system)&&!entries.some(e=>e.type==='artifact')&&!(p.cargo.Water>0)"));
});

test('board timing grid, rival, aperture, deadlines, receipt and splits survive a race weekend',()=>{
 for(const variant of [0,1,2]){
  const run=game(true);run(`const disk=new Map();localStorage.setItem=(k,v)=>disk.set(k,v);localStorage.getItem=k=>disk.get(k)??null;
   const issuer=world.find(hasFixedBerth),variant=${variant};const def={title:boardTrials[variant].name,reward:4100,steps:trialSteps(variant,issuer.name,p.system)};
   p.mission={source:'job',system:p.system,step:0,n:0,def};buildStage(false);let s=p.mission.trial;
   const grid=()=>{flight.pos=s.grid.slice();flight.speed=0;updateBoardTrial(.1);updateBoardTrial(3)};
   grid();const initial=world.find(e=>e.trialRival)?.pos.slice();updateBoardTrial(1);const competitor=world.find(e=>e.trialRival);
   const first=trialMark(s),off=V.basis(first.yaw,first.pitch)[0],axis=first.gateAxis;
   const outside=V.add(first.pos,V.mul(off,first.r*1.2));flight.pos=V.add(outside,axis);updateBoardTrial(.05,V.sub(outside,axis));
   const missed=s.missed===0&&!s.passed;updateBoardTrial(trialDeadline(s)+1);const lost=s.phase==='grid'&&s.attempt===2;
   grid();function cross(){const gate=trialMark(s),d=gate.gateAxis,from=V.sub(gate.pos,d);flight.pos=V.add(gate.pos,d);updateBoardTrial(.1,from)}
   cross();flight.vel=[3,7,10];flight.throttle=.8;const time=s.elapsed,shape=JSON.stringify(s.gates);save();startPilot('free');s=p.mission.trial;
   const resumed=s.passed===1&&s.elapsed===time&&JSON.stringify(s.gates)===shape&&flight.vel[2]===10;
   while(s.phase==='lap')cross();
   const got=s.splits.slice(),duration=s.finish,original=p.credits;mode='station';p.port='Wrong port';fileTrialReceipt();const refused=!!p.mission;
   p.port=issuer.name;stationPage=()=>{};fileTrialReceipt();fileTrialReceipt();
  `);
  assert.ok(run("missed&&lost&&resumed&&refused&&!p.mission&&p.contracts===1&&p.credits===original+4100&&Object.values(p.trialRecords)[0]===duration"));
  assert.equal(run('got.length'),[4,2,3][variant]);if(!variant)assert.ok(run('dist(initial,competitor.pos)>1'));
 }
});

test('station gallery cars coast between fixed platforms on the same rail used in hull contact',()=>{
 const run=game();run(`const station={name:'Test ring',kind:'station',model:2,pos:[15,5,-18],scale:30,yaw:.6,pitch:.2,roll:-.1};
  const start=32-hash(station.name)%27,first=galleryCarPose(station,start+1),second=galleryCarPose(station,start+17);
  worldClock=start+11;const car=galleryCarPose(station,worldClock),parts=[];
  berthBodyContact(station,(mesh,pos,basis,scale)=>{parts.push({mesh,pos,basis,scale});return null});
  const actual=parts.find(part=>part.mesh===Models.galleryCar());`);
 assert.ok(run("dist(first.pos,second.pos)>20&&dist(car.pos,actual.pos)===0&&car.scale===actual.scale&&dist(galleryCarPose(station,start+20).pos,second.pos)<1e-8"));
 assert.ok(run("!galleryCarPose({...station,model:1},3)&&!galleryCarPose({...station,carrier:true},3)"));
});

test('recovered contract cargo, orbital hardware and optional artifacts get interactive notebook meshes',()=>{
 const run=game();assert.ok(run(`(()=>{
   const objects=[{kind:'salvage',name:'Clinic roster · seal 211',courierPacket:true,variant:1},{kind:'installation',name:'Pump',strikeCore:true,variant:0},
    {kind:'station',name:'Ore Works',bellStation:true},{kind:'enemy',name:'Gunboat',gunboat:true}];
   for(const e of objects)observeContact(e,'Survey log');
   const relic=U.artifacts[0];p.artifacts={[relic.id]:{system:p.system}};recordPilotInventory();
   const preview={...renderer,sphere:sphereMesh(),mesh(){},field(){},glow(){}};
   return Object.values(p.notebook).every(entry=>{const view=notebookModel(entry,preview);view.extra?.();return !!view.mesh.p.length&&view.size>0})&&
    Object.values(p.notebook).filter(e=>e.type==='artifact').length===1;
 })()`));
});

function takeBoardWarrant(run,variant){
 run(`p.rank=8;p.port=world.find(e=>e.kind==='station'&&hasFixedBerth(e)).name;
 const issuer=p.port,origin=p.system;let offer;for(boardSeed=0;!offer&&boardSeed<500;boardSeed++)offer=jobs().find(j=>j.kind==='Assassination'&&j.steps[0].variant===${variant});
 startMission('job',0,offer);finishApproach();arrive(offer.system);const lead=obj(),s=p.mission.warrant;
 const fromLead=dist(flight.pos,lead.pos);focusId=lead.id;`);
}
function openBoardWarrant(run,variant){
 takeBoardWarrant(run,variant);
 run(`
 function readLead(){if(step().variant===0)hail();else scanTarget()}
 readLead();if(s.phase!=='lead')throw Error('remote witness accepted');flight.pos=V.add(lead.pos,[0,50,0]);readLead();
 const sector=obj();flight.pos=V.add(sector.pos,[0,0,-1950]);updateWarrant(.1);
 const commander=world.find(e=>e.warrantSlot===s.marked),other=world.find(e=>e.warrantRole==='wing'&&e!==commander);
 function scanAt(e){flight.pos=V.add(e.pos,[0,45,0]);focusId=e.id;scanTarget()}
 `);
}
test('entry-level warrant runners need fourteen seconds to charge, later runners still need six',()=>{
 for(const [level,seconds] of [[1,14],[2,14],[3,6],[8,6]]){
  const run=game();openBoardWarrant(run,0);
  run(`p.mission.def.difficultyLevel=${level};scanAt(commander);s.phase='escape';
   commander.fleeing=true;commander.cruiseCharge=0;
   for(let i=0;i<${seconds*10-1};i++)moveWarrantShip(commander,.1)`);
  assert.ok(run("s.phase==='escape'&&!commander.cruise"),'early escape at level '+level);
  run('moveWarrantShip(commander,.15)');
  assert.ok(run('commander.cruise'),'no cruise at level '+level);
 }
});
test('warrant Orders recheck the source, serial and selection before acting',()=>{
 for(const variant of [0,1,2]){
  const run=game();takeBoardWarrant(run,variant);
  run(`AudioDeck.unlock=()=>{};const warrantButton=()=>warrantGuide()?.control,pressWarrant=()=>doAction(warrantButton().action);
   const start=flight.pos.slice(),moveNear=e=>flight.pos=V.add(e.pos,[0,45,0])`);
  assert.equal(run('warrantButton().key'),'course');
  run('moveNear(lead);const read=warrantButton();flight.pos=start;doAction(read.action)');
  assert.equal(run('s.phase'),'lead');
  assert.equal(run('read.key'),variant===0?'KeyP':'KeyO');
  run('moveNear(lead);pressWarrant()');
  assert.equal(run('s.phase'),'travel');
  run(`moveNear(obj());updateWarrant(.1);
   const marked=world.find(e=>e.warrantSlot===s.marked);
   const clean=world.find(e=>e.warrantRole==='wing'&&e!==marked);
   focusId=objectiveId=clean.id;moveNear(clean);const scan=warrantButton();pressWarrant()`);
  assert.equal(run('s.phase'),'inspect');
  assert.equal(run('warrantButton().key'),'KeyN');
  run('pressWarrant();moveNear(obj());doAction(scan.action)');
  assert.equal(run('s.scans.length'),1);
  run('pressWarrant();if(s.phase==="inspect"){pressWarrant();moveNear(obj());pressWarrant()}');
  assert.ok(run("s.phase==='engage'&&target()===marked"));
  run('p.secondary=U.secondaries.findIndex(e=>e?.kind==="disruptor");p.missiles=2');
  assert.match(run('warrantOrders()[1]'),/save .* for the getaway/);
  run('s.engaged=80;updateWarrant(.1)');
  assert.match(run('warrantOrders()[1]'),/disrupt cruise/);
  run('disruptNpcCruise(marked)');
  assert.match(run('warrantOrders()[1]'),/Drive down 5 s/);
  run('p.missiles=0;marked.cruiseDisabled=0');
  assert.match(run('warrantOrders()[1]'),/disable the tender/);
  if(variant===2){
   run('hurt(marked,10000);moveNear(obj());focusId=obj().id;const collectDrum=warrantButton();p.cargo.Water=holdSize();doAction(collectDrum.action)');
   assert.ok(run("!s.aboard&&!warrantButton()"));
   run("delete p.cargo.Water;pressWarrant()");
   assert.ok(run("s.aboard&&step().warrantReceipt"));
  }
 }
});
test('a pilot joining the warrant witness can hail or scan without dropping formation',()=>{
 for(const variant of [0,1]){
  const {run,context,updateFlightHud}=pilotGame({startFree:false});context.refreshHud=updateFlightHud;
  run("p=newPilot('open');spawnLocal();enterFlight()");takeBoardWarrant(run,variant);
  run(`AudioDeck.unlock=()=>{};focusId=objectiveId=flight.auto=lead.id;flight.autoMode='formation';
   flight.pos=V.add(lead.pos,[0,0,-1400]);refreshHud()`);
  assert.equal(run('currentTask().action.verb'),'Hold formation');
  run('flight.pos=V.add(lead.pos,[0,0,-190]);refreshHud()');
  assert.equal(run('currentTask().action.verb'),variant?'Scan':'Hail');
  run('doAction(warrantGuide().control.action)');
  assert.equal(run('s.phase'),'travel');
 }
});
test('the order plate never says to fire on a ship whose drive is still unread',()=>{
 for(const variant of [0,1,2]){
  const {run,context,updateFlightHud}=pilotGame({startFree:false});context.refreshHud=updateFlightHud;run("p=newPilot('open');spawnLocal();enterFlight()");takeBoardWarrant(run,variant);
  run(`AudioDeck.unlock=()=>{};s.phase='travel';spawnLocal();flight.pos=V.add(obj().pos,[0,45,-3000]);updateWarrant(.1);if(s.phase==='travel'){flight.pos=V.add(obj().pos,[0,45,0]);updateWarrant(.1)}`);
  assert.equal(run('s.phase'),'inspect');
  const seen=[];
  for(const range of [2600,2000,900,600,300,120])for(const auto of [false,true]){
   run(`focusId=objectiveId=obj().id;flight.pos=V.add(obj().pos,[0,0,-${range}]);flight.auto=${auto}?obj().id:null;flight.autoMode=${auto}?'goto':null;refreshHud()`);
   const verb=run('currentTask().action.verb'),command=run('currentTask().action.command');seen.push(range+' '+auto+' '+verb+' '+run('currentTask().action.object'));
   assert.doesNotMatch(verb,/fire/i,seen.at(-1));assert.notEqual(command,'fire');
   if(range<600)assert.equal(verb,'Scan',seen.at(-1));
  }
  // Once the drive is confirmed the same plate gives the fire order.
  run(`const flagship=world.find(e=>e.warrantSlot===s.marked);focusId=objectiveId=flagship.id;flight.pos=V.add(flagship.pos,[0,0,-300]);flight.auto=null;doAction(warrantGuide().control.action);
   focusId=objectiveId=flagship.id;flight.auto=flagship.id;flight.autoMode='track';refreshHud()`);
  assert.equal(run('s.phase'),'engage');assert.match(run('currentTask().action.verb'),/ire on/);
 }
});

test('new board warrants require local evidence and a positive drive match',()=>{
 for(const variant of [0,1,2]){
  const run=game();openBoardWarrant(run,variant);
  assert.ok(run('fromLead')>6500);assert.ok(run('dist(lead.pos,sector.pos)')>8000);
  run('scanAt(other)');assert.equal(run('s.phase'),'inspect');
  assert.ok(run('other.scanReport.driveSerial!==step().serial&&!isHostile(other)'));
  run('scanAt(commander);rememberWarrant();');assert.equal(run('s.phase'),'engage');assert.ok(run('isHostile(commander)&&warrantDossier().includes(step().serial)'));
  run('hurt(other,10000);hurt(commander,10000)');
  if(variant===2){
   assert.equal(run('s.phase'),'drum');assert.ok(run("world.some(e=>e.warrantRole==='wing'&&!e.dead)"));
   run('const drum=obj();flight.pos=drum.pos.slice();p.cargo.Water=holdSize();collect(true)');
   assert.equal(run('drum.dead===true'),false);run('delete p.cargo.Water;collect(true)');
   assert.ok(run("step().warrantReceipt&&s.aboard&&load()===1&&p.contracts===0"));
   run("mountViewer=()=>{};arrive(origin);dockAt(world.find(e=>e.name===issuer));fileWarrantDrum();fileWarrantDrum()");
  }
  assert.equal(run('p.contracts'),1);assert.equal(run('p.mission'),null);
 }
});
test('warrant registration, escort losses and a disrupted physical escape survive reload',()=>{
 const run=game();openBoardWarrant(run,1);run(`scanAt(other);scanAt(commander);hurt(other,10000);
 commander.shield=0;commander.health=commander.maxHealth*.4;updateWarrant(.1);const gap=dist(commander.pos,s.exit);
 for(let i=0;i<40;i++)moveWarrantShip(commander,.05);
 const before=dist(commander.pos,s.exit);disruptNpcCruise(commander);const health=commander.health;
 rememberWarrant();p=JSON.parse(JSON.stringify(p));buildStage(false);let restored=obj();`);
 assert.ok(run('before<gap'));assert.ok(run('restored.warrantSlot===p.mission.warrant.marked&&restored.health===health&&restored.cruiseDisabled===5'));
 assert.equal(run("world.filter(e=>e.warrantRole==='wing'&&!e.dead).length"),2);
 run("flight.pos=V.add(restored.pos,[4200,4000,3000]);for(let i=0;p.mission&&i<5000;i++)moveWarrantShip(restored,.05)");
 assert.equal(run('p.mission'),null);assert.equal(run('p.contracts'),0);
});
test('unconfirmed fire cancels a warrant and destroyed evidence cannot be filed',()=>{
 const early=game();openBoardWarrant(early,0);early('hurt(other,1)');assert.equal(early('p.mission'),null);
 const run=game();openBoardWarrant(run,2);run('scanAt(commander);hurt(commander,10000);damageWarrantDrum(obj(),100)');assert.equal(run('p.mission'),null);assert.equal(run('p.contracts'),0);
});
test('older warrants retain the positions, damage and losses of their marked wing',()=>{
 for(const kind of ['assassinate','capture']){
  const run=game();warrant(run,kind);run(`let lead=obj();lead.pos=[17,92,484];lead.shield=0;hurt(lead,6);const hull=lead.health;
   hurt(world.find(e=>e.contractGuard),10000);rememberWarrant();p=JSON.parse(JSON.stringify(p));buildStage(false);`);
  assert.equal(run('world.filter(e=>e.contractGuard).length'),1);assert.equal(run('obj().health'),run('hull'));assert.equal(run("obj().pos.join()"),'17,92,484');
 }
});
test('eliminating the pickup tender strands a fleeing commander across save and reload',()=>{
 const run=game();openBoardWarrant(run,1);run(`scanAt(commander);updateWarrant(.1);const pickup=warrantActor('pickup');
 if(!commander.fleeing||!isHostile(pickup))throw Error('pickup not activated');
 hurt(pickup,10000);rememberWarrant();p=JSON.parse(JSON.stringify(p));buildStage(false);updateWarrant(180);`);
 assert.equal(run('p.mission.warrant.noPickup'),true);assert.equal(run('p.mission.warrant.phase'),'engage');
 assert.ok(run("!warrantActor('pickup')&&!obj().fleeing&&p.contracts===0"));
 run('hurt(obj(),10000)');assert.equal(run('p.contracts'),1);
});
test('the cargo scanner sweeps a glowing contour along the fitted ship and fades',()=>{
 const run=game();run(`const craft=makeEnemy([80,0,120]);flight.pos=[0,4,0];const r={cam:{eye:flight.pos},lines:[],beam(a,b){this.lines.push([a,b])}};
 scanShip(craft);drawHullScan(craft,r,V.basis(),simTime+.4);const first=r.lines.slice();r.lines=[];drawHullScan(craft,r,V.basis(),simTime+.95);const second=r.lines.slice();r.lines=[];drawHullScan(craft,r,V.basis(),simTime+2);`);
 assert.ok(run('first.length>0&&second.length>0&&first[0][0][2]>second[0][0][2]'));
 assert.equal(run('r.lines.length'),0);
});
test('a surviving escort can tow the original evidence, lose it under fire, or deliver it to the tender',()=>{
 for(const intercept of [false,true]){
  const run=game();openBoardWarrant(run,2);run(`scanAt(commander);hurt(commander,10000);
  const drum=obj(),hauler=world.find(e=>e.warrantSlot===s.haulSlot),pickup=warrantActor('pickup');
  hauler.pos=V.add(drum.pos,[0,0,80]);const start=drum.pos.slice();
  for(let i=0;i<200;i++)moveWarrantShip(hauler,.05);const gap=dist(drum.pos,start);
  rememberWarrant();p=JSON.parse(JSON.stringify(p));buildStage(false);
  const recovered=obj(),tow=world.find(e=>e.warrantSlot===p.mission.warrant.haulSlot);`);
  assert.ok(run('gap>50&&p.mission.warrant.tow===7&&dist(tow.pos,recovered.pos)<120'));
  if(intercept){
   run('hurt(tow,10000);flight.pos=recovered.pos.slice();collect(true)');
   assert.ok(run('step().warrantReceipt&&p.mission.warrant.aboard&&load()===1'));
  }else{
   run("tow.pos=V.add(warrantActor('pickup').pos,[0,0,85]);moveWarrantShip(tow,.05)");
   assert.equal(run('p.mission'),null);
  }
 }
});

test('relay sweep unlocks a second site, then ship and physical freight must be destroyed separately',()=>{
 const run=game();openDisposal(run,0);
 assert.equal(run('offer.system'),run('origin'));assert.ok(run('dist(...s.sites)')>8000);
 run("inspect(carrier)");assert.equal(run('carrier.scanReport.cargo[disposalFreight[0]]'),1);
 run('shootHull(carrier);const cache=obj(),pay=p.credits;flight.pos=cache.pos.slice();collect(true)');
 assert.equal(run('p.contracts'),run('contracts'));assert.equal(run('cache.dead'),undefined);
 run('updateDisposal(.75);damageDisposalCase(cache,9,true);rememberDisposal();const old=cache.pos.slice();buildStage(false);const loose=obj()');
 assert.ok(run('loose.health===23&&dist(loose.pos,old)<.001&&!disposalShip("carrier")'));
 run('shootCase(loose)');assert.ok(run('p.contracts===contracts+1&&p.credits===pay+offer.reward&&mode==="flight"'));
 assert.ok(run('world.some(e=>e.name==="Relay lookout"&&!e.dead&&isHostile(e)&&!e.mission)'));
});
test('clinic seals govern recovery and destroying a verified carton fails the order',()=>{
 for(const breakSeal of [false,true]){
  const run=game();openDisposal(run,1);run(`shootHull(carrier);
  const real=disposalLoose().find(e=>s.cases[e.disposalCase].protected),fake=disposalLoose().find(e=>e!==real);
  const inventory=p.cargo.Pharmaceuticals||0;flight.pos=real.pos.slice();interact(real);if(real.dead)throw Error('Unscanned carton recovered');
  inspect(real);damageDisposalCase(real,50,false);if(real.dead)throw Error('Escort fire lost the clinic carton');`);
  if(breakSeal){run('shootCase(real)');assert.ok(run('!p.mission&&p.contracts===contracts'));continue}
  run('interact(real);buildStage(false);const carton=obj();inspect(carton);const b={age:0,ttl:1,who:"player",damage:50,vel:[0,0,100],col:"#fff"};const hit=projectileImpact(b,V.sub(carton.pos,[0,0,9]),V.add(carton.pos,[0,0,9]));applyProjectileImpact(b,hit)');
  assert.ok(run('p.cargo.Pharmaceuticals===inventory+1&&!p.mission&&p.contracts===contracts+1'));
 }
});
test('archive tractor preserves position through rebuild and follows the ship holding the archive',()=>{
 for(const interrupt of [null,'carrier','runner']){
  const run=game();openDisposal(run,2);
  run(`let r=disposalShip('runner');for(let i=0;i<800&&s.handover<4;i++)moveDisposalShip(r,.05);const at=disposalLoadPoint();buildStage(false);r=disposalShip('runner')`);
  assert.ok(run('s.handover>=4&&dist(at,disposalLoadPoint())<.001'));
  if(interrupt){run(`shootHull(disposalShip("${interrupt}"));`);assert.ok(run('dist(obj().pos,at)<7'))}
  else{run("for(let i=0;i<200&&s.owner==='carrier';i++)moveDisposalShip(r,.05);shootHull(disposalShip('carrier'));");assert.ok(run('s.owner==="runner"&&s.phase==="carrier"&&obj()===r'));run('shootHull(r)')}
  run('const archive=obj();shootCase(archive)');assert.ok(run('!p.mission&&p.contracts===contracts+1'));
 }
});

function openArrest(run,variant,witness=false){
 run(`p.rank=8;p.port=world.find(e=>e.kind==='station'&&hasFixedBerth(e)).name;
 const issuer=p.port,origin=p.system;
 if(${witness}){recordObservation('station',[origin,issuer],issuer,'Landing clearance');p.notebook[JSON.stringify(['station',[origin,issuer]])].pumpNote='I listened with Voss.'}
 let offer;for(boardSeed=0;!offer&&boardSeed<500;boardSeed++)offer=jobs().find(j=>j.kind==='Prisoner recovery'&&j.steps[0].variant===${variant});
 startMission('job',0,offer);finishApproach();arrive(offer.system);
 const s=p.mission.arrest,st=step(),lead=obj(),initial=dist(lead.pos,flight.pos);
 function approach(e,offset=40){focusId=e.id;flight.pos=V.add(e.pos,[0,0,-offset])}
 function read(){if(st.variant===1)hail();else scanTarget()}
 read();if(s.phase!=='lead')throw Error('Read distant lead');approach(lead);read();
 const fix=obj();approach(fix,1900);updateArrest(.1);
 let subject=arrestShip('subject');const pay=offer.reward;
 function rebuild(){p=JSON.parse(JSON.stringify(p));buildStage(false);subject=arrestShip('subject')}
 function retrieve(){const pod=world.find(e=>e.arrestPod&&!e.stowed&&!e.dead);approach(pod);collect(true)}
 `);
}
test('live warrant keeps surrender, physical capsule, escorts and signed return across saves',()=>{
 const run=game(true);openArrest(run,0);assert.ok(run('initial>8000&&dist(lead.pos,fix.pos)>8000'));
 run(`approach(subject);subject.shield=0;hurt(subject,subject.health*.35);updateArrest(.1);hail();const pod=obj();if(!s.vacated||!pod.arrestPod)throw Error('Missing surrender');
 const wing=arrestShip('wing0');wing.health=32;const old=pod.pos.slice();updateArrest(1);damageArrestPod(pod,7);save();const at=pod.pos.slice(),seconds=s.pod.oxygen;
 rebuild();const after=obj();if(dist(after.pos,at)>1e-8||after.health!==48||dist(old,after.pos)<2)throw Error('Pod pose lost');
 p.cargo.Water=holdSize();retrieve();
 `);assert.ok(run('arrestShip("wing0").health===32&&arrestShip("subject").freightTruce&&step().arrestReceipt&&load()===holdSize()'));
 run(`mountViewer=()=>{};arrive(origin);const other=world.find(e=>e.name!==issuer&&hasFixedBerth(e));dockAt(other);signArrestReceipt();if(!p.mission)throw Error('Wrong desk accepted');enterFlight();buildStage(false);dockAt(obj());const credits=p.credits;signArrestReceipt();signArrestReceipt()`);
 assert.ok(run('p.port===issuer&&!p.mission&&load()===holdSize()&&p.credits===credits+pay&&p.contracts===1'));
});
test('prison transport requires an in-range pressure transfer or an emergency pickup from its wreck',()=>{
 for(const route of ['collar','wreck','friendly fire']){
  const run=game();openArrest(run,1);
  run(`let attached=world.find(e=>e.stowed&&e.arrestPod);approach(attached);collect(true);if(p.mission.prisoner)throw Error('Collected through clamp');
  approach(subject);hail();updateArrest(5);approach(subject,400);updateArrest(12);if(s.pressure!==5)throw Error('Remote collar');
  rebuild();if(p.mission.arrest.pressure!==5||!p.mission.arrest.contact)throw Error('Pressure reset');`);
  if(route==='friendly fire'){run('hurt(subject,1e6,1e6,"laser",true)');assert.ok(run('!p.mission&&p.contracts===0'));continue}
  if(route==='wreck'){run('hurt(subject,1e6,1e6,"laser",false)');assert.equal(run('p.mission.arrest.pod.oxygen'),42)}
  else{run('approach(subject);updateArrest(7)');assert.ok(run('p.mission.arrest.vacated&&arrestShip("subject")'))}
  run('retrieve();arrive(origin);flight.pos=V.add(obj().pos,[0,0,6200]);updateArrest(.1);const wing=arrestShip("retrieval0");hurt(wing,1e6,1e6,"laser");rebuild()');
  assert.ok(run('step().arrestReceipt&&p.mission.prisoner&&!arrestShip("retrieval0")&&arrestShip("retrieval1")'));
 }
});
test('payroll courier can escape through its passage, be disrupted, or eject a vulnerable capsule',()=>{
 for(const result of ['escape','projectile','oxygen']){
  const run=game();openArrest(run,2);
  assert.equal(run('contractCourseTarget().name'),run('s.exit'));run('updateFlightConsole=()=>{};consoleCommand("intercept")');assert.equal(run('getE(flight.localCourse.destination).name'),run('s.exit'));run('consoleCommand("intercept")');assert.equal(run('flight.localCourse'),null);
  run('s.flightTime=20;for(let i=0;i<130;i++)moveArrestShip(subject,.05);if(!subject.cruise)throw Error("No flee");disruptNpcCruise(subject);moveArrestShip(subject,.5);rebuild()');
  assert.ok(run('!subject.cruise&&subject.cruiseDisabled>4&&p.mission.arrest.flightTime===20'));
  if(result==='escape'){run('const escapeGate=world.find(e=>e.name===s.exit),state=p.mission.arrest,axis=state.exitAxis;subject.pos=V.sub(escapeGate.pos,V.mul(axis,Math.max(200,escapeGate.scale*4)));for(let t=0;p.mission&&t<400;t++)moveArrestShip(subject,.05)')}
  else{run('hurt(subject,1e6,1e6,"laser");const pod=obj();');if(result==='oxygen')run('updateArrest(96)');else run('const b={damage:100,who:"player",age:0,ttl:1,vel:[0,0,100]};const hit=projectileImpact(b,V.sub(pod.pos,[0,0,5]),V.add(pod.pos,[0,0,5]));applyProjectileImpact(b,hit)')}
  assert.ok(run('!p.mission&&p.contracts===0'));
 }
});

function openBorder(run,variant){
 run(`p.rank=8;p.port=world.find(e=>e.kind==='station'&&hasFixedBerth(e)).name;
 const issuer=p.port,origin=p.system;let offer;for(boardSeed=0;!offer&&boardSeed<500;boardSeed++)offer=jobs().find(j=>j.kind==='Border interdiction'&&j.steps[0].variant===${variant});
 startMission('job',0,offer);finishApproach();arrive(offer.system);
 const post=obj(),st=step(),s=p.mission.border,first=dist(post.pos,flight.pos);
 function approach(e,offset=70){focusId=e.id;flight.pos=V.add(e.pos,[0,0,-offset])}
 function scan(e){approach(e);scanTarget()}
 function reload(){save();p=JSON.parse(JSON.stringify(p));buildStage(false)}
 scanTarget();if(s.phase!=='post')throw Error('Remote bulletin');
 scan(post);const fix=obj();approach(fix,1900);updateBorder(.1);let hauler=borderSuspect(s),civil=world.find(e=>e.borderSlot!==undefined&&e!==hauler);
 scan(civil);hail();if(s.phase!=='inspect'||!civil.scanReport.borderPermit)throw Error('Cleared manifest');
 function verify(){scan(hauler);if(st.variant!==2)hail()}
 `);
}
test('board customs compares real cargo and permits, protects civilians and signs a physical seizure',()=>{
 const run=game(true);openBorder(run,0);
 assert.ok(run('first>8000&&dist(...s.sites.slice(0,2))>8000&&(civil.permit!==st.permit||!npcCargo(civil)[st.goods])'));
 run(`const units=npcCargo(hauler)[st.goods];verify();let c=obj();if(!c.borderSample||npcCargo(hauler)[st.goods]!==units-1)throw Error('Clamps still loaded');
 approach(c);p.cargo.Water=holdSize();collect(true);if(s.aboard)throw Error('Full hold');
 damageBorderHardware(c,9);updateBorder(1);const pos=c.pos.slice();reload();c=obj();if(c.health!==31||dist(c.pos,pos)>1e-6)throw Error('Sample reset');
 p.cargo.Water=0;approach(c);collect(true);const survivor=borderActor('traffic0');buildStage(false);if(survivor!==borderActor('traffic0'))throw Error('Patrol reset on receipt');
 arrive(origin);mountViewer=()=>{};dockAt(obj());const credits=p.credits;fileBorderInspection();fileBorderInspection()`);
 assert.ok(run('!p.mission&&p.credits===credits+offer.reward&&load()===0&&p.contracts===1'));
 const fail=game();openBorder(fail,0);fail('hurt(civil,9,9,"laser",true)');assert.ok(fail('!p.mission&&p.contracts===0&&world.includes(civil)&&civil.retaliating'));
});
test('border technician identifies the transmitter by serial and the licensed distress channel survives',()=>{
 for(const wrong of [true,false]){
  const run=game();openBorder(run,1);run(`verify();const fixes=obj();approach(fixes,1900);updateBorder(.1);
  const wrongNode=world.find(e=>e.borderRelay===1-s.rogue),badNode=world.find(e=>e.borderRelay===s.rogue);
  function shot(e){const from=V.add(e.pos,[0,12,0]);fireBeam(from,[0,-1,0],{range:24,damage:100,color:'#fff',beamWidth:.1,beamLife:.3},0)}
  scan(wrongNode);if(s.authorized)throw Error('Wrong authorization');`);
  if(wrong){run('shot(wrongNode)');assert.ok(run('!p.mission&&p.contracts===0'));continue}
  run('scan(badNode);damageBorderHardware(badNode,12);reload();const unit=obj();if(unit.health!==58||unit.serial!==s.channel)throw Error("Serial lost");shot(unit);reload()');
  assert.ok(run('step().borderReceipt&&world.filter(e=>e.borderRelay!==undefined&&!e.dead).length===1&&world.some(e=>e.borderRelay===1-s.rogue&&!e.dead)'));
 }
});
test('foreign pursuit follows a moving courier and needs both ends of the recorded exchange',()=>{
 for(const result of ['lost','seen','hail','invoice']){
  const run=game();openBorder(run,2);run('verify();');
  if(result==='hail'){run('hail()');assert.ok(run('!p.mission'));continue}
  if(result!=='invoice'){run(`approach(hauler,${result==='lost'?2200:200});updateBorder(12)`);assert.ok(run('!p.mission'));continue}
  run(`trailBorder();if(flight.autoMode!=='trail'||flight.auto!==hauler.id)throw Error('Trail control');
   for(let i=0;i<5000&&s.phase==='shadow';i++){moveBorderShip(hauler,.1);flight.pos=borderTrailPoint(hauler);updateBorder(.1)}
   if(s.phase!=='listen')throw Error('Rendezvous missed');updateBorder(4);reload();resumeBorderTrail();
   if(flight.auto!==borderSuspect(p.mission.border).id||flight.autoMode!=='trail')throw Error('Saved tail lost');
   const state=p.mission.border,buyer=borderActor('buyer');scan(buyer);if(state.result)throw Error('Incomplete exchange');
   flight.pos=borderTrailPoint(borderSuspect(state));updateBorder(6);if(obj()!==buyer||state.phase!=='copy')throw Error('Missing invoice');
   moveBorderShip(buyer,1);scan(buyer);reload();`);
  assert.ok(run('step().borderReceipt&&p.mission.border.receiver==="Moth tender"&&borderActor("buyer")'));
 }
});

test('outbound inspection respects both manifest fields and a moving suspect can clear the frontier',()=>{
 const run=game();openBorder(run,0);
 run(`const mast=world.find(e=>e.borderPylon===0);approach(mast);interact(mast);scanTarget();if(mast.dead||s.phase!=='inspect')throw Error('Mast lost');
 const twins=world.filter(e=>e.borderSlot!==undefined&&e!==hauler);
 if(!twins.some(e=>e.permit===st.permit)||!twins.some(e=>npcCargo(e)[st.goods]))throw Error('Missing partial matches');
 for(const e of twins){scan(e);hail();if(s.phase!=='inspect')throw Error('Wrong ship flagged')}
 const firstPos=hauler.pos.slice();for(let i=0;i<2400&&p.mission;i++)moveBorderShip(hauler,.1);
 if(dist(firstPos,hauler.pos)<4200)throw Error('Target did not cross the line')`);
 assert.ok(run('!p.mission&&p.contracts===0'));
});

function bringBearingsHome(){
 const run=game();takeRecovery(run,2);
 run(`approach();kill(actor('carrier'));for(const e of cases())pull(e);
 const contracts=p.contracts,credits=p.credits;
 const navLabel=contractCourseLabel(),hint=recoveryOrders()[1];
 stationPage=tab=>{mode='station';lastPortTab=tab};AudioDeck.unlock=()=>{};
 dockAt(world.find(e=>e.name===home.name));
 const cues=[];AudioDeck.cue=name=>cues.push(name);
 const hand=key=>doAction('recoveryhandoff:'+key),tickLine=n=>{for(let i=0;i<n;i++)updatePumpMonitor(.1)};`);
 return run;
}

test('Low Water pays at signature and shares the pump restart with Voss once, even after an interrupted call',()=>{
 const run=bringBearingsHome();
 run("hand('call');hand('deliver');hand('deliver')");
 assert.ok(run("radio.speaker==='Voss'&&!p.mission&&p.contracts===contracts+1&&p.credits===credits+offer.reward&&pumpReceiptBody().includes('Patch Voss')"));
 run("hand('listen');AudioDeck.isSpeaking=()=>true;tickLine(25)");
 assert.equal(run('pumpMonitor.stage'),0);
 run("AudioDeck.isSpeaking=()=>false;tickLine(34);stationPage('bar');tickLine(1);hand('listen')");
 assert.ok(run("!pumpMonitor&&!p.pumpReceipt.heard&&pumpReceiptBody()===''"));
 run(`p=Registry.pilot(JSON.parse(JSON.stringify(p)));stationPage('dispatch');cues.length=0;
 hand('listen');hand('listen');tickLine(80)`);
 assert.ok(run("pumpReceiptBody().includes('Water comes through')&&pumpReceiptBody().includes(pumpMonitor.pressure+' kPa')"));
 assert.equal(run("cues.join(',')"),'pump-crank,pump-shaft,pump-bleed,pump-water');
 assert.ok(run("$('#pump-gauge').value>275&&!p.pumpReceipt.heard"));
 run("tickLine(25);const count=p.log.length;hand('listen');tickLine(105)");
 assert.ok(run("p.log.length===count&&p.pumpReceipt.heard&&p.credits===credits+offer.reward&&pumpReceiptBody().includes('Replay')"));
 assert.ok(run("Object.values(p.notebook).some(e=>e.name===home.name&&notebookNote(e).includes('Two knocks'))"));
 run("hand('file');hand('listen')");
 assert.ok(run("!pumpMonitor&&!pumpReceiptBody()&&p.contracts===contracts+1"));
 run(`page='notebook';mode='menu';notebookChoice=Object.keys(p.notebook).find(k=>p.notebook[k].pumpNote);
 const archive=p.notebook[notebookChoice];doAction('pumpplay');tickLine(35)`);
 assert.ok(run("pumpArchive(archive).includes('Night shift · recording')&&pumpMonitor.stage===2"));
 run("page='log';tickLine(1);page='notebook';doAction('pumpplay');tickLine(110)");
 assert.ok(run("!pumpMonitor&&pumpArchive(archive).includes('pumpplay')&&p.log.length===count&&p.pumpReceipt.filed"));
});

test('Low Water without the call keeps the ordinary receipt and never invents a conversation',()=>{
 const run=bringBearingsHome();
 assert.ok(run("navLabel==='Plot return course'&&hint.includes(navLabel)"));
 run("hand('deliver');hand('listen')");
 assert.ok(run("!pumpMonitor&&!p.pumpReceipt&&p.contracts===contracts+1&&radio.line===recoveryRadio.receipt"));
 run("p.pumpReceipt={system:p.system,port:p.port,units:'<b>3</b>',fee:1234}");
 assert.equal(run("pumpReceiptBody()"),'');
});

test('the night shift payroll follows an intact courier and a court or company decision through a reload',()=>{
 for(const court of [true,false]){
  const run=game(true);openArrest(run,2,true);
  assert.ok(run("s.brass&&offer.brief.includes('night crew')&&p.transmissions.some((_,i)=>recorderEntry(i)?.[1]===arrestTalk.brass[1])"));
  run("approach(subject);hail();disruptNpcCruise(subject);approach(subject,900);hail();save();rebuild()");
  assert.ok(run("p.mission.arrest.phase==='contact'&&arrestOrders()[1].includes('drive restart')&&sensorAction(subject,500)[0]==='sensorcmd:KeyP'"));
  run("approach(subject);hail();save();rebuild()");
  assert.ok(run("p.mission.arrest.paySheet&&p.mission.arrest.vacated&&!isHostile(subject)&&obj().arrestPod"));
  // The escorts keep fighting around the empty tug. Rounds that find it cost no standing.
  assert.ok(run("(()=>{const side=subject.faction,standing=factionStanding(side),left=()=>subject.health+(subject.shield||0),before=left();hurt(subject,1);return left()<before&&!subject.aggressed&&!isHostile(subject)&&factionStanding(side)===standing})()"));
  run("retrieve();const call=radio;focusId=subject.id;hail()");
  assert.ok(run("radio===call&&hailArrest(subject)"));
  run("mountViewer=()=>{};arrive(origin);AudioDeck.unlock=()=>{};dockAt(world.find(e=>e.name===issuer));const credits=p.credits;let stored;localStorage.setItem=(k,v)=>{if(k===slotKey(p.slot))stored=JSON.parse(v)}");
  assert.ok(run("arrestDeskReady()&&arrestDeskBody().includes('arrestreceipt:court')"));
  run("doAction('arrestreceipt"+(court?":court":"")+"');doAction('arrestreceipt:court');const receipt=p.notebook[JSON.stringify(['station',[origin,issuer]])]");
  assert.ok(run("!p.mission&&p.contracts===1&&p.credits===credits+pay&&!pumpWitness(issuer,origin)"));
  assert.equal(run("stored.transmissions.length===p.transmissions.length&&Object.values(stored.notebook).some(e=>e.id==='night-brass')"),court);
  assert.ok(run(court?"radio.line===arrestTalk.drawer[1]&&notebookNote(receipt).includes('twelve pay tokens')":
   "radio.line===arrestTalk.received[1]&&notebookNote(receipt).includes('court envelope')"));
 }
});

test('a wreck cannot yield an original payroll and the desk rejects a stale evidence action',()=>{
 const run=game();openArrest(run,2);
 run("approach(subject);disruptNpcCruise(subject);moveArrestShip(subject,5.1);hail()");
 assert.ok(run("!s.brass&&!s.paySheet&&s.phase==='contact'"));
 run("hurt(subject,1e6,1e6,'laser');retrieve();mountViewer=()=>{};arrive(origin);AudioDeck.unlock=()=>{};dockAt(world.find(e=>e.name===issuer));doAction('arrestreceipt:court')");
 assert.ok(run("arrestDeskReady()&&!arrestDeskBody().includes('arrestreceipt:court')&&!p.contracts"));
});

test('payroll evidence can come from a planetary desk and the numbered exhibit uses a reversible notebook view',()=>{
 const run=game();
 run(`recordObservation('planet',[p.system,'Pump port'],'Pump port','Landing clearance',{pumpNote:'Found the counter'});
 const field={type:'artifact',id:'night-brass',name:'Pay tokens'},view=notebookModel(field);
 const before=[counter.heading,counter.tilt,counter.zoom,counter.spin];frameNotebookEntry(field)`);
 assert.ok(run("pumpWitness('Pump port',p.system)&&!pumpWitness('Pump port','Other system')"));
 assert.ok(run("!counter.spin&&view.mode===35&&view.desk&&view.mesh.p.every(Number.isFinite)&&view.mesh.p.length===view.mesh.n.length&&view.mesh===Landmarks.payTokens()"));
 run('releaseNotebookOrbit()');
 assert.ok(run('[counter.heading,counter.tilt,counter.zoom,counter.spin].every((n,i)=>n===before[i])'));
});

test('the Low Water job waits for Voss in chapter 5, the desk keeps its slots and an accepted job survives',()=>{
 const run=game();
 const found=run(`(()=>{p=newPilot('classic');p.recruitment=null;p.rank=10;
  // The same desk on the same day, with and without the rule.
  const rule=boardVariant;
  let early=0,late=0,short=0,changed=0;
  for(const [system,port] of [['Leeds','Stokes Mining Station'],['Leeds','Leeds'],['Magellan','Freeport 4']])for(let c=0;c<60;c++){
   Object.assign(p,{system,port,contracts:c,mission:null});spawnLocal();
   p.chapter=4;const before=jobs();boardVariant=(k,seed)=>seed%3;const after=jobs();boardVariant=rule;
   p.chapter=5;const met=jobs(),pump=list=>list.filter(o=>o.steps[0].kind==='freightRecovery'&&o.steps[0].variant===2).length;
   early+=pump(before);late+=pump(met);if(before.length!==after.length)short++;
   before.forEach((o,i)=>{if(!pump([after[i]])&&JSON.stringify(o)!==JSON.stringify(after[i]))changed++});
  }
  return {early,late,short,changed};})()`);
 assert.equal(found.early,0);assert.ok(found.late>0);assert.equal(found.short,0);assert.equal(found.changed,0);
 // A job taken before this rule keeps its own caller and hull.
 run(`p.chapter=3;p.mission={recovery:{},def:{steps:[recoveryStep(2,2,'saved')]},step:0};p=Registry.pilot(JSON.parse(JSON.stringify(p)))`);
 assert.ok(run("p.mission.def.steps[0].variant===2&&recoveryBrief(p.mission.def.steps[0]).startsWith(recoveryGoods[2].brief)"));
});
test('a terminal contract never sets its first lead inside a star, and a saved one is moved out',()=>{
 const {run}=pilotGame();
 run(`p=newPilot('free');const heat=pos=>Math.min(...hazardZones.filter(z=>z.star).map(z=>dist(pos,z.pos)-z.r));
 const visit=system=>{p.system=system;p.port=null;p.mission=null;spawnLocal()};`);
 for(const system of ['Kyushu','Hudson','Omega-3']){
  run(`visit(${JSON.stringify(system)})`);
  assert.ok(run(`(()=>{let checked=0;for(const zone of dispatchObjectiveSites(p.system)){
   if(!terminalSiteFix(zone,p.system))continue;
   for(let k=0;k<3;k++){checked++;if(terminalFlightSites({terminalZone:zone},zone.id+k,2).some(at=>heat(at)<0))return false}
  }return checked>30})()`),system);
 }
 run(`visit('Kyushu');const zone=dispatchObjectiveSites('Kyushu').find(z=>z.id==='zone_ku03_destroy_vignette_25');
 const sun=hazardZones.find(z=>z.name==='Harbour companion'),at=terminalSiteFix(zone,'Kyushu',true);
 const held=step=>({step,def:{key:'held',terminalZone:{...zone,operationalPos:at}},arrest:{phase:'lead',sites:[V.add(sun.pos,[0,0,8000]),at.slice()]}});
 const early=held(0),late=held(1);restoreTerminalSite(early);restoreTerminalSite(late)`);
 assert.ok(run("heat(early.arrest.sites[0])>0&&JSON.stringify(early.arrest.sites[1])===JSON.stringify(at)"));
 assert.ok(run("heat(late.arrest.sites[0])<0"));
});
