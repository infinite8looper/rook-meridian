import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('the deployed Cambridge array spans 38 m and the collision surface follows the concave dish and each wing',()=>{
 const run=game();
 const m=run("const receiver=Landmarks.acousticArray('body');receiver");
 assert.equal(m,run("Landmarks.acousticArray('body')"));
 assert.ok(m.canvasDepth&&m.canvasAssembly);
 for(const part of ['body','rotor','flash']){
  const model=run("Landmarks.acousticArray('"+part+"')");
  assert.equal(model.p.length,model.n.length);
  assert.equal(model.p.length,model.c.length);
  assert.equal(model.p.length,model.e.length*3);
  assert.equal(model.uv.length,model.e.length*2);
  assert.equal(model.surfaceAtlas,'paper/acoustic-array');
  for(const values of [model.p,model.n,model.c,model.e])assert.ok(values.every(Number.isFinite));
  assert.ok(model.uv.every(u=>u===-1||u>=0&&u<=1));
 }
 let left=0,right=0;
 for(let i=0;i<m.p.length;i+=3){
  left=Math.min(left,m.p[i]);right=Math.max(right,m.p[i]);
  assert.ok(Math.abs(Math.hypot(m.n[i],m.n[i+1],m.n[i+2])-1)<1e-6);
 }
 assert.equal(left,-19);assert.equal(right,19);
 run('const hit=(x,y=0)=>meshContact(receiver,[x,y,-12],[0,0,1])?.distance');
 for(const s of [-1,1]){
  // Six leaves and their latches. The gap above each root axle stays clear.
  for(const x of [10,11.1,12.7,14.2,15.86,17.4,18.8])assert.ok(run('hit('+x*s+',0)')<12.3);
  assert.equal(run('hit('+9.35*s+',2)'),undefined);
  assert.equal(run('hit('+18*s+',2.5)'),undefined);
  for(const x of [2,3,4,5,6]){
   const z=run('hit('+x*s+',1.35)')-12;
   assert.ok(Math.abs(z-(-1.19-2.55*(x*x+1.35**2)/7.24**2))<.01);
  }
  for(const k of [-1,1])for(const h of [11.6,12.3,13]){
   assert.ok(Math.abs(run('hit('+(8.05*s+k*.486)+','+h+')')-11.392)<.01);
  }
  assert.equal(run('hit('+8.05*s+',12.3)'),undefined);
 }
});

test('the encoder turns about its offset bearing and both timing forks reply in step with the scan',()=>{
 const run=game();
 run(`const pose=V.basis(.76,-.52,.225),where=[79,-46,617];
 function sample(gl,time,elapsed){
  const meshes=[],lights=[];
  const r={gl,canvasBody:'prior',mesh:(key,get,point,s,b,mode)=>meshes.push({key,m:get(),point,b,mode,owner:r.canvasBody}),
   glow:(p,color,size)=>lights.push({p,color,size})};
  drawAcousticArray(r,where,pose,time,elapsed);
  const rotor=meshes.find(o=>o.key==='acoustic-array/rotor');
  const bearing=[0,-7.52,-.14];
  return {
   fixed:meshes[0].m===receiver&&meshes[0].b===pose&&meshes[0].point===where,
   canvas:r.canvasBody==='prior'&&meshes.every(o=>o.owner===where&&o.mode===(gl?0:8)),
   spin:rotor.b,drift:dist(mountToWorld(bearing,where,pose,1),mountToWorld(bearing,rotor.point,rotor.b,1)),
   forks:meshes.filter(o=>o.key==='acoustic-array/flash').map(o=>Math.sign(V.dot(V.sub(o.point,where),pose[0]))),
   peak:lights.slice(0,12).filter(o=>o.size>1.6).length
  };
 }
 const receiver=Landmarks.acousticArray('body');`);
 for(const gl of [true,false]){
  const a=run('sample('+gl+',.3,-1)');
  for(const [elapsed,forks] of [[-1,[]],[0,[]],[.06,[-1]],[.46,[1]],[.86,[-1]],[1.36,[-1,1]],[2,[]]]){
   const f=run('sample('+gl+',1.3,'+elapsed+')');
   assert.ok(f.fixed&&f.canvas);
   assert.ok(f.drift<1e-9);
   assert.notDeepEqual(a.spin,f.spin);
   assert.deepEqual([...f.forks],forks);
   assert.equal(f.peak,forks.length*6);
  }
 }
});
