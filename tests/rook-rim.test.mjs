import test from 'node:test';
import assert from 'node:assert/strict';
import {fitRim} from '../scripts/play/rook-rim.mjs';
import {facialResiduals} from '../scripts/play/rook-balance.mjs';

function studio(){
 const cameras=[0,35,90,180,-90,-35].map(a=>[a,256,1.551,.394]);
 const face={w:1536,h:1024,pixels:new Uint8ClampedArray(1536*1024*4)};
 for(let y=0;y<1024;y++){
  const i=y*1536*4;
  face.pixels.fill(99,i,i+1536*4);
  if(y<512)face.pixels.fill(186,i+1024*4,i+1536*4);
  else face.pixels.fill(44,i+512*4,i+1024*4);
 }
 const w=2048,h=2064,surface={w,h,pixels:new Uint8ClampedArray(4*w*h).fill(112)};
 const xyz=[[78,80,-10],[81,80,-10],[78,83,-9]];
 const mirror=xyz.map(([x,y,z])=>[-x,y,z]);
 const donor=[...xyz,...mirror].flatMap(v=>[...v,0,0,1,0,0]);
 const p=Float64Array.from([
  ...xyz.flat(),...mirror.flatMap(([x,y,z])=>[x-1,y+.5,z+.1]),
  1,49,88,2,49,88,1,50,88, // separate mouth interior
  103,115,7,105,115,7,103,117,7 // swept lock
 ],x=>x/836);
 const n=Float64Array.from(p,(_,i)=>Number(i%3===2));
 const panelUV=[];
 for(const start of [2,10,18,26]){
  for(const [x,y] of [[0,0],[3,0],[0,3]])panelUV.push((start+x+.5)/w,(2052+y+.5)/h,.7);
 }
 const m={p,n,headFaces:[0,1,2,3,4,5],panelUV,e:[0,0,0,0,0,0,-7,-7,-7,-10,-10,-10],fineLocks:9};
 const head={key:'arrival head rook',basis:[[1,0,0],[0,1,0],[0,0,1]],
  scale:[.836,.836,.836],pos:[-.005,1.484,.016],obj:{m}};
 return {head,surface,face,cameras,donor};
}

test('the ear attachment is paired while left and right swatches remain distinct',()=>{
 const {head,surface,face,cameras,donor}=studio(),m=head.obj.m;
 const before=structuredClone(m);
 const result=fitRim(head,surface,face,cameras,donor),after=head.obj.m;
 const {ears}=facialResiduals(m,after,donor,true);
 assert.deepEqual(m.p,before.p);
 assert.equal(ears.pairs,3);
 assert.ok(ears.before>1&&ears.after<1e-9);
 assert.equal(result.triangles,2);
 assert.ok(result.minAreaRatio>=.5&&result.minCosine>0);
 assert.deepEqual(after.p.slice(18,27),before.p.slice(18,27));
 assert.deepEqual(after.n.slice(18,27),before.n.slice(18,27));
 assert.notDeepEqual(after.p.slice(27),before.p.slice(27));
 assert.ok(after.n.every(Number.isFinite));
 const sample=(x,c=0)=>surface.pixels[(2052*surface.w+x)*4+c];
 assert.ok(sample(2)>112&&sample(10)<112);
 assert.equal(sample(18),112);
 assert.ok(sample(26)<112);
 assert.equal(sample(26,3),112);
 assert.equal(sample(30),112);
 assert.equal(surface.pixels[0],112);
 assert.deepEqual(after.panelUV.filter((_,k)=>k%3!==2),before.panelUV.filter((_,k)=>k%3!==2));
});

test('a different head or a missing swept hair atlas cannot receive the fitted material',()=>{
 const {head,surface,face,cameras,donor}=studio();
 assert.throws(()=>fitRim({...head,key:'arrival head kade'},surface,face,cameras,donor),/registered portrait/);
 head.obj.m.fineLocks=undefined;
 assert.throws(()=>fitRim(head,surface,face,cameras,donor),/registered portrait/);
});

test('an invalid lock island cannot overwrite adjacent material',()=>{
 const {head,surface,face,cameras,donor}=studio();
 head.obj.m.panelUV.fill(0,27);
 assert.throws(()=>fitRim(head,surface,face,cameras,donor),/Invalid swept hair island/);
 assert.equal(surface.pixels[0],112);
});
