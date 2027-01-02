import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function chartPilot(){
 const {run,context,updateFlightHud}=game();
 context.refreshOrders=updateFlightHud;
 run(`const plot=name=>{openPage('map');doAction('navlevel:sector');doAction('system:'+name);doAction('route')};
 const orders=()=>{refreshOrders();return $('#objectivebox').innerHTML};
 const legAction=()=>{refreshOrders();const b=offeredOrder();return b.hidden?null:b.dataset.action};
 const sailing=()=>getE(flight.localCourse?.destination||flight.auto);
 p.knownSystems=['New York','Texas','Bering','Colorado'];learnPassagePath(['New York','Texas','Bering']);
 plot('Bering')`);
 return run;
}

test('sector Orders name the next gate, retain the final system and require a fresh press after crossing',()=>{
 const run=chartPilot();
 assert.match(run('orders()'),/Far Passage.*2 jumps left.*Cinder Reach/);
 assert.match(run('legAction()'),/^sectorleg:/);
 run('const prior=legAction();doAction(prior);doAction(prior)');
 assert.ok(run("sailing().destination==='Texas'&&!legAction()"));
 run("save();startPilot('free')");
 assert.ok(run("sailing().destination==='Texas'&&routeEnd==='Bering'&&!legAction()"));
 run("arrive('Texas');doAction(prior)");
 assert.ok(run("!flight.auto&&!flight.localCourse"));
 assert.match(run('orders()'),/Far Passage.*1 jump left.*Far Passage/);
 run('doAction(legAction())');
 assert.equal(run("sailing()?.destination"),'Bering');
 run("arrive('Bering')");
 assert.ok(run("!routeEnd&&!sectorLegGuide()&&!flight.auto&&!flight.localCourse"));
});

test('changing the chart, following another ship or accepting work invalidates a sector button',()=>{
 const run=chartPilot();
 run("const prior=legAction();plot('Colorado');doAction(prior)");
 assert.ok(run("!flight.auto&&routeEnd==='Colorado'&&legAction()!==prior"));
 run("const next=legAction();flight.autoMode='formation';doAction(next)");
 assert.ok(run('!flight.auto&&!sectorLegGuide()'));
 run("flight.autoMode=null;plotLocalCourse(laneRoutePort('Fort Bush'));doAction(next)");
 assert.ok(run("sailing().name==='Fort Bush'&&!sectorLegGuide()"));
 run("manualFlight(false);p.mission={source:'job'};doAction(next)");
 assert.ok(run('!flight.auto&&!sectorLegGuide()'));
});

test('a disrupted relay offers a direct crossing until repairs, without an automatic jump',()=>{
 const run=chartPilot();
 run(`arrive('Texas');Math.random=()=>.01;
  const ring=n=>world.find(e=>e.texasRing===n);
  flight.pos=ring(12).pos.slice();startBeringLaneRaid(ring(12),ring(19));
  flight.pos=V.add(ring(14).pos,[0,0,260]);ageBeringAttack(12.5);save();startPilot('free');
  const detour=legAction()`);
 assert.match(run('orders()'),/Lane offline 18 s.*raider/);
 assert.ok(run("sectorLegGuide().direct&&!flight.auto"));
 run("ageBeringAttack(18);doAction(detour)");
 assert.ok(run("!flight.auto&&!sectorLegGuide().direct&&legAction()!==detour"));
 run("startPilot('free');doAction(legAction())");
 assert.ok(run("!flight.localCourse&&flight.autoMode==='dock'&&getE(flight.auto).destination==='Bering'"));
});

test('postcampaign navigation keeps the first flight separate from the private letter route',()=>{
 const run=chartPilot();
 run("p.slot='classic';p.chapter=13;p.pardonGranted=true");
 assert.match(run('legAction()'),/^sectorleg:/);
 run("p.secondCopy={course:'desk'}");
 assert.equal(run('sectorLegGuide()'),undefined);
 run("delete p.secondCopy;p.chapter=3");
 assert.equal(run('sectorLegGuide()'),undefined);
});

test('a selected port after arrival offers a new, optional course tied to that berth',()=>{
 const run=chartPilot();
 run("arrive('Bering');const visit=legAction()");
 assert.match(run('orders()'),/Golden Rest Station.*\[2\]/);
 assert.match(run('visit'),/^visitberth:/);
 run("focusId=laneRoutePort('Pacifica Base').id;doAction(visit)");
 assert.ok(run("!flight.auto&&!flight.localCourse"));
 run("focusId=laneRoutePort('Freeport 2').id;doAction(legAction())");
 assert.ok(run("sailing().name==='Freeport 2'&&!legAction()"));
 if(run('!!flight.localCourse'))assert.match(run('orders()'),/Golden Rest Station/);
});
