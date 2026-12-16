import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function archPilot(step){
 const run=wagerVisit(),system=step===1?'Chugoku':'Tohoku';
 run(`p=newPilot('classic');Object.assign(p,{chapter:8,system:'${system}',port:null,brassSpireSurvey:true,silentArchSurvey:true,
   mission:{source:'story',index:8,system:'${system}',step:${step},n:0,archRevision:2,cedarVisit:true}});
   spawnLocal();enterFlight();const s=expeditionState(),r=s.archDeparture||s.cedarEscort,hole=archPortal();`);
 return run;
}

for(const [step,destination,title] of [[1,'Tohoku','Silent Arch'],[4,'Chugoku','Brass Spire']]){
 test('a pilot in the passage to '+title+' stays in transit on reload',()=>{
  const run=archPilot(step);
  run(`s.phase='open';r.marked=true;
   for(const e of expeditionShips())if(e.cedarPilot||e.expeditionRole==='onda')e.pos=V.add(hole.pos,[0,100,0]);
   flight.pos=V.add(hole.pos,[0,0,90]);selectExpedition();interact(hole,true);advanceUntil(()=>false,.7);`);
  assert.ok(run("transit?.hole&&transit.age===.7"));
  run("const speedAtSave=flight.speed;resume()");
  assert.ok(run("transit?.hole&&transit.age===.7&&transit.e===archPortal()&&transit.gate===archPortal().id"));
  assert.ok(run("Math.abs(speedAtSave-flight.speed)<.001&&helmButton().hidden"));
  assert.match(run("brief()"),new RegExp("Crossing to "+title));
  run("advanceUntil(()=>!transit,60)");
  assert.equal(run("p.system"),destination);
  assert.equal(run("p.mission.step"),step+1);
 });
}

test('Onda marks the eastern channel and a waiting pilot can release or resume the order',()=>{
 const run=archPilot(1);
 assert.ok(run("helmButton().hidden&&brief().includes('Wait for the eastern bearing')"));
 run("r.heard.push('archPassage');updateArchDeparture(s);clearFlightTarget();tapHelm()");
 assert.equal(run('helmButton().textContent'),'Cross to Silent Arch');
 run("tapHelm()");
 assert.ok(run("flight.auto===hole.id&&brief().includes('Approaching')"));
 run("flight.pos=V.add(hole.pos,[0,100,0]);holdArchDeparture(hole);resume()");
 assert.ok(run("helmButton().hidden&&brief().includes('Jump queued')"));
 run("keyFlight('Escape',{})");
 assert.ok(run("!helmButton().hidden&&!expeditionState().archDeparture.waiting"));
});

test('a tap meant for the western passage cannot steer away from Kade’s distress call',()=>{
 const run=archPilot(4);
 run("archPhase('west');selectExpedition();const oldOrder=helmButton().dataset.action;tapHelm()");
 assert.ok(run("flight.auto===hole.id&&flight.autoMode==='dock'"));
 run("flight.pos=V.add(hole.pos,[15000,0,0]);updateCedarEscort(s);doAction(oldOrder)");
 assert.ok(run("s.phase==='contact'&&!flight.auto&&helmButton().hidden"));
 run("r.heard.push('cedarMyLight');updateCedarEscort(s);clearFlightTarget();tapHelm()");
 assert.equal(run("helmButton().textContent"),"Approach Kade");
 run("tapHelm()");
 assert.ok(run("flight.auto===expeditionShip('kade').id&&flight.autoMode==='goto'"));
});

test('the ore lift, patrol recall and formation controls follow the live objective',()=>{
 const run=archPilot(2);
 assert.ok(run("helmButton().hidden&&brief().includes('Wait for the bearing')"));
 run("const lift=laneRoutePort('Ryuku Base'),wing=s.silverFlight;flight.pos=V.add(lift.pos,[0,8100,0]);wing.heard.push('silverBearing');updateSilverApproach(s,.1);tapHelm();tapHelm()");
 assert.ok(run("flight.auto===lift.id&&flight.autoMode==='goto'"));
 run("manualFlight();flight.pos=V.add(lift.pos,[0,1100,0]);updateSilverApproach(s,.1)");
 assert.ok(run("helmButton().hidden&&brief().includes('lift desk')"));
 run("wing.heard.push('silverChart');updateSilverApproach(s,.1);tapHelm();tapHelm()");
 assert.ok(run("flight.auto===archPort().id&&flight.autoMode==='goto'"));
 run(`flight.pos=V.add(archPort().pos,[-14749,0,0]);updateArchFlight(.1);
  const leader=expeditionShip('onda');leader.pos=V.add(flight.pos,[3200,0,0]);updateSilverBattle(s,.1)`);
 assert.ok(run("obj()===leader&&brief().includes('close to 2.5 km')"));
 run("tapHelm();tapHelm()");
 assert.ok(run("flight.auto===leader.id&&flight.autoMode==='formation'"));
 run("leader.pos=V.add(flight.pos,[2100,0,0]);updateSilverBattle(s,.1)");
 assert.ok(run("archActors('advance').includes(obj())&&brief().includes('Stay within 3 km')"));
});
