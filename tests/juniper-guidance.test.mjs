import test from 'node:test';
import assert from 'node:assert/strict';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

for(const route of ['print','tape'])test('Orrel resumes the '+route+' bearing, stores counter and signed pass, then hands off to launch',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:'Toledo',
  juniperSurvey:1,lairReading:'${route}',folioAwake:true,cellCustody:'Senet',credits:14000});
  p.cradleEngine=juniperEngine();spawnLocal();stationPage('concourse');
  const act=k=>doAction('evac:'+k),reachEvac=key=>{
   for(let i=0;i<24&&evacuationRoom()&&evacuationLine(evacuationRoom())!==key;i++)act('next');
   if(!evacuationRoom()||evacuationLine(evacuationRoom())!==key)throw Error(key);
  };`);
 assert.match(run('brief()'),/Concourse → Speak to Orrel/);
 run("doAction('dock:evac');act('next');resume()");
 assert.equal(run('lastPortTab'),'evac');
 assert.match(run('brief()'),route==='print'?/field print/:/two notes/);
 const light=route==='print'?'lamp':'echo';
 run(`act('${light}');reachEvac('counter');resume()`);
 assert.equal(run('p.folioFix'),light);
 assert.match(run('brief()'),/stores counter/);
 run("reachEvac('hull');resume()");
 assert.match(run('brief()'),/dealer/);
 run("act('later');resume()");
 assert.ok(run("!p.evacVisit&&lastPortTab==='concourse'&&!p.mission"));
 run("doAction('dock:evac');reachEvac('hull');act('sign');resume()");
 assert.ok(run("lastPortTab==='evac'&&evacuationLine('offer')==='sign'"));
 assert.match(run('brief()'),/seal/);
 run("reachEvac('launch');act('next');resume()");
 assert.ok(run("!p.evacVisit&&lastPortTab==='concourse'&&p.ridgePass.cleared"));
 assert.match(run('brief()'),/Launch from Juniper Beacon/);
 run("doAction('launch');if(mode==='approach')finishApproach();advanceUntil(()=>false,1)");
 assert.match(run('brief()'),/Cover the runway/);
 run("expeditionPhase('reinforcement')");
 assert.match(run('brief()'),/until Orrel/);
 run("expeditionPhase('berth')");
 assert.match(run('brief()'),/Dock at Juniper Beacon/);
 assert.doesNotMatch(run('brief()'),/Toledo/);
});

function flightVisit(index,chart){
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:null,juniperSurvey:1,juniperFerryChart:1,
  mission:{source:'story',index:12,step:${index},n:0,system:'Omicron Minor',${chart}:1,evacRevision:1}});
  stationFerry(p.system);spawnLocal();enterFlight();const state=()=>expeditionState();`);
 return run;
}
test('Amber flight marks a visible patrol instead of sending the pilot after Ward',()=>{
 const run=flightVisit(1,'orbitChart');
 run('advanceUntil(()=>false,.3)');
 assert.ok(run("obj()===expeditionShip('ward')&&helmButton().hidden"));
 run("advanceUntil(()=>obj()?.ridgePatrol!=null,3)");
 assert.ok(run("obj()?.ridgePatrol!=null&&obj().cloak<.85&&isHostile(obj())&&target()===obj()"));
 run("focusId=expeditionShip('ward').id;tapHelm()");
 assert.ok(run('target()===obj()&&isHostile(target())'));
});
test('A lighter waiting for escort can be reselected, followed and received before the player arrives',()=>{
 const run=flightVisit(3,'liftChart');
 run("const light=expeditionShip('lighter'),shipyard=laneRoutePort(ferryName);flight.pos=light.pos.slice();updateEvacuationFlight(.1);flight.pos=V.add(light.pos,[1100,0,0]);moveLiftShip(light,state(),.1);focusId=null");
 assert.match(run('brief()'),/350 m/);
 run("tapHelm();tapHelm()");
 assert.ok(run("flight.auto===light.id"));
 run("light.pos=V.add(shipyard.pos,[312,0,0])");
 assert.match(run('brief()'),/312 m to carrier/);
 run("light.docked=true;updateEvacuationFlight(.1);tapHelm();tapHelm()");
 assert.match(run('brief()'),/within 1 km/);
 assert.ok(run('flight.auto===shipyard.id'));
 run("flight.pos=V.add(shipyard.pos,[900,0,0]);updateEvacuationFlight(.1);resume()");
 assert.match(run('brief()'),/Land on Night Ferry/);
 assert.match(run('evacuationHelmControl().action'),/F3/);
});
test('Orrel controls the mark at the gate and a stale follow button cannot issue an attack',()=>{
 const run=flightVisit(5,'sortieChart');
 run("const leader=expeditionShip('orrel'),gate=evacGate();flight.pos=V.add(leader.pos,[319,0,0]);updateEvacuationFlight(.1);const stale=helmButton().dataset.action;flight.pos=V.add(gate.pos,[0,0,2499]);updateEvacuationFlight(.1)");
 assert.match(run('brief()'),/Wait for Orrel/);
 assert.ok(run("helmButton().hidden&&obj()===leader"));
 run("doAction(stale);advanceUntil(()=>!!state().gateSortie.marked,3);resume()");
 assert.match(run('brief()'),/Destroy the Choir battleship/);
 assert.ok(run("obj()===expeditionShip('gateCapital')&&!flight.auto"));
 run("hurt(obj(),1e5);updateEvacuationFlight(.1);focusId=null;tapHelm()");
 assert.match(run('evacuationHelmControl().action'),/F3/);
});
