import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';
import {handsCheck} from '../scripts/play/van-esch-hands-audit.mjs';
import {prepareHands,exportHands} from '../scripts/play/van-esch-hands-review.mjs';
import {handStage,handRender} from '../scripts/play/van-esch-hands-render.mjs';
import {neckContact} from '../scripts/play/van-esch-hands-pigment.mjs';

const read=id=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/van-esch-'+id+'.json',import.meta.url)));
const proof=read('hands-07'),geometry=proof.geometry;
const {ROOK_DONOR:donor,VAN_ESCH_03:portrait,VAN_ESCH_05:shirt,VAN_ESCH_06:lower,VAN_ESCH_07:site}=process.env;

test('Van Esch hands preserve the portrait, stance source and coat and trouser identities',()=>{
 const prior=read('lower-06');
 assert.deepEqual(proof.inputs,{...prior.inputs,lower:prior.page});
 assert.equal(geometry.portraitCut,read('stance-04').head.geometry);
 assert.ok(geometry.maxChangeMm<1);
 assert.deepEqual(geometry.cuts,{handSelf:0,nails:0,coat:0,trousers:0,body:0});
 assert.ok(geometry.trianglesChecked>250000);
 for(const q of Object.values(geometry.clearance)){
  assert.ok(q.wristCuff>7.8&&q.handSkirt>21&&q.handTrousers>19);
 }
 assert.equal(Object.keys(proof.pigment).length,10);
 for(const [id,q] of Object.entries(proof.pigment)){
  assert.ok(q.taps>=(id.startsWith('nail')?12:200));
  assert.ok(q.mean[0]>q.mean[2]+40);
 }
});

test('Each fitted nail is visible under the production cuffs and each registration remains in its own cell',()=>{
 assert.equal(proof.views.length,38);
 const pairs=proof.views.filter(v=>v.group==='pairs');
 assert.equal(pairs.length,14);
 for(const p of pairs){
  const n=p.view.startsWith('rear')?2:1;
  assert.ok(p.x>=0&&p.x+92*n<=(n===2?543:362));
  assert.ok(p.counts.hand>14000&&p.counts.underCuff>1800);
 }
 const turns=proof.views.filter(v=>v.group==='detail');
 assert.equal(turns.length,18);
 assert.equal(Object.keys(geometry.beds).length,10);
 for(const [key,f] of Object.entries(geometry.beds)){
  assert.equal(f.edge,48);
  assert.ok(f.width>5&&f.length>6);
  assert.ok(f.rise[0]>.1&&f.rise[1]<.48);
  assert.ok(turns.some(t=>t.counts.nails[key]>1400),key);
 }
 assert.equal(proof.views.filter(q=>q.group==='collar').length,6);
});

test('The neck contact adjustment leaves beard, scarf and upper head untouched',()=>{
 const meshes=[{kind:'skin'},{kind:'hair'},{kind:'silk'}];
 const pixels=new Uint8ClampedArray(16).fill(142);
 neckContact(meshes,pixels,[0,0,1,2],[0,1502,-42,0,1552,38,0,1510,87,0,1507,-73],[1,1,1,1]);
 assert.ok(pixels[0]<142);
 assert.ok(pixels.slice(3).every(v=>v===142));
});

test('Rebuild Van Esch hands and compare the geometry, shirt contacts and nail plate render',{skip:!(donor&&portrait&&shirt&&lower)},()=>{
 const study=prepareHands(donor,portrait,shirt,lower);
 assert.deepEqual(study.material.audit,proof.pigment);
 assert.deepEqual(handsCheck(study),geometry);
 assert.deepEqual(study.skin.digits,study.surface.digits);
 const stage=handStage(study);
 for(const p of proof.views.filter(v=>v.pitch&&v.side==='left'||v.neck&&v.view==='body-3')){
  const {group,ss,render,counts,...card}=p;
  const result=handRender(study,stage,card);
  assert.equal(result.audit.render,render);
  assert.deepEqual(result.audit.counts,counts);
 }
});

test('The archived hand review is immutable and contains native reference crops',{skip:!site},async t=>{
 const page=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(page),proof.page);
 const images=[...page.matchAll(/data:image\/png;base64,([^"]+)/g)].map(m=>pngInfo(Buffer.from(m[1],'base64')));
 assert.equal(images.length,58);
 for(const {group,view} of proof.views){
  if(group!=='detail'){
   const n=view.startsWith('rear')?2:1;
   const ref=images.shift();
   assert.equal(ref.width,(group==='collar'?150:92)*n);
   assert.equal(ref.height,(group==='collar'?102:106)*n);
  }
  assert.ok(images.shift().width>=438);
 }
 assert.throws(()=>exportHands(null,null,null,null,site,null),/new folder/);
 const server=stanceServer(site,proof);
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal(digest(await (await fetch(url)).text()),proof.page);
 assert.equal((await fetch(url,{method:'POST'})).status,403);
 assert.equal((await fetch(url+'/notes')).status,404);
});
