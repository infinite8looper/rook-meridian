import assert from 'node:assert/strict';
import test from 'node:test';
import {fitFace,fitNormals} from '../scripts/play/motor-face-fit.mjs';

// A single mobile point on a lip triangle. The moving corner can
// cross the fixed edge even when both material seams remain closed.
function lip(){
 const xyz=new Float32Array([0,1.54,.10,.004,1.54,.10,.002,1.544,.10]);
 return {xyz,role:'kade',mesh:{castIndex:[0,1,2]},blink:new Float32Array(3),
  mouth:[0,0,1],expression:new Float32Array(9),finish:[2,2,2],
  orbits:[{center:[.032,1.61,.088],radius:[.015,.016,.015]}]};
}
const rest=[1,0,0,0,0,1,0,0,0,0,1,0];
test('facial correction preserves rest triangles and repairs only the mobile corner',()=>{
 const m=lip(),relax=fitFace(m);
 const p=m.xyz.slice();
 relax(p,rest,0);
 assert.deepEqual(p,m.xyz);
 p[7]=1.538;
 relax(p,rest,.0097);
 assert.ok(m.lidShade>.99);
 assert.deepEqual(p.slice(0,6),m.xyz.slice(0,6));
 assert.ok(Math.abs((p[7]-p[1])/(m.xyz[7]-m.xyz[1])-.16)<.0001);
 assert.equal(p[8],m.xyz[8]);
 const q=m.xyz.slice();
 relax(q,rest,0);
 assert.deepEqual(q,m.xyz);
 assert.equal(m.lidShade,0);
});
test('a quarter turn of the head also rotates the signed area constraint',()=>{
 const m=lip(),relax=fitFace(m);
 const f=[0,0,1,0,0,1,0,0,-1,0,0,0];
 const p=m.xyz.slice();
 for(let i=0;i<9;i+=3){
  p[i]=m.xyz[i+2];
  p[i+2]=-m.xyz[i];
 }
 const prior=p.slice();
 relax(p,f,0);
 assert.deepEqual(p,prior);
 p[7]=1.538;
 relax(p,f,0);
 assert.ok(p[7]>p[1]);
 assert.deepEqual(p.slice(0,6),prior.slice(0,6));
});

test('an intact but inward-lit crease receives unit normals without moving the face',()=>{
 const m=lip(),p=m.mesh.p=m.xyz.slice();
 const n=m.mesh.n=new Float32Array([.8,0,-.6,-.8,0,-.6,0,0,1]);
 const initial=n.slice(),fit=fitNormals(m,[1,1,1]);
 fit();
 assert.ok(n[2]+n[5]+n[8]>0);
 for(let i=0;i<n.length;i+=3)assert.ok(Math.abs(Math.hypot(...n.subarray(i,i+3))-1)<1e-6);
 assert.deepEqual(p,m.xyz);
 const corrected=n.slice();
 fit();
 assert.deepEqual(n,corrected);
 n.set(initial);
 fitNormals(m,[0,0,0])();
 assert.deepEqual(n,initial);
});
