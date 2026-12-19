import test from 'node:test';
import assert from 'node:assert/strict';
import {refineProfile,observeSkin,profileObservations,finishSkin} from '../scripts/play/rook-profile.mjs';

test('both profiles share one bridge, mirrored normals and the original hair',()=>{
 const tri=[[0,105,114],[4,105,113],[4,108,112]];
 const corners=tri.concat(tri.map(([x,y,z])=>[-x,y,z]),[[5,106,114]]);
 const p=Float64Array.from(corners.flat(),x=>x/836);
 const n=Float64Array.from(p,(_,i)=>i%3===2?1:0);
 const m={headFaces:[0,1,2,0,3,4],p,n},head={obj:{m}};
 const stats=refineProfile(head);
 assert.equal(stats.triangles,2);
 assert.ok(stats.minCosine>.95);
 const q=head.obj.m;
 assert.ok(q.p[2]>p[2]+.001);
 for(let i=0;i<9;i+=3){
  assert.equal(q.p[i],p[i]);
  assert.equal(q.p[i+2],q.p[i+11]);
  assert.ok(Math.abs(q.n[i]+q.n[i+9])<1e-14);
  assert.equal(q.n[i+1],q.n[i+10]);
  assert.equal(q.n[i+2],q.n[i+11]);
  assert.ok(Math.abs(Math.hypot(...q.n.slice(i,i+3))-1)<1e-12);
 }
 assert.equal(q.n[0],0);
 assert.deepEqual(q.p.slice(18),p.slice(18));
 assert.deepEqual(q.n.slice(18),n.slice(18));
});

test('calibration subtracts four rendered samples in the correct portrait cell',()=>{
 const face={w:1536,h:1024,pixels:new Uint8ClampedArray(1536*1024*4)};
 const cameras=[0,35,90,180,-90,-35].map(a=>[a,270,1.5,.4]);
 for(let i=0;i<6;i++)face.pixels.set([90+i,50,0],4*(1536*512*Math.floor(i/3)+512*(i%3)));
 const render=([subject],yaw,w,h,cy,field,cx,pitch,roll,depth)=>{
  assert.equal(subject,'head');
  assert.deepEqual([w,h,cx,cy,field,pitch,roll,depth],[1024,1024,540,1.5,.4,0,0,true]);
  const pixels=new Uint8ClampedArray(w*h*4);
  for(const [k,i] of [0,4,4096,4100].entries())pixels.set([10*k,60,90,255],i);
  return {pixels,depth:new Float32Array(w*h)};
 };
 const frames=profileObservations('head',face,cameras,render);
 assert.equal(frames.length,5);
 assert.deepEqual(frames.map(f=>f.error[0]),[75,76,77,79,80]);
 assert.equal(frames[0].error[1],-10);
 assert.equal(frames[0].error[2],-90);
 assert.equal(frames[0].error[3],0);
 cameras[0][4]=1;
 assert.throws(()=>profileObservations('head',face,cameras,render),/level/);
});

function diagnostic(){
 return {sin:0,cos:1,cx:256,cy:1550,scale:1,depth:new Float32Array(1024*1024),
  error:new Float32Array(512*512*3)};
}

test('occluders, backfaces, offscreen points and high contrast outliers contribute nothing',()=>{
 const frame=diagnostic(),rgb=[];
 const read=(nx=0,nz=1)=>observeSkin(frame,0,1550,0,nx,0,nz,rgb);
 const at=512*1024+512;
 for(const [i,offset] of [255*512+255,255*512+256,256*512+255,256*512+256].entries())
  frame.error.set([i*4,-1,10],3*offset);
 assert.equal(read(),0);
 frame.depth[at]=1/7.995;
 assert.equal(read(),0);
 frame.depth[at]=1/8;
 assert.equal(read(),1);
 assert.deepEqual(rgb,[6,-1,10]);
 assert.equal(read(1,0),0);
 assert.equal(read(0,-1),0);
 assert.equal(observeSkin(frame,256,1550,0,0,0,1,rgb),0);
 frame.error.fill(93);
 assert.equal(read(),0);
});

test('one shared texture is changed only on visible, weighted skin with no alpha edits',()=>{
 const w=14,h=2060,surface={w,h,pixels:new Uint8ClampedArray(w*h*4).fill(100)};
 const p=Float64Array.from([5,66,84,8,66,84,5,69,84],v=>v/836);
 const n=Float64Array.from(p,(_,i)=>i%3===2?1:0);
 const panelUV=[[3,2051],[6,2051],[3,2054]].flatMap(([x,y])=>[(x+.5)/w,(y+.5)/h,.9]);
 const head={obj:{m:{p,n,panelUV,headFaces:[0,1,2]}}};
 const frame=diagnostic();
 frame.error.fill(18);
 assert.equal(finishSkin(head,surface,[frame]),0);
 frame.depth.fill(1/7.9);
 assert.ok(finishSkin(head,surface,[frame])>0);
 const at=4*(2051*w+3);
 assert.ok(surface.pixels[at]>100);
 assert.equal(surface.pixels[at+3],100);
 assert.equal(surface.pixels[at-8],100);
 assert.equal(frame.error[0],18);
});
