import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('the lamp and windings stay in the seat frame while the harbour gives way to orbit',()=>{
 const run=game();
 run(`renderer.lens=[.96,.6];flight.direction=V.basis(1.9,.3);
  renderer.cam.basis=flight.direction;
  function canopySample(){
   const optics=cockpitOptics(1440,900,{aft:false});
   return [optics.emitterAngle(0,0),...projectorGraticule().map(arc=>optics.field(arc[0]))];
  }
  const orbit=canopySample();
  flight.sequence={kind:'launch',surfaceAge:0};
  renderer.cam.basis=V.basis(-.2,-.14);`);
 assert.ok(run(`const matches=()=>canopySample().flat().every((n,i)=>Math.abs(n-orbit.flat()[i])<1e-7);
  matches()`));
 assert.ok(run('flight.sequence.surfaceAge=8;renderer.cam.basis=flight.direction;matches()'));
 assert.ok(run('delete flight.sequence.surfaceAge;matches()'));
 assert.ok(run('renderer.cam.basis=V.basis(-.2,-.14);!matches()'));
});

test('the holosphere wraps above and below the forward glass and rear lookout without folding',()=>{
 const run=game();
 run(`flight.direction=V.basis();flight.controlBank=0;flight.consoleLean=0;
  renderer.lens=[.96,.6];
  function inspect(aft){
   renderer.cam.basis=V.basis(aft?Math.PI:0);
   const {field}=cockpitOptics(1440,900,{aft});
   const middle=aft?48:0;
   const windings=projectorGraticule();
   const rows=windings.slice(windings.length/2);
   // The second line above the sight and its reflection below.
   const a=rows[rows.length/2+1],b=rows[rows.length/2-2];
   const point=(path,step)=>field(path[(middle+step+96)%96]);
   for(const side of [-1,1]){
    if(point(a,side*8)[1]-point(a,0)[1]<24)return false;
    if(point(b,0)[1]-point(b,side*8)[1]<24)return false;
   }
   for(const minor of [false,true])for(const arc of projectorGraticule(minor)){
    for(const p of arc)if(Math.abs(V.len(p)-projectorRadius)>1e-8)return false;
    const vertical=Math.abs(arc[0][0])>1e-6;
    const coord=vertical?1:0;
    for(let i=1;i<=14;i++){
     // Both halves must advance away from the centre, including at the corners.
     for(const side of [-1,1]){
      const center=point(arc,0)[coord];
      const edge=point(arc,i*side),prev=point(arc,(i-1)*side);
      if(edge&&prev&&Math.abs(edge[coord]-center)<=Math.abs(prev[coord]-center))return false;
     }
    }
   }
   return true;
  }`);
 assert.ok(run('inspect(false)'));
 assert.ok(run('inspect(true)'));
});

test('the advancing charge reaches each bearing once before fine lines and tags',()=>{
 const run=game();
 const angles=run(`Array.from({length:121},(_,i)=>{
  simTime=.2+i/100;return projectorIgnition(0).front;
 })`);
 assert.equal(angles[0],0);
 assert.equal(angles.at(-1),Math.PI);
 for(let i=1;i<angles.length;i++){
  assert.ok(angles[i]>angles[i-1]&&angles[i]-angles[i-1]<.09);
 }
});

test('readback winds from aft to port and closes before the first caption',()=>{
 const run=game();
 const trace=run(`Array.from({length:101},(_,i)=>{
  simTime=1.4+i/100;
  return projectorIgnition(0);
 })`);
 assert.equal(trace[0].readback,Math.PI);
 assert.equal(trace.at(-1).readback,0);
 for(let i=1;i<trace.length;i++){
  assert.equal(trace[i].front,Math.PI);
  assert.equal(trace[i].labels,0);
  assert.ok(trace[i].readback<trace[i-1].readback);
 }
 assert.ok(trace[50].readback>.5&&trace[50].readback<1);
});

test('peripheral graduations bow inward on the shell in either seat at phone and capped raster sizes',()=>{
 const run=game();
 run(`flight.direction=V.basis();flight.consoleLean=0;flight.controlBank=0;
  function inspectScale(w,h,aft){
   renderer.lens=[.6*w/h,.6];
   renderer.cam.basis=V.basis(aft?Math.PI:0);
   const layout=projectorLayout(w,h,{left:0,top:0,width:w,height:h})||{w,h};
   const optics=cockpitOptics(layout.w,layout.h,{aft});
   if(optics.width!==layout.w||optics.height!==layout.h)return false;
   for(const side of [-1,1]){
    const distance=(i,tick=0)=>{
     const p=projectorScalePoint(side,i,aft,tick),q=optics.field(p);
     if(!q||Math.abs(V.len(p)-projectorRadius)>1e-8)return NaN;
     return Math.abs(2*q[0]/layout.w-1);
    };
    const mid=distance(0);
    if(!(mid>.8&&mid<.95&&distance(0,.022)<mid))return false;
    if(!(distance(-32)<mid-.12&&distance(32)<mid-.12))return false;
   }
   return true;
  }`);
 for(const aft of [false,true])for(const [w,h] of [[390,844],[1600,900],[2560,1440]]){
  assert.ok(run(`inspectScale(${w},${h},${aft})`));
 }
});
