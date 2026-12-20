import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {tobinArt} from '../scripts/play/tobin-measure.mjs';
import {prepareTobinStance} from '../scripts/play/tobin-stance-review.mjs';
import {tobinTailoring} from '../scripts/play/tobin-tailoring.mjs';
import {roundedParts} from '../scripts/play/tobin-lower-audit.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {tobinLegwear} from '../scripts/play/tobin-lower-details.mjs';
import {tobinApronAudit} from '../scripts/play/tobin-apron-audit.mjs';
import {tobinGear} from '../scripts/play/tobin-apron-details.mjs';
import {tobinBib} from '../scripts/play/tobin-apron.mjs';
import {tobinHide,finishTobinLeather} from '../scripts/play/tobin-leather.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {digest} from '../scripts/play/reference-set.mjs';

const {ROOK_DONOR:donor,TOBIN_APRON:site}=process.env;
const json=name=>JSON.parse(readFileSync(join(tobinArt,name)));
const report=json('../tobin-apron-07.json');
let build,fit;
const model=()=>build??=roundedParts(tobinGear());
const body=()=>fit??=prepareTobinStance(donor);

function clearance(a,b,low,high){
 const vertices=[],triangles=[];
 const add=group=>{
  for(const m of group){
   if(!m.vertices.some(v=>v[1]>=low)||!m.vertices.some(v=>v[1]<=high))continue;
   const n=vertices.length;
   for(const p of m.vertices)vertices.push(p);
   for(const t of m.triangles)if(!t.every(i=>m.vertices[i][1]<low)&&!t.every(i=>m.vertices[i][1]>high))
    triangles.push(t.map(i=>i+n));
  }
 };
 add(a);
 const cut=vertices.length,count=triangles.length;
 add(b);
 assert.ok(count>0&&triangles.length>count);
 return crossings({vertices,triangles},()=>true,(u,v)=>(u.t[0]<cut)!==(v.t[0]<cut)).hits;
}

test('The apron, its straps, fasteners, bow and instrument match the assembled outfit',()=>{
 const parts=model();
 assert.equal(new Set(parts.map(m=>m.name)).size,181);
 assert.equal(digest(JSON.stringify(parts)),report.mesh);
 assert.equal(report.mesh,json('../tobin-hands-08.json').fixed.gear);
 for(const m of parts){
  assert.equal(m.layer,'apron');
  assert.ok(m.vertices.every(p=>p.every(Number.isFinite)));
  assert.ok(m.triangles.every(t=>new Set(t).size===3&&t.every(i=>m.vertices[i])));
  assert.deepEqual(crossings(m,()=>true).hits,[],m.name);
 }
});

test('The calipers fit inside the pouch and clear the bib',()=>{
 const tools=model().filter(m=>m.name.startsWith('Calipers'));
 assert.equal(tools.length,5);
 const gaps=tools.flatMap(m=>m.vertices.map(([x,y,z])=>z-tobinBib(x,y)));
 assert.ok(gaps.every(g=>g>2.79&&g<9.21));
 assert.deepEqual(clearance(tools,model().filter(m=>!tools.includes(m)),1000,1300),[]);
});

test('The rounded leather and hardware clear Tobin and both layers of clothing',{skip:!donor},()=>{
 const fixed=[body().skin,...roundedParts(tobinTailoring()),...roundedParts(tobinLegwear())];
 assert.deepEqual(clearance(model(),fixed,450,1525),[]);
});

test('Leather and brass shading leave skin and cloth alone',()=>{
 const views=json('detections.json').views,sheets=readShirtArt(tobinArt,['body','rear','face']);
 const maps=tobinHide(sheets,views);
 assert.equal(Object.keys(maps).length,10);
 assert.ok(Object.values(maps).every(m=>m.count>600));
 const pixels=new Uint8ClampedArray(16).fill(128);
 const parts=[{layer:'skin'},{layer:'shirt'},{layer:'apron',kind:'brass'},{layer:'apron',kind:'apronHide'}];
 finishTobinLeather(parts,pixels,[0,1,2,3],[0,0,0,0,0,0,95,1248,126,20,600,150],[1,1,1,1],4,1,sheets,views,true);
 assert.ok(pixels.slice(0,8).every(v=>v===128));
 assert.ok(pixels[8]>pixels[9]&&pixels[9]>pixels[10]&&pixels[8]>pixels[12]);
});

test('The 07 fasteners and all 24 angles reproduce the archived measurements',{skip:!donor},()=>{
 const {page,...expected}=report,actual=tobinApronAudit(body());
 assert.deepEqual(actual,expected);
 assert.equal(Object.keys(actual.results).length,8);
 assert.ok(actual.marks.filter(r=>r.id.startsWith('body')).every(r=>r.error<6));
 assert.equal(actual.turns.length,24);
 for(const [i,t] of actual.turns.entries()){
  assert.equal(t.yaw,15*i);
  assert.ok(t.covered>53000);
  // The two breast rivet caps have open backs at oblique angles.
  assert.ok(t.missing<=({120:8,240:6}[t.yaw]??0));
 }
});

test('The frozen comparison shows each turn independently of the camera switch',{skip:!site},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 const frames=Array.from({length:24},()=>({}));
 assert.equal(html.match(/alt="Apron at /g).length,24);
 const nodes={mix:{value:50},turn:{value:0},overlay:{},large:{},camera:{},yaw:{}},flags={};
 const document={getElementById:id=>nodes[id],querySelector:()=>({}),querySelectorAll:()=>frames,
  body:{style:{setProperty(){}},classList:{toggle:(k,v)=>flags[k]=v}}};
 runInNewContext([...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n'),{document});
 nodes.camera.checked=true;nodes.camera.oninput();
 nodes.turn.value=17;nodes.turn.oninput();
 assert.ok(flags.original);
 assert.equal(nodes.yaw.textContent,'255°');
 assert.ok(frames.every((f,i)=>f.hidden===(i!==17)));
});
