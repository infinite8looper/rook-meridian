import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Copperfield uses its own camera cut, full descent, gear deployment and shutdown',()=>{
 const {run}=game();
 run("p.system='Stuttgart';p.port=null;spawnLocal()");
 assert.equal(run("hasCopperfieldLanding(laneRoutePort('Stuttgart'))"),true);
 assert.equal(run("hasCopperfieldLanding(laneRoutePort('Baden-Baden'))"),false);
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
