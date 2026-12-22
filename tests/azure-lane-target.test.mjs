import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function coastLane(route){
 const run=game(true);
 run(`const storage=new Map();localStorage.getItem=k=>storage.get(k)||null;localStorage.setItem=(k,v)=>storage.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Kyushu',port:null,chapter:6,
  mission:{source:'story',step:10,index:6,n:0,system:'Kyushu',krellRevision:3}});
 spawnLocal();enterFlight();const s=expeditionState();s.route=${route};s.azureFlight.course=true;
 selectExpedition();const entry=azureEntry(s);flight.pos=V.add(entry.pos,[0,15,38]);maneuver('goto',entry);
 const pointsAhead=()=>target()===obj()&&target().id===transit.e.gridRings.at(-1)&&
  V.dot(V.sub(target().pos,flight.pos),transit.axis)>0&&dist(target().pos,transit.to)<1;
 `);
 return run;
}

for(const [route,name] of ['Willow Landing exit · Relay 12','Azure Coast exit · Relay 9'].entries()){
 test(name+' replaces the entry sight on boarding and Continue',()=>{
  const run=coastLane(route);
  run('transitStart(entry)');
  assert.ok(run('transit.e===entry&&pointsAhead()'));
  assert.equal(run('pilotSightName(target())'),name);
  run("startPilot('classic');updateTransit(1.8);save();startPilot('classic')");
  assert.ok(run('pointsAhead()&&transit.age===1.8&&expeditionShip("kade").pendingLane'));
  assert.equal(run('pilotSightName(target())'),name);
  run('updateTransit(transit.duration)');
  assert.ok(run('!transit&&target()===obj()&&obj()===azureObjective(expeditionState())'));
 });
 test(name+' keeps manual targets across boarding and Continue',()=>{
  const run=coastLane(route);
  run("focusId=expeditionShip('kade').id;transitStart(entry)");
  assert.ok(run("target()===expeditionShip('kade')&&obj().id===entry.gridRings.at(-1)"));
  run("startPilot('classic')");
  assert.ok(run("target()===expeditionShip('kade')&&obj()===coupledExit(transit.e,transit.axis)"));
  run("focusId=laneRoutePort('Vesper').id;save();startPilot('classic');updateTransit(transit.duration)");
  assert.ok(run("!transit&&target()===laneRoutePort('Vesper')&&obj()===azureObjective(expeditionState())"));
 });
}

test('older Azure saves acquire an exit sight and new saves retain an empty selection',()=>{
 const run=coastLane(0);
 run(`transitStart(entry);
 const key=slotKey('classic'),saved=JSON.parse(storage.get(key));
 delete saved.mission.expeditionState.transit.sight;
 storage.set(key,JSON.stringify(saved));startPilot('classic');`);
 assert.ok(run('pointsAhead()'));
 run("clearFlightTarget();save();startPilot('classic')");
 assert.ok(run('!target()&&obj().id===transit.e.gridRings.at(-1)'));
});

test('early release restores the correct Azure relay for rejoining',()=>{
 const run=coastLane(0);
 run("transitStart(entry);manualFlight(false)");
 assert.ok(run('!transit&&obj()===entry&&target()===entry'));
 run("transitStart(entry);focusId=expeditionShip('kade').id;releaseDisruptedLane()");
 assert.ok(run("!transit&&obj()===entry&&target()===expeditionShip('kade')"));
});

test('a different line in Azure space keeps its own sights',()=>{
 const run=coastLane(0);
 run(`const other=gridRing(['Kyushu → gate:New Tokyo',0]),exit=getE(other.mate);
 transit={lane:true,e:other,to:exit.pos,axis:V.unit(V.sub(exit.pos,other.pos))};
 focusId=other.id;boardExpeditionLane(other,exit);markAzureExit(s);`);
 assert.ok(run('target()===other&&obj()===entry&&pilotSightName(other)===other.name'));
});
