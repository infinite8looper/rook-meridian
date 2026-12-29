import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {fatherArt} from '../scripts/play/father-measure.mjs';
import {prepareFatherStance} from '../scripts/play/father-stance-review.mjs';
import {fatherDenim} from '../scripts/play/father-jean-detail.mjs';
import {fatherBoots} from '../scripts/play/father-boots.mjs';
import {fatherBootMaps,fatherBootColors,fatherBootFinish,fatherBootHelpers} from '../scripts/play/father-boot-pigment.mjs';
import {checkFatherBoots,fatherBootDetails} from '../scripts/play/father-boot-audit.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';

const boots=fatherBoots();
const sheets=readShirtArt(fatherArt,['rear']);

test('Father 06 shoes have independent toe and heel bearing surfaces and closed tread blocks',()=>{
 assert.equal(new Set(boots.map(p=>p.name)).size,boots.length);
 for(const m of boots){
  assert.equal(m.layer,'lower');
  assert.equal(fatherBootColors[m.kind],'#808080');
  assert.ok(m.vertices.every(p=>p.every(Number.isFinite)&&p[1]>=0&&p[1]<=146));
 }
 for(const side of ['Right','Left']){
  const shoe=boots.filter(p=>p.name.startsWith(side));
  const tread=shoe.filter(p=>p.name.includes(' tread '));
  assert.equal(tread.length,24);
  for(const m of tread){
   const edges=new Set();
   for(const t of m.triangles)for(let i=0;i<3;i++){
    const a=t[i],b=t[(i+1)%3];
    assert.ok(a!==b&&m.vertices[a]&&m.vertices[b]);
    assert.ok(!edges.has(a+'/'+b));
    edges.add(a+'/'+b);
   }
   for(const edge of edges)assert.ok(edges.has(edge.split('/').reverse().join('/')));
   assert.equal(m.vertices.length-edges.size/2+m.triangles.length,2);
  }
  const ground=tread.flatMap(m=>m.vertices).filter(p=>p[1]<.001);
  assert.ok(ground.some(p=>p[2]<-45)&&ground.some(p=>p[2]>100));
  assert.ok(!ground.some(p=>p[2]>-12&&p[2]<40));
  assert.equal(shoe.filter(p=>p.kind==='shoeMetal').length,8);
  assert.equal(shoe.filter(p=>p.name.includes('Lace tuck')).length,8);
  assert.equal(shoe.filter(p=>p.name.includes('Cross lace')).length,6);
 }
});

test('Father 06 shoe islands stay in rear cells and the embedded finish leaves other surfaces alone',()=>{
 const maps=fatherBootMaps(sheets);
 assert.deepEqual(Object.values(maps).map(m=>m.count),[190,333,312,111,208,222,284,73,13,7]);
 for(const m of Object.values(maps)){
  const [x,y,w,h]=m.rect;
  assert.ok(x>=(m.cell-1)*543&&x+w<=m.cell*543&&y>=1295&&y+h<1384);
 }
 const model=[{kind:'shoeRubber',layer:'lower'},{kind:'shoeRubber',layer:'coat'},
  {kind:'denim',layer:'lower'},{kind:'shoeMesh',layer:'lower'}];
 const render=(finish,textured)=>{
  const pixels=new Uint8ClampedArray(16).fill(128);
  finish(model,pixels,[0,1,2,3],new Float32Array(12),[1/8000,1/8000,1/8000,0],4,1,{rear:sheets.rear},{},textured);
  return pixels;
 };
 const viewer=runInNewContext(fatherBootHelpers.map(String).join('\n')+'\n('+fatherBootFinish+')');
 const dyed=render(fatherBootFinish,true);
 assert.deepEqual(render(viewer,true),dyed);
 assert.ok(render(viewer,false).every(n=>n===128));
 assert.ok(dyed[0]<100&&dyed.subarray(3).every(n=>n===128));
});

test('Father 06 four boot studies keep laces, sole and treads in frame',()=>{
 const {html,diagnostics}=fatherBootDetails(boots,sheets,{});
 assert.ok(diagnostics[0].lace>5000);
 assert.ok(diagnostics.at(-1).tread>100000);
 const images=[...html.matchAll(/data:image\/png;base64,([\w+/=]+)/g)];
 assert.equal(images.length,4);
 for(const [i,match] of images.entries()){
  const bytes=Buffer.from(match[1],'base64');
  const {width,height}=pngInfo(bytes);
  assert.equal(width,864);assert.equal(height,552);
  assert.equal(diagnostics[i].png,digest(bytes));
  assert.equal(diagnostics[i].clipped,0);
  assert.ok(diagnostics[i].shoe>100000);
 }
});

test('Father 06 boot clearance detects a foot and cuff cutting through the same panel',()=>{
 const skin={vertices:[[2,10,-2],[6,10,5],[8,15,5]],triangles:[[0,1,2]]};
 const boot={name:'Vamp',vertices:[[0,8,0],[10,8,0],[0,18,0]],triangles:[[0,1,2]]};
 const result=checkFatherBoots(skin,[boot],[{...skin,name:'Cuff'}]);
 assert.equal(result.body,1);
 assert.equal(result.trousers,1);
 assert.equal(result.self,0);
});

test('Father 06 boots clear the rounded 04 feet and the complete slanted denim hems',
 {skip:!process.env.ROOK_DONOR&&'Set ROOK_DONOR'},()=>{
 const {skin}=prepareFatherStance(process.env.ROOK_DONOR);
 const report=checkFatherBoots(skin,boots,fatherDenim());
 assert.deepEqual(report.issues,{});
 assert.equal(report.body+report.self+report.trousers,0);
 assert.equal(report.floorMm,0);
 assert.equal(report.topMm,146);
 assert.ok(report.skinVertexGapMm>=3);
 assert.ok(report.cuffVertexGapMm>4);
});
