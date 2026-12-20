import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {once} from 'node:events';
import {tmpdir} from 'node:os';
import {exportWatchStance,prepareWatchStance} from '../scripts/play/port-watch-stance-review.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';
import {watchArt} from '../scripts/play/port-watch-measure.mjs';
import {digest} from '../scripts/play/reference-set.mjs';
const record=key=>JSON.parse(readFileSync(join(watchArt,'../port-watch-'+key+'.json')));
const proof=record('stance-04');
const {ROOK_DONOR:donor,WATCH_PORTRAIT:portrait,WATCH_STANCE:site}=process.env;

test('Watch 04 retains the full 03 head, reports all four independent comparisons and seats both boots',()=>{
 assert.equal(proof.head.page,record('portrait-03').page);
 assert.equal(proof.head.nominalMm,1800);
 assert.deepEqual(proof.order,['initial','camerasOnly','stanceOnly','current']);
 assert.equal(Object.keys(proof.views).length,8);
 for(const row of Object.values(proof.views)){
  assert(row.pose.length===4&&row.fingers.length===4);
  assert([...row.pose,...row.fingers].every(Number.isFinite));
 }
 for(const f of Object.values(proof.feet)){
  assert(f.floorMm>29&&f.heelMm<34&&f.ballMm<33);
 }
 assert(proof.sheets.body.current.fingers.mean<proof.sheets.body.initial.fingers.mean);
 assert(proof.sheets.rear.current.fingers.mean<proof.sheets.rear.initial.fingers.mean);
});
test('No strict underlayer crossings, both wrists and 130 digit points are internal',()=>{
 assert.equal(proof.surface.initial.crossings,330);
 assert.equal(proof.surface.current.crossings,0);
 for(const gap of Object.values(proof.surface.current.handThighVertexGapMm))assert(gap>18);
 let count=0;
 for(const hand of Object.values(proof.hands.current)){
  assert(hand.wrist.inside);
  for(const chain of Object.values(hand.fingers)){
   count+=chain.samples;
   assert.equal(chain.outside,0);
  }
 }
 assert.equal(count,130);
});
test('Finger lengths stay within 0.003 mm after the soft wrist blend',{skip:!donor},()=>{
 const fit=prepareWatchStance(donor);
 const span=(chain,i)=>Math.hypot(...chain[i+1].map((v,j)=>v-chain[i][j]));
 for(const [id,points] of Object.entries(fit.skin.digits)){
  for(let i=0;i<3;i++)assert(Math.abs(span(points,i)-span(fit.baseline.digits[id],i))<.003,id);
 }
});
test('Watch comparison regenerates from frozen inputs',{skip:!donor||!portrait},t=>{
 const root=mkdtempSync(join(tmpdir(),'rook-watch-fit-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 const next=join(root,'study'),file=join(root,'result.json');
 const report=exportWatchStance(donor,portrait,next,file);
 assert.equal(report.page,proof.page);
 assert.deepEqual(JSON.parse(readFileSync(file)),proof);
 assert.throws(()=>exportWatchStance(donor,portrait,next,file),/fresh/);
});
test('The blue fitting page is read only, has 32 overlays and contains no body mesh',{skip:!site},async t=>{
 const page=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(page),proof.page);
 assert.equal(page.match(/class="blue"/g).length,32);
 assert(!page.includes('"vertices":'));
 const server=stanceServer(site,proof);
 server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 assert.equal(await (await fetch(base)).text(),page);
 assert.equal((await fetch(base+'/notes')).status,404);
 assert.equal((await fetch(base,{method:'POST'})).status,403);
});
