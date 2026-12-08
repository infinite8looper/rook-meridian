import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the resort crosses two landing cuts and holds the low hover until its suspension settles',()=>{
 const {run}=game();
 const shot=t=>run('emberPadPose(false,'+t+').shot');
 assert.deepEqual([0,2.749,2.75,12.811,12.812,22.875].map(shot),['entry','entry','tracking','tracking','pad','pad']);
 assert(run('emberPadPose(false,12.44).offset[1]>29.55&&emberPadPose(false,12.468).offset[1]>29.55'));
 assert(run('Math.abs(emberPadPose(false,15).offset[1]-emberPadPose(false,18.281).offset[1])<1e-9&&emberPadPose(false,18.281).offset[1]>1.46'));
 assert(run('emberPadPose(false,19).offset[1]>0&&emberPadPose(false,21).offset.every(x=>Math.abs(x)<1e-9)'));
 assert(run('emberPadPose(false,10.031).drive===.8&&emberPadPose(false,11.47).drive===0&&emberPadPose(false,13).wash===0'));
 assert(run('emberPadPose(true,0).offset.every(x=>x===0)&&emberPadPose(true,7.185).yaw===0&&emberPadPose(true,7.187).yaw>0&&emberPadPose(true,9.187).yaw===2.49'));
 assert(run('emberPadPose(true,14.687).offset[2]<-400&&emberPadPose(true,14.687).offset[1]>160'));
});

for(const [kind,age,duration] of [['dock',13.21,22.875],['launch',8.52,14.687]])test('a cold resort '+kind+' restores the same shot, clock and departure bay',()=>{
 const storage=new Map(),first=game({storage}),{run}=first;
 run(`mountViewer=()=>{};p.system='Stuttgart';p.port=${kind==='dock'?'null':"'Baden-Baden'"};spawnLocal();
  const port=laneRoutePort('Baden-Baden');p.planetRingBay=1;
  ${kind==='dock'?"enterFlight();stationTransition('dock',port,()=>dockAt(port));approachFrame(flight.sequence.duration);":"stationPage('concourse');launch();for(let i=0;i<1500&&flight.portRequest;i++)updatePortDeparture(.04);"}
  approachFrame(${age});save()`);
 const shot=run('JSON.stringify(surfacePadPose(flight.sequence))'),clock=run('p.quayClock'),bay=run('p.planetRingBay');
 for(const skip of [false,true]){
  const {run:r}=game({storage:new Map(storage),startFree:false});r("mountViewer=()=>{};startPilot('free')");
  assert.equal(r('flight.sequence.surfaceAge'),age);assert.equal(r('JSON.stringify(surfacePadPose(flight.sequence))'),shot);
  assert.equal(r('dockVista.elapsed'),clock);assert.equal(r('p.planetRingBay'),bay);
  r(skip?'finishApproach()':'approachFrame('+String(duration-age)+')');
  assert(Math.abs(r('p.quayClock')-clock-duration+age)<1e-6);
  if(kind==='launch'){assert.equal(r('mode'),'approach');assert.equal(r('flight.sequence.t'),0);r('finishApproach()');assert.equal(r('mode'),'flight')}
  else{assert.equal(r('mode'),'station');assert.equal(r('p.port'),'Baden-Baden')}
 }
});
