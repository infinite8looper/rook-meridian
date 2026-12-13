import test from 'node:test';
import assert from 'node:assert/strict';
import {compareDoor,door51} from '../scripts/compare-door.mjs';

test('each crop retains its own detail even when exposure improves elsewhere',()=>{
 const take=structuredClone(door51);
 assert.deepEqual(compareDoor(take),[]);
 const {sleeve,buckle}=take.materials;
 buckle.film=buckle.painting;
 // Measurements from the previous, darker sleeve in door50.
 sleeve.film=[73.1,22.4,6.3];
 assert.deepEqual(compareDoor(take).map(s=>s.split(' · ').slice(0,2)),[
  ['sleeve','light'],['sleeve','local detail']
 ]);
 assert.deepEqual(compareDoor(door51,take).map(s=>s.split(' · ')[0]),['buckle','buckle','buckle']);
});

test('excess sharpening and contrast are also departures from the artwork',()=>{
 const take=structuredClone(door51),{yard}=take.materials;
 yard.film[1]+=8;
 yard.film[2]+=3;
 assert.equal(compareDoor(take).length,2);
});

test('moved, missing and invalid samples require inspection',()=>{
 for(const edit of [
  m=>delete m.face,m=>m.bench.frame++,m=>m.jacket.rect[1]++,
  m=>m.hair.film[2]=null,m=>m.sash.painting[0]++
 ]){
  const take=structuredClone(door51);
  edit(take.materials);
  assert.throws(()=>compareDoor(take),assert.AssertionError);
 }
});
