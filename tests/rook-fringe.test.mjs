import test from 'node:test';
import assert from 'node:assert/strict';
import {dressFringe,verifyLocks} from '../scripts/play/rook-fringe.mjs';

test('a turned or flattened triangle halts fitting, even if its neighbours are intact',()=>{
 const p=[0,0,0,1,0,0,0,1,0];
 verifyLocks(p,p,0);
 for(const y of [-1,0]){
  const q=[...p];q[7]=y;
  assert.throws(()=>verifyLocks(p,q,0),/Reversed hair/);
 }
});

test('the part turns above the temple, preserves face geometry and retains every other fabric sample',()=>{
 const atlas={w:2048,h:2048,pixels:new Uint8ClampedArray(2048*2048*4).fill(27)};
 const face={w:1536,h:1024,pixels:new Uint8ClampedArray(1536*1024*4)};
 // Use independent colours on either side to catch mirrored material.
 for(let y=0;y<1024;y++)for(let x=0;x<1536;x++){
  const k=(y*1536+x)*4;
  face.pixels[k]=x>=1024&&y<512?177:x>=512&&x<1024&&y>=512?224:95;
  face.pixels[k+3]=255;
 }
 const cameras=[0,35,90,180,-90,-35].map(a=>[a,256,1.551,.394]);
 const p=Float64Array.from([
   0,42,99,1,42,99,0,43,99, // Protected face
   -39,151,92,-38,151,92,-39,152,92, // Short fringe
   95,133,-16,95,134,-16,95,133,-15, // +X
   -95,133,-16,-95,133,-15,-95,134,-16 // -X
 ],v=>v/836);
 const n=Float64Array.from(p,(_,k)=>k%3===2?1:0);
 const m={p,n,e:[0,0,0,...Array(9).fill(-10)],fineLocks:9,swatch:'face',panelUV:new Float32Array(36).fill(.25)};
 const head={key:'arrival head rook',basis:[[1,0,0],[0,1,0],[0,0,1]],scale:[.836,.836,.836],pos:[-.005,1.484,.016],obj:{m}};
 const placket={obj:{m:{swatch:'face',panelUV:Float32Array.of(.1,.33,.5)}}};
 const other={obj:{m:{swatch:'coat',panelUV:Float32Array.of(.1,.37,.5)}}};
 const prior=structuredClone({m,placket,other});
 const draws=[head,placket,other];
 assert.throws(()=>dressFringe(draws,head,atlas,face,cameras.slice(1)),/settled Rook/);
 dressFringe(draws,head,atlas,face,cameras);
 const next=head.obj.m;
 for(const key of ['p','n'])assert.deepEqual(next[key].slice(0,9),prior.m[key].slice(0,9));
 assert.ok(next.p[9]<prior.m.p[9]);
 assert.ok(next.p[10]>prior.m.p[10]);
 assert.equal(atlas.pixels.length,4*atlas.w*atlas.h);
 assert.ok(atlas.h>2048&&atlas.h<=8192);
 assert.ok(atlas.pixels.subarray(0,2048*2048*4).every(x=>x===27));
 assert.equal(next.panelUV[1]*atlas.h,512);
 assert.equal(placket.obj.m.panelUV[1]*atlas.h,prior.placket.obj.m.panelUV[1]*2048);
 assert.deepEqual(other,prior.other);
 for(let i=9;i<next.p.length;i+=3){
  const u=next.panelUV[i]*atlas.w,v=next.panelUV[i+1]*atlas.h;
  assert.ok(u>=.5&&u<=2047.5&&v>=2048.5&&v<=atlas.h-.5);
  const at=4*(Math.floor(v)*atlas.w+Math.floor(u));
  assert.equal(atlas.pixels[at+3],255);
  if(i>=18)assert.equal(atlas.pixels[at],i<27?177:224);
 }
});
