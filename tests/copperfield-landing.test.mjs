import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Copperfield uses its own camera cut, full descent, gear deployment and shutdown',()=>{
 const {run}=game();
 run("p.system='Stuttgart';p.port=null;spawnLocal()");
 assert.equal(run("hasCopperfieldLanding(laneRoutePort('Stuttgart'))"),true);
 assert.equal(run("hasCopperfieldLanding(laneRoutePort('Baden-Baden'))"),true);
 assert.equal(run("hasCopperfieldLanding({name:'Stuttgart',kind:'planet'})"),false);
 assert.equal(run('copperfieldLandingPose(6.2).wide'),true);
 assert.equal(run('copperfieldLandingPose(6.201).wide'),false);
 for(const t of [0,4.9,6.687])assert.equal(run(`copperfieldLandingPose(${t}).wash`),0);
 assert.ok(run('copperfieldLandingPose(8.21).wash>.99 && copperfieldLandingPose(8.21).gear===1'));
 assert.ok(run('copperfieldLandingPose(0).offset[1]>80&&copperfieldLandingPose(5).offset[1]===45'));
 assert.ok(run('Array.from({length:157},(_,i)=>copperfieldLandingPose(i/10).offset[1]).every((y,i,a)=>i===0||y<=a[i-1]+1e-9)'));
 assert.ok(run('copperfieldLandingPose(14.242).offset.every(v=>!v)&&copperfieldLandingPose(14.242).drive===0&&copperfieldLandingPose(14.242).turn===1'));
});

test('a saved surface clearance keeps the active shot and the harbor clock through touchdown or skip',()=>{
 const storage=new Map(),first=game({storage});
 first.run(`p=newPilot('free');p.system='Stuttgart';p.port=null;spawnLocal();enterFlight();
 const port=laneRoutePort('Stuttgart');stationTransition('dock',port,()=>dockAt(port));
 const sequence=flight.sequence;sequence.t=sequence.duration;sequence.surfaceAge=8.27;
 p.quayClock=67.2;save()`);
 for(const skip of [false,true]){
  const {run}=game({storage:new Map(storage),startFree:false});
  run(`mountViewer=()=>{};startPilot('free')`);
  assert.equal(run('flight.sequence.surfaceAge'),8.27);
  assert.equal(run('dockVista.elapsed'),67.2);
  run(skip?'finishApproach()':'approachFrame(50)');
  assert.equal(run('mode'),'station');
  assert.equal(run('p.port'),'Stuttgart');
  assert.ok(run('Math.abs(p.quayClock-(67.2+15.656-8.27))<1e-8'));
  assert.equal(run('flight.sequence'),null);
 }
});

test('the surface departure lifts to the authored hover marker, withdraws the gear and accelerates down the outbound spline',()=>{
 const {run}=game();
 run('const outPose=copperfieldLaunchPose');
 assert.ok(run('outPose(0).offset.every(v=>!v)&&outPose(0).gear===1&&outPose(0).drive===0'));
 assert.deepEqual(JSON.parse(run('JSON.stringify(outPose(2).offset)')),[2.41872,39.17109,13.2384]);
 assert.ok(run('outPose(3.1).gear===0&&outPose(3.65).drive>.89&&outPose(6.125).wash===0'));
 assert.ok(run('outPose(9.25).offset[2]>215&&outPose(9.25).offset[1]>78'));
});

test('launch Continue remembers the same surface shot, orbit opens the selected shutter and the projector runs in the cockpit',()=>{
 const storage=new Map(),first=game({storage});
 first.run(`mountViewer=()=>{};p.system=p.port='Stuttgart';spawnLocal();stationPage('concourse');launch();
 for(let i=0;i<1500&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.04);
 approachFrame(3.19);save()`);
 for(const skip of [false,true]){
  const {run}=game({storage:new Map(storage),startFree:false});
  run("mountViewer=()=>{};startPilot('free')");
  assert.equal(run('flight.sequence.kind'),'launch');
  assert.equal(run('flight.sequence.surfaceAge'),3.19);
  assert.ok(run("flight.view==='cockpit'&&Math.abs(simTime-flight.projectorLaunchAt-3.19)<.001&&projectorIgnition().labels>0&&projectorIgnition().wires===0"));
  run('const powerOn=flight.projectorLaunchAt');
  const slot=run('p.planetRingBay');
  run(skip?'finishApproach()':'approachFrame(9.25-3.19)');
  assert.equal(run('flight.sequence.surfaceAge'),undefined);
  assert.equal(run('flight.sequence.t'),0);
  assert.equal(run('p.planetRingBay'),slot);
  assert.ok(run('flight.projectorLaunchAt===powerOn && flight.sequence.port.planetRingCycles[planetRingSlot(flight.sequence.port)]'));
  run('finishApproach()');
  assert.equal(run('p.port'),null);
  assert.equal(run('mode'),'flight');
  assert.ok(run("dist(flight.pos,berthFrame(laneRoutePort('Stuttgart')).exit)<.001"));
 }
});

for(const name of ['Stuttgart','Baden-Baden'])test(name+' keeps the flight deck running through the climb and an orbital save',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p.system='Stuttgart';p.port='${name}';spawnLocal();stationPage('concourse');launch();
 for(let i=0;i<1500&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.04);
 const power=flight.projectorLaunchAt,s=flight.sequence;
 const tracks=[];
 for(let i=0;i<10;i++){
  approachFrame(surfacePadDuration(s)*.095);
  tracks.push([s.surfaceAge,flight.speed,dockVista.camera.surfaceTilt,copperfieldSurfaceCover(s),flight.projectorLaunchAt,flight.view]);
 }`);
 assert.ok(run("tracks.every(([age,speed,tilt,cover,initial,view])=>age>0&&speed>=0&&tilt>=0&&tilt<=1&&!cover&&initial===power&&view==='cockpit')"));
 assert.ok(run("tracks[0][2]>tracks[8][2]&&tracks.some(row=>row[1]>1)&&sensorReadout().includes('Orbital lock')"));
 run('approachFrame(surfacePadDuration(s)-s.surfaceAge);approachFrame(.7);const elapsed=simTime-power;save();startPilot("free")');
 assert.ok(run("flight.sequence.surfaceAge==null&&flight.view==='cockpit'&&Math.abs(simTime-flight.projectorLaunchAt-elapsed)<1e-5&&projectorIgnition()===null"));
});
