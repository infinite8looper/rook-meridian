import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

test('rear glass warms once per plate, yielding between the label and wire masks',async()=>{
 const run=game();
 await run(`(async()=>{
  const jobs=[],marks=[],fit=cockpitFit(ship()),im={naturalWidth:1600,decode:async()=>marks.push('decode')};
  globalThis.requestIdleCallback=fn=>jobs.push(fn);
  windshieldMask=image=>{windshieldMasks.set(image,true);marks.push('glass')};
  projectorMask=frame=>{if(!frame.aft||frame.im!==im||frame.fit!==fit)throw Error('Wrong seat');projectorMasks.set(frame.im,true);marks.push('shell')};
  const pending=prepareRearGlass(im,fit);
  await prepareRearGlass(im,fit);
  if(jobs.length!==1||marks.join()!=='decode')throw Error('Repeated or eager work');
  jobs.shift()();await Promise.resolve();
  if(jobs.length!==1||marks.join()!=='decode,glass')throw Error('Masks ran together');
  jobs.shift()();await pending;await prepareRearGlass(im,fit);
  if(jobs.length||marks.join()!=='decode,glass,shell')throw Error('Redundant mask');
 })()`);
});

test('a failed decode or a pilot leaving during preparation releases the pending plate',async()=>{
 const run=game();
 assert.ok(await run(`(async()=>{
  const fit=cockpitFit(ship()),im={naturalWidth:1440,decode:async()=>{throw Error('No image')}};
  await prepareRearGlass(im,fit);
  if(rearGlassPending.has(im))return false;
  im.decode=async()=>{};
  globalThis.requestIdleCallback=fn=>{p=null;fn()};
  await prepareRearGlass(im,fit);
  return !rearGlassPending.has(im)&&!windshieldMasks.has(im)&&!projectorMasks.has(im);
 })()`));
});
