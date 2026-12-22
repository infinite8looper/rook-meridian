import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('the tender is one cached, 35 metre hull with finite unit normals',()=>{
 const run=game(),m=run('Landmarks.waterTender()');
 assert.equal(m,run('Landmarks.waterTender()'));
 assert.equal(m.n.length,m.p.length);
 assert.equal(m.c.length,m.p.length);
 assert.equal(m.e.length*3,m.p.length);
 for(const values of [m.p,m.n,m.c,m.e])assert.ok(values.every(Number.isFinite));
 let lo=Infinity,hi=-Infinity;
 for(let i=0;i<m.n.length;i+=3){
  lo=Math.min(lo,m.p[i+2]);hi=Math.max(hi,m.p[i+2]);
  assert.ok(Math.abs(Math.hypot(m.n[i],m.n[i+1],m.n[i+2])-1)<1e-6);
 }
 assert.ok(Math.abs(lo+17.5)<1e-6&&Math.abs(hi-17.5)<1e-6);
});

test('the four moving streams originate at the stern, with the engines off at rest',()=>{
 const run=game();
 run(`const b=V.basis(.7,-.42,.6),at=[83,-50,15],hulls=[];
 const tenderView={
  mesh:(key,build,p,s,axes)=>hulls.push([build(),p,s,axes]),
  glow(){},project:()=>({x:.5,y:.5,z:127}),gl:true,jets:[],faces:[]
 };
 drawWaterTender(tenderView,at,b,1,false);`);
 assert.equal(run('tenderView.jets.length'),0);
 for(const gl of [true,false]){
  run(`tenderView.gl=${gl};drawWaterTender(tenderView,at,b,1.1,true)`);
  assert.ok(run('hulls.every(([m,p,s,axes])=>m===Landmarks.waterTender()&&p===at&&s===1&&axes===b)'));
  const jets=run(gl?'tenderView.jets':'tenderView.faces.map(o=>o.jet)');
  assert.equal(jets.length,4);
  const sockets=new Set();
  for(const {origin,axis} of jets){
   const axes=run('b'),p=run('at');
   const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
   const [x,y,z]=axes.map(dir=>dot(dir,origin.map((v,i)=>v-p[i])));
   assert.ok(Math.abs(z+17.5)<1e-6&&dot(axis,axes[2])<-.99999);
   sockets.add([Math.sign(x),Math.sign(y)].join());
  }
  assert.equal(sockets.size,4);
 }
});
