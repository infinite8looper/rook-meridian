import test from 'node:test';
import assert from 'node:assert/strict';
import {studioMask} from '../scripts/play/check-standing.mjs';
import {pixelCounts} from '../scripts/play/score-layers.mjs';
import {standingBands,pairedOffsets} from '../scripts/play/standing-audit.mjs';

test('standing audit partitions the union in the camera plane, even with roll',()=>{
 const view={width:2,height:2,level:153,scale:1,rollSin:1,rollCos:0,mask:[1,1,0,0]};
 const rgba=new Uint8Array(16);
 rgba[3]=rgba[11]=255;
 const {feet,shins}=standingBands(view,rgba);
 assert.deepEqual(feet,{shared:1,extra:1,missing:0});
 assert.deepEqual(shins,{shared:0,extra:0,missing:1});
 assert.throws(()=>standingBands(view,rgba.slice(4)),/crop/);
});

test('standing offsets use only paired landmarks and preserve the direction of the error',()=>{
 const pairs=pairedOffsets([{name:'left ankle',dx:1,dy:7},
  {name:'left hip',dx:-2,dy:8},{name:'right hip',dx:0,dy:4}],.5);
 assert.deepEqual(pairs,{hip:{right:-2,down:12,heightDifference:8}});
});

test('native scoring penalizes missing and extra geometry and excludes empty background',()=>{
 const view={cell:[1,1,3,2],mask:[1,1,1,0,0,0]};
 const rgba=Uint8Array.from([
  25,26,27,255, 15,17,21,255, 0,0,0,0,
  5,7,9,255, 0,0,0,0, 0,0,0,0
 ]);
 const pixels=new Uint8Array(4*5*3);
 pixels.set([25,26,27,255, 16,18,15,255, 4,21,50,255],4*6);
 pixels.set([5,7,9,255],4*11);
 const result=pixelCounts(view,rgba,{pixels,w:5});
 assert.deepEqual(result,{shared:2,union:4,absolute:8,exact:1});
 assert.throws(()=>pixelCounts(view,rgba.slice(4),{pixels,w:5}),/frame size/);
 assert.throws(()=>pixelCounts(view,new Uint8Array(24),{pixels,w:5}),/No common/);
});

test('studio separation keeps enclosed grey costume details and respects the crop',()=>{
 const pixels=new Uint8Array(4*8*5).fill(115);
 for(const y of [1,2,3])for(const x of [3,4,5]){
  if(x!==4||y!==2)pixels[(x+y*8)*4]=145;
 }
 const mask=studioMask({pixels,w:8},[2,0,5,5]);
 assert.deepEqual([...mask].join(''),'0000001110011100111000000');
});
