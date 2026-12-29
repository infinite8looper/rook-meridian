import test from 'node:test';
import assert from 'node:assert/strict';
import {checkJaw,fitJaw} from '../scripts/play/rook-jaw.mjs';
import {pairLipEdges} from '../scripts/play/rook-balance.mjs';

function rig(){
 const cameras=[0,35,90,180,-90,-35].map(yaw=>[yaw,256,1.551,.394]);
 const face={w:1536,h:1024,pixels:new Uint8ClampedArray(1536*1024*4)};
 // Assign the two profiles different swatches. Shape symmetry must not
 // duplicate the scar or reverse the materials.
 for(let y=0;y<1024;y++){
  const i=y*1536*4;
  face.pixels.fill(121,i,i+1536*4);
  if(y<512)face.pixels.fill(174,i+1024*4,i+1536*4);
  else face.pixels.fill(206,i+512*4,i+1024*4);
 }
 const w=32,h=2060,surface={w,h,pixels:new Uint8ClampedArray(w*h*4).fill(19)};
 const panelUV=[];
 for(const start of [2,10,18,26]){
  for(const [u,v] of [[0,0],[3,0],[0,3]])panelUV.push((start+u+.5)/w,(2050+v+.5)/h,1);
 }
 const p=Float64Array.from([
  71,52,30,72,52,30,71,53,30,
  -71,52,30,-72,52,30,-71,53,30,
  0,32,107,4,32,107,0,34,107,
  5,22,94,6,22,94,5,23,94 // interior after the skin range
 ],v=>v/836);
 const n=Float64Array.from(p,(_,k)=>Number(k%3===2));
 const m={p,n,panelUV,headFaces:new Uint16Array(9)};
 const head={key:'arrival head rook',basis:[[1,0,0],[0,1,0],[0,0,1]],
  scale:[.836,.836,.836],pos:[-.005,1.484,.016],obj:{m}};
 return {head,surface,face,cameras};
}

test('jaw fit pairs cheek geometry, keeps distinct profile colours and protects other islands',()=>{
 const {head,surface,face,cameras}=rig(),before=head.obj.m,copy=structuredClone(before);
 const stats=fitJaw(head,surface,face,cameras),after=head.obj.m;
 assert.equal(stats.triangles,3);
 assert.deepEqual(before,copy);
 assert.ok(after.p[0]<before.p[0]);
 assert.notEqual(after.p[20],before.p[20]);
 for(let i=0;i<9;i++){
  const opposite=after.p[i+9]*(i%3===0?-1:1);
  assert.ok(Math.abs(after.p[i]-opposite)<1e-12);
 }
 for(let i=0;i<27;i+=3)assert.ok(Math.abs(Math.hypot(...after.n.slice(i,i+3))-1)<1e-9);
 for(const key of ['p','n'])assert.deepEqual(after[key].slice(27),before[key].slice(27));
 assert.deepEqual(after.panelUV,copy.panelUV);
 const sample=x=>surface.pixels[(2050*surface.w+x)*4];
 assert.deepEqual([2,10,18,26].map(sample),[174,206,121,19]);
 assert.equal(sample(1),174); // bilinear gutter
 assert.ok(surface.pixels.slice(0,2048*surface.w*4).every(v=>v===19));
});

test('unregistered or mirrored portrait rigs fail before changing the face',()=>{
 const {head,surface,face,cameras}=rig(),before=head.obj.m;
 cameras[2][0]=-90;
 assert.throws(()=>fitJaw(head,surface,face,cameras),/registered portrait/);
 assert.equal(head.obj.m,before);
});

test('a flipped, nonfinite or heavily compressed skin triangle fails the study',()=>{
 const p=[0,0,0,1,0,0,0,1,0];
 for(const y of [-1,0,.22,NaN]){
  const q=p.slice();q[7]=y;
  assert.throws(()=>checkJaw(p,q,p.length),/facial triangle/);
 }
});

test('curved lip vertices pair across UV seams, reversed donor edges and the midline',()=>{
 const donor=[-1,-2,1,2,-1].flatMap(x=>[x,40,104,0,0,1,0,0]);
 const p=Float64Array.from([
  -10,42,104,-20,42,104,-15,40,105,
  10,42,104,15.4,40.3,105,20,42,104,
  -15,40,105,-10,42,104,.1,40,104
 ],x=>x/836);
 const n=Float64Array.from(p,(_,i)=>Number(i%3===2));
 const headFaces=[0,1,5,2,6,3,7,4,8];
 const faceEdges=[0,1,3,2,4,1,0,2];
 const head={obj:{m:{p,n,headFaces,faceEdges}}};
 const {pairs,before,peak}=pairLipEdges(head,donor),q=head.obj.m.p;
 assert.equal(pairs,2);
 assert.ok(Math.abs(before-.5)<1e-9);
 assert.equal(peak(q),0);
 assert.equal(q[24],0);
 assert.deepEqual(q.slice(6,9),q.slice(18,21));
 assert.deepEqual(p.slice(0,6),q.slice(0,6));
 assert.ok(Math.abs(q[6]*836+15.2)<1e-9);
 assert.ok(head.obj.m.n.every(Number.isFinite));
 headFaces[4]=3;
 assert.throws(()=>pairLipEdges(head,donor),/Missing reflected lip edge/);
});
