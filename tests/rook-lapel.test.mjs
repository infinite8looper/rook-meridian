import {test} from 'node:test';
import assert from 'node:assert/strict';
import {outfit} from '../scripts/play/rook-lapel.mjs';

const samples=[[1536,1024],[1086,1448],[2172,724]].map(([w,h])=>({w,h,pixels:new Uint8Array(4*w*h).fill(103)}));
function patch(name,tag=0){
 const p=Float64Array.of(.02,.02,.032,.01,.01,.01,.01,.01,.018);
 const m={p,e:[tag,tag,tag],panelUV:new Float32Array(9),swatch:'rear'};
 return {key:'fitting arrival '+name,scale:[.94,1,1],pos:[.1,1.342,.05],
   basis:[[0,-1,0],[1,0,0],[0,0,1]],obj:{m}};
}

test('the leather, shirt and sleeve islands retain their geometry and leave bare skin and hardware alone',()=>{
 const pieces=[patch('uniform rook bar'),patch('binding rook',-4.25),patch('forearm rook1 rolled'),
  patch('sleeve rook1 booth'),patch('forearm rook-1 booth'),patch('uniform rook bar',-6)];
 const wrist=patch('forearm rook1 rolled wrist'),prior=wrist.obj.m;
 const before=pieces.map(d=>d.obj.m);
 const tile=outfit([...pieces,wrist],...samples);
 assert.equal(prior,wrist.obj.m);
 for(const [i,d] of pieces.entries()){
  const {p,panelUV,swatch}=d.obj.m;
  assert.equal(p,before[i].p);
  assert.equal(swatch,'coat');
  assert.ok(panelUV.every(t=>t>=0&&t<=1));
  assert.ok(before[i].panelUV.every(t=>t===0));
  for(let k=0;k<9;k+=3){
   if(i===5){assert.equal(panelUV[k+2],0);continue}
   assert.ok(panelUV[k+2]>0);
   const x=Math.floor(panelUV[k]*tile.w),y=Math.floor(panelUV[k+1]*tile.h);
   const pos=(y*tile.w+x)*4;
   const value=tile.pixels[pos];
   // Inner sleeves blend up to 87% of a 14% darker backing.
   if(i===3||i===4)assert.ok(value>=90&&value<103);
   else assert.equal(value,103);
   assert.deepEqual([...tile.pixels.subarray(pos,pos+4)],[value,value,value,255]);
  }
 }
});

test('a malformed fitted panel or swatch cannot spill into the next texture island',()=>{
 const d=patch('uniform rook bar');
 assert.throws(()=>outfit([d],null),/studio swatches/);
 d.obj.m.p[2]=Infinity;
 assert.throws(()=>outfit([d],...samples),/coordinates/);
 d.obj.m.p[2]=10;
 assert.throws(()=>outfit([d],...samples),/patch/);
});
