import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from '../scripts/play/reference-set.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';
import {guardArt} from '../scripts/play/guard-measure.mjs';
import {checkFingerChains} from '../scripts/play/cast-finger-check.mjs';
import {prepareGuardStance,guardHead,auditGuardStance,exportGuardStance} from '../scripts/play/guard-stance-review.mjs';

const {ROOK_DONOR:donor,GUARD_PORTRAIT:portrait,GUARD_STANCE:site}=process.env;
const read=id=>JSON.parse(readFileSync(join(guardArt,'../guard-'+id+'.json')));
const report=read('stance-04');

test('Guard 04 verifies the original 03 cut and locks the head and centre of the neck',{skip:!donor||!portrait},()=>{
 const fit=prepareGuardStance(donor),{proof}=guardHead(fit,portrait);
 assert.equal(proof.page,read('portrait-03').page);
 assert.equal(proof.vertices,68134);
 assert.equal(proof.triangles,135888);
 assert.equal(proof.portraitCut,report.head.portraitCut);
 assert.equal(proof.lock.vertices,67622);
 assert.ok(fit.baseline.vertices.some(([x,y],i)=>y>1475&&Math.abs(x)>75&&fit.skin.vertices[i][1]<y-12));
 for(const [i,p] of fit.baseline.vertices.entries())if(p[1]>=1515||p[1]>=1460&&Math.abs(p[0])<=55)
  assert.deepEqual(fit.skin.vertices[i],p);
 const marks=fit.marks['rear-2'];
 assert.equal(fit.data.detections['rear-2'].hands.right.length,21);
 assert.deepEqual(Object.keys(marks).filter(k=>k.startsWith('right-hand-')),['right-hand-0']);
 const expected=structuredClone(report);
 delete expected.page;
 for(const view of Object.values(expected.views))delete view.spill;
 assert.deepEqual(auditGuardStance(fit,proof),expected);
 const id='left-hand-12',point=fit.joints[id].rest;
 fit.joints[id].rest=[point[0],point[1],point[2]+80];
 assert.throws(()=>checkFingerChains(fit.skin,fit.joints),/joint drift/);
 fit.skin.digits['left-middle'][3]=fit.joints[id].rest;
 assert.ok(checkFingerChains(fit.skin,fit.joints).left.fingers.middle.outside>0);
});

test('Guard 04 clears the floor and retains the digit lengths and all marker chains',()=>{
 assert.equal(report.surface.initial.crossings,292);
 assert.equal(report.surface.current.crossings,0);
 assert.equal(Object.keys(report.pose).length,12);
 assert.ok(Object.values(report.pose).every(t=>t.inside&&t.gap>10));
 for(const side of ['left','right']){
  const hand=report.hands.current[side],initial=report.hands.initial[side];
  assert.ok(hand.wrist.inside);
  assert.equal(Object.keys(hand.fingers).length,5);
  for(const [id,f] of Object.entries(hand.fingers)){
   assert.equal(f.samples,13);
   assert.equal(f.outside,0);
   assert.ok(f.minZGapMm>.5);
   assert.deepEqual(f.lengthsMm,initial.fingers[id].lengthsMm);
  }
  const foot=report.feet[side[0]];
  assert.ok(foot.floorMm>28&&foot.floorMm<30);
  assert.ok(foot.heelMm>foot.ballMm&&foot.heelMm-foot.ballMm<4);
  assert.ok(report.surface.current.handThighVertexGapMm[side[0]]>35);
 }
});

test('Guard 04 pairs each stance with each camera and reports the rear discrepancy separately',()=>{
 assert.equal(Object.keys(report.views).length,8);
 assert.deepEqual(report.order,['initial','camerasOnly','stanceOnly','current']);
 for(const [name,sheet] of Object.entries(report.sheets)){
  const views=Object.entries(report.views).filter(([k])=>k.startsWith(name)).map(([,v])=>v);
  assert.equal(views.length,name==='body'?6:2);
  for(const v of views){
   assert.ok(name==='rear'?v.crownY===28:v.crownY>=9&&v.crownY<=11);
   assert.ok([708,709,1372,1373].includes(v.floorY));
   if(name==='rear')assert.ok(Math.abs(v.nearHand.current.bottomError)<10);
  }
  for(const area of ['feet','wrists','shoulders']){
   const sum=mode=>views.reduce((n,v)=>n+v.spill[mode][area],0);
   assert.ok(sum('current')<sum('initial'),name+' '+area);
  }
  for(const key of ['pose','fingers']){
   for(const mode of report.order)assert.equal(sheet[mode][key].n,sheet.initial[key].n);
   assert.ok(sheet.current[key].mean<sheet.initial[key].mean);
  }
 }
 assert.equal(report.sheets.rear.current.fingers.n,40);
 assert.equal(report.sheets.body.current.fingers.n,200);
});

test('Guard 04 provides read-only comparisons and no geometry download',{skip:!site},async()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.equal((html.match(/<image class="blue"/g)||[]).length,32);
 assert.ok(html.includes('right fingertips in rear-2'));
 assert.ok(!/\.obj\b|const \{model,views/.test(html));
 assert.throws(()=>exportGuardStance(donor,portrait,site,join(site,'report.json')),/fresh/);
 const server=stanceServer(site,report);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const url='http://127.0.0.1:'+server.address().port+'/';
  assert.equal(await (await fetch(url)).text(),html);
  assert.equal((await fetch(url+'body.obj')).status,404);
  assert.equal((await fetch(url,{method:'POST'})).status,403);
 }finally{await new Promise(resolve=>server.close(resolve))}
});
