import assert from 'node:assert/strict';
import test from 'node:test';
import {captureParts} from '../scripts/previews/parts.mjs';
import {apronRange,captureWorkers,checkApronJoin,checkApronFrames} from '../scripts/previews/apron.mjs';
import {verifyApron} from '../scripts/previews/haven.mjs';
import {scenes} from '../scripts/previews/scenes.mjs';

test('Hearth workers cover every game frame, with one shared exposure per join',()=>{
 const plan=captureWorkers(),workers=plan.filter(n=>n.startsWith('apron-'));
 const scene='hearth-east-apron',owner=Object.keys(captureParts).find(p=>captureParts[p].scenes?.includes(scene));
 assert.deepEqual(plan.filter(n=>!workers.includes(n)),Object.keys(captureParts).filter(n=>n!==owner));
 assert.equal(workers.length,3);
 const counts=Array(scenes[scene].motion.frames).fill(0);
 let end=1;
 for(const part of workers){
  const range=apronRange(part);
  assert.equal(range.start,end-1);
  assert.ok(range.end-range.start<=Math.ceil(counts.length/3)+1);
  for(let i=range.start;i<range.end;i++)counts[i]++;
  end=range.end;
 }
 assert.equal(end,counts.length);
 assert.equal(counts.filter(n=>n===2).length,2);
 assert.ok(counts.every(n=>n===1||n===2));
 assert.throws(()=>apronRange('apron-4'),/Unknown/);
});

test('Hearth checks the named video frame count even when ffprobe emits side data',()=>{
 const n=scenes['hearth-east-apron'].motion.frames;
 checkApronFrames({streams:[{nb_frames:String(n),side_data_list:[{}]}]});
 for(const value of [n-1,n+1,'N/A',undefined,n+',',n+' extra']){
  assert.throws(()=>checkApronFrames({streams:[{nb_frames:value}]}),/Hearth movie/);
 }
 assert.throws(()=>checkApronFrames({streams:[]}),/unknown frames/);
});

test('a changed picture or a large displaced edge fails the overlap check',()=>{
 const dark=Buffer.alloc(1000,10);
 checkApronJoin(dark,Buffer.alloc(1000,11));
 assert.throws(()=>checkApronJoin(dark,Buffer.alloc(1000,13)),/does not match/);
 assert.throws(()=>checkApronJoin(dark,Buffer.from(dark).fill(24,0,12)),/does not match/);
 assert.throws(()=>checkApronJoin(dark,dark.subarray(1)),/Incompatible/);
});

test('Hearth requires the entire performance even across repeated frames',()=>{
 const takes=[
  {start:-13,cast:[1,2,3,4],speakers:[1,2],reader:['waiting'],lines:[1,2,3,4]},
  {stop:true,cast:[3,4,5,6],speakers:[2],reader:['waiting'],lines:[4,5,6,7,8]},
  {end:25,door:3.5,cast:[6,7,8],speakers:[2,3],reader:['reading','signed'],lines:[8,9,10,11,12]}
 ];
 assert.match(verifyApron(takes),/twelve/);
 assert.throws(()=>verifyApron(takes.slice(1)),/Incomplete/);
 assert.throws(()=>verifyApron(takes.toReversed()),/Incomplete/);
 assert.throws(()=>verifyApron(takes.map(s=>({...s,stop:false}))),/Incomplete/);
 assert.throws(()=>verifyApron(takes.map(s=>({...s,lines:s.lines.filter(n=>n!==6)}))),/Incomplete/);
});
