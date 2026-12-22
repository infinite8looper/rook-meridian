import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function onFlight(storage,setup){
 const {run}=game({storage,startFree:false});
 run(setup||"doAction('slot:classic')");
 return run;
}
const silentArch=`p=newPilot('classic');Object.assign(p,{chapter:8,system:'Chugoku',port:null,
 mission:{source:'story',index:8,system:'Chugoku',step:1,n:0,archRevision:2}});
 spawnLocal();enterFlight();flight.pos=V.add(archPortal().pos,[-42,0,0]);`;
const ask="focusId=archPortal().id;keyFlight('F3',{})";
const queued="heldDockOrder()?.target===archPortal()&&currentManeuver()==='dock'&&!flight.auto";

test('the held Silent Arch aperture keeps its identity through Continue and an explicit Escape cancels it in the saved pilot',()=>{
 const storage=new Map();let run=onFlight(storage,silentArch);
 run(ask);assert.ok(run(queued));
 run("focusId=expeditionShip('onda').id;save()");
 run=onFlight(storage);assert.ok(run(queued));
 assert.ok(run("pilotControlState('dock',archPortal(),currentManeuver()).selected"));
 assert.ok(run(`(()=>{const portal=archPortal(),expected=navigationPoint(portal),project=renderer.project;
 let projected;renderer.project=pos=>{projected=pos;return {z:-1}};
 try{drawManeuverDirector(800,600);return dist(projected,expected)<.001}finally{renderer.project=project}})()`));
 run("keyFlight('Escape',{})");
 assert.ok(run("mode==='flight'&&currentManeuver()==='manual'&&!expeditionState().archDeparture.waiting"));
 run=onFlight(storage);assert.equal(run('heldDockOrder()'),null);
 run(ask);run("keyFlight('F3',{})");assert.equal(run('heldDockOrder()'),null);
 run("keyFlight('Escape',{})");assert.equal(run('page'),'pause');
});

test('checking the idle maneuver strip does not search world contacts for a nonexistent held order',()=>{
 const run=onFlight(new Map(),silentArch);
 assert.ok(run(`(()=>{world.find=()=>{throw Error('Unexpected contact search')};
 try{for(let i=0;i<120;i++){if(heldDockOrder())return false}return true}finally{delete world.find}})()`));
});

test('a refused formation order to Kade keeps the requested Texas jump through Continue',()=>{
 const storage=new Map(),run=onFlight(storage,`p=newPilot('classic');Object.assign(p,{chapter:10,system:'Texas',port:ferryName,
 ferryCrossed:true,campaignPorts:[{name:ferryName,system:'Texas',type:'station',carrier:true,owner:'The Order'}]});
 mountViewer=()=>{};renderer.card=()=>{};spawnLocal();mode='station';startMission('story',10,{signed:true});presidentialAction('next');launch();finishApproach();
 const hole=rescuePortal();flight.pos=V.add(hole.pos,[76,0,0]);focusId=hole.id;keyFlight('F3',{});
 const wing=expeditionShip('kade');wing.pos=V.add(flight.pos,[90,0,0]);focusId=wing.id;`);
 assert.ok(run("heldDockOrder()?.target===hole"));
 run("keyFlight('F4',{})");assert.ok(run("heldDockOrder()?.target===hole&&currentManeuver()==='dock'"));
 assert.ok(onFlight(storage)("heldDockOrder()?.target===rescuePortal()&&currentManeuver()==='dock'"));
});

test('physical throttle, cruise, alternate maneuvers and the cockpit lever retire a held request',()=>{
 for(const command of [
  "keys.add('KeyW');updateFlight(.04);keys.delete('KeyW')",
  "keyFlight('KeyC',{})",
  "setCockpitThrottle(65)",
  "focusId=expeditionShip('onda').id;keyFlight('F2',{})",
  "navigate(expeditionShip('onda'))"
 ]){
  const storage=new Map(),run=onFlight(storage,silentArch);
  run(ask);assert.ok(run(queued),command);
  run(command);assert.equal(run('heldDockOrder()'),null,command);
  assert.equal(onFlight(storage)('heldDockOrder()'),null,command);
 }
 const run=onFlight(new Map(),silentArch);
 run("flight.pos=V.add(archPortal().pos,[-1500,0,0]);maneuver('goto',archPortal());keys.add('KeyW');updateFlight(.04)");
 assert.equal(run("heldDockOrder()===null&&flight.auto===archPortal().id"),true);
});

test('Night Ferry releases Otto to his berth without docking a pilot who canceled',()=>{
 const run=onFlight(new Map(),`p=newPilot('classic');Object.assign(p,{chapter:9,system:'Hamburg',port:null,
 mission:{source:'story',index:9,step:11,n:0,kesselRevision:2,system:'Hamburg'}});
 spawnLocal();enterFlight();const s=expeditionState(),r=s.tidalFlight;
 const advance=dt=>{if(radio)radio.time=0;updateKesselFlight(dt)};
 advance(4);advance(6.1);for(let i=0;i<20;i++)advance(.1);
 const port=kesselBerth(),otto=expeditionShip('otto');flight.pos=berthFrame(port).mouth.slice();
 focusId=port.id;keyFlight('F3',{});`);
 assert.ok(run("r.waiting&&heldDockOrder()?.target===port&&currentManeuver()==='dock'"));
 run("keyFlight('F3',{});for(let i=0;i<1400&&!r.landed;i++)moveKesselShip(otto,.035);advance(.05)");
 assert.ok(run("r.landed&&otto.docked&&!r.waiting&&!flight.sequence&&!p.port&&mode==='flight'"));
});

test('a pending research berth with no autopilot is resolved in a fresh world, while a different mission step discards it',()=>{
 const storage=new Map();let run=onFlight(storage,`p=newPilot('classic');Object.assign(p,{chapter:2,system:'California',port:null,
 mission:{source:'story',index:2,n:0,willardRevision:6,system:'California',step:ClassicStory[2].steps.findIndex(st=>st.kind==='stationDefense')}});
 spawnLocal();enterFlight();const port=defenseStation();flight.pos=berthFrame(port).exit.slice();focusId=port.id;keyFlight('F3',{});`);
 assert.ok(run("flight.berthQueued&&heldDockOrder().target===port"));
 run('save()');const stored=JSON.parse(storage.get('sirius.pilot.3.classic'));
 run=onFlight(storage);assert.ok(run("flight.berthQueued&&heldDockOrder().target===defenseStation()"));
 run("keyFlight('Escape',{})");assert.equal(onFlight(storage)('heldDockOrder()'),null);
 stored.loc.queuedDock.step++;storage.set('sirius.pilot.3.classic',JSON.stringify(stored));
 assert.equal(onFlight(storage)('heldDockOrder()'),null);
});

test('only the authored academy entry can queue the relay clearance',()=>{
 const storage=new Map(),run=onFlight(storage,`p=newPilot('classic');p.chapter=3;p.port='Manhattan';
 p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2};
 mountViewer=()=>{};spawnLocal();launch();finishApproach();escapePhase('academy');escapePhase('relay');
 const entry=escapeLane(escapeRoutes[1]),end=getE(entry.mate),interior=getE(entry.gridRings[1]);
 const request=ring=>{flight.pos=V.add(ring.pos,[20,0,0]);focusId=ring.id;keyFlight('F3',{})};`);
 run('request(end);request(interior)');assert.ok(run('!heldDockOrder()&&!transit'));
 run('request(entry);request(end);request(interior)');assert.ok(run('heldDockOrder()?.target===entry&&!transit'));
 run('request(entry)');assert.ok(run('!heldDockOrder()&&!transit'));
 // A pilot alongside the ring can queue clearance without entering
 // the capture line. Releasing the hold still requires an axial approach.
 run('request(entry)');
 assert.ok(run('heldDockOrder()?.target===entry&&flight.auto==null&&!transit'));
 run(`const watch=escapeState();watch.age=3;
  escapeShip('kade').pos=slateSurveyPoint(-34904,0,29594);updateAcademyRun(watch,.1)`);
 assert.ok(run("!heldDockOrder()&&watch.academyRun.open&&!transit&&flight.auto===entry.id&&flight.autoMode==='dock'"));
});

test('changing the helm at Forge prevents Otto’s later arrival from launching the pilot',()=>{
 const storage=new Map(),run=onFlight(storage,`p=newPilot('classic');Object.assign(p,{chapter:9,system:'Frankfurt',port:null,
 mission:{source:'story',index:9,step:10,n:0,kesselRevision:2,system:'Frankfurt'}});
 spawnLocal();enterFlight();const s=expeditionState(),r=s.forgeSortie,hole=forgeEscapeHole(),otto=expeditionShip('otto');
 s.phase='open';r.launched=true;flight.pos=V.add(hole.pos,[0,42,0]);focusId=hole.id;keyFlight('F3',{});`);
 assert.ok(run("r.waiting&&heldDockOrder().target===hole&&!transit"));
 run("focusId=otto.id;keyFlight('F2',{});otto.pos=V.add(hole.pos,[0,50,0]);updateKesselFlight(.05)");
 assert.ok(run("!r.waiting&&!transit&&flight.auto===otto.id"));
 assert.equal(onFlight(storage)('heldDockOrder()'),null);
});
