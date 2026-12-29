import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';
import {uniformFit,exportClerkCoat} from '../scripts/play/clerk-shirt-review.mjs';
import {jacketCheck,topology} from '../scripts/play/clerk-shirt-audit.mjs';

const read=id=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/clerk-'+id+'.json',import.meta.url)));
const prior=read('stance-04'),proof=read('shirt-05');
const {ROOK_DONOR:donor,CLERK_03:portrait,CLERK_04:stance,CLERK_05:site}=process.env;

test('Clerk 05 carries the 03/04 fit through all paintings and all 24 independent turns',()=>{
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
 for(const r of openings)assert.ok(r.vertexGapMm>6.4);
 for(const d of Object.values(handHem))assert.ok(d>90);
});

test('Clerk coat swatches separate the cream collar tape, smoky snaps and quilted wool',()=>{
 const p=proof.pigment;
 assert.equal(Object.keys(p).length,19);
 assert.ok(p.stripe.mean[0]>p.collar.mean[0]+115);
 assert.ok(p.quilt.mean[2]>p.quilt.mean[1]);
 assert.ok(p.snap.mean[0]>p.snap.mean[2]+12);
 assert.ok(p.metal.mean[0]>p.metal.mean[1]+11);
 for(const m of Object.values(p)){
  assert.match(m.id,/^(body-[134]|rear-1)$/);
  assert.ok(m.count>=10&&m.count<=m.cell[2]*m.cell[3]);
 }
});

test('Clerk keeps paired pockets and elbow patches, returns on the flaps and 190 closed zipper teeth',{skip:!(donor&&portrait&&stance)},()=>{
 const {parts,skin,atlas}=uniformFit(donor,portrait,stance);
 assert.equal(digest(JSON.stringify(parts)),proof.mesh);
 assert.equal(parts.length,proof.parts);
 assert.deepEqual(atlas.swatches,proof.pigment);
 assert.equal(atlas.patches.length,7);
 for(const name of ['Inset zipper tape','Stop','Slider','Standing collar','Cream collar stripe','Hem facing','Lining'])
  assert.equal(parts.filter(m=>m.name===name).length,1,name);
 for(const side of ['Left ','Right '])for(const detail of ['button cuff','shoulder inset','front waist tab','back waist tab',
  'chest pouch','pointed flap','pointed flap turn 1','elbow shield','slanted welt','sleeve button lip','snap face']){
  const piece=parts.find(m=>m.name===side+detail);
  assert.ok(piece&&piece.vertices.every(([x])=>side==='Right '?x>0:x<0),side+detail);
 }
 const teeth=parts.filter(m=>m.kind==='alloy'&&m.name.includes('tooth '));
 assert.equal(teeth.length,190);
 for(const tooth of teeth)assert.equal(topology(tooth).euler,2);
 assert.deepEqual(jacketCheck(skin,parts),proof.clearance);
});

test('Clerk coat comparison embeds calibrated pairs, rejects writes and protects existing sites',{skip:!site},async t=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),proof.page);
 const images=[...html.matchAll(/data:image\/png;base64,([^"]+)/g)].map(m=>pngInfo(Buffer.from(m[1],'base64')));
 assert.equal(images.length,40);
 for(let j=0;j<16;j+=2){
  assert.equal(images[j].width*2,images[j+1].width);
  assert.equal(images[j].height*2,images[j+1].height);
 }
 for(const p of images.slice(16))assert.deepEqual([p.width,p.height],[632,744]);
 assert.throws(()=>exportClerkCoat(null,null,null,site,null),/fresh folder/);
 const server=stanceServer(site,proof);
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal(digest(await (await fetch(url)).text()),proof.page);
 assert.equal((await fetch(url,{method:'POST'})).status,403);
 assert.equal((await fetch(url+'/notes.json')).status,404);
});
