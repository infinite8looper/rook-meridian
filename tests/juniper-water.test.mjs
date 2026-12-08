import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('terrace refraction moves only the photographed water inside clipped scan lines',()=>{
 const {run}=game();
 run(`const w=64,h=32,rgba=new Uint8ClampedArray(w*h*4),photo=new Uint8ClampedArray(w*h*4);
 for(let i=0;i<photo.length;i+=4){photo[i]=100+i/4%80;photo[i+1]=160;photo[i+2]=120}
 const spans=[];for(let y=3;y<27;y++){spans.push([y,6,49]);for(let x=6;x<49;x++)rgba[(y*w+x)*4+3]=168}
 const patch={el:{width:w,height:h},g:{putImageData(){}},photo,frame:{data:rgba},spans,ratio:1,left:0,top:0};
 `);
 for(const kind of ['spill','harbor','runoff']){
  const check=run(`(()=>{patch.kind='${kind}';paintTerraceWater(patch,1);const before=rgba.slice();
   paintTerraceWater(patch,1);const deterministic=rgba.every((a,i)=>a===before[i]);paintTerraceWater(patch,1.43);
   return [deterministic,rgba.some((a,i)=>a!==before[i]),rgba.every((v,i)=>(i%4===3?v===before[i]:rgba[(i&~3)+3]>0||v===0))]})()`);
  assert.deepEqual(Array.from(check),[true,true,true]);
 }
});

test('the terrace leaves the original photograph in place for reduced motion and detached cameras',()=>{
 const {run}=game();
 assert.doesNotThrow(()=>run("globalThis.matchMedia=()=>({matches:true});openTerraceWater({isConnected:true},'')"));
 assert.doesNotThrow(()=>run("globalThis.matchMedia=()=>({matches:false});openTerraceWater({isConnected:false},'')"));
});
