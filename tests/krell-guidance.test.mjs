import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';
import {rehearseKrell} from '../scripts/play/krell-pilot.mjs';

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
