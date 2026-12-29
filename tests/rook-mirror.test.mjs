import test from 'node:test';
import assert from 'node:assert/strict';
import {crossing,matchSurface,reflectedDepth,shapeCheeks} from '../scripts/play/rook-mirror.mjs';

function donor(){
 const square=[[9,42,98],[12,42,98],[12,46,98.4],[9,46,98]];
 const p=[],uv=[],panelUV=[],n=[],c=[],e=[];
 for(const side of [-1,1]){
  for(const index of side<0?[0,2,1,0,3,2]:[0,1,3,1,2,3]){
   const [x,y,z]=square[index];
   p.push(side*x/836,y/836,z/836);
   uv.push(index,side);panelUV.push(index,side,.94);
   n.push(0,0,1);c.push(.3,.2,.1);e.push(0);
  }
 }
 return {key:'arrival head rook',scale:[.836,.836,.836],obj:{m:{
  p,n,c,e,uv,panelUV,headFaces:e.map((v,i)=>i),speechShape:[.01],swatch:'face'
 }}};
}

test('each side gets the same interior surface even with opposite diagonals and separate UVs',()=>{
 const head=donor(),old=head.obj.m,copy=structuredClone(old);
 const stats=matchSurface(head);
 assert.equal(stats.triangles,8);
 assert.equal(stats.split,4);
 assert.ok(stats.minCosine>.99);
 assert.ok(stats.gapMM>.19&&stats.gapMM<.21);
 assert.deepEqual(old,copy);
 const m=head.obj.m;
 assert.equal(m.p.length,72);
 for(let i=0;i<24;i++){
  const side=Math.sign(m.p[3*i]);
  assert.equal(m.uv[2*i+1],side);
  assert.equal(m.panelUV[3*i+1],side);
  assert.equal(m.panelUV[3*i+2],.94);
 }
 assert.deepEqual(m.speechShape,[]);
 assert.throws(()=>matchSurface(head),/frozen/);
});

test('parallel, exterior and folded crossings fail before replacing the donor',()=>{
 const a=[0,0,0],b=[1,0,0];
 assert.throws(()=>crossing(a,b,[0,1,0],[1,1,0]),/Invalid/);
 assert.throws(()=>crossing(a,b,[2,1,0],[2,-1,0]),/Invalid/);
 assert.throws(()=>crossing(a,b,[.5,1,3],[.5,-1,3]),/Folded/);
 const head=donor(),before=head.obj.m;
 before.p[0]*=.9;
 assert.throws(()=>matchSurface(head),/diagonal/);
 assert.equal(before,head.obj.m);
 head.jaw=.3;
 assert.throws(()=>matchSurface(head),/frozen/);
});

test('the cheek bend pairs positions and normals without moving the mouth or hair',()=>{
 const head=donor(),m=head.obj.m;
 for(let i=0;i<12;i++){
  const sign=Math.sign(m.p[3*i]);
  m.p[3*i]+=sign*58/836;m.p[3*i+1]+=60/836;m.p[3*i+2]-=58/836;
  m.n[3*i]=sign*.6;m.n[3*i+2]=.8;
 }
 m.p.push(.073,.12,.05);m.n.push(0,1,0);
 shapeCheeks(head);
 const {p,n}=head.obj.m;
 assert.ok(p[0]>m.p[0]);
 assert.equal(p[0],-p[18]);
 assert.equal(n[0],-n[18]);
 assert.equal(n[1],n[19]);
 assert.equal(n[2],n[20]);
 assert.deepEqual(p.slice(-3),m.p.slice(-3));
 const lips=donor(),original=lips.obj.m.p;
 shapeCheeks(lips);
 assert.deepEqual(lips.obj.m.p,original);
});

test('the face split keeps the hair only lighting boundary on the original fine strands',()=>{
 const head=donor(),base=head.obj.m;
 base.fineLocks=15;
 const widths={p:3,n:3,c:3,e:1,uv:2,panelUV:3};
 for(const [key,width] of Object.entries(widths)){
  base[key].push(...Array.from({length:6*width},(_,i)=>i+10));
 }
 matchSurface(head);
 const m=head.obj.m;
 assert.equal(m.fineLocks,27);
 for(const [key,width] of Object.entries(widths)){
  assert.deepEqual([...m[key].slice(24*width)],base[key].slice(12*width));
  assert.deepEqual([...m[key].slice(m.fineLocks*width)],base[key].slice(base.fineLocks*width));
 }
});

test('the depth check distinguishes missing coverage from depth disagreements',()=>{
 const head=donor(),size=1536;
 head.pos=[-.005,1.484,.016];
 const depth=new Float32Array(size*size);
 const render=([draw],yaw,width,height,cy,field,axis,pitch,roll,measure)=>{
  assert.equal(draw.obj.m.p.length,36);
  assert.equal(width,size);
  assert.equal(height,size);
  assert.equal(axis,width/2-.005*width/field);
  assert.ok(measure);
  return {depth};
 };
 assert.throws(()=>reflectedDepth(head,12,render),/Invalid skin depth/);
 depth[0]=depth[1]=depth[2]=depth[size-1]=.125;
 depth[size-2]=.126;
 const report=reflectedDepth(head,12,render);
 assert.equal(report.pairs,2);
 assert.equal(report.unpaired,1);
 assert.equal(report.overMicron,1);
 assert.ok(report.maxMM>60&&report.maxMM<65);
});
