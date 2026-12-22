import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function departure(){
 const {run}=game({spoken:[]});
 run(`mountViewer=renderWorld=overlayFlight=()=>{};
 p=newPilot('classic');
 Object.assign(p,{system:'Omega-3',port:'Wick Sound Survey Station',chapter:4,rank:9,riftSurvey:1,senetPanels:'aboard'});
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='breakout'),
  n:0,system:p.system,quillRevision:1,wickPrint:true};
 spawnLocal();launch();
 const station=laneRoutePort('Wick Sound Survey Station'),mesh=Landmarks.wickSurvey(null);
 const pieces=[0,1,2].map(i=>Landmarks.wickSurvey(i));`);
 return run;
}

test('Wick launch stays in the cockpit on a clear rail and returns directly after the final rupture',()=>{
 const run=departure();
 run(`let blocked=false,prior=flight.pos,eye=chaseCam(0).eye;
 for(let i=1;i<=60;i++){
  approachPose(flight.sequence,i/60);
  const next=chaseCam(0).eye,delta=V.sub(next,eye);
  if(wickBreakupCameraActive()||meshContact(mesh,V.mul(V.sub(eye,station.pos),1/48),V.unit(delta),V.len(delta)/48)||
     sweepFlightSolids(prior,flight.pos,0,{solids:[station],craft:flight}))blocked=true;
  prior=flight.pos;eye=next;
 }
 finishApproach();
 const s=expeditionState();let last=flightCamera(0),travel=0,turn=0;
 for(let i=1;i<660;i++){
  s.age=i/60;
  const cam=flightCamera(1/60);
  travel=Math.max(travel,dist(cam.eye,last.eye)*60);
  turn=Math.max(turn,Math.acos(clamp(V.dot(cam.basis[2],last.basis[2]),-1,1))*60);
  last=cam;
 }`);
 assert.equal(run('blocked'),false);
 assert.ok(run('travel<12&&turn<.04'),run('JSON.stringify({travel,turn})'));
 assert.ok(run('s.age=11;!wickBreakupCameraActive()&&dist(flightCamera(0).eye,chaseCam(0).eye)<1e-6'));
 run('s.age=4;renderer.cam=flightCamera(0);leaveFlightBroadcast()');
 assert.ok(run('s.manualCamera&&!flight.broadcastReturn&&dist(flightCamera(0).eye,chaseCam(0).eye)<1e-6'));
});

// Test the actual triangle vertices including the long aerial and outer hoist.
// A sphere around the station datum would not tell us where either projects.
test('the perimeter feed keeps the whole station above the radio and below the controls',()=>{
 const run=departure();
 run(`finishApproach();
 const project=(w,h,time)=>{
  renderer.canvas.clientWidth=w;renderer.canvas.clientHeight=h;
  const s=expeditionState();s.age=time;
  if(time>=10)updateWickFuse(s);
  p.wickFractureAge=Math.max(0,time-10);
  const cam=flightCamera(0);
  return pieces.map((part,i)=>{
   const piece={wickPart:i,pitch:0};
   positionWickFragment(piece);
   const basis=V.basis(piece.yaw,piece.pitch,piece.roll);
   return {eye:localWeaponAxis(V.sub(cam.eye,piece.pos),basis),
    axes:cam.basis.map(axis=>localWeaponAxis(axis,basis)),fov:cam.fov};
  });
 };`);
 const meshes=run('pieces.map(m=>m.p)');
 for(const time of [0,5,9.95,10.5,10.98])for(const [w,h] of [[568,320],[844,390],[1024,768],[1360,765]]){
  let left=w,right=0,top=h,bottom=0,near=Infinity;
  for(const [i,{eye,axes,fov}] of run(`project(${w},${h},${time})`).entries()){
   const pts=meshes[i],f=h/(2*Math.tan(fov/2)),[a,b,c]=axes;
   for(let n=0;n<pts.length;n+=3){
    const x=48*pts[n]-eye[0],y=48*pts[n+1]-eye[1],z=48*pts[n+2]-eye[2];
    const depth=x*c[0]+y*c[1]+z*c[2];
    const u=w/2+f*(x*a[0]+y*a[1]+z*a[2])/depth,v=h/2-f*(x*b[0]+y*b[1]+z*b[2])/depth;
    left=Math.min(left,u);right=Math.max(right,u);top=Math.min(top,v);bottom=Math.max(bottom,v);
    near=Math.min(near,depth);
   }
  }
  assert.ok(near>95&&left>0&&right<w&&top>60&&bottom<h*.95-72,JSON.stringify({time,w,h,near,left,right,top,bottom}));
 }
});

test('Wick fractures without replacing metal and each leak starts against its own exposed section',()=>{
 const run=departure();
 for(const key of ['p','n','c','e']){
  const [whole,...parts]=run(`[mesh,...pieces].map(m=>m.${key})`);
  let index=0;
  for(const part of parts)for(const value of part)if(value!==whole[index++])assert.fail(key+' changed at '+index);
  assert.equal(whole.length,index);
 }
 run(`const seats=wickBreaches.map(([time,i,point,ray,length])=>{
  const axis=V.unit(ray);
  return [pieces[i],mesh].every(m=>{
   const hit=meshContact(m,point,V.mul(axis,-1));
   return hit&&hit.distance*48<.004&&!meshContact(m,point,axis,length/48);
  });
 });`);
 assert.ok(run('seats.every(Boolean)'),run('JSON.stringify(seats)'));
});
