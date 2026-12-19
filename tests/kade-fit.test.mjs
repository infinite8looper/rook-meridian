import test from 'node:test';
import assert from 'node:assert/strict';
import {buildKade} from '../scripts/play/kade-pattern.mjs';
import {kadeFinish} from '../scripts/play/kade-material.mjs';

test('the personal pattern is restricted to Kade',()=>{
 assert.throws(()=>buildKade({role:'rook'}),/Kade/);
});

test('Kade keeps clothing, equipment, hair and anatomy independently removable',()=>{
 // Empty fitting form isolates the sewing pattern from the external body donor.
 const parts=buildKade({role:'kade',views:{'body-1':{camera:[]}},joints:{},
  body:{kind:'body',vertices:[],triangles:[],areas:[],digits:{},eyes:[[31,1607,94],[-28,1607,94]]}});
 const layer=(key,matcher)=>parts.filter(m=>m.layer===key&&matcher.test(m.name));
 assert.equal(layer('band',/ceramic pauldron/).length,2);
 assert.equal(layer('band',/bridge$/).length,2);
 assert.equal(layer('band',/silver stud/).length,2);
 assert.equal(layer('jacket',/zip tooth/).length,176);
 assert.equal(layer('jacket',/utility pocket flap/).length,2);
 assert.equal(layer('trousers',/cargo pocket flap/).length,2);
 assert.equal(layer('boots',/ lacing/).length,32);
 assert.ok(layer('hair',/^Wisp/).length>50);
 for(const m of parts){
  if(m.layer==='base')assert.ok(['body','eye'].includes(m.kind));
  else assert.notEqual(m.kind,'body');
  for(const p of m.vertices)if(!p.every(Number.isFinite))assert.fail(m.name);
  for(const t of m.triangles)if(t.some(i=>i<0||i>=m.vertices.length))assert.fail(m.name);
 }
});

test('only the intended reference swatches reach each surface',()=>{
 const face={w:1536,pixels:new Uint8ClampedArray(1536*1024*4)};
 const body={w:2172,pixels:new Uint8ClampedArray(2172*724*4)};
 const views=Object.fromEntries(['face-1','face-3','face-4','face-5','body-1','body-3'].map(k=>
  [k,{cell:[0,0]}]));
 function render(kind,layer,finish,p,skin=true){
  const pixels=new Uint8ClampedArray([105,100,95,255]);
  kadeFinish([{layer,kind,finish}],pixels,[0],p,[1/8000],1,1,{body,face},views,skin);
  return [...pixels];
 }
 const head=()=>render('body','base',null,[0,1570,110]);
 const wrist=()=>render('body','base',null,[220,845,54]);
 const plate=()=>render('cloth','band','ceramic',[191,1380,22]);
 const jacket=()=>render('cloth','jacket','twill',[52,1152,82]);
 function paint(sheet,x0,y0,x1,y1){
  for(let y=y0;y<=y1;y++)sheet.pixels.fill(204,(y*sheet.w+x0)*4,(y*sheet.w+x1+1)*4);
 }
 const initial=[head(),wrist(),plate(),jacket()];
 paint(face,157,452,249,483);
 assert.notDeepEqual(plate(),initial[2]);
 assert.deepEqual([head(),wrist(),jacket()],[initial[0],initial[1],initial[3]]);
 const armor=plate();
 paint(body,146,358,160,378);
 paint(face,176,173,352,323);
 assert.notDeepEqual(head(),initial[0]);
 assert.notDeepEqual(wrist(),initial[1]);
 assert.deepEqual([plate(),jacket()],[armor,initial[3]]);
 assert.deepEqual(render('body','base',null,[0,1570,110],false),[105,100,95,255]);
});
