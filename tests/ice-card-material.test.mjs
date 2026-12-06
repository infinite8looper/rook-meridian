import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('software ice carries painted veins across a face and shades the normals between its corners',()=>{
 const {run}=game();
 run(`let pixels;
  document.createElement=()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:i=>{pixels=i.data}})});
  const facet={p:[-1,-1,0,0,1,0,1,-1,0],c:Array(9).fill(.6),n:[0,0,-1,0,0,-1,0,0,-1]};
  const side=16,tile={side,pixels:new Uint8ClampedArray(side*side*4).fill(125)};
  const shades=()=>{shadePrisonIce(facet,V.basis(),[.7,0,-.7],64,true,tile);
   const values=new Set();for(let i=0;i<pixels.length;i+=4)if(pixels[i+3])values.add(pixels[i]);return values.size};
  const flat=shades();
  const smooth={...facet,n:[-.8,0,-.6,.1,0,-.995,.8,0,-.6]};
  shadePrisonIce(smooth,V.basis(),[.7,0,-.7],64,true,tile);
  const sides=[pixels[4*(52*64+14)],pixels[4*(52*64+49)]];
  for(let i=0;i<side*side;i++)tile.pixels[i*4]=i%side*15;
  const painted=shades();`);
 assert.equal(run('flat'),1);assert.ok(run('sides[1]>sides[0]+40'));
 assert.ok(run('painted>12'));assert.ok(run('iceCardExtent(facet)>=Math.SQRT2'));
});
