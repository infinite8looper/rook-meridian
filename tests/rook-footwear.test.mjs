import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';
import {fitNeutralRook} from '../scripts/play/rook-neutral-shape.mjs';
import {rookMaterials} from '../scripts/play/rook-neutral-materials.mjs';
import {trouserPockets} from '../scripts/play/rook-pockets.mjs';
import {hems} from '../scripts/play/rook-hems.mjs';
import {modelPoint} from '../scripts/play/studio-volume.mjs';

import {fitFootwear,bootLeather} from '../scripts/play/rook-footwear.mjs';
function standing(){
 const {run}=game({startFree:false});
 const draws=run(`(()=>{
  const draws=[];
  renderer.mesh=(key,build,pos,scale,basis)=>{
   if(!/arrival (boot |trouser seat)/.test(key))return;
   const m=typeof build==='function'?build():build;
   draws.push({key,pos,scale:Array.isArray(scale)?scale:[scale,scale,scale],basis,obj:{m}});
  };
  arrivalActor(hearthRestActor('rook'),0);
  return draws;
 })()`);
 assert.equal(draws.length,3);
 rookMaterials(draws);
 fitNeutralRook(draws,true);
 const pants=draws.find(d=>d.key.includes('trouser seat'));
 trouserPockets(pants);
 hems(draws);
 return draws.filter(d=>d!==pants);
}
test('the two boot shells close at the heel, toe, ankle and sole without open edges',()=>{
 const boots=standing();
 fitFootwear(boots);
 for(const d of boots){
  const m=d.obj.m;
  assert.equal(m.swatch,'leather');
  assert.equal(m.e.length,109530);
  for(const k of ['p','n','c','e','panelUV','uv']){
   assert.equal(m[k].length,m.e.length*(k==='uv'?2:k==='e'?1:3));
   assert.ok(m[k].every(Number.isFinite));
  }
  const count=13*42*2+40+42;
  const edges=new Set();
  const key=i=>m.p.subarray(i,i+3).join(',');
  let ground=Infinity;
  for(let i=0;i<count*9;i+=9){
   for(let k=0;k<9;k+=3){
    const a=key(i+k),b=key(i+(k+3)%9);
    assert.notEqual(a,b);
    assert.ok(!edges.has(a+'/'+b));
    if(!edges.delete(b+'/'+a))edges.add(a+'/'+b);
    ground=Math.min(ground,modelPoint(d,i+k,[])[1]);
   }
  }
  assert.equal(edges.size,0);
  assert.ok(Math.abs(ground-2)<.001);
 }
});

test('reject incomplete or already rebuilt pairs without changing the first donor',()=>{
 const [left,right]=standing(),before=left.obj.m;
 assert.throws(()=>fitFootwear([left,left]),/both standing/);
 right.obj.m.swatch='leather';
 assert.throws(()=>fitFootwear([left,right]),/fitted boot/);
 assert.equal(left.obj.m,before);
});

test('the leather atlas is reproducible with distinct hides for each boot',()=>{
 const {pixels,w,h}=bootLeather();
 assert.equal(pixels.length,w*h*4);
 assert.ok(pixels.every((v,i)=>i%4!==3||v===255));
 assert.ok(pixels.some((v,i)=>i<pixels.length/2&&v!==pixels[i+pixels.length/2]));
 assert.ok(new Set(pixels).size>65);
 const second=bootLeather().pixels;
 assert.ok(pixels.every((v,i)=>v===second[i]));
});
