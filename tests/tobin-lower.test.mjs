import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {tobinArt} from '../scripts/play/tobin-measure.mjs';
import {prepareTobinStance} from '../scripts/play/tobin-stance-review.mjs';
import {tobinTailoring} from '../scripts/play/tobin-tailoring.mjs';
import {roundedParts,tobinLower,tobinLowerAudit} from '../scripts/play/tobin-lower-audit.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {tobinWorkwear,finishTobinLower} from '../scripts/play/tobin-lower-pigment.mjs';
import {panelEdges} from '../scripts/play/cast-pattern.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {digest} from '../scripts/play/reference-set.mjs';

const {ROOK_DONOR:donor,TOBIN_LOWER:site}=process.env;
const json=name=>JSON.parse(readFileSync(join(tobinArt,name)));
const report=json('../tobin-lower-06.json');
let build,fit;
const model=()=>build??=tobinLower();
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

test('Cut trousers have a waist and two cuffs, and finished shoes stand on separate tread blocks',()=>{
 const {trousers:[shell],parts,boots}=model(),rings=panelEdges(shell);
 assert.equal(rings.length,3);
 assert.equal(shell.vertices.length-(shell.triangles.length+rings.reduce((s,r)=>s+r.length,0))/2,-1);
 assert.ok(rings.some(r=>r.every(p=>p[1]===925)));
 assert.equal(new Set(parts.map(p=>p.name)).size,parts.length);
 assert.equal(digest(JSON.stringify(parts)),report.mesh);
 for(const s of [1,-1]){
  assert.ok(rings.some(r=>r.every(([x,y])=>s*x>60&&y>=124&&y<=141)));
  const shoe=boots.filter(m=>m.vertices[0][0]*s>0);
  const pts=shoe.flatMap(m=>m.vertices);
  assert.ok(pts.every(([x,y])=>x*s>0&&y>=0&&y<=151));
  assert.ok(pts.some(p=>p[1]===0&&p[2]<-68));
  assert.ok(pts.some(p=>p[1]===0&&p[2]>0));
  assert.equal(shoe.filter(m=>m.kind==='bootEye').length,8);
  for(const kind of ['bootLace','bootCounter','bootToe','bootUpper','bootTread','bootWelt','bootThread'])
   assert.ok(shoe.some(m=>m.kind===kind),kind);
 }
 for(const m of parts){
  assert.equal(m.layer,'lower');
  assert.ok(m.vertices.every(p=>p.every(Number.isFinite)));
  assert.ok(m.triangles.every(t=>new Set(t).size===3&&t.every(i=>m.vertices[i])));
  assert.deepEqual(crossings(m,()=>true).hits,[],m.name);
 }
});

test('Tobin’s boot shafts clear both cuff returns and the trousers fit inside the shirt',()=>{
 const {boots,trousers}=model(),shirt=roundedParts(tobinTailoring());
 assert.equal(digest(JSON.stringify(shirt)),json('../tobin-shirt-05.json').mesh);
 assert.deepEqual(clearance(trousers,boots,120,155),[]);
 assert.deepEqual(clearance(trousers,shirt,720,940),[]);
});

test('Hands, legs and feet clear every rounded piece of lower clothing',{skip:!donor},()=>{
 assert.deepEqual(clearance([body().skin],model().parts,-1,930),[]);
});

test('The trouser cloth, heel and toe scuffs have separate source samples and leave other layers untouched',()=>{
 const views=json('detections.json').views,sheets=readShirtArt(tobinArt);
 const maps=tobinWorkwear(sheets,views);
 assert.equal(Object.keys(maps).length,13);
 for(const side of ['L','R']){
  assert.ok(maps['toe'+side].mean[0]>maps['upper'+side].mean[0]+40);
  assert.ok(maps['calf'+side].count>5900);
 }
 const pixels=new Uint8ClampedArray(16).fill(128);
 finishTobinLower([{layer:'skin'},{layer:'shirt'},{layer:'lower',kind:'bootCounter'},{layer:'lower',kind:'bootToe'}],
  pixels,[0,1,2,3],[0,0,0,0,0,0,150,39,141,150,39,141],[1,1,1,1],4,1,sheets,views,true);
 assert.ok(pixels.slice(0,8).every(v=>v===128));
 assert.ok(pixels[12]>pixels[8]);
});

test('The 06 turn reproduces the eight comparisons with no exposed interior or missing inside faces',{skip:!donor},()=>{
 const {page,...expected}=report,actual=tobinLowerAudit(body());
 assert.deepEqual(actual,expected);
 assert.equal(Object.keys(actual.results).length,8);
 assert.equal(actual.turns.length,24);
 for(const [i,t] of actual.turns.entries()){
  assert.equal(t.yaw,15*i);
  assert.ok(t.covered>90000);
  assert.equal(t.exposed+t.missing,0);
 }
});

test('The frozen comparison shows each turn independently of the camera switch',{skip:!site},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 const frames=Array.from({length:24},()=>({}));
 assert.equal(html.match(/alt="Trousers and boots at /g).length,24);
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
