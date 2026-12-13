import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

for(const sector of ['Manchester','Colorado']){
 test(sector+' resumes a personal F2 independently of a selected contact, until manual cancellation',()=>{
  const {run}=game();run(`arrive('${sector}');const fix=createWaypoint(V.add(flight.pos,[900,300,4700]));
  focusId=fix.id;keyFlight('F2',{});for(let i=0;i<25;i++)updateFlight(.05);
  const scanned=world.find(e=>e.kind==='station');focusId=scanned.id;keyFlight('KeyO',{});
  const state=()=>JSON.stringify([getE(flight.auto)?.waypointKey,flight.autoMode,target()?.name,flight.pos,flight.vel,flight.throttle,flight.charge,flight.cruise]);
  const before=state();save();startPilot('free');`);
  assert.ok(run('before===state()&&getE(flight.auto).id!==fix.id&&target().name===scanned.name&&V.len(flight.vel)>0'));
  run("keyFlight('Escape',{});save();startPilot('free')");
  assert.ok(run('!flight.auto&&!flight.localCourse&&!p.loc.chartHelm'));
 });
}

test('Best Path in Ironmere resumes before, during and after its physical lane without readmitting traffic',()=>{
 const {run}=game();run(`arrive('Manchester');const station=laneRoutePort('Birmingham Station');
 const entry=world.find(e=>e.verdantRing===19),exit=getE(entry.mate),axis=V.unit(V.sub(exit.pos,entry.pos));
 flight.pos=V.sub(entry.pos,V.mul(axis,1600));
 const fix=createWaypoint(V.add(exit.pos,V.mul(axis,1800)));plotLocalCourse(fix);focusId=station.id;
 const helm=()=>JSON.stringify([getE(flight.localCourse.destination).name,flight.localCourse.used.map(id=>escortLaneKey(getE(id))),
 flight.localCourse.itinerary.map(id=>escortLaneKey(getE(id))),getE(flight.auto)?.name,target()?.name,flight.pos,flight.vel,flight.charge,transit?.age]);
 const reload=()=>{const was=helm();save();startPilot('free');return was===helm()};
 const approach=getE(flight.auto)?.kind==='lane'&&reload();
 for(let i=0;i<2400&&!transit;i++)updateFlight(.05);`);
 assert.ok(run('approach&&!!transit?.lane'));
 run(`updateTransit(.3);const mid=reload();const sample=player=>JSON.stringify([player.pos,player.vel]);
 updateTransit(.05);const next=sample(flight);startPilot('free');updateTransit(.05);`);
 assert.ok(run('mid&&sample(flight)===next'));
 run(`while(transit)updateTransit(.05);startPilot('free');
 const finalLeg=getE(flight.auto)?.waypointKey===fix.waypointKey&&flight.localCourse.used.length===2;
 updateFlight(.05);const finish=reload();`);
 assert.ok(run('finalLeg&&finish'));
});

test('a removed or reused waypoint cannot revive an obsolete order',()=>{
 const {run}=game();run(`arrive('Texas');const e=createWaypoint([2000,30,4000]);focusId=e.id;keyFlight('F2',{});save();
 const prior=p.loc.chartHelm;removeWaypoint(e.id);createWaypoint([-4000,30,100]);restoreChartHelm(prior);`);
 assert.ok(run('!flight.auto&&!flight.localCourse'));
});

test('a new ship of the same name cannot inherit the scan selection on Continue',()=>{
 const {run}=game();run(`arrive('Texas');const old=add('traffic','Local scout',[27,80,91],{model:2});
 const ref=chartHelmContact(old);old.dead=true;const replacement=add('traffic','Local scout',old.pos.slice(),{model:2});`);
 assert.ok(run('!chartHelmEntity(ref)&&replacement.hullBirth!==old.hullBirth'));
});

test('a stale first ring replots Best Path from the saved position',()=>{
 const {run}=game();run(`arrive('Manchester');const ring=world.find(e=>e.verdantRing===19),other=getE(ring.mate),dir=V.unit(V.sub(other.pos,ring.pos));
 flight.pos=V.sub(ring.pos,V.mul(dir,1600));const w=createWaypoint(V.add(other.pos,V.mul(dir,1800)));plotLocalCourse(w);save();
 const stored=readStore(slotKey('free')),record=stored.loc.chartHelm;
 record.ring='Retired ring';record.course.itinerary[0]='Retired ring';
 localStorage.setItem(slotKey('free'),JSON.stringify(stored));startPilot('free');`);
 assert.ok(run("getE(flight.auto)?.verdantRing===19&&flight.autoMode==='dock'&&getE(flight.localCourse.destination).waypointKey===w.waypointKey"));
});

test('a conventional lane resumes the original Hermite curve on the next frame',()=>{
 const {run}=game();run(`arrive('New London');const e=world.find(e=>e.laneRoute==='gate:Leeds → Waterloo Station'&&e.laneForward),mate=getE(e.mate);
 const axis=V.unit(V.sub(mate.pos,e.pos));flight.pos=V.sub(e.pos,V.mul(axis,60));flight.vel=V.mul(axis,75);
 const fix=createWaypoint(V.add(mate.pos,V.mul(axis,1800)));plotLocalCourse(fix);
 for(let i=0;i<160&&!transit;i++)updateFlight(.05);updateTransit(.35);
 const coupled=!transit.gridRide&&transit.e===e;save();updateTransit(.1);
 const next=JSON.stringify([flight.pos,flight.vel,flight.yaw,flight.pitch,flight.roll]);
 startPilot('free');updateTransit(.1);`);
 assert.ok(run('coupled&&next===JSON.stringify([flight.pos,flight.vel,flight.yaw,flight.pitch,flight.roll])'));
});

test('an older airborne pilot with waypoints and no saved helm remains manual',()=>{
 const {run}=game();run(`arrive('Colorado');const mark=createWaypoint(V.add(flight.pos,[0,800,1800]));save();
 const older=readStore(slotKey('free'));delete older.loc.manualDrive;delete older.loc.chartHelm;
 localStorage.setItem(slotKey('free'),JSON.stringify(older));startPilot('free');`);
 assert.ok(run('!flight.auto&&!flight.localCourse&&!transit&&world.some(e=>e.waypointKey===mark.waypointKey)'));
});

for(const [port,key,mode] of [['Fort Bush','F3','dock'],['Pittsburgh','F2','goto']]){
 test('open flight restores '+key+' to '+port+' separately from the selected contact',()=>{
  const {run}=game();
  run(`const goal=laneRoutePort('${port}');focusId=goal.id;keyFlight('${key}',{});
   for(let i=0;i<25;i++)updateFlight(.05);
   focusId=laneRoutePort('Newark Station').id;
   const before=JSON.stringify(pilotDriveRecord());save();startPilot('free')`);
  assert.ok(run(`flight.autoMode==='${mode}'&&getE(flight.auto)===laneRoutePort('${port}')&&flight.auto!==goal.id`));
  assert.ok(run("before===JSON.stringify(pilotDriveRecord())&&target().name==='Newark Station'"));
  run("keyFlight('Escape',{});save();startPilot('free')");
  assert.ok(run('!flight.auto&&!p.loc.chartHelm'));
 });
}

test('a stale berth, revoked clearance or a new job cannot revive a personal dock order',()=>{
 const {run}=game();
 run(`const port=laneRoutePort('Fort Bush');maneuver('dock',port);
 const request=savedChartHelm().chartHelm;manualFlight();
 restoreChartHelm({...request,system:'Colorado'})`);
 assert.ok(run('request&&!flight.auto'));
 run("restoreChartHelm({...request,destination:{...request.destination,name:'Missing berth'}})");
 assert.ok(run('!flight.auto'));
 run("p.mission={source:'job'};restoreChartHelm(request);p.mission=null");
 assert.ok(run('!flight.auto'));
 run("p.rep[portOwner(port)]=-100;restoreChartHelm(request)");
 assert.ok(run('!dockingAllowed(port)&&!flight.auto'));
});

for(const [name,label] of [['Fort Bush','dock'],['gate:California','jump']]){
 test('the local chart can finish a trade lane course with a '+label+' request after Continue',()=>{
  const {run}=game();
  run(`const destination=()=>laneRoutePort('${name}');focusId=destination().id;
   openPage('map');doAction('navlevel:local');doAction('navcontact:'+focusId);`);
  assert.ok(run(`ui.innerHTML.includes('Best path + ${label}')`));
  run(`doAction('lanedock:'+destination().id);
   const expected=flight.localCourse?.itinerary.length;
   save();startPilot('free');`);
  assert.ok(run("expected>0&&flight.localCourse?.requestDock&&getE(flight.auto)?.kind==='lane'"));
  run(`let rides=0;
   while(flight.localCourse&&rides<8){
    const entry=getE(flight.auto);
    flight.pos=entry.pos.slice();transitStart(entry);
    if(!transit?.lane)throw Error('Expected trade lane');
    updateTransit(.3);save();startPilot('free');
    if(!flight.localCourse?.requestDock||!transit?.lane)throw Error('Lost requested arrival');
    for(let i=0;i<1500&&transit;i++)updateTransit(.1);
    rides++;
   }`);
  assert.ok(run("rides>0&&rides<8&&!flight.localCourse&&getE(flight.auto)===destination()&&flight.autoMode==='dock'"));
 });
}

test('the optional docking order respects manual flight, ordinary Best Path and active jobs',()=>{
 const {run}=game();
 run(`const destination=laneRoutePort('Fort Bush');plotLocalCourse(destination,true);
  manualFlight();save();startPilot('free');const port=laneRoutePort('Fort Bush')`);
 assert.ok(run('!flight.localCourse&&!flight.auto'));
 run("flight.pos=V.add(navigationPoint(port),[0,0,750]);plotLocalCourse(port)");
 assert.ok(run("flight.autoMode==='goto'&&getE(flight.auto)===port"));
 run("manualFlight();p.mission={source:'job'}");
 assert.ok(run('!plotLocalCourse(port,true)&&!flight.auto'));
});

for(const system of ['New York','Omicron Major','Omicron Minor']){
 test('the final approach survives Continue at independent portals in '+system,()=>{
  const {run}=game();
  run(`arrive('${system}');
   const independent=()=>world.filter(e=>['gate','hole'].includes(e.kind)&&!surveyedHolePassage(e)&&!surveyedBuiltGate(e));
   const names=independent().map(e=>e.name);`);
  const names=run('names');
  assert.equal(names.length,2);
  for(const name of names){
   run(`{
    const portal=independent().find(e=>e.name===${JSON.stringify(name)});
    flight.pos=V.add(portal.pos,[0,0,1200]);rememberLocation(portal);
    if(!plotLocalCourse(portal,true)||flight.localCourse||flight.autoMode!=='dock')throw Error('Missing final approach');
    save();startPilot('free');
   }`);
   assert.equal(run("getE(flight.auto)?.name"),name);
   assert.equal(run("flight.autoMode"),'dock');
   run("manualFlight();save();startPilot('free')");
   assert.ok(run("!flight.auto"));
  }
 });
}

for(const changed of [false,true]){
 test('lane release autosave restores '+(changed?'a separate contact':'the next leg instead of the spent ring'),()=>{
  const {run}=game();
  run(`plotLocalCourse(laneRoutePort('Fort Bush'),true);
   const entry=getE(flight.auto);flight.pos=entry.pos.slice();transitStart(entry);
   if(${changed})focusId=laneRoutePort('Manhattan').id;
   for(let i=0;i<1500&&transit;i++)updateTransit(.1);
   const held=readStore(slotKey('free')).loc.chartHelm.focus;
   startPilot('free')`);
  assert.equal(run('held.kind'),changed?'planet':'lane');
  assert.equal(run("getE(flight.auto)?.name"),'Fort Bush');
  assert.equal(run("target()?.name"),changed?'Manhattan':'Fort Bush');
 });
}

test('the chart previews the chosen bore and shares it with the active helm',()=>{
 const {run}=game();
 run(`const relay=world.find(e=>e.throughRelay&&e.mate!==e.gridRings[0]);
  const returnRing=getE(relay.gridRings[0]);flight.pos=relay.pos.slice();
  const finish=laneRoutePort('Manhattan');
  openPage('map');doAction('navlevel:local');doAction('navcontact:'+finish.id);`);
 assert.match(run('ui.innerHTML'),/2 lanes · .* off lane/);
 assert.ok(run('chart.preview.itinerary[0]===relay.id&&chart.preview.exits[0]===returnRing.id'));
 assert.ok(run('!flight.auto&&!flight.localCourse'));
 run(`const drawn=chartCourseSegments(chart.preview);
  doAction('lanedock:'+finish.id);`);
 assert.ok(run('drawn.find(leg=>leg.lane).to===returnRing.pos&&chartCourseSegments(flight.localCourse).find(leg=>leg.lane).to===returnRing.pos'));
});

test('the preview marks the irradiated approach to Sable Anchor without advancing the ship or the alarm',()=>{
 const {run}=game();
 run(`arrive('Galileo');p.rep['Liberty Rogues']=60;
 const berth=world.find(e=>e.name==='Padua Base');
 const start=world.find(e=>e.kind==='gate'&&e.destination==='Colorado');
 flight.pos=start.pos.slice();p.shield=maxShield();
 const live=()=>JSON.stringify([p.hull,p.shield,flight.pos,flight.radiationBand,flight.auto,p.log]);
 const before=live(),label=chartBestPath(berth),risk=chart.preview.exposure;
 const previewed=live();`);
 assert.match(run('label'),/Radiation.*20 hull\/min peak/);
 assert.ok(run("before===previewed&&risk.bands.length===1&&risk.distance>12000&&risk.distance<14500"));
 assert.ok(run('risk.bands.every(b=>radiationReading(environmentAt(V.mix(b.from,b.to,.5))).band===1)'));
 run('p.shield=0');
 assert.match(run('chartBestPath(berth)'),/36 hull\/min peak/);
 assert.ok(run("chartExposure([{from:start.pos,to:berth.pos,lane:true}]).bands.length===0"));
 run('p.rep["Liberty Rogues"]=-75');
 assert.ok(run("!chartBestPath(berth)&&!chart.preview"));
});

function interruptedCourse(){
 const {run}=game();
 run(`arrive('Manchester');
 const station=laneRoutePort('Birmingham Station');
 const first=world.find(e=>e.verdantRing===19),last=getE(first.mate),axis=V.unit(V.sub(last.pos,first.pos));
 flight.pos=V.sub(first.pos,V.mul(axis,1600));
 const mark=createWaypoint(V.add(last.pos,V.mul(axis,1800)));
 plotLocalCourse(mark);focusId=station.id;
 for(let i=0;i<2400&&!transit;i++)updateFlight(.05);
 updateTransit(.6);damageLane(transit.e,200);updateTransit(.05);`);
 return run;
}
test('emergency release brakes a plotted flight and restores the destination without an active docking order',()=>{
 const r=interruptedCourse();
 assert.ok(r('!transit&&flight.auto===null&&flight.autoMode===null&&!flight.localCourse&&flight.throttle===0&&releasedDestination()===mark'));
 r('const key=mark.waypointKey;startPilot("free")');
 assert.ok(r('!transit&&!flight.auto&&releasedDestination()?.waypointKey===key&&releasedDestination().id!==mark.id&&target()?.name===station.name'));
 r(`for(let i=0;i<100;i++)updateFlight(.05)`);
 assert.ok(r("flight.speed<1&&!flight.auto"));
 r("doAction('resumecourse')");
 assert.ok(r("!flight.releasedCourse&&getE(flight.localCourse.destination).waypointKey===key&&flight.auto"));
});

test('dismiss and a new helm order both supersede the emergency course',()=>{
 const r=interruptedCourse();
 r("const held=p.loc.chartHelm;doAction('dropcourse');startPilot('free')");
 assert.ok(r('!releasedDestination()&&!flight.auto&&!p.loc.chartHelm'));
 r("restoreChartHelm(held);const berth=laneRoutePort('Birmingham Station');maneuver('goto',berth);doAction('resumecourse')");
 assert.ok(r('!flight.releasedCourse&&flight.auto===berth.id'));
});
