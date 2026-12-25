import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';

// Some phones have no OES_standard_derivatives or EXT_shader_texture_lod.
// One unchecked use stops the whole hull shader, and the game never starts.
test('every shader checks for the gradient extensions before using them',async()=>{
 const src=new URL('../src/',import.meta.url);let found=0;
 for(const name of (await readdir(src)).filter(name=>name.endsWith('.js'))){
  const lines=(await readFile(new URL(name,src),'utf8')).split('\n');
  lines.forEach((line,i)=>{
   for(const {index} of line.matchAll(/\b(?:fwidth|dFdx|dFdy|texture2DGradEXT|texture2DLodEXT)\s*\(/g)){
    found++;
    const start=line.lastIndexOf('this.planetGradients?',index);
    assert.ok(start>=0,`src/${name}:${i+1} uses a gradient without a fallback`);
    // The use has to sit in the first branch of that choice.
    const quote=line[start+'this.planetGradients?'.length];
    assert.ok(line.indexOf(quote,start+'this.planetGradients?'.length+1)>index,`src/${name}:${i+1} is outside the checked branch`);
   }
  });
 }
 assert.ok(found>=4);
});
