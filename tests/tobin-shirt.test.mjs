import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {digest} from '../scripts/play/reference-set.mjs';
import {tobinArt} from '../scripts/play/tobin-measure.mjs';
import {prepareTobinStance} from '../scripts/play/tobin-stance-review.mjs';
import {panelEdges} from '../scripts/play/cast-pattern.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {tobinTailoring} from '../scripts/play/tobin-tailoring.mjs';
import {tobinCloth,finishTobinShirt} from '../scripts/play/tobin-denim.mjs';
import {tobinShirtAudit} from '../scripts/play/tobin-shirt-audit.mjs';

const {ROOK_DONOR:donor,TOBIN_SHIRT:site}=process.env;
const json=name=>JSON.parse(readFileSync(join(tobinArt,name)));
const report=json('../tobin-shirt-05.json');
let parts,fit;
const shirt=()=>parts??=tobinTailoring().map(m=>({...m,vertices:m.vertices.map(p=>p.map(v=>+v.toFixed(3)))}));
const body=()=>fit??=prepareTobinStance(donor);

test('Tobin wears a continuous shirt with a lined collar, two turned cuffs and curved hem',()=>{
 const [shell]=shirt(),rings=panelEdges(shell);
 assert.equal(digest(JSON.stringify(parts)),report.mesh);
 const names=new Set(parts.map(m=>m.name));
 assert.equal(names.size,parts.length);
 assert.equal(rings.length,4);
 assert.equal(rings.filter(r=>r.every(p=>p[1]>1350)).length,1);
 assert.equal(rings.filter(r=>r.every(p=>p[1]<850)).length,1);
 for(const s of [-1,1])assert.ok(rings.some(r=>r.every(([x,y])=>x*s>170&&y>1040&&y<1100)));
 const edges=(3*shell.triangles.length+rings.reduce((n,r)=>n+r.length,0))/2;
 assert.equal(shell.vertices.length-edges+shell.triangles.length,-2);
 const links=shell.vertices.map(()=>[]),fans=shell.vertices.map(()=>new Map());
 for(const t of shell.triangles)for(const [k,i] of t.entries()){
  links[i].push(...t);
  fans[i].set(t[(k+1)%3],t[(k+2)%3]);
 }
 // An edge count alone misses two separate fans sharing one point.
 for(const [i,fan] of fans.entries()){
  const incoming=new Set(fan.values());
  let a=[...fan.keys()].find(k=>!incoming.has(k))??fan.keys().next().value;
  while(fan.has(a)){
   const b=fan.get(a);
   fan.delete(a);
   a=b;
  }
  assert.equal(fan.size,0,'split fan at '+i);
 }
 const seen=new Set([0]);
 for(const i of seen)for(const j of links[i])seen.add(j);
 assert.equal(seen.size,shell.vertices.length);
 for(const key of ['Neck lining','Collar lining','Spread collar','Sleeve lining','Shirttail lining',
  'Curved hem 6','Curved hem 12','Right return','Left return','Right patch pocket','Left patch pocket'])
  assert.ok(names.has(key),key);
 assert.equal(parts.filter(m=>m.kind==='horn').length,9);
 for(const m of parts){
  assert.equal(m.layer,'shirt');
  assert.ok(m.vertices.every(p=>p.every(Number.isFinite)));
  assert.ok(m.triangles.every(t=>new Set(t).size===3&&t.every(i=>m.vertices[i])));
  assert.deepEqual(crossings(m,()=>true).hits,[],m.name);
 }
});

test('All cut pieces, stitching and fasteners clear the unchanged 04 skin',{skip:!donor},()=>{
 const {skin}=body(),vertices=skin.vertices.slice(),triangles=skin.triangles.slice();
 const n=vertices.length;
 for(const m of shirt()){
  const start=vertices.length;
  for(const p of m.vertices)vertices.push(p);
  for(const t of m.triangles)triangles.push(t.map(i=>i+start));
 }
 const result=crossings({vertices,triangles},({lo,hi})=>hi[1]>=730&&lo[1]<=1515,
  (a,b)=>(a.t[0]<n)!==(b.t[0]<n));
 assert.ok(result.count>report.triangles);
 assert.deepEqual(result.hits,[]);
});

test('Only Tobin’s cloth panels contribute to the dye and no dye touches skin',()=>{
 const sheets=readShirtArt(tobinArt,['rear','face']),views=json('detections.json').views;
 const atlas=tobinCloth(sheets,views);
 assert.equal(Object.keys(atlas).length,8);
 for(const m of Object.values(atlas))assert.ok(m.count>1200);
 for(const side of ['right','left'])assert.ok(atlas[side+'Fold'].mean[0]>atlas[side].mean[0]+46);
 // Replace everything outside the eight panel bounding boxes. This
 // includes skin, leather and the neighbouring portraits.
 for(const [id,boxes] of Object.entries({
  'rear-1':[[254,326,298,440],[251,623,313,724],[346,361,394,466],[352,469,412,511]],
  'rear-2':[[149,353,203,467],[125,469,185,510]],
  'face-4':[[185,409,340,444],[191,353,337,369]]
 })){
  const {pixels,w}=sheets[id.split('-')[0]],[u,v,width,height]=views[id].cell;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   if(boxes.some(([a,b,c,d])=>x>=a&&x<c&&y>=b&&y<d))continue;
   pixels.set([255,0,0,255],4*((v+y)*w+x+u));
  }
 }
 assert.deepEqual(tobinCloth(sheets,views),atlas);
 const pixels=new Uint8ClampedArray(8).fill(128);
 finishTobinShirt([{layer:'skin'},{layer:'shirt',kind:'denim'}],pixels,[0,1],
  [0,0,0,22,1120,34],[1,1],2,1,sheets,views,true);
 assert.deepEqual([...pixels.slice(0,4)],[128,128,128,128]);
 assert.ok(pixels[4]<120);
});

test('Eight comparisons and a complete turn reproduce without interior leaks',{skip:!donor},()=>{
 const {page,...expected}=report;
 const current=tobinShirtAudit(body());
 assert.deepEqual(current,expected);
 assert.equal(Object.keys(current.results).length,8);
 assert.deepEqual(current.turns.map(t=>t.yaw),Array.from({length:24},(_,i)=>i*15));
 for(const t of current.turns){
  assert.ok(t.covered>90000);
  assert.equal(t.exposed,0);
  assert.equal(t.missing,0);
 }
});

test('Archived shirt controls switch camera, overlays and angles independently',{skip:!site},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 const frames=Array.from({length:24},()=>({}));
 assert.equal(html.match(/alt="Shirt at /g).length,frames.length);
 const nodes={mix:{value:'50'},turn:{value:'0'},overlay:{},large:{},camera:{},yaw:{}};
 const visible={},opacity={},output={};
 const document={getElementById:k=>nodes[k],querySelectorAll:()=>frames,querySelector:()=>output,
  body:{style:{setProperty:(k,v)=>opacity[k]=v},classList:{toggle:(k,v)=>visible[k]=v}}};
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
 runInNewContext(scripts.join('\n'),{document});
 for(const index of [4,20,0,23]){
  nodes.turn.value=String(index);
  nodes.turn.oninput();
  assert.equal(nodes.yaw.textContent,index*15+'°');
  assert.ok(frames.every((m,i)=>m.hidden===(i!==index)));
 }
 nodes.mix.value='35';nodes.mix.oninput();
 nodes.camera.checked=true;nodes.camera.oninput();
 assert.equal(visible.overlay,true);
 assert.equal(visible.original,true);
 assert.equal(opacity['--amount'],.35);
 assert.equal(frames[23].hidden,false);
});
