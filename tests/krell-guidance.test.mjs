import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';
import {rehearseKrell,rehearseCedar} from '../scripts/play/krell-pilot.mjs';

function atShop(promise){
 const run=wagerVisit();
 run(`p=newPilot('classic');
 Object.assign(p,{chapter:6,rank:12,greyhavenSurvey:1,greyhavenHorizon:1,cedarSurvey:1,system:'Leeds',port:'Leeds',tobinPromise:'${promise}'});
 p.mission={source:'story',index:6,step:1,n:0,system:'Leeds',krellRevision:3};
 spawnLocal();stationPage('concourse')`);
 return run;
}

test('interrupted formation offers the right control and refuses an old command during the hail',()=>{
 const run=atShop('call');
 run(`doAction('launch');for(let i=0;i<1200&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.1);
 finishApproach();advanceUntil(()=>flight.autoMode==='formation',5);manualFlight();clearFlightTarget()`);
 assert.match(run('brief()'),/Rejoin Kade/);
 run('tapHelm()');
 assert.equal(run('helmButton().textContent'),'Join formation');
 run("const join=helmButton().dataset.action;tapHelm()");
 assert.equal(run('flight.autoMode'),'formation');
 run("advanceUntil(()=>expeditionState().phase==='challenge',60);manualFlight();doAction(join)");
 assert.ok(run('!flight.auto&&helmButton().hidden'));
});

for(const promise of ['call','lock'])test('Orders lead both transports to Drift-31 after the shop promise to '+promise,async()=>{
 const run=atShop(promise);
 await rehearseKrell(run,id=>{
  const note=run('brief()');
  switch(id){
   case 'twowakes':assert.match(note,/two wakes/);break;
   case 'lastwarning':assert.match(note,/Hold fire/);break;
   case 'cobaltline':assert.match(note,/Cobalt Crossing.*Dock/);break;
   case 'cobaltride':assert.match(note,/Stay coupled.* s to the exit/);assert.ok(run('helmButton().hidden'));break;
   case 'cobaltwatch':assert.match(note,/4 still attacking/);break;
   case 'cobaltescape':assert.match(note,/Let the survivors go/);break;
   case 'driftline':assert.match(note,/Drift-31 gate.*Dock/);break;
   case 'registry':assert.match(note,/Defend/);assert.doesNotMatch(note,/Tobin/);break;
   case 'sundaybest':assert.match(note,/Tobin/);break;
   case 'gatequeue':assert.match(note,/Jump queued/);assert.ok(run('helmButton().hidden'));break;
   case 'driftpassage':
    assert.ok(run('transit?.age>.69&&transit.e===krellPortal()&&helmButton().hidden'));
    assert.ok(run("convoyNow().driftBlockade.heard.includes(p.tobinPromise==='call'?'helpCall':'helpLock')"));
    assert.match(note,/Crossing to Drift-31/);break;
   case 'cedarwake':assert.match(note,/Cedar Hollow/);break;
  }
 });
});

test('the ice convoy exits the unfinished line, saves inside the hole and queues behind Quill',async()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');
 Object.assign(p,{chapter:6,rank:12,system:'Tau-31',port:null,cedarSurvey:true,hollowSurvey:true,bats:0});
 p.mission={source:'story',index:6,step:2,n:0,system:'Tau-31',krellRevision:3};
 flight=newFlight();spawnLocal();enterFlight();flight.pos=krellEntry().slice()`);
 await rehearseCedar(run,id=>{
  const note=run('brief()');
  switch(id){
   case 'pumpchannel':assert.match(note,/Cedar Hollow.*Dock/);break;
   case 'silentwatch':assert.match(note,/Drift-29 gate approach.*Go To/);break;
   case 'bareframe':assert.match(note,/A8.*Go To/);break;
   case 'worklights':assert.match(note,/A7.*Dock/);break;
   case 'towline':assert.ok(run('transit?.lane&&helmButton().hidden'));break;
   case 'gunboats':assert.match(note,/Two gunboats/);break;
   case 'onegone':assert.match(note,/One gunboat left/);break;
   case 'icerally':assert.match(note,/Rejoin.*Go To/);break;
   case 'iceroll':assert.match(note,/hole.*Dock/);break;
   case 'icecrossing':assert.ok(run('transit?.hole&&transit.age>.67&&transit.e===krellPortal()'));break;
   case 'channelmarks':assert.equal(run('p.system'),'Tau-29');break;
   case 'galleryqueue':assert.ok(run('expeditionState().hollowFlight.waiting&&helmButton().hidden'));break;
   case 'junipercounter':assert.match(note,/Ask the operator/);break;
   case 'privatewire':assert.match(note,/photograph.*stone/);break;
  }
 });
 run("doAction('krell:ink');resume();doAction('dock:krell')");
 assert.match(run('brief()'),/Senet gave Ingrid/);
 run("doAction('krell:next');doAction('krell:next');doAction('krell:next');resume()");
 assert.ok(run("p.krellWire==='ink'&&p.juniperReceipt.batteries>0&&p.bats===ship().repairCapacity&&expeditionLeg()==='fleetRun'"));
 assert.match(run('brief()'),/Senet’s reading.*Launch/);
 assert.doesNotMatch(run('brief()'),/fleet/i);
 run(`doAction('launch');for(let i=0;i<1200&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.1);
 finishApproach();advanceUntil(()=>expeditionState().fieldDeparture.course,55)`);
 assert.match(run('brief()'),/coordinates.*Go To/);
 run("tapHelm();tapHelm()");
 assert.ok(run("flight.auto===obj().id&&flight.autoMode==='goto'"));
});

test('Shear’s rescue waits for authentication, then distinguishes clearance, roll call and crossing',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{system:'Tau-29',chapter:6,port:null,krellWire:'brass',hollowSurvey:true,
  mission:{source:'story',step:5,index:6,n:0,system:'Tau-29',krellRevision:3}});
 flight=newFlight();spawnLocal();enterFlight();
 const field=expeditionState(),rescue=field.fieldDeparture;
 rescue.course=rescue.tobinAway=rescue.sighted=true;krellPhase('fleet',hollowFleetFix());
 rescue.shear=true;buildFieldShear(field);rescue.heard.push('fleetBoard','fleetLatch');`);
 assert.match(run('brief()'),/Hold fire/);
 assert.doesNotMatch(run('brief()'),/Shear/);
 run("rescue.heard.push('shearCall','shearKnow')");
 assert.match(run('brief()'),/Shear is covering/);
 run("clearFlightTarget();expeditionShip('sundial').cloak=0");
 assert.ok(run("helmButton().hidden"));
 run("rescue.battle=true;rescue.battleAt=0");
 assert.match(run('brief()'),/12 hostile contacts.*Sundial/);
 assert.match(run('helmButton().textContent'),/Select IDS Sundial/);
 run("const oldMark=helmButton().dataset.action;tapHelm()");
 assert.ok(run("target()===expeditionShip('sundial')&&helmButton().hidden"));
 run("krellPhase('rally');flight.pos=hollowFleetFix().slice();clearFlightTarget();doAction(oldMark)");
 assert.ok(run('!target()'));
 assert.match(run('brief()'),/Rejoin.*Go To/);
 run("tapHelm();tapHelm()");
 assert.ok(run("flight.autoMode==='goto'&&flight.auto===obj().id"));
 run("manualFlight();krellPhase('open');const exitHole=krellPortal();flight.pos=exitHole.pos.slice();holdFieldPassage(field,exitHole)");
 assert.match(run('brief()'),/Jump queued.*Shear/);
 run("rescue.jumpCleared=true");
 assert.match(run('brief()'),/Jump queued.*science boats/);
 run("for(const role of ['quill','senet'])expeditionShip(role).pos=flight.pos.slice();fieldFight(field,.05)");
 assert.ok(run('transit?.e===exitHole&&helmButton().hidden'));
 assert.match(run('brief()'),/Crossing to Drift-23/);
 assert.doesNotMatch(run('brief()'),/clearance|Dock/);
});

test('Verdant Gate keeps the first berth and both debrief questions clear across a restore',()=>{
 for(const question of ['names','debt']){
  const run=wagerVisit();
  run(`p=newPilot('classic');Object.assign(p,{system:'Tau-23',chapter:6,port:null,verdantSurvey:true,
   mission:{source:'story',step:6,index:6,n:0,system:'Tau-23',krellRevision:3}});
   flight=newFlight();spawnLocal();enterFlight();const approach=expeditionState().verdantApproach;`);
  assert.match(run('brief()'),/Wait for his bearing/);
  run('approach.marked=true;selectExpedition();tapHelm();tapHelm()');
  assert.ok(run("flight.autoMode==='dock'&&flight.auto===krellPort().id"));
  run("approach.waiting=true;approach.landing=true;resume()");
  assert.match(run('brief()'),/Berth queued.*Long Measure/);
  run(`p.port='Cali Base';p.mission.step=7;delete p.mission.expeditionState;stationPage('concourse')`);
  assert.match(run('brief()'),/Approach the colonel/);
  run("doAction('dock:krell');for(let i=0;i<6;i++)doAction('krell:next');resume()");
  assert.match(run('brief()'),/Join the scientists/);
  run("doAction('dock:krell');for(let i=0;i<4;i++)doAction('krell:next');resume();doAction('dock:krell')");
  assert.match(run('brief()'),/disappeared.*pilots/);
  run("doAction('krell:"+question+"');for(let i=0;i<6;i++)doAction('krell:next');resume()");
  assert.equal(run('p.krellQuestion'),question);
  assert.match(run('brief()'),/both keys.*Launch.*Hasumi/);
 }
});

test('the outbound pilot can queue the crossing and change ferry lines from the HUD',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{system:'Tau-23',port:null,chapter:6,mission:{source:'story',step:9,index:6,n:0,system:'Tau-23',krellRevision:3}});
 spawnLocal();enterFlight();const departure=expeditionState(),escort=departure.coastGuide;`);
 assert.ok(run("helmButton().hidden&&brief().includes('Shear One')"));
 run("escort.heard.push('coastLead');updateCoastDeparture(departure);clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),'Queue jump');
 run("const queueJump=helmButton().dataset.action;tapHelm()");
 assert.ok(run("flight.auto===krellPortal().id&&brief().includes('Approaching')"));
 run("escort.patrol.cleared=true;flight.pos=krellPortal().pos.slice();holdExpedition(krellPortal());doAction(queueJump)");
 assert.ok(run("helmButton().hidden&&brief().includes('Jump queued')"));
 run(`p=newPilot('classic');Object.assign(p,{system:'Kyushu',port:null,chapter:6,mission:{source:'story',step:10,index:6,n:0,system:'Kyushu',krellRevision:3}});
 spawnLocal(false,{e:{kind:'hole'},previous:'Tau-23',axis:[0,0,1]});enterFlight();
 const ferry=expeditionState();ferry.azureFlight.heard.push('azureArrival');updateAzureFlight(ferry);`);
 for(const label of ['Join factory line','Join harbour line']){
  run('clearFlightTarget();tapHelm()');
  assert.equal(run('helmButton().textContent'),label);
  run('tapHelm()');
  assert.ok(run("flight.auto===azureEntry(ferry).id&&flight.autoMode==='dock'"));
  run('manualFlight();exitKrellLane(azureEntry(ferry))');
 }
 run("ferry.azureFlight.tides=true;clearFlightTarget();tapHelm()");
 assert.equal(run('helmButton().textContent'),'Request landing');
 run("tapHelm();flight.pos=berthFrame(krellPort()).exit.slice();holdAzureBerth(ferry,krellPort())");
 assert.ok(run("brief().includes('Landing queued')&&helmButton().hidden"));
});

test('the Folio lead survives the ferry meeting, earnings and the invitation to Slate Landing',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{system:'Kyushu',port:'Kyushu',chapter:6,rank:12,mission:{source:'story',step:11,index:6,n:0,system:'Kyushu',krellRevision:3}});
 spawnLocal();stationPage('concourse');`);
 assert.match(run('brief()'),/Concourse.*Hasumi.*Folio/);
 run("doAction('dock:krell');for(let i=0;i<3;i++)doAction('krell:next')");
 assert.match(run('brief()'),/museum case and register/);
 run("doAction('krell:next');doAction('krell:next');resume()");
 assert.match(run("brief()"),/36,?000 cr more.*rank 14.*Hasumi/);
 run('p.credits+=1200;resume()');
 assert.match(run("brief()"),/34,?800 cr more/);
 run("p.credits+=p.storyWork.target-pilotWorth();pilotRank();resume()");
 assert.match(run("brief()"),/Dispatch.*Plot a course to Slate Landing/);
 run("doAction('acceptstory');resume()");
 assert.match(run("brief()"),/Launch to follow/);
 run('delete p.storyWork;p.rank=13;p.credits=0;p.hasumiWorth=pilotWorth()');
 assert.match(run("brief()"),/14,?000 cr more/);
});

test('Slate Landing controls follow the current relay and remember Onda’s offer',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{system:'New Tokyo',chapter:7,rank:14,port:null,metHasumi:true,yardCourse:true,yardRoute:['Kyushu','New Tokyo'],yardLaneLegs:{}});
 spawnLocal(false,{e:{kind:'gate'},previous:'Kyushu',axis:[1,0,0]});enterFlight();clearFlightTarget();tapHelm()`);
 assert.equal(run('helmButton().textContent'),'Join lane');
 run('const oldRelay=helmButton().dataset.action;tapHelm()');
 assert.ok(run('flight.auto===yardApproachLane().id'));
 run('manualFlight();exitYardApproach(yardApproachLane());doAction(oldRelay)');
 assert.ok(run('!flight.auto&&oldRelay!==helmButton().dataset.action'));
 run("p.port='Shinagawa Station';stationPage('concourse')");
 assert.match(run('brief()'),/Join Kade/);
 run("doAction('dock:yard');for(let i=0;i<5;i++)doAction('yard:next')");
 assert.match(run('brief()'),/gate pass/);
 run("doAction('yard:turn')");
 assert.match(run('brief()'),/six pencil marks/);
 run("for(let i=0;i<3;i++)doAction('yard:next')");
 assert.match(run('brief()'),/Warn.*roll/);
 run("doAction('yard:roll');doAction('yard:next');doAction('yard:next');doAction('yard:later');resume()");
 assert.ok(run('p.ondaMarks&&p.yardPromise==="roll"&&p.yardDeferred'));
 assert.match(run("brief()"),/holding your place/);
 run("doAction('dock:yard');doAction('yard:next');doAction('yard:next');doAction('yard:sign')");
 assert.match(run('brief()'),/Return to the port after the toast/);
});

test('the Greyhaven escort order remains above private mail on return to the concourse',()=>{
 const run=atShop('call');
 run(`bellMailPanel=()=>'<p>Waiting letter</p>';stationPage('concourse')`);
 assert.match(run('ui.innerHTML'),/Launch with Kade[\s\S]*?Join Kade’s formation[\s\S]*?Waiting letter/);
});
