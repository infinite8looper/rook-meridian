import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

function siege(){
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.port=null;p.cressetSurvey=true;p.hearthSurvey=true;
 p.mission={source:'story',index:3,step:3,n:0,system:p.system,collectorSurvey:true,departureRevision:2};
 spawnLocal();enterFlight();
 const s=outlawState(),u=s.collector,lab=laneRoutePort('Beckford Research Station');
 const frame=(age,w,h,shot)=>{
  renderer.canvas={clientWidth:w,clientHeight:h};
  s.age=age;
  const {eye,basis:[right,up,look],fov,collectorShot}=collectorCamera(null,shot);
  function project(pos){
   const delta=V.sub(pos,eye),depth=V.dot(delta,look),f=.5/(depth*Math.tan(fov/2));
   return [.5+V.dot(delta,right)*f*h/w,.5-V.dot(delta,up)*f,depth];
  }
  return {project,collectorShot};
 };`);
 return run;
}

test('both inspection pilots, the moving cruiser and the collar are in frame on each cut',()=>{
 const run=siege();
 const shots=run(`[0,5,9.99,10,16,20.99,21,29].map(age=>{
   const {project,collectorShot}=frame(age,1360,765,'opening');
   const points=age<10?[outlawShip('inspect0').pos,outlawShip('inspect1').pos,lab.pos]:[age<21?outlawShip('cruiser0').pos:lab.pos];
   return [collectorShot,points.map(project)];
 })`);
 assert.deepEqual(Array.from(shots,x=>x[0]),['inspection','inspection','inspection','inquest','inquest','inquest','collar','collar']);
 for(const [name,points] of shots)for(const [x,y,z] of points)assert.ok(x>.08&&x<.92&&y>.1&&y<.77&&z>0,[name,x,y,z].join(' '));
 assert.equal(run("s.age=9;u.struck=null;collectorCameraShot(s)"),'opening');
 assert.equal(run("u.skippedOpening=true;collectorCameraShot(s)"),'');
});

test('the pressure feed frames the actual dish rims, upper stacks and cabin through release',()=>{
 const run=siege();
 const bounds=run(`(()=>{
  u.struck=80;breakBeckford(lab);
  const parts=world.filter(e=>e.collectorFragment).map(e=>[e,Landmarks.collectionStation(e.part).p]);
  const results=[];
  for(const [w,h] of [[1360,765],[844,390],[568,320],[1024,768]]){
   for(const dt of [0,3,7.95,8,9,10,11.99]){
    const {project}=frame(87+dt,w,h,'final');
    let left=1,right=0,top=1,bottom=0,near=Infinity;
    for(const [e,vertices] of parts){
     moveCollector(e,Math.max(0,dt-8));
     const axes=V.basis(e.yaw,e.pitch,e.roll);
     for(let j=0;j<vertices.length;j+=3){
      const [x,y,z]=project(mountToWorld(vertices.slice(j,j+3),e.fragmentOrigin,axes,e.scale));
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);near=Math.min(near,z);
     }
    }
    results.push([w,h,dt,left,right,top,bottom,near]);
   }
  }
  return results;
 })()`);
 for(const row of bounds){
  const [w,h,,left,right,top,bottom,near]=row;
  assert.ok(left>.02&&right<.98&&top>.065&&bottom<(h<500?.82:.88)&&near>50,row.join(' '));
  assert.ok((right-left)*w>h*.85,row.join(' '));
 }
 assert.equal(run("s.age=99;collectorCameraShot(s)"),'');
});

test('the pressure loss follows the copper seam and dies away without replaying the blast',()=>{
 const run=siege();
 run(`u.struck=80;
 const pulse=t=>{
  s.age=95+t;p.beckfordWreckAge=t;
  const calls=[],mark=(...args)=>calls.push(args);
  const r={gl:true,card:mark,glow:mark,beam:mark};
  const e=t<0?lab:moveCollector(world.find(e=>e.collectorFragment&&e.part===-1));
  drawCollectorTrauma(e,r,V.basis(e.yaw,e.pitch,e.roll),150);
  return {calls,light:collectorRuptureLight()?.reach};
 };`);
 const before=run('pulse(-1)');
 assert.ok(before.calls.some(row=>row[0]==='vent-smoke/0'));
 assert.ok(!before.calls.some(row=>row[0]==='art/fx-detonation.webp'));
 const after=run('breakBeckford(lab);pulse(.2)');
 assert.ok(after.light>before.light);
 assert.equal(after.calls.filter(row=>row[0]==='art/fx-detonation.webp').length,3);
 assert.deepEqual(after,run('pulse(.2)'));
 assert.equal(run('pulse(12).calls.length'),1); // recovery beacon only
 assert.equal(run('pulse(12).light'),undefined);
});
