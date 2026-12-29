import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';
import {prepareWatchStance} from '../scripts/play/port-watch-stance-review.mjs';
import {handsCheck} from '../scripts/play/port-watch-hands-audit.mjs';
import {prepareHands,exportHands} from '../scripts/play/port-watch-hands-review.mjs';
import {handStage,handRender} from '../scripts/play/port-watch-hands-render.mjs';
import {neckContact} from '../scripts/play/port-watch-hands-pigment.mjs';

const read=id=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/port-watch-'+id+'.json',import.meta.url)));
const proof=read('hands-07'),geometry=proof.geometry;
const {ROOK_DONOR:donor,PORT_WATCH_03:portrait,PORT_WATCH_05:shirt,PORT_WATCH_06:lower,PORT_WATCH_07:site}=process.env;

test('Port watch hands preserve the portrait, stance source and coat and trouser identities',()=>{
 const prior=read('lower-06');
 assert.deepEqual(proof.inputs,{...prior.inputs,lower:prior.page});
 assert.equal(proof.inputs.portrait,read('stance-04').head.page);
 assert.ok(geometry.maxChangeMm<1);
 assert.deepEqual(geometry.cuts,{handSelf:0,nails:0,coat:0,trousers:0,body:0});
 assert.ok(geometry.trianglesChecked>280000);
 for(const q of Object.values(geometry.clearance)){
  assert.ok(q.wristCuff>2.5&&q.handSkirt>25&&q.handTrousers>10);
 }
 assert.equal(Object.keys(proof.pigment).length,10);
 for(const k of ['L','R']){
  const p=proof.pigment;
  assert.ok(p['nail'+k].mean[1]>p['back'+k].mean[1]+20);
  assert.ok(p['palm'+k].mean[0]<p['wrist'+k].mean[0]-14);
 }
 for(const [id,q] of Object.entries(proof.pigment)){
  assert.ok(q.taps>=(id.startsWith('nail')?20:260));
  assert.ok(q.mean[0]>q.mean[2]+40);
 }
});

test('Each fitted nail is visible under the production cuffs and each registration remains in its own cell',()=>{
 assert.equal(proof.views.length,40);
 const width={'body-1':369,'body-2':370,'body-3':331,'body-4':363,'body-5':359,'body-6':380,'rear-1':543,'rear-2':543};
 const pairs=proof.views.filter(v=>v.group==='pairs');
 assert.equal(pairs.length,14);
 for(const p of pairs){
  const n=p.view.startsWith('rear')?2:1;
  assert.ok(p.x>=0&&p.x+70*n<=width[p.view]);
  if(p.view==='rear-1'&&p.side==='left')assert.ok(p.counts.hand>3600&&p.counts.underCuff>600);
  else if(p.view==='rear-2'&&p.side==='right')assert.ok(p.counts.hand>4300&&p.counts.underCuff>700);
  else assert.ok(p.counts.hand>26000&&p.counts.underCuff>2700);
 }
 const turns=proof.views.filter(v=>v.group==='detail');
 assert.equal(turns.length,20);
 assert.equal(Object.keys(geometry.beds).length,10);
 assert.ok(turns.filter(t=>t.pitch===-34).length===2);
 for(const p of turns.filter(t=>t.pitch===-34))assert.ok(p.counts.hand>30000);
 for(const [key,f] of Object.entries(geometry.beds)){
  assert.equal(f.edge,60);
  assert.ok(f.width>6&&f.length>6);
  assert.ok(f.rise[0]>.1&&f.rise[1]<.48);
  assert.ok(turns.some(t=>t.counts.nails[key]>1400),key);
 }
 const collars=proof.views.filter(q=>q.group==='collar');
 assert.equal(collars.length,6);
 assert.ok(collars.every(q=>q.counts.neck>1000));
 assert.equal(new Set(proof.views.map(v=>v.render)).size,proof.views.length);
});

test('The neck contact adjustment leaves hair, coat and upper head untouched',()=>{
 const meshes=[{kind:'skin'},{kind:'hair'},{kind:'drill'}];
 const pixels=new Uint8ClampedArray(16).fill(142);
 neckContact(meshes,pixels,[0,0,1,2],[0,1502,-42,0,1556,38,0,1510,87,0,1507,-73],[1,1,1,1]);
 assert.ok(pixels[0]<142);
 assert.ok(pixels.slice(3).every(v=>v===142));
});

test('Rebuild Port watch hands and compare the geometry, shirt contacts and nail plate render',{skip:!(donor&&portrait&&shirt&&lower)},()=>{
 // 04 cuts the unrounded source first. The 07 audit also compares the
 // trim of the finished 04 body, whose vertices are already at 0.001 mm.
 assert.equal(prepareWatchStance(donor).fixed,read('stance-04').head.portraitCut);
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
 assert.equal(images.length,60);
 for(const {group,view} of proof.views){
  if(group!=='detail'){
   const n=view.startsWith('rear')?2:1;
   const ref=images.shift();
   assert.equal(ref.width,(group==='collar'?150:70)*n);
   assert.equal(ref.height,(group==='collar'?98:96)*n);
  }
  assert.ok(images.shift().width>=420);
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
