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
 assert.match(run('brief()'),/Senet gave Anja/);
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
