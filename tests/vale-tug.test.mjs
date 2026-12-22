import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('Second Shift has a rigid thirty-metre contact hull with a raised wheelhouse',()=>{
 const run=game(),m=run('Landmarks.valeTug()');
 assert.equal(m,run('Landmarks.valeTug()'));
 assert.equal(m.n.length,m.p.length);
 assert.equal(m.c.length,m.p.length);
 assert.equal(m.e.length*3,m.p.length);
 assert.equal(m.canvasDepth,true);
 for(const values of [m.p,m.n,m.c,m.e])assert.ok(values.every(Number.isFinite));
 const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
 for(let i=0;i<m.n.length;i+=3){
  assert.ok(Math.abs(Math.hypot(m.n[i],m.n[i+1],m.n[i+2])-1)<1e-6);
  for(let k=0;k<3;k++){
   lo[k]=Math.min(lo[k],m.p[i+k]);hi[k]=Math.max(hi[k],m.p[i+k]);
  }
 }
 assert.equal(lo[2],-15);
 assert.equal(hi[2],15);
 assert.ok(hi[1]>8&&lo[1]<-3);
 assert.ok(hi[0]>5&&Math.abs(lo[0]+hi[0])<.001);
 run(`const axes=V.basis(.42,-.59,.81),at=[76,-40,8];
 const ray=(a,b)=>orientedMeshContact(Landmarks.valeTug(),at,axes,1,
   mountToWorld(a,at,axes,1),mountToWorld(b,[0,0,0],axes,1),32)?.distance`);
 // The two pads protrude ahead of a real gap. The antenna and crane
 // must still register a hit when approached off the hull centreline.
 for(const x of [-1.84,1.84])assert.ok(Math.abs(run('ray(['+x+',-.5,20],[0,0,-1])')-5)<1e-6);
 assert.ok(run('ray([0,-.5,20],[0,0,-1])')>6);
 assert.ok(run('ray([0,12,6.1],[0,-1,0])')<4);
 assert.ok(run('ray([9,1.49,-6.11],[-1,0,0])')<3.6);
 assert.equal(run('ray([9,5,-6.11],[-1,0,0])'),undefined);
});

test('each cobalt stream stays on its own drive rim and shuts down at rest',()=>{
 for(const gl of [true,false]){
  const run=game();
  run(`const b=V.basis(1.17,.39,-.57),at=[5,167,81],views=[],marks=[],
   r={mesh:(key,build,p,s,axes)=>views.push([build(),p,s,axes]),glow:(p,c,v)=>marks.push(v),
   project:()=>({x:.5,y:.5,z:71}),gl:${gl},jets:[],faces:[]},
   plumes=()=>r.gl?r.jets:r.faces.map(o=>o.jet);
   drawValeTug(r,at,b,0,false)`);
  assert.equal(run('plumes().length'),0);
  run('drawValeTug(r,at,b,.26,true);drawValeTug(r,at,b,.39,true)');
  assert.ok(run('views.every(([m,p,s,a])=>m===Landmarks.valeTug()&&p===at&&s===1&&a===b)'));
  assert.ok(run('marks[0]>marks[3]'));
  assert.equal(run('plumes().length'),8);
  for(let i=0;i<4;i++){
   const verify=run(`((jet,next)=>{
    const [x,y,z]=b.map(dir=>V.dot(dir,V.sub(jet.origin,at)));
    const lip=meshContact(Landmarks.valeTug(),[x+1.1,y,-18],[0,0,1]);
    return Math.abs(lip.distance-3)<1e-6&&Math.abs(z+15)<1e-6&&
     V.dot(jet.axis,b[2])<-.99999&&dist(jet.origin,next.origin)<1e-6&&
     jet.length!==next.length&&jet.color[2]>jet.color[0];
   })(plumes()[${i}],plumes()[${i+4}])`);
   assert.ok(verify);
  }
  assert.equal(run('new Set(plumes().map(j=>j.origin.join())).size'),4);
 }
});
