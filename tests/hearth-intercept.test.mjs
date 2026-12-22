import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function intercept(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');p.chapter=3;p.port='Manhattan';
 p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2,cordonFittings:true};
 spawnLocal();launch();finishApproach();
 const state=escapeState(),wing=escapeShips().filter(e=>e.cordonWing==='Kite');
 const lead=escapeShip('Kite0'),home=laneRoutePort('Manhattan');
 function fly(t){
   state.orbitAge=t;
   for(const e of wing)moveCordonFlight(e,state,1/30);
 }
 const points=new Map(),hull=shipMesh(lead.model);
 for(let i=0;i<hull.p.length;i+=3){
   const pt=hull.p.slice(i,i+3);points.set(pt.join(),pt);
 }
 function project(age,w,h){
   Object.assign(renderer.canvas,{clientWidth:w,clientHeight:h});
   state.age=state.flybyAt+age;
   const cam=cordonCamera(),[right,up,front]=cam.basis,rot=V.basis(lead.yaw,lead.pitch,lead.roll);
   let l=1,r=0,t=1,b=0;
   for(const pt of points.values()){
     const v=V.sub(mountToWorld(pt,lead.pos,rot,lead.scale),cam.eye);
     const size=2*V.dot(v,front)*Math.tan(cam.fov/2);
     if(!(size>0))throw Error('Camera clipped the patrol');
     const x=.5+V.dot(v,right)*h/(w*size),y=.5-V.dot(v,up)/size;
     l=Math.min(x,l);r=Math.max(x,r);t=Math.min(t,y);b=Math.max(b,y);
   }
   return {age,w,h,l,r,t,b};
 }`);
 return run;
}

test('Kite opens out through the turn with fixed hulls and clearance for the relay camera',()=>{
 const run=intercept();
 const result=run(`(()=>{
  state.flybyAt=5;
  let minWing=Infinity,minLens=Infinity,minHull=Infinity,minPlanet=Infinity,peakSpeed=0;
  for(let f=0;f<=480;f++){
   const time=f/30;fly(time);
   for(const a of wing){
    for(const b of wing)if(a!==b)minWing=Math.min(minWing,dist(a.pos,b.pos));
    for(const b of escapeShips())if(b.capital)minHull=Math.min(minHull,dist(a.pos,b.pos)-b.r-a.r);
    peakSpeed=Math.max(peakSpeed,V.len(a.vel));
   }
   if(time<5||time>=15.4)continue;
   state.flybyAt=time<8.4?5:8.4;state.age=time;
   const cam=cordonCamera();
   for(const e of wing)minLens=Math.min(minLens,dist(e.pos,cam.eye)-e.r);
   minPlanet=Math.min(minPlanet,dist(home.pos,cam.eye)-home.r);
  }
  return {minWing,minLens,minHull,minPlanet,peakSpeed};
 })()`);
 assert.ok(result.minWing>32&&result.minHull>0&&result.minLens>10&&result.minPlanet>0&&result.peakSpeed<=600.01,JSON.stringify(result));
});

test('the patrol fits above captions throughout both the spoken and silent flyby',()=>{
 const run=intercept();
 for(const start of [5,8.4]){
  run('state.flybyAt='+start+'; for(let i=0;i<='+(30*start)+';i++)fly(i/30)');
  let prev=0;
  for(const age of [0,1,2.5,4,5.5,6.95]){
   run('for(let i='+Math.round(30*(start+prev)+1)+';i<='+Math.round(30*(start+age))+';i++)fly(i/30)');
   prev=age;
   for(const [w,h] of [[1440,810],[1024,768],[844,390],[568,320]]){
    const a=run('project('+[age,w,h].join(',')+')');
    assert.ok(a.l>.05&&a.r<.945&&a.t>.15&&a.b<(h<=320?.735:h<500?.76:.83),JSON.stringify(a));
   }
  }
 }
});

test('ending a remote patrol view cuts straight to the pilot and leaves no sweep across the blockade',()=>{
 const run=intercept();
 assert.ok(run(`state.flybyAt=state.age=5;const live=cordonCameraActive();leaveFlightBroadcast();
   live&&state.manualCamera&&!flight.broadcastReturn&&!cordonCameraActive()`));
});
