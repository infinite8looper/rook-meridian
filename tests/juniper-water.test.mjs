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

test('the faster drain clock never overwrites the slower refraction image buffer',()=>{
 const {run}=game();
 const counts=run(`(()=>{
  Art.image=()=>({naturalWidth:1560,naturalHeight:878});
  const pixels={data:new Uint8ClampedArray(4)},calls=[];
  const s={t:0,w:800,h:600,camera:{clientWidth:800,clientHeight:600},patches:[],
   visible:[{kind:'drips'},{kind:'harbor',frame:pixels}]};
  drawPumpDrips=()=>calls.push('drop');
  drawTerraceHighlights=()=>{};
  paintTerraceWater=p=>calls.push(p.frame===pixels?'water':'lost image');
  for(let i=0;i<4;i++)drawTerraceWater(s,1/32);
  return calls;
 })()`);
 assert.deepEqual([...counts],['drop','water','drop','water','drop','drop','water']);
});

test('bearing drips accelerate, strike their own ledge and leave room for the tools and the coat',()=>{
 const {run}=game();
 const rows=run(`pumpDrips().map(d=>{
  const at=t=>pumpDropPosition({...d,delay:0},t);
  const fall=-at(0).impact;
  return [d,at(fall/2),at(fall),at(fall+.23),at(d.period)];
 })`);
 assert.ok(rows.some(([d])=>d.top<320)&&rows.some(([d])=>d.top>410));
 for(const [d,mid,hit,splash,reset] of rows){
  assert.ok(Math.abs((mid.y-d.top)*4-(d.bottom-d.top))<1e-6);
  assert.ok(mid.impact<0&&hit.impact===0&&splash.impact>0);
  assert.ok(mid.length<hit.length);
  assert.ok(Math.abs(splash.y-d.bottom)<1e-6);
  assert.ok(hit.x>730&&hit.x<781&&hit.y<454);
  assert.equal(reset.y,d.top);
 }
});
