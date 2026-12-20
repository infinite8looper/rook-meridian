import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';
import {prepareMairStance} from '../scripts/play/mair-stance-review.mjs';
import {mairDressed,exportMairCoat} from '../scripts/play/mair-shirt-review.mjs';
import {mairCoatAudit} from '../scripts/play/mair-shirt.mjs';
import {panelEdges} from '../scripts/play/cast-pattern.mjs';

const archive=id=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/mair-'+id+'.json',import.meta.url)));
const proof=archive('shirt-05');
const {ROOK_DONOR:donor,MAIR_PORTRAIT:portrait,MAIR_STANCE:stance,MAIR_SHIRT:site}=process.env;

test('Mair 05 compares the fixed head and stance in all eight paintings and 24 turns',()=>{
 assert.equal(proof.inputs.portrait,archive('portrait-03').page);
 assert.equal(proof.inputs.stance,archive('stance-04').page);
 assert.equal(proof.role,'mair');
 assert.equal(proof.revision,5);
 assert.equal(Object.keys(proof.results).length,8);
 for(const [id,r] of Object.entries(proof.results)){
  const limit=id.startsWith('rear')?22:id==='body-1'?2.2:id==='body-4'?4:11;
  assert.ok(r.meanPx<limit,id);
  assert.equal(r.samples,2*(r.rows[1]-r.rows[0]+1));
 }
 assert.deepEqual(proof.turns.map(t=>t.yaw),Array.from({length:24},(_,i)=>15*i));
 assert.equal(new Set(proof.turns.map(t=>t.render)).size,24);
 assert.ok(proof.turns.every(t=>t.exposed===0));
});

test('Mair 05 sleeves join both openings without a missed skin ray',()=>{
 const q=proof.clearance;
 assert.equal(q.openings.length,4);
 assert.deepEqual(q.openings.slice(-2),[64,64]);
 assert.equal(q.joined,128);
 assert.equal(q.crossings+q.sleeves.body+q.sleeves.self,0);
 assert.deepEqual(q.errors,{});
 const rays=Object.values(q.sleeves.rays);
 assert.equal(rays.length,4);
 for(const r of rays){
  assert.ok(r.minRadialMm>4.9);
  assert.equal(r.missed,0);
 }
});

test('Mair 05 reproduces the fitted outfit, folded edges and all triangle checks',{skip:!(donor&&portrait&&stance)},()=>{
 const {parts,skin,model,inputs}=mairDressed(prepareMairStance(donor),portrait,stance);
 assert.deepEqual(inputs,proof.inputs);
 assert.equal(digest(JSON.stringify(parts)),proof.mesh);
 assert.equal(parts.length,proof.parts);
 assert.equal(model[0].kind,'form');
 assert.equal(model[1].kind,'skin');
 assert.ok(parts.every(p=>['coat','apron'].includes(p.layer)));
 assert.equal(parts.filter(p=>p.kind==='brownHorn').length,5);
 for(const label of ['front apron','apron breast','right back apron','left back apron','left harness','right harness','linen']){
  const m=parts.find(p=>p.name==='Mair · '+label);
  assert.ok(m,label);
  assert.equal(panelEdges(m).length,0,label);
 }
 assert.deepEqual(mairCoatAudit(skin,parts),proof.clearance);
});

test('Mair 05 protects the archive and serves read-only comparisons',{skip:!site},async t=>{
 const page=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(page),proof.page);
 const images=[...page.matchAll(/src="data:image\/png;base64,([^"]+)"/g)];
 assert.equal(images.length,40);
 for(const [,encoded] of images.slice(16)){
  const {width,height}=pngInfo(Buffer.from(encoded,'base64'));
  assert.deepEqual([width,height],[580,1090]);
 }
 assert.throws(()=>exportMairCoat(null,null,null,site,null),/new study/);
 const server=stanceServer(site,proof);
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal(digest(await (await fetch(url)).text()),proof.page);
 assert.equal((await fetch(url,{method:'POST'})).status,403);
 assert.equal((await fetch(url+'/notes')).status,404);
});
