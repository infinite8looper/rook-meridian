import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

// Each channel is independent. Better exposure cannot excuse lost texture.
// The tolerances absorb small differences in browser video decoding.
const channels=[['light',2],['contrast',2],['local detail',.4]];
const read=file=>JSON.parse(readFileSync(file,'utf8'));
export const door51=read(new URL('./art/door51.json',import.meta.url));

export function compareDoor(current,previous=door51){
 const flags=[];
 for(const take of [previous,current]){
  assert.ok(take.receipt,'Missing browser capture receipt');
  assert.deepEqual(Object.keys(take.materials).sort(),Object.keys(door51.materials).sort(),'Different set of crops');
 }
 for(const [key,old] of Object.entries(previous.materials)){
  const crop=current.materials[key];
  assert.equal(crop.frame,old.frame,key+' frame changed');
  assert.deepEqual(crop.rect,old.rect,key+' crop moved');
  for(const {film,painting} of [old,crop]){
   for(const triplet of [film,painting])
    assert.ok(triplet?.length===3&&triplet.every(n=>Number.isFinite(n)&&n>=0&&n<=255),key+' has invalid samples');
  }
  channels.forEach(([label,margin],i)=>{
   const target=old.painting[i],before=old.film[i],after=crop.film[i];
   assert.ok(Math.abs(crop.painting[i]-target)<.1,key+' painting changed');
   if(Math.abs(after-target)>Math.abs(before-target)+margin)
    flags.push(key+' · '+label+' · '+before.toFixed(2)+' → '+after.toFixed(2)+' · painting '+target.toFixed(2));
  });
 }
 return flags;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [, ,file,base]=process.argv;
 assert.ok(file,'Usage: node scripts/compare-door.mjs current/stance.json [previous/stance.json]');
 const current=read(file),previous=base?read(base):door51;
 const flags=compareDoor(current,previous);
 console.log(previous.receipt+' → '+current.receipt);
 for(const flag of flags)console.log(flag);
 console.log(flags.length+' measurements moved further from the painting beyond tolerance. Inspect both cameras before approval.');
 if(flags.length)process.exitCode=1;
}
