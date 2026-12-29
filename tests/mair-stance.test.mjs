import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from '../scripts/play/reference-set.mjs';
import {mairArt} from '../scripts/play/mair-measure.mjs';
import {mairHead,prepareMairStance,auditMairStance,exportMairStance} from '../scripts/play/mair-stance-review.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';

const {ROOK_DONOR:donor,MAIR_PORTRAIT:portrait,MAIR_STANCE:site}=process.env;
const read=id=>JSON.parse(readFileSync(join(mairArt,'../mair-'+id+'.json')));
const report=read('stance-04');

test('Mair 04 retains her verified 03 geometry while resolving the base crossings',{skip:!donor||!portrait},()=>{
 const fit=prepareMairStance(donor),{proof,model}=mairHead(fit,portrait);
 assert.equal(proof.page,read('portrait-03').page);
 assert.equal(proof.vertices,67106);
 assert.equal(proof.portraitCut,report.head.portraitCut);
 assert.equal(model[0].triangles.length,134116);
 const actual=auditMairStance(fit,proof);
 for(const v of Object.values(report.views))assert.ok(v.spill.current);
 const frozen=structuredClone(report);
 for(const v of Object.values(frozen.views))delete v.spill;
 delete frozen.page;
 assert.deepEqual(actual,frozen);
 assert.equal(actual.surface.current.crossings,0);
 assert.ok(actual.surface.initial.crossings>200);
});

test('Mair markers stay inside the hand while the lengths and sole allowances are preserved',()=>{
 for(const side of ['left','right']){
  const initial=report.hands.initial[side],hand=report.hands.current[side];
  assert.ok(hand.wrist.inside);
  assert.equal(Object.keys(hand.fingers).length,5);
  for(const [name,f] of Object.entries(hand.fingers)){
   assert.equal(f.samples,13);
   assert.equal(f.outside,0);
   assert.deepEqual(f.lengthsMm,initial.fingers[name].lengthsMm);
   assert.ok(f.minZGapMm>.5);
  }
  assert.ok(report.surface.current.handThighVertexGapMm[side[0]]>30);
  const foot=report.feet[side[0]];
  assert.ok(foot.floorMm>27&&foot.floorMm<34&&Math.abs(foot.ballMm-foot.heelMm)<4);
 }
});

test('Mair compares both registrations and forms on the original six and rear pair',()=>{
 assert.equal(Object.keys(report.views).length,8);
 assert.deepEqual(report.order,['initial','camerasOnly','stanceOnly','current']);
 for(const sheet of Object.values(report.sheets)){
  for(const metric of ['pose','fingers']){
   assert.equal(sheet.current[metric].n,sheet.initial[metric].n);
   assert.ok(sheet.current[metric].mean<sheet.initial[metric].mean);
  }
 }
 assert.ok(report.sheets.rear.camerasOnly.fingers.mean<report.sheets.rear.current.fingers.mean);
 for(const k of ['rear-1','rear-2'])assert.ok(report.views[k].nearHand.current.bottomError<20);
});

test('Mair read-only standing workbook has all overlays and no downloadable fitted mesh',{skip:!site},async()=>{
 const page=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(page),report.page);
 assert.equal((page.match(/<image class="blue"/g)||[]).length,32);
 assert.ok(!/\.obj\b|const \{model,views/.test(page));
 assert.throws(()=>exportMairStance(donor,portrait,site,join(site,'report.json')),/fresh/);
 const server=stanceServer(site,report);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const root='http://127.0.0.1:'+server.address().port;
  assert.equal(await (await fetch(root)).text(),page);
  assert.equal((await fetch(root+'/body.obj')).status,404);
  assert.equal((await fetch(root,{method:'POST'})).status,403);
 }finally{server.close()}
});
