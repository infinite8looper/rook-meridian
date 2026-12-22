import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../src/ward-order.js',import.meta.url),'utf8');

function sheet(){
 // Record the pen centre lines independently of browser font rasterization.
 const words=[],ink=[],grain=new Uint8ClampedArray(1024).fill(180);
 let line,draws=0;
 const ctx=new Proxy({
  fillText(text){words.push(text)},
  beginPath(){line=[]},
  moveTo(x,y){line=[[x,y]]},
  bezierCurveTo(a,b,c,d,e,f){
   const [x,y]=line.at(-1);
   for(let i=1;i<=50;i++){
    const t=i/50,u=1-t;
    line.push([x*u**3+3*a*t*u*u+3*c*t*t*u+e*t**3,y*u**3+3*b*t*u*u+3*d*t*t*u+f*t**3]);
   }
  },
  stroke(){if(line.length>1&&!ink.includes(line))ink.push(line)},
  getImageData(){return {data:grain}},
  putImageData(){draws++}
 },{get:(target,key)=>target[key]??(()=>{})});
 const document={createElement(tag){
  assert.equal(tag,'canvas');
  return {getContext(kind){assert.equal(kind,'2d');return ctx}};
 }};
 const math=Object.create(Math);
 math.random=()=>assert.fail('the prop must not consume gameplay randomness');
 const paint=runInNewContext(source+'\nwardOrderTexture',{document,Math:math});
 const canvas=paint();
 assert.equal(paint(),canvas);
 assert.equal(draws,1);
 return {canvas,words:words.join(' '),ink,grain};
}

test('the recovered carbon copy gives a legible order and points to the bond registry',()=>{
 const {canvas,words,ink,grain}=sheet();
 assert.equal(canvas.width*2,canvas.height*3);
 assert.ok(canvas.width>=1536);
 assert.match(words,/INFIRMARY LAUNCH.*CARBON COPY.*TRANSFER ORDER/);
 assert.match(words,/Take everyone out.*before the cutters arrive/);
 assert.match(words,/BEARER BOND EISENMARK.*COURIER REGISTRY/);
 assert.doesNotMatch(words,/Kyushu|Rheinland|New Berlin|destination/i);
 assert.ok(ink.some(line=>line[0][1]>700&&line.length>200),'missing cursive signature');
 assert.ok(new Set(grain).size>10);
 assert.deepEqual(grain,sheet().grain);
});

test('Vale can count two separate strokes across each handwritten seven',()=>{
 const digits=sheet().ink.filter(line=>line[0][0]>1000);
 assert.equal(digits.length,6);
 for(const group of [digits.slice(0,3),digits.slice(3)]){
  const [digit,upper,lower]=group;
  assert.ok(digit.at(-1)[1]-digit[0][1]>200);
  assert.ok(lower[0][1]-upper[0][1]>30);
  for(const bar of [upper,lower]){
   // A detached line beside a seven would pass a mere count of strokes.
   assert.ok(digit.some(([x,y])=>bar.some(([a,b])=>Math.hypot(x-a,y-b)<6)),
    'crossbar missed its stem');
  }
 }
});
