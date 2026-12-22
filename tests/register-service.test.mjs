import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

// Stage the same failure margin as the convoy at the end of Dead Reckoning.
// The route and the crossing come from the regular radio dispatch.
function crossing(){
 const session=game();
 session.run(`mountViewer=renderPortVista=()=>{};
  p=newPilot('register');p.chapter=12;p.system=Story[11].system;
  p.port=null;p.visited.push(p.system);p.bots=5;p.bats=0;
  spawnLocal();enterFlight();routeEnd=null;focusId=null;
  doAction(valeHelmControl().action);doAction('skip');
  arrive(chartedPath(p.system,p.mission.system)[1]);`);
 return session;
}

test('a low reserve offers both the onward crossing and a paid stop, even on a cold restore',()=>{
 const {run,updateFlightHud}=crossing();
 run("save();startPilot('register')");
 updateFlightHud();
 assert.equal(run("$('#pump-helm').textContent"),'Cross to Rift-5');
 assert.match(run("$('#objectivebox').innerHTML"),/0 batteries/);
 assert.equal(run("$('#vale-service').textContent"),'Dock · Cedar Gate Station');
 assert.equal(run("$('#vale-service').hidden"),false);
 run(`const dest=obj(),port=valeBerth(),creditBefore=p.credits;
  const service=$('#vale-service').dataset.action,stale=valeHelmControl().action;
  doAction(service);doAction(stale)`);
 assert.equal(run('valeHelmControl()'),undefined);
 assert.ok(run("flight.auto===port.id&&flight.autoMode==='dock'&&obj()===dest&&!valeServiceOffer()"));
 run(`for(let i=0;i<2000&&mode==='flight';i++)updateFlight(.05)`);
 assert.ok(run("mode==='approach'&&flight.sequence.kind==='dock'"));
 run('finishApproach()');
 assert.ok(run("mode==='station'&&p.port===port.name&&p.bats===0&&p.credits===creditBefore"));
 assert.match(run('assignmentText()'),/Repair & resupply/);
 run("doAction('service');doAction('supply:bats');save();startPilot('register')");
 assert.ok(run("p.port===port.name&&p.bats===3&&p.credits===creditBefore-3*repairSupplyPrice.bats"));
 run(`doAction('launch');for(let i=0;i<100&&mode==='station';i++)updatePortDeparture(.5);
  if(mode==='approach')finishApproach();`);
 assert.ok(run("mode==='flight'&&p.mission.index===12&&p.mission.step===0&&!valeServiceOffer()"));
 assert.equal(run('valeHelmControl().label'),'Cross to Rift-5');
});

test('the chart and stale service controls leave a pilot’s route and selected flight intact',()=>{
 const {run}=crossing();
 run("const stop=valeServiceOffer(),gate=obj(),original=routeEnd;openPage('log')");
 assert.ok(run("ui.innerHTML.includes(stop.chart)"));
 run("doAction(stop.chart)");
 assert.ok(run("page==='map'&&chart.selected===stop.berth.id&&routeEnd===original"));
 run("back();back();routeEnd='New York';doAction(stop.action)");
 assert.ok(run("mode==='flight'&&routeEnd==='New York'&&flight.auto==null&&!valeServiceOffer()"));
 run("routeEnd=original;flight.localCourse={destination:gate.id};doAction(stop.action)");
 assert.ok(run("flight.localCourse.destination===gate.id&&flight.auto==null&&!valeServiceOffer()"));
 run("flight.localCourse=null;doAction(valeHelmControl().action);doAction(stop.action)");
 assert.ok(run("flight.auto===gate.id&&target()===gate&&routeEnd===original&&!valeServiceOffer()"));
});

test('the earlier blockade crossing checks hull and stores without prompting in a battle or another campaign',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('register');p.chapter=11;p.system=Story[10].system;
  p.port=null;spawnLocal();enterFlight();startMission('story',11);doAction('skip');
  p.bots=p.bats=ship().repairCapacity;p.hull=maxHull();`);
 assert.equal(run('valeServiceOffer()'),undefined);
 assert.equal(run('p.bots=1;valeServiceOffer().need'),'1 nanobot');
 assert.equal(run('p.bots=ship().repairCapacity;p.hull=maxHull()*.7;valeServiceOffer().need'),'Hull at 70%');
 run("const old=valeServiceOffer();p.slot='classic';doAction(old.action)");
 assert.ok(run('!valeServiceOffer()&&flight.auto==null'));
 run("p.slot='register';arrive(p.mission.system);doAction(old.action)");
 assert.ok(run("!valeServiceOffer()&&flight.auto==null&&p.mission.step===0"));
});

test('the inspection backgrounds resolve from the page even when consumed by CSS in src/',()=>{
 const {run}=crossing();
 run(`document.baseURI='https://example.org/rook-meridian/index.html';
  const properties={};
  inspectionBackdrop({style:{setProperty:(key,value)=>properties[key]=value}},
   {plate:'art/apron-trade.webp',horizon:'art/sky-frontier.webp'});`);
 assert.equal(run("properties['--inspection-room']"),'url("https://example.org/rook-meridian/assets/art/apron-trade.webp")');
 assert.equal(run("properties['--inspection-view']"),'url("https://example.org/rook-meridian/assets/art/sky-frontier.webp")');
});
