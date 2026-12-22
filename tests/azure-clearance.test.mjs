import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function approach(queued=false){
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{system:'Kyushu',port:null,chapter:6,
  mission:{source:'story',step:10,index:6,n:0,system:'Kyushu',krellRevision:3}});
 spawnLocal(false,{e:{kind:'hole'},previous:'Tau-23',axis:[0,0,1]});enterFlight();
 const coastState=()=>p.mission.expeditionState;
 const coast=()=>laneRoutePort('Kyushu');
 coastState().route=2;
 Object.assign(coastState().azureFlight,{course:true,outer:true,tides:true,heard:['azureArrival','azureWake','coast']});
 flight.pos=${queued?'berthFrame(coast()).exit.slice()':'V.add(chartOrigin(coast()),[0,500,800])'};
 selectExpedition();updateAzureFlight(coastState());
 const releaseRing=()=>{coastState().azureFlight.heard.push('azureClear');updateAzureFlight(coastState())};`);
 assert.equal(run('helmButton().textContent'),'Request landing');
 run('tapHelm()');
 assert.ok(run(queued?'heldDockOrder()?.target===coast()':"flight.auto===coast().id&&flight.autoMode==='dock'"));
 return run;
}

for(const queued of [false,true])for(const reload of [false,true]){
 const point=(queued?'at the ring':'on approach')+(reload?' after Continue':'');
 test('one docking request survives harbour clearance '+point,()=>{
  const run=approach(queued);
  if(reload)run('resume()');
  run('releaseRing()');
  assert.equal(run('p.mission.step'),11);
  assert.ok(run("mode==='approach'||flight.auto===coast().id&&flight.autoMode==='dock'"));
  run("advanceUntil(()=>mode==='approach',30);if(mode==='approach')finishApproach()");
  assert.ok(run("mode==='station'&&p.port==='Kyushu'&&krellRoom()==='ferry'"));
 });
}
for(const queued of [false,true])test('manual flight cancels '+(queued?'a held landing':'the approach')+' before harbour clearance',()=>{
 const run=approach(queued);
 run('manualFlight();releaseRing()');
 assert.equal(run('p.mission.step'),11);
 assert.ok(run("mode==='flight'&&!flight.auto&&!heldDockOrder()&&!flight.sequence"));
});
