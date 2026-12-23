import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function atWall(){
 const {run}=game({startFree:false});
 run(`Math.random=seeded('wall');
  p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,
   mission:{source:'story',index:12,step:6,n:0,system:'Omicron Major',evacRevision:2,sphereRevision:1,
   sphereWing:{orrel:{},kade:{},ward:{},otto:{}}}});
  spawnLocal();enterFlight();updateSphereFlight(.02);
  const state=()=>expeditionState(),door=()=>world.find(e=>e.exteriorAirlock);
  const kade=()=>expeditionShip('kade'),ward=()=>expeditionShip('ward');
  function cutPower(){
   for(let i=0;i<4;i++)hurt(expeditionShip('feed'+i),1e6);
   updateSphereFlight(5.1);
  }
  const hullHit=(e,from,body)=>visitSphereHardware(body,
   fittedShipSweep(from,e.pos,part=>visitVesselSolids(e,part)).mesh);
 `);
 return run;
}

test('incoming officers can exchange moon lanes without meeting nose to nose',()=>{
 const run=atWall();
 run(`const a=kade(),b=ward();
  a.pos=[-42,3200,0];b.pos=[42,3200,0];
  a.outerLane=[150,3200,0];b.outerLane=[-150,3200,0];
  let closest=Infinity;
  for(let i=0;i<45;i++){
   updateFlight(.05);
   closest=Math.min(closest,dist(a.pos,b.pos));
  }`);
 assert.ok(run('closest>27&&dist(a.pos,a.outerLane)<1&&dist(b.pos,b.outerLane)<1'));
});

test('a wing holds clear of a parked fighter even when its old attack velocity is still set',()=>{
 const run=atWall();
 run(`const a=kade(),b=ward(),left=[-17,800,0],right=[17,800,0];
  a.pos=[5,800,0];a.vel=[440,0,0];
  b.pos=right.slice();b.vel=[440,0,0];
  separateOuterTraffic([[a,left],[b,right]],null,.05);`);
 assert.ok(run('dist(a.pos,b.pos)>27&&!movingVesselHit(b,left,a.pos,V.sub(b.pos,right),a)'));
});

test('outer fighters cannot be driven through the shield, the closed petals or the trench roof',()=>{
 const run=atWall();
 run(`const sweepWing=(from,to,body)=>{
   const ship=kade();
   ship.pos=to.slice();
   const wouldHit=!!hullHit(ship,from,body);
   separateOuterTraffic([[ship,from]],null,.05);
   return wouldHit&&!hullHit(ship,from,body)&&ship.pos[1]>to[1];
  }`);
 assert.ok(run("sweepWing([0,105,0],[0,32,0],world.find(e=>e.spherePart==='outerDome'))"));
 assert.ok(run("sweepWing([1540,-62,1080],[1540,-156,1080],world.find(e=>e.spherePart==='sphereShell'))"));
 run('cutPower()');
 assert.ok(run('sweepWing([0,62,30],[0,0,30],door())'));
 run(`const a=kade(),b=ward(),lower=[0,45,30],upper=[0,70,30];
  a.pos=lower.slice();b.pos=[0,42,30];
  separateOuterTraffic([[a,lower],[b,upper]],null,.05);`);
 assert.ok(run('!hullHit(a,lower,door())&&a.pos[1]>36'));
});

for(const [height,via] of [[11,60],[-50,-150]]){
 test('low-side lock request at '+height+' m clears the seat before centering, including after Continue',()=>{
  const run=atWall();
  run(`cutPower();flight.pos=[0,330,0];updateSphereFlight(4);
   poseCoreLock([190,${height},0],1.35,.42,1);
   state().aligned=true;requestOuterLock(door());
   let contacts=0;
   const fly=()=>{
    const from=flight.pos.slice();updateFlight(.05);
    if(visitSphereHardware(door(),fittedPilotSweep(from,flight.pos).mesh))contacts++;
   };
   for(let i=0;i<5;i++)fly();
   const position=flight.pos.slice();save();startPilot('classic');`);
  assert.equal(run('state().outerFlight.lock.via[1]'),via);
  assert.ok(run('dist(flight.pos,position)<.01&&flight.pos[0]===190'));
  run('for(let i=0;i<220&&state().outerFlight.lock;i++)fly()');
  assert.equal(run('contacts'),0);
  assert.ok(run('state().crossed&&dist(flight.pos,[0,-440,0])<.01&&flight.direction[2][1]<-.99999'));
  run('updateFlight(.05)');
  assert.ok(run("expeditionLeg()==='sphereCity'&&V.dot(flight.direction[2],V.unit(flight.vel))>.99999&&flight.vel[2]>0"));
 });
}
