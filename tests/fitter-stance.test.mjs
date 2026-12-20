import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from '../scripts/play/reference-set.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';
import {fitterArt} from '../scripts/play/fitter-measure.mjs';
import {fitterFingerCheck} from '../scripts/play/fitter-finger-check.mjs';
import {prepareFitterStance,fitterHead,auditFitterStance,exportFitterStance} from '../scripts/play/fitter-stance-review.mjs';

const {ROOK_DONOR:donor,FITTER_PORTRAIT:portrait,FITTER_STANCE:site}=process.env;
const read=id=>JSON.parse(readFileSync(join(fitterArt,'../fitter-'+id+'.json')));
const report=read('stance-04');

test('Fitter 04 locks the actual 03 neck cut, restores all eight views and regenerates the report',{skip:!donor||!portrait},()=>{
 const fit=prepareFitterStance(donor),{proof}=fitterHead(fit,portrait);
 assert.equal(proof.page,read('portrait-03').page);
 assert.equal(proof.vertices,67842);
 assert.equal(proof.triangles,135492);
 assert.equal(fit.fixed,report.head.portraitCut);
 assert.equal(fit.data.detections['body-5'].hands.left.length,0);
 const marks=fit.marks['body-5'];
 assert.deepEqual(Object.keys(marks).filter(k=>k.includes('-hand-')),
  [8,12,16,20].map(i=>'left-hand-'+i));
 assert.deepEqual(report.manual['body-5'].tips,[8,12,16,20].map(i=>marks['left-hand-'+i]));
 const expected=structuredClone(report);
 delete expected.page;
 for(const view of Object.values(expected.views))delete view.spill;
 assert.deepEqual(auditFitterStance(fit,proof),expected);
 const id='left-hand-12',point=fit.joints[id].rest;
 fit.joints[id].rest=[point[0],point[1],point[2]+80];
 assert.throws(()=>fitterFingerCheck(fit.skin,fit.joints),/marker drift/);
 fit.skin.digits['left-middle'][3]=fit.joints[id].rest;
 assert.ok(fitterFingerCheck(fit.skin,fit.joints).left.fingers.middle.outside>0);
});

test('Fitter 04 retains clearances under both soles and every measured finger segment length',()=>{
 assert.equal(report.surface.initial.crossings,264);
 assert.equal(report.surface.current.crossings,0);
 for(const side of ['left','right']){
  const hand=report.hands.current[side],initial=report.hands.initial[side];
  assert.equal(Object.keys(hand.pose).length,6);
  assert.ok(Object.values(hand.pose).every(j=>j.inside&&j.gap>10));
  assert.equal(Object.keys(hand.fingers).length,5);
  for(const [id,f] of Object.entries(hand.fingers)){
   assert.equal(f.samples,13);
   assert.equal(f.outside,0);
   assert.ok(f.minZGapMm>.5);
   assert.deepEqual(f.lengthsMm,initial.fingers[id].lengthsMm);
  }
  const foot=report.feet[side[0]];
  assert.ok(foot.floorMm>30&&foot.floorMm<32);
  assert.ok(foot.heelMm>foot.ballMm&&foot.heelMm-foot.ballMm<4);
  assert.ok(report.surface.current.handThighVertexGapMm[side[0]]>55);
 }
});

test('Fitter 04 compares both camera registrations against both shapes',()=>{
 assert.equal(Object.keys(report.views).length,8);
 assert.deepEqual(report.order,['initial','camerasOnly','stanceOnly','current']);
 for(const [name,sheet] of Object.entries(report.sheets)){
  const views=Object.entries(report.views).filter(([k])=>k.startsWith(name)).map(([,v])=>v);
  assert.equal(views.length,name==='body'?6:2);
  for(const v of views){
   assert.equal(v.crownY,name==='body'?8:24);
   assert.ok(v.floorY===1378||v.floorY===715||v.floorY===716);
   if(name==='rear')assert.ok(Math.abs(v.nearHand.current.bottomError)<10);
  }
  for(const area of ['feet','wrists','shoulders']){
   const sum=mode=>views.reduce((n,v)=>n+v.spill[mode][area],0);
   assert.ok(sum('current')<sum('initial'));
  }
  for(const key of ['pose','fingers']){
   for(const mode of report.order)assert.equal(sheet[mode][key].n,sheet.initial[key].n);
   assert.ok(sheet.current[key].mean<sheet.initial[key].mean);
  }
 }
 assert.ok(report.sheets.body.current.pose.max>report.sheets.body.initial.pose.max);
});

test('Fitter 04 read-only overlay identifies the four manual picks and withholds the mesh',{skip:!site},async()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.equal((html.match(/<image class="blue"/g)||[]).length,32);
 assert.ok(html.includes('four hand-traced fingertips'));
 assert.ok(!/\.obj\b|const \{model,views/.test(html));
 assert.throws(()=>exportFitterStance(donor,portrait,site,join(site,'report.json')),/fresh/);
 const server=stanceServer(site,report);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const url='http://127.0.0.1:'+server.address().port;
  assert.equal(await (await fetch(url)).text(),html);
  assert.equal((await fetch(url+'/notes')).status,404);
  assert.equal((await fetch(url,{method:'POST'})).status,403);
 }finally{server.close()}
});
