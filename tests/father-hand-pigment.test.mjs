import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {digest} from '../scripts/play/reference-set.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {fatherArt,measureFather} from '../scripts/play/father-measure.mjs';
import {fatherHelpers,fatherFinish} from '../scripts/play/father-portrait.mjs';
import {prepareFatherStance} from '../scripts/play/father-stance-review.mjs';
import {fatherNails} from '../scripts/play/father-nails.mjs';
import {cuffLine} from '../scripts/play/father-shirt.mjs';
import {registerFatherHands,fatherHandMaps,fatherHandFinish,fatherHandColors,
 fatherHandHelpers} from '../scripts/play/father-hand-pigment.mjs';

const read=k=>JSON.parse(readFileSync(join(fatherArt,k+'.json')));
const meta=read('reference'),views={};
for(const [name,rects] of Object.entries(meta.rects))for(const [i,cell] of rects.entries()){
 views[name+'-'+(i+1)]={cell,width:cell[2],height:cell[3]};
}
measureFather({views,meta,detections:read('detections').views});
const sheets=readShirtArt(fatherArt,['rear','body','face']);
const viewer=runInNewContext([...fatherHelpers,...fatherHandHelpers].map(String).join('\n')+'\n('+fatherHandFinish+')');

test('Father 07 traces all fourteen visible hands and each collar island to native pixels',()=>{
 const maps=fatherHandMaps(sheets,views);
 assert.equal(Object.keys(maps).length,23);
 assert.equal(maps.rightNail.count,16);
 assert.equal(maps.leftNail.count,13);
 assert.equal(maps.throat.count,8555);
 assert.equal(maps.opening.count,935);
 const coverage=new Set();
 for(const [key,m] of Object.entries(maps)){
  const [x,y,w,h]=m.rect,cell=views[m.cell].cell;
  assert.ok(x>=cell[0]&&x+w<=cell[0]+cell[2]&&y>=cell[1]&&y+h<=cell[1]+cell[3]);
  const src=sheets[m.cell.split('-')[0]];
  if(key.startsWith('left')||key.startsWith('right'))coverage.add(m.cell+' '+(key.startsWith('left')?'left':'right'));
  let n=0;
  for(let i=0;i<w*h;i++)if(m.distance[i]===0){
   const k=4*(x+i%w+(y+Math.floor(i/w))*src.w);
   for(let c=0;c<3;c++)assert.equal(m.rgb[3*i+c],src.pixels[k+c]);
   n++;
  }
  assert.equal(n,m.count);
 }
 assert.equal(coverage.size,14);
 assert.ok(!coverage.has('body-3 left')&&!coverage.has('body-5 right'));
});

function paint(fn,kind,y,atlas=sheets){
 const meshes=[{kind}],rgba=new Uint8ClampedArray([128,128,128,255]);
 fn(meshes,rgba,[0],[0,y,75],[1/7925],1,1,atlas,views,true,0,1);
 return [...rgba];
}

test('Father 07 matches 03 exactly at the 1465 mm throat cut and preserves other materials',()=>{
 for(const y of [1465,1478]){
  const expected=paint(fatherFinish,'skin',y);
  assert.deepEqual(paint(fatherHandFinish,'neck',y),expected);
  assert.deepEqual(paint(viewer,'neck',y,{...sheets,fatherHands:null}),expected);
 }
 const before=paint(fatherHandFinish,'neck',1464.999);
 // Compare at the same sample because the original 03 grain changes at
 // the integer boundary of the noise lattice exactly at this height.
 assert.deepEqual(before,paint(fatherFinish,'skin',1464.999));
 assert.notDeepEqual(paint(fatherHandFinish,'neck',1393),paint(fatherFinish,'skin',1393));
 for(const k of ['skin','navy','denim','roots','check'])assert.deepEqual(paint(fatherHandFinish,k,1454),[128,128,128,255]);
});

const donor=process.env.ROOK_DONOR;
test('Father 07 places ten distinct non-intersecting nail beds on the frozen 04 fingertips',
 {skip:!donor&&'Set ROOK_DONOR'},()=>{
 const {skin}=prepareFatherStance(donor);
 const prior=digest(JSON.stringify(skin));
 const nails=fatherNails(skin),frames=registerFatherHands(skin,nails);
 assert.equal(digest(JSON.stringify(skin)),prior);
 assert.equal(skin.nailFaces,undefined);
 assert.equal(new Set(nails.map(p=>p.bed.key)).size,10);
 assert.equal(fatherHandColors.nail,fatherHandColors.hand);
 const vertices=skin.vertices.slice(),triangles=skin.triangles.filter(t=>t.some(i=>skin.vertices[i][1]<785&&skin.vertices[i][1]>690));
 for(const mesh of nails){
  const {n,u,v,w,h,ids}=mesh.bed;
  assert.equal(mesh.kind,'nail');
  assert.equal(mesh.layer,'nails');
  assert.equal(ids.length,5);
  assert.ok(w>3&&w<6&&h>2.5&&h<5.5);
  for(const axis of [u,v,n])assert.ok(Math.abs(Math.hypot(...axis)-1)<1e-8);
  const start=vertices.length;
  for(const p of mesh.vertices)vertices.push(p);
  for(const t of mesh.triangles)triangles.push(t.map(i=>i+start));
 }
 const result=crossings({vertices,triangles},t=>t.hi[1]>690&&t.lo[1]<785,
  (a,b)=>Math.max(a.t[0],b.t[0])>=skin.vertices.length);
 assert.equal(result.hits.length,0);
 for(const [side,f] of Object.entries(frames)){
  assert.equal(f.beds.length,5);
  const {level,dx,dz}=f.cuff;
  for(const z of [27,119])for(const x of [217,258]){
   assert.ok(Math.abs(level+dx*(x-239)+dz*(z-69)-cuffLine(side==='left'?-x:x,z))<1e-8);
  }
 }
 const atlas={...sheets,fatherFingers:frames};
 const model=[{kind:'hand'},...nails],xyz=[[240,808,84],[240,838,84],...nails.map(m=>m.vertices[0])].flat();
 const ids=[0,0,...nails.map((m,i)=>i+1),0],width=ids.length;
 const depth=ids.map((_,i)=>i+1===width?0:1/8000);
 function sample(fn,textured){
  const pixels=new Uint8ClampedArray(width*4).fill(128);
  fn(model,pixels,ids,xyz,depth,width,1,atlas,views,textured,0,1);
  return pixels;
 }
 const pixels=sample(fatherHandFinish,true);
 assert.deepEqual(sample(viewer,true),pixels);
 assert.ok(sample(viewer,false).every(c=>c===128));
 assert.ok(pixels[4]<pixels[0]*.65);
 assert.ok(pixels.slice(-4).every(c=>c===128));
 for(let i=2;i<12;i++)assert.ok(pixels[i*4]>pixels[i*4+1]);
});
