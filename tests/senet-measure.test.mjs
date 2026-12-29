import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {measureSenet,senetArt,prepareSenet} from '../scripts/play/senet-measure.mjs';
import {senetSkin} from '../scripts/play/senet-skin.mjs';
import {checkSenetHead,senetAudit} from '../scripts/play/senet-measure-audit.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {refineSkin} from '../scripts/play/cast-subdivide.mjs';

function observations(){
 const meta=JSON.parse(readFileSync(join(senetArt,'reference.json')));
 const detections=JSON.parse(readFileSync(join(senetArt,'detections.json'))).views;
 const views=Object.fromEntries(Object.entries(detections).map(([name,{cell:[,,width,height]}])=>[name,{name,width,height}]));
 return {meta,detections,views};
}

test('Senet uses independent near eyes and measured profiles without synthesising a detector result',()=>{
 const data=observations(),before=JSON.stringify(data.detections);
 const first=measureSenet(data);
 assert.equal(data.detections['face-3'].face.length,0);
 assert.equal(JSON.stringify(data.detections),before);
 assert.deepEqual(first['face-468'].used,['face-1','face-3']);
 assert.deepEqual(first['face-473'].used,['face-1','face-5']);
 assert.deepEqual(first['face-152'].used,['face-1','face-3','face-5']);
 assert.equal(data.views['face-4'].gaze,undefined);
 assert.ok(first['face-468'].xyz[0]>28&&first['face-473'].xyz[0]<-28);
 for(const i of [2,6])for(const p of data.detections['face-'+i].face)p[0]+=15;
 const perturbed=measureSenet(data);
 for(const [key,p] of Object.entries(first)){
  assert.deepEqual(p.xyz,perturbed[key].xyz);
  assert.notDeepEqual(p.checks,perturbed[key].checks);
 }
 assert.throws(()=>measureSenet({...data,meta:{role:'kade',revision:1}}),/Expected Senet/);
});

test('Selective subdivision keeps both triangles on a shared edge connected',()=>{
 const mesh={vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],triangles:[[0,1,2],[0,2,3]]};
 const m=refineSkin(mesh,([x,y])=>x===y?0:null);
 assert.deepEqual(m.vertices[4],[.5,.5,0]);
 assert.equal(m.vertices.length,5);
 assert.equal(m.triangles.length,4);
 assert.ok(m.triangles.every(t=>t.includes(4)));
 assert.equal(mesh.vertices.length,4);
});

test('Strict crossings distinguish a penetrating face from a shared corner',()=>{
 const skin={vertices:[[0,0,0],[3,0,0],[0,3,0],[1,1,-1],[1,1,1],[4,4,1]],triangles:[[0,1,2],[3,4,5],[0,1,4]]};
 assert.deepEqual(crossings(skin,()=>true),{count:3,hits:[[1,1,0]]});
});

const donor=process.env.ROOK_DONOR,prior=process.env.SENET_BASELINE;
const record=JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/senet-structure-01.json',import.meta.url)));
test('Senet anatomy matches the registered study and keeps both lids seated',{skip:!donor},()=>{
 const data=prepareSenet(donor);
 const parts=senetSkin(data);
 assert.equal(parts.length,3);
 for(const m of parts){
  assert.equal(m.layer,'base');
  m.vertices=m.vertices.map(p=>p.map(n=>+n.toFixed(3)));
 }
 const actual=checkSenetHead(parts,data.views,data.detections);
 assert.deepEqual(actual,record.measured);
 assert.equal(actual.strictCrossings,0);
 for(const [id,x] of Object.entries(actual.views)){
  const old=record.gallery.views[id];
  if(x.landmarks)assert.ok(x.landmarks.meanPx<old.landmarks.meanPx);
  else{
   assert.equal(x.profile.rows,191);
   assert.ok(x.profile.meanPx<old.profile.meanPx);
   const [near,far]=id==='face-3'?x.eyePixels:[...x.eyePixels].reverse();
   assert.ok(near>65);assert.equal(far,0);
  }
 }
});

test('Rebuild the full comparison against the unmodified gallery',{skip:!donor||!prior},()=>{
 assert.deepEqual(senetAudit(donor,prior),record);
});
