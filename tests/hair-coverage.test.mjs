import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveCoverage,visibleHair} from '../scripts/play/hair-coverage.mjs';

test('the hair study resolves linear light and straight alpha in independent rectangular tiles',()=>{
 const data=new Uint8ClampedArray(8*4*4);
 for(let y=0;y<4;y++)for(let x=0;x<8;x++){
  const i=(y*8+x)*4;
  data.set([255,0,0,0],i);
  if(x<2)data.set(y%2?[255,255,255,255]:[0,0,0,255],i);
  if(x===2&&y===0)data.set([14,162,80,255],i);
  if(x>5&&y>1)data.set([210,33,16,128],i);
 }
 const out=resolveCoverage(data,4,2,2);
 assert.deepEqual([...out.slice(0,12)],[188,188,188,255,14,162,80,64,0,0,0,0]);
 assert.deepEqual([...out.slice(-4)],[210,33,16,128]);
 assert.equal(resolveCoverage(out,4,2,1),out);
 assert.throws(()=>resolveCoverage(data,3,2,2),/grid/);
});

test('hair coverage excludes hidden or empty samples at every density',()=>{
 const parts=[{layer:'hair'},{layer:'base'}];
 for(const n of [1,2,4]){
  const ids=new Uint16Array(6*n*n),depth=new Float32Array(ids.length);
  depth.fill(1);
  for(let y=0;y<2*n;y++)for(let x=0;x<3*n;x++){
   const i=y*3*n+x;
   if(y<n&&x<n)depth[i]=0;
   if(x>=n&&x<2*n)ids[i]=1;
   if(x>=2*n&&y>=n&&x!==2*n)depth[i]=0;
  }
  assert.deepEqual([...visibleHair(parts,ids,depth,3,2,n)],[0,0,1,1,0,1/n]);
  assert.throws(()=>visibleHair(parts,ids,depth,3,1,n),/buffer/);
 }
});
