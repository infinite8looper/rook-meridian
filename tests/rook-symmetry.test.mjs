import test from 'node:test';
import assert from 'node:assert/strict';
import {fitSymmetry,reflectSkin,skinPairs} from '../scripts/play/rook-symmetry.mjs';

function lids(){
 // Two donor copies per side. The fitted outer and inner layers come
 // in opposite order and the first corner occurs more than once.
 const donor=[32,32,-32,-32].flatMap(x=>[x,119,87,0,0,1,0,0]);
 const headFaces=[0,1,2,3,0,1];
 const depths=[87,88,87.9,86.8];
 const p=Float64Array.from(headFaces.flatMap(v=>[donor[v*8],119,depths[v]]),x=>x/836);
 const n=Float64Array.from(headFaces.flatMap(v=>v<2?[.6,0,.8]:[0,0,1]));
 const panelUV=Float64Array.from(headFaces.flatMap((v,i)=>[.1*i,.7,v<2?.4:.8]));
 return {donor,m:{p,n,panelUV,headFaces,faceEdges:[]}};
}

test('distinct lid layers reflect separately, including all copies at a UV seam',()=>{
 const {donor,m}=lids(),old=structuredClone(m);
 const {next,corners,before,after}=reflectSkin(m,donor);
 assert.deepEqual(m,old);
 assert.equal(corners,6);
 assert.ok(Math.abs(before.gapMM-.2)<1e-9&&before.normalDegrees>30&&before.blend>.39);
 assert.ok(after.gapMM<1e-10&&after.normalDegrees<1e-10&&after.blend===0);
 for(const [i,j] of [[0,9],[3,6],[12,9],[15,6]]){
  assert.equal(next.p[i+2],next.p[j+2]);
  assert.equal(next.n[i],-next.n[j]);
  assert.equal(next.panelUV[i],m.panelUV[i]);
  assert.equal(next.panelUV[i+1],m.panelUV[i+1]);
  assert.ok(Math.abs(next.panelUV[i+2]-.6)<1e-10);
 }
 assert.ok(836*(next.p[5]-next.p[2])>1);
});

test('refinement edges match even if the opposite edge was wound backwards',()=>{
 const {donor,m}=lids();
 donor.push(33,119,86,0,0,1,0,0,-33,119,86,0,0,1,0,0);
 m.headFaces=[6,7,6];m.faceEdges=[0,4,5,2];
 assert.deepEqual(skinPairs(m,donor),[[0,3],[3,0],[0,3]]);
 m.faceEdges.pop();
 assert.throws(()=>skinPairs(m,donor),/Missing facial edge/);
});

test('reject a missing layer instead of assigning one side twice',()=>{
 const {donor,m}=lids();
 m.headFaces[2]=3;
 assert.throws(()=>reflectSkin(m,donor),/Unpaired/);
});

test('only the neutral skin is sculpted and the two sides retain independent pigment',()=>{
 const xyz=[[34,125,91],[37,125,91],[34,129,93]];
 const points=xyz.concat(xyz.map(([x,y,z])=>[-x,y,z]));
 const donor=points.flatMap(p=>[...p,0,0,1,0,0]);
 const p=Float64Array.from([...points.flat(),1,2,3],x=>x/836);
 const n=Float64Array.from(p,(_,i)=>i%3===2?1:0);
 const w=2048,h=2064,panelUV=[];
 for(const start of [5,18])for(const [u,v] of [[0,0],[4,0],[0,4]])
  panelUV.push((start+u+.5)/w,(2051+v+.5)/h,.8);
 panelUV.push(.3,.4,.5);
 const m={p,n,panelUV:new Float64Array(panelUV),headFaces:[0,1,2,3,4,5]};
 const head={key:'arrival head rook',pos:[-.005,1.484,.016],scale:[.836,.836,.836],
  basis:[[1,0,0],[0,1,0],[0,0,1]],obj:{m}};
 const surface={w,h,pixels:new Uint8ClampedArray(4*w*h)};
 const face={w:1536,h:1024,pixels:new Uint8ClampedArray(1536*1024*4)};
 for(let y=0;y<512;y++)face.pixels.fill(140,4*y*1536,4*(y*1536+283));
 const cameras=[0,35,90,180,-90,-35].map(a=>[a,276.5,1.551,.394]);
 const stats=fitSymmetry(head,surface,face,cameras,donor);
 assert.equal(stats.triangles,2);
 assert.ok(stats.minCosine>.9&&stats.after.gapMM<1e-9);
 assert.ok(head.obj.m.p[2]<m.p[2]-.003);
 for(const field of ['p','n','panelUV'])assert.deepEqual(head.obj.m[field].slice(18),m[field].slice(18));
 assert.ok(surface.pixels[4*(2051*w+5)]>100);
 assert.equal(surface.pixels[4*(2051*w+18)],0);
 head.pos[0]=0;
 assert.throws(()=>fitSymmetry(head,surface,face,cameras,donor),/registered portrait/);
});
