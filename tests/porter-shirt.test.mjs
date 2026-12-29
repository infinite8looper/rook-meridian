import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';
import {uniformFit,exportPorterCoat} from '../scripts/play/porter-shirt-review.mjs';
import {jacketCheck,topology} from '../scripts/play/porter-shirt-audit.mjs';

const read=id=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/porter-'+id+'.json',import.meta.url)));
const prior=read('stance-04'),proof=read('shirt-05');
const {ROOK_DONOR:donor,PORTER_03:portrait,PORTER_04:stance,PORTER_05:site}=process.env;

test('Porter 05 carries the 03/04 fit through all paintings and all 24 independent turns',()=>{
 assert.deepEqual(proof.inputs,{geometry:prior.surface.current.geometry,portrait:read('portrait-03').page,stance:prior.page});
 const values=Object.entries(proof.results);
 assert.equal(values.length,8);
 for(const [id,r] of values){
  assert.ok(r.meanPx<(id.startsWith('rear')?27:id==='body-2'?8:3.3),id);
  assert.equal(r.samples,(r.rows[1]-r.rows[0]+1)*2);
 }
 assert.deepEqual(proof.turns.map(t=>t.yaw),Array.from({length:24},(_,i)=>15*i));
 assert.equal(new Set(proof.turns.map(t=>t.render)).size,24);
 assert.ok(proof.turns.every(t=>t.exposed===0));
 assert.ok(proof.turns.every(t=>t.missing===0&&t.holes===0));
 const {shape,openings,crossings,handHem,panels}=proof.clearance;
 assert.equal(crossings.body+crossings.shell,0);
 assert.deepEqual(crossings.self,{});
 assert.ok(crossings.joined>0&&crossings.attachments>0);
 assert.equal(shape.euler,-2);
 assert.ok(shape.connected&&!shape.pinches);
 assert.ok(panels.every(q=>q.connected&&!q.pinches));
 assert.deepEqual(openings.map(q=>q.name).sort(),['hem','left cuff','neck','right cuff']);
 for(const r of openings)assert.ok(r.vertexGapMm>7);
 for(const d of Object.values(handHem))assert.ok(d>90);
});

test('Porter pigments keep the rust welt and off-white cross apart',()=>{
 const p=proof.pigment;
 assert.ok(p.cross.mean[1]>p.badge.mean[1]+50);
 assert.ok(p.rust.mean[0]>p.rust.mean[1]+50);
 assert.ok(p.drill.mean[0]>p.olive.mean[0]+35);
 for(const m of Object.values(p)){
  assert.match(m.id,/^(body-[134]|rear-1)$/);
  assert.ok(m.count>=50&&m.count<=m.cell[2]*m.cell[3]);
 }
});

test('Porter keeps one left breast welt, the rescue patch and two hundred closed interlocks',{skip:!(donor&&portrait&&stance)},()=>{
 const {parts,skin,atlas}=uniformFit(donor,portrait,stance);
 assert.equal(digest(JSON.stringify(parts)),proof.mesh);
 assert.equal(parts.length,proof.parts);
 assert.deepEqual(atlas.swatches,proof.pigment);
 assert.equal(atlas.panels.length,9);
 for(const name of ['Zip tape','Box stop','Upper stop','Slider','Left turned cuff','Right turned cuff',
  'Left inset','Right inset','Left hand warmer','Right hand warmer','Rescue patch','Cross stem','Band collar','Jacket lining'])
  assert.equal(parts.filter(m=>m.name===name).length,1,name);
 const welt=parts.find(m=>m.name==='Left chest rust welt');
 assert.ok(welt.vertices.every(([x,y,z])=>x<0&&y>1340&&z>0));
 const teeth=parts.filter(m=>m.name.startsWith('Interlock '));
 assert.equal(teeth.length,200);
 for(const tooth of teeth)assert.equal(topology(tooth).euler,2);
 assert.deepEqual(jacketCheck(skin,parts),proof.clearance);
});

test('Porter coat comparison embeds calibrated pairs, rejects writes and protects existing sites',{skip:!site},async t=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),proof.page);
 const images=[...html.matchAll(/data:image\/png;base64,([^"]+)/g)].map(m=>pngInfo(Buffer.from(m[1],'base64')));
 assert.equal(images.length,40);
 for(let j=0;j<16;j+=2){
  assert.equal(images[j].width*2,images[j+1].width);
  assert.equal(images[j].height*2,images[j+1].height);
 }
 for(const p of images.slice(16))assert.deepEqual([p.width,p.height],[632,744]);
 assert.throws(()=>exportPorterCoat(null,null,null,site,null),/fresh folder/);
 const server=stanceServer(site,proof);
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal(digest(await (await fetch(url)).text()),proof.page);
 assert.equal((await fetch(url,{method:'POST'})).status,403);
 assert.equal((await fetch(url+'/notes.json')).status,404);
});
