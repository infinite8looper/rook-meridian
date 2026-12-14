import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../scripts/previews/frostline.js',import.meta.url),'utf8');
const measure=runInNewContext(source+'\nfrostlineProjection');
function sample({lines=1100,contacts=20,wash=0,brightness=30}={}){
 const field=new Uint8ClampedArray(40000);
 for(let i=0;i<lines;i++)field[4*i+3]=brightness;
 const ink=field.slice();
 for(let i=0;i<contacts;i++)ink[4*(9999-i)+3]=90;
 for(let i=3;i<ink.length;i+=4)ink[i]=Math.max(ink[i],wash);
 return measure(ink,field);
}
test('a lit cockpit net spanning 11% of the frame leaves sparse wireframe returns',()=>{
 const stats=sample();
 assert.equal(stats.fieldPixels,1100);
 assert.equal(stats.wireCoverage,.002);
 assert.equal(stats.returnPixels,20);
});
test('neither the net nor a contact by itself passes opening projection checks',()=>{
 assert.throws(()=>sample({lines:0}),/missing/);
 assert.throws(()=>sample({contacts:0}),/missing/);
});
test('a continuous wash, dense returns or a blinding field fail the capture',()=>{
 for(const options of [{wash:12},{wash:120},{contacts:1000},{brightness:255}])
  assert.throws(()=>sample(options),/obscures/);
});
