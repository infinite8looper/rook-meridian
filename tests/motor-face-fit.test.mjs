import assert from 'node:assert/strict';
import test from 'node:test';
import {oralAudit} from '../scripts/play/motor-folds.mjs';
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
test('looking down separates both rims along the globe without pulling the corner',()=>{
 const m=lip();
 m.xyz=new Float64Array([.032,1.615,.103,.032,1.605,.103,.046,1.610,.103]);
 m.blink.set([1,-.1,.02]);
 // No triangle bridges the aperture between the two margins.
 m.mesh.castIndex=[];
 m.mouth.fill(0);
 const relax=fitFace(m),close=.0097*.78;
 const p=m.xyz.slice();
 for(let j=0;j<9;j+=3)p[j+1]-=close*m.blink[j/3];
 const before=p.slice();
 relax(p,rest,close,1);
 assert.ok(p[1]-before[1]>.001&&before[4]-p[4]>.001);
 assert.ok(Math.abs(p[1]+p[4]-before[1]-before[4])<.0002);
 assert.deepEqual(p.slice(6),before.slice(6));
 for(const j of [0,3]){
  const depth=q=>q[j+2]+(q[j+1]-1.61)**2/(2*.016);
  assert.ok(Math.abs(depth(p)-depth(before))<1e-8);
 }
 assert.ok(m.lidShade>.35&&m.lidShade<.55);
 // The rig removes the glance contribution entirely at peak blink.
 const blink=before.slice();
 relax(blink,rest,.0097,0);
 assert.deepEqual(blink,before);
 assert.equal(m.lidShade,1);
});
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

test('oral audit distinguishes hidden contacts from arch, lining and tongue breakthroughs',()=>{
 const wall=z=>[-.01,-.01,z,.01,-.01,z,0,.01,z];
 const tooth=x=>[x,0,-.004,x+.001,0,-.001,x,.002,-.004];
 const xyz=[...wall(0),...wall(-.002),...tooth(-.002),...tooth(.002),...tooth(.001),...tooth(-.001)];
 const p=xyz.slice(),mesh={p,castIndex:Array.from({length:18},(_,i)=>i)};
 const meta={joints:{'face-13':[0,0,0]}};
 const check=oralAudit({meta,xyz,mesh},i=>['head','head','mouth-upper','mouth-lower','mouth','mouth-tongue'][Math.floor(i/3)]);
 assert.deepEqual(check(),[0,0,0,0]);
 p[23]=.001;
 assert.deepEqual(check(),[1,0,0,0]);
 p[32]=.001;
 assert.deepEqual(check(),[1,1,0,0]);
 p[23]=-.001;
 assert.deepEqual(check(),[0,1,0,0]);
 p[41]=.001;
 assert.deepEqual(check(),[0,1,1,0]);
 p[50]=.001;
 assert.deepEqual(check(),[0,1,1,1]);
});

test('rounding advances the lips in skull space without pushing the teeth forward',()=>{
 const m=lip();
 m.meta={fine:true,joints:{'face-13':[0,1.543,.1]}};
 m.expression[2]=1;m.expression[5]=1;m.expression[8]=-1;
 m.oral=[0,3,0];
 const relax=fitFace(m);
 const sample=(amount,side=false)=>{
  m.rounding=amount;
  const p=m.xyz.slice(),f=side?[0,0,1,0,0,1,0,0,-1,0,0,0]:rest;
  if(side)for(let i=0;i<9;i+=3){p[i]=m.xyz[i+2];p[i+2]=-m.xyz[i]}
  relax(p,f,0);
  return p;
 };
 const face=sample(.48),profile=sample(.48,true);
 // The upper margin moves less than the lower one. Advancing it
 // by the old 5.76 mm left a pointed tip in the profile camera.
 const advance=face[2]-m.xyz[2];
 assert.ok(advance>.0035&&advance<.004);
 assert.ok(Math.abs(face[8]-m.xyz[8]-.0072)<1e-6);
 assert.equal(profile[0],face[2]);
 assert.equal(profile[6],face[8]);
 assert.deepEqual(face.slice(3,6),m.xyz.slice(3,6));
 assert.deepEqual(sample(0),m.xyz);
 assert.deepEqual(sample(.48),face);
});

test('rounded vowels lift the lower lip on either side of the opening',()=>{
 const m=lip();
 m.meta={fine:true,joints:{'face-13':[0,1.543,.1]}};
 m.mesh.castIndex=[];
 m.xyz=new Float64Array([-.012,1.537,.096,0,1.537,.096,.012,1.537,.096]);
 m.mouth=[1,1,1];
 m.expression.set([0,0,-1,0,0,-1,0,0,-1]);
 const relax=fitFace(m);
 const sample=round=>{
  m.rounding=round;
  const p=m.xyz.slice();
  relax(p,rest,0);
  return p;
 };
 const full=sample(.48),half=sample(.24);
 assert.ok(full[1]-full[4]>.001,'curved lower margin');
 assert.ok(full[0]>m.xyz[0]&&full[6]<m.xyz[6]);
 assert.equal(full[1],full[7]);
 assert.equal(full[0],-full[6]);
 for(let i=0;i<full.length;i++)assert.ok(Math.abs(half[i]-(full[i]+m.xyz[i])/2)<1e-8);
 assert.deepEqual(sample(0),m.xyz);
});
