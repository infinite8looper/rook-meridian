import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from '../scripts/play/reference-set.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';
import {prepareMairStance} from '../scripts/play/mair-stance-review.mjs';
import {mairHandsRig,mairBands,mairManicure,mairTurn} from '../scripts/play/mair-hand-render.mjs';
import {mairHandTips,mairHandContact,mairInspect} from '../scripts/play/mair-hand-audit.mjs';
import {exportMairHands} from '../scripts/play/mair-hands-review.mjs';
import {png} from '../scripts/play/cast-png.mjs';

const read=id=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/mair-'+id+'.json',import.meta.url)));
const proof=read('hands-07');
const {ROOK_DONOR:donor,MAIR_PORTRAIT:portrait,MAIR_STANCE:stance,MAIR_HANDS:site}=process.env;

test('Mair 07 stays registered to her own four archived studies',()=>{
 assert.equal(proof.actor,'Mair Bell');
 assert.equal(proof.revision,7);
 assert.equal(proof.base.portrait,read('portrait-03').page);
 assert.equal(proof.base.stance,read('stance-04').page);
 assert.equal(proof.base.coat,read('shirt-05').mesh);
 assert.equal(proof.base.lower,read('lower-06').mesh);
 assert.equal(proof.prior,read('lower-06').page);
 assert.equal(proof.hands.length,14);
 assert.equal(proof.neck.length,8);
 assert.equal(proof.hands.flatMap(h=>h.tips).length,70);
 for(const h of proof.hands){
  assert.equal(h.stats.blue+h.stats.edge,0);
  assert.ok(h.stats.hand>10000);
 }
 assert.equal(proof.contact.crossings,0);
 for(const row of Object.values(proof.contact.cuffs))assert.ok(row.samples>1400&&row.nearestVertexMm>5);
});

test('Mair 07 isolates wrist, nail and throat pigment and checks ten curved plates',()=>{
 assert.equal(proof.swatches.throat.id,'face-1');
 for(const [id,q] of Object.entries(proof.swatches)){
  assert.ok(q.count>15&&q.mean[0]>q.mean[1]+14&&q.mean[1]>q.mean[2]+4,id);
 }
 assert.equal(proof.nails.length,10);
 assert.equal(new Set(proof.nails.map(p=>p.origin.join(','))).size,10);
 for(const n of proof.nails)assert.ok(n.widthMm>5&&n.lengthMm>5&&n.triangles>=900,n.id);
 for(const f of proof.detail){
  assert.equal(Object.keys(f.stats.nails).length,5);
  assert.ok(Object.values(f.stats.nails).every(k=>k>=600));
 }
});

test('Mair 07 records both wrists and the high collar at every turn',()=>{
 assert.deepEqual(proof.turns.map(q=>q.yaw),Array.from({length:24},(_,i)=>i*15));
 for(const t of proof.turns){
  for(const s of ['right','left']){
   const r=t[s].stats;
   assert.ok(r.hand>0);
   assert.equal(r.blue+r.edge,0);
  }
  assert.ok(t.collar.stats.shirt>0);
  assert.equal(t.collar.stats.blue,0);
 }
});

test('Mair 07 replays physical contacts, nails, fingertips and neckline pixels',{skip:!(donor&&portrait&&stance)},()=>{
 const fit=prepareMairStance(donor),rig=mairHandsRig(fit,portrait,stance);
 assert.deepEqual(rig.base,proof.base);
 assert.deepEqual(mairHandContact(fit,rig),proof.contact);
 for(const p of proof.hands)assert.deepEqual(mairHandTips(fit,p.id,p.side),p.tips);
 const bands=mairBands(rig.model);
 function check(record,draw){
  const stats={},frame=draw(mairInspect(stats));
  assert.deepEqual(stats,record.stats);
  assert.equal(digest(png(frame.pixels,frame.w,frame.h)),record.png);
 }
 for(const f of proof.detail)check(f,i=>mairManicure(rig,bands[f.side],f.side,i));
 for(const t of proof.turns.filter(r=>r.yaw===45||r.yaw===315))
  check(t.collar,i=>mairTurn(rig,bands.neck,null,t.yaw,i));
});

test('Mair 07 archive pairs all 22 crops and rejects updates',{skip:!site},async t=>{
 const page=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(page),proof.page);
 const records=[...proof.hands,...proof.neck,...proof.detail,...proof.turns.flatMap(a=>[a.right,a.left,a.collar])];
 assert.deepEqual([...page.matchAll(/src="data:image\/png;base64,([^"]+)"/g)].map(([,q])=>digest(Buffer.from(q,'base64'))),
  records.flatMap(q=>q.painting?[q.painting,q.png]:[q.png]));
 assert.throws(()=>exportMairHands(null,null,null,site,null),/fresh folder/);
 const server=stanceServer(site,proof);
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal(digest(await (await fetch(url)).text()),proof.page);
 assert.equal((await fetch(url,{method:'POST'})).status,403);
 assert.equal((await fetch(url+'/notes')).status,404);
});
