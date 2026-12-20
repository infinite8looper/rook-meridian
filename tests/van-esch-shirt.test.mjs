import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';
import {surveyCoat,exportVanCoat} from '../scripts/play/van-esch-shirt-review.mjs';
import {coatCheck} from '../scripts/play/van-esch-shirt-audit.mjs';
import {swatches} from '../scripts/play/van-esch-shirt-pigment.mjs';

const read=id=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/van-esch-'+id+'.json',import.meta.url)));
const prior=read('stance-04'),proof=read('shirt-05');
const {ROOK_DONOR:donor,VAN_ESCH_03:portrait,VAN_ESCH_04:stance,VAN_ESCH_05:site}=process.env;

test('Van Esch 05 carries the 03/04 fit through all paintings and all 24 independent turns',()=>{
 assert.deepEqual(proof.inputs,{geometry:prior.surface.current.geometry,portrait:read('portrait-03').page,stance:prior.page});
 const values=Object.entries(proof.results);
 assert.equal(values.length,8);
 for(const [id,r] of values){
  assert.ok(r.meanPx<(id.startsWith('rear')?18:3.4),id);
  assert.equal(r.samples,(r.rows[1]-r.rows[0]+1)*2);
 }
 assert.deepEqual(proof.turns.map(t=>t.yaw),Array.from({length:24},(_,i)=>15*i));
 assert.equal(new Set(proof.turns.map(t=>t.render)).size,24);
 assert.ok(proof.turns.every(t=>t.exposed===0));
 const {shellSelf,bodyCloth,openings,wrists}=proof.clearance;
 assert.equal(shellSelf+bodyCloth,0);
 assert.deepEqual(openings.map(q=>q.id).sort(),['left cuff','neck','right cuff','skirt']);
 for(const r of openings)assert.ok(r.nearestSkinVertexMm>7.8);
 for(const w of Object.values(wrists))assert.ok(w.handHemVertexGapMm>20);
});

test('Van Esch coat samples belong to the original survey painting',()=>{
 const file=new URL('../assets/art/beckford-researcher.webp',import.meta.url);
 assert.equal(digest(readFileSync(file)),proof.pigment.source);
 for(const [key,cell] of Object.entries(swatches)){
  const q=proof.pigment.patches[key];
  assert.deepEqual(q.cell,cell);
  assert.ok(q.count>0&&q.count<=cell[2]*cell[3]);
 }
 assert.ok(proof.pigment.patches.silk.mean[1]<proof.pigment.patches.twill.mean[1]*.6);
});

test('Van Esch fitted survey coat reproduces all panels and strict clearance results',{skip:!(donor&&portrait&&stance)},()=>{
 const {parts,skin,atlas}=surveyCoat(donor,portrait,stance);
 assert.equal(digest(JSON.stringify(parts)),proof.mesh);
 assert.equal(parts.length,proof.parts);
 assert.deepEqual(atlas.sampling,proof.pigment);
 for(const name of ['Vernier beam','Right sleeve bellows','Left chest pen welt','Crossed paisley','Turned collar','Centre back'])
  assert.ok(parts.some(m=>m.name===name),name);
 assert.equal(parts.filter(m=>m.name==='Coat button').length,4);
 assert.equal(parts.filter(m=>m.name==='Wrist band').length,2);
 assert.equal(parts.filter(m=>m.name==='Etched scale').length,15);
 assert.deepEqual(coatCheck(skin,parts),proof.clearance);
});

test('Van Esch coat comparison embeds calibrated pairs, rejects writes and protects existing sites',{skip:!site},async t=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),proof.page);
 const images=[...html.matchAll(/data:image\/png;base64,([^"]+)/g)].map(m=>pngInfo(Buffer.from(m[1],'base64')));
 assert.equal(images.length,40);
 for(let j=0;j<16;j+=2){
  assert.equal(images[j].width*2,images[j+1].width);
  assert.equal(images[j].height*2,images[j+1].height);
 }
 for(const p of images.slice(16))assert.deepEqual([p.width,p.height],[600,704]);
 assert.throws(()=>exportVanCoat(null,null,null,site,null),/fresh folder/);
 const server=stanceServer(site,proof);
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal(digest(await (await fetch(url)).text()),proof.page);
 assert.equal((await fetch(url,{method:'POST'})).status,403);
 assert.equal((await fetch(url+'/notes.json')).status,404);
});
