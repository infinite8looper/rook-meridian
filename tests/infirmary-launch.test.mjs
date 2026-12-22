import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('the launch has a continuous 24 metre hull, paired swept tails and no flipped normals',()=>{
 const run=game(),m=run('Landmarks.infirmaryLaunch()');
 assert.equal(m,run('Landmarks.infirmaryLaunch()'));
 assert.equal(m.n.length,m.p.length);
 assert.equal(m.c.length,m.p.length);
 assert.equal(m.e.length*3,m.p.length);
 assert.ok(m.canvasDepth);
 for(const v of [m.p,m.n,m.c,m.e])assert.ok(v.every(Number.isFinite));
 const triangles=new Set();
 let lo=Infinity,hi=-Infinity;
 for(let i=0;i<m.p.length;i+=9){
  const [a,b,c]=[0,1,2].map(k=>m.p.slice(i+3*k,i+3*k+3));
  triangles.add([a,b,c].map(q=>q.join()).sort().join('/'));
  const u=b.map((v,k)=>v-a[k]),w=c.map((v,k)=>v-a[k]);
  const n=u.map((_,k)=>u[(k+1)%3]*w[(k+2)%3]-u[(k+2)%3]*w[(k+1)%3]);
  for(let j=0;j<3;j++){
   const k=i+3*j;
   lo=Math.min(lo,m.p[k+2]);hi=Math.max(hi,m.p[k+2]);
   assert.ok(Math.abs(Math.hypot(m.n[k],m.n[k+1],m.n[k+2])-1)<1e-6);
   assert.ok(n[0]*m.n[k]+n[1]*m.n[k+1]+n[2]*m.n[k+2]>0);
  }
 }
 assert.equal(lo,-12);assert.equal(hi,12);
 assert.equal(triangles.size,m.p.length/9);
 run('const launchHit=(x,z)=>meshContact(Landmarks.infirmaryLaunch(),[x,8,z],[0,-1,0])?.distance');
 for(const s of [-1,1])assert.ok(run('launchHit('+1.74*s+',-9.74)')<2.5);
 assert.equal(run('launchHit(0,-9.74)'),undefined);
 for(let z=-11;z<11;z++)assert.ok(run('launchHit(1.11,'+z+')')<9);
});

test('all four streams start inside their moving bell rims in both renderers',()=>{
 for(const gl of [true,false]){
  const run=game();
  run(`const axes=V.basis(-.79,.54,-.32),pos=[19,84,36],models=[],
   view={mesh:(key,fn,p,s,b,mode,c,texture)=>models.push({m:fn(),p,s,b,texture}),glow(){},
    project:()=>({x:.5,y:.5,z:64}),gl:${gl},jets:[],faces:[]},
   jets=()=>view.gl?view.jets:view.faces.map(o=>o.jet);
   drawInfirmaryLaunch(view,pos,axes,.23);
   drawInfirmaryLaunch(view,pos,axes,.36)`);
  assert.ok(run(`models.every(o=>o.m===Landmarks.infirmaryLaunch()&&o.p===pos&&o.s===1&&o.b===axes&&
   o.texture==='paper/infirmary-launch')`));
  assert.equal(run('jets().length'),8);
  assert.equal(run('new Set(jets().map(o=>o.origin.join())).size'),4);
  assert.ok(run(`jets().slice(0,4).every((j,i)=>{
   const [x,y,z]=axes.map(v=>V.dot(v,V.sub(j.origin,pos)));
   const lip=meshContact(Landmarks.infirmaryLaunch(),[x+.927,y,-14],[0,0,1]);
   return lip&&Math.abs(lip.distance-2)<1e-6&&Math.abs(z+12)<1e-6&&
    V.dot(j.axis,axes[2])<-.99999&&j.length!==jets()[4+i].length&&j.color[2]>j.color[0];
  })`));
 }
});
