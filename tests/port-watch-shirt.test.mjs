import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';
import {uniformFit,exportWatchCoat} from '../scripts/play/port-watch-shirt-review.mjs';
import {jacketCheck,topology} from '../scripts/play/port-watch-shirt-audit.mjs';

const read=id=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/port-watch-'+id+'.json',import.meta.url)));
const prior=read('stance-04'),proof=read('shirt-05');
const {ROOK_DONOR:donor,PORT_WATCH_03:portrait,PORT_WATCH_04:stance,PORT_WATCH_05:site}=process.env;

test('Port watch 05 carries the 03/04 fit through all paintings and all 24 independent turns',()=>{
 assert.deepEqual(proof.inputs,{geometry:'95b8c11632b3195bacd42b10085260bc0804763f673fe60487118de0c48d61ce',portrait:read('portrait-03').page,stance:prior.page});
 const values=Object.entries(proof.results);
 assert.equal(values.length,8);
 for(const [id,r] of values){
  assert.ok(r.meanPx<(id.startsWith('rear')?18:id==='body-2'?7:6.1),id);
  assert.equal(r.samples,(r.rows[1]-r.rows[0]+1)*2);
 }
 assert.deepEqual(proof.turns.map(t=>t.yaw),Array.from({length:24},(_,i)=>15*i));
 assert.equal(new Set(proof.turns.map(t=>t.render)).size,24);
 assert.ok(proof.turns.every(t=>t.exposed===0));
 assert.ok(proof.turns.every(t=>t.missing===0&&t.holes===0));
 const {shape,openings,crossings,handHem,panels}=proof.clearance;
 assert.equal(crossings.body+crossings.shell+crossings.hardware,0);
 assert.deepEqual(crossings.self,{});
 assert.ok(crossings.joined>0&&crossings.attachments>0);
 assert.equal(shape.euler,-2);
 assert.ok(shape.connected&&!shape.pinches);
 assert.ok(panels.every(q=>q.connected&&!q.pinches));
 assert.deepEqual(openings.map(q=>q.name).sort(),['hem','left cuff','neck','right cuff']);
 for(const r of openings)assert.ok(r.vertexGapMm>(r.name==='left cuff'?3.6:6.8));
 for(const d of Object.values(handHem))assert.ok(d>108);
});

test('Port watch coat swatches separate the woven straps, metal clasps and dark padded vest',()=>{
 const p=proof.pigment;
 assert.equal(Object.keys(p).length,22);
 assert.ok(p.weave.mean[0]>p.collar.mean[0]+34);
 assert.ok(p.quilt.mean[2]>p.quilt.mean[1]);
 assert.ok(p.snap.mean[0]<p.metal.mean[0]-38);
 assert.ok(p.buckle.mean[0]>p.buckle.mean[2]+11);
 for(const m of Object.values(p)){
  assert.match(m.id,/^(body-[134]|rear-1)$/);
  assert.ok(m.count>=10&&m.count<=m.cell[2]*m.cell[3]);
 }
});

test('Port watch keeps two continuous straps, a left radio, a pair of elbow pads and 176 closed zipper teeth',{skip:!(donor&&portrait&&stance)},()=>{
 const {parts,skin,atlas}=uniformFit(donor,portrait,stance);
 assert.equal(digest(JSON.stringify(parts)),proof.mesh);
 assert.equal(parts.length,proof.parts);
 assert.deepEqual(atlas.swatches,proof.pigment);
 assert.equal(atlas.patches.length,7);
 for(const name of ['Zipper facing','Zip stop','Slider','Raised storm collar','Sweater neck','Hem tape',
  'Radio case','Radio flap','Radio pull','Short antenna','Antenna sleeve'])
  assert.equal(parts.filter(m=>m.name===name).length,1,name);
 for(const side of ['Left ','Right '])for(const detail of ['shirt cuff','shoulder cap','loop patch 0','loop patch 1',
  'elbow reinforcement','side cinch','buckle catch','harness strap','vest binding','rear loop','cuff snap 0 lip']){
  const piece=parts.find(m=>m.name===side+detail);
  assert.ok(piece&&piece.vertices.every(([x])=>side==='Right '?x>0:x<0),side+detail);
  if(detail==='harness strap'){
   const z=piece.vertices.map(p=>p[2]);
   assert.ok(Math.min(...z)<-131&&Math.max(...z)>61);
   const t=topology(piece);
   assert.ok(t.connected&&!t.pinches&&t.euler===1);
  }
 }
 for(const k of ['Radio case','Radio flap','Short antenna'])assert.ok(parts.find(m=>m.name===k).vertices.every(p=>p[0]<0));
 const teeth=parts.filter(m=>m.kind==='teeth'&&m.name.includes('tooth '));
 assert.equal(teeth.length,176);
 for(const tooth of teeth)assert.equal(topology(tooth).euler,2);
 assert.deepEqual(jacketCheck(skin,parts),proof.clearance);
});

test('Port watch coat comparison embeds calibrated pairs, rejects writes and protects existing sites',{skip:!site},async t=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),proof.page);
 const images=[...html.matchAll(/data:image\/png;base64,([^"]+)/g)].map(m=>pngInfo(Buffer.from(m[1],'base64')));
 assert.equal(images.length,40);
 for(let j=0;j<16;j+=2){
  assert.equal(images[j].width*2,images[j+1].width);
  assert.equal(images[j].height*2,images[j+1].height);
 }
 for(const p of images.slice(16))assert.deepEqual([p.width,p.height],[632,744]);
 assert.throws(()=>exportWatchCoat(null,null,null,site,null),/fresh folder/);
 const server=stanceServer(site,proof);
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal(digest(await (await fetch(url)).text()),proof.page);
 assert.equal((await fetch(url,{method:'POST'})).status,403);
 assert.equal((await fetch(url+'/notes.json')).status,404);
});
