import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {prepareFatherStance,fatherHead,auditFatherStance,exportFatherStance} from '../scripts/play/father-stance-review.mjs';

const read=name=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/father-'+name+'.json',import.meta.url)));
const report=read('stance-04');
const {ROOK_DONOR:donor,FATHER_PORTRAIT:portrait,FATHER_STANCE:site}=process.env;

test('Father 04 keeps the portrait and leaves room for tread and trouser fabric',()=>{
 assert.equal(report.head.page,read('portrait-03').page);
 assert.equal(report.head.cutMm,1495);
 assert.ok(report.head.shoulderPoints>0);
 assert.equal(report.surface.initial.crossings,430);
 assert.equal(report.surface.current.crossings,0);
 for(const s of ['l','r']){
  assert.ok(report.surface.current.handThighVertexGapMm[s]>15);
  for(const h of Object.values(report.feet[s]))assert.ok(h>=30&&h<33);
 }
});

test('Father 04 accounts for camera-only changes, the duplicate hand and remaining rear errors',()=>{
 assert.deepEqual(report.order,['initial','camerasOnly','stanceOnly','current']);
 const {body,rear}=report.sheets;
 assert.equal(body.current.fingers.n,200);
 assert.equal(rear.current.fingers.n,60);
 for(const row of [body,rear])for(const key of ['pose','fingers','tips','wrists','shoulders','thumbs'])
  assert.ok(row.current[key].mean<row.initial[key].mean,key);
 assert.ok(body.stanceOnly.pose.mean>body.initial.pose.mean);
 assert.ok(rear.current.tips.max>50);
 for(const id of ['rear-1','rear-2'])assert.ok(Math.abs(report.views[id].nearHand.current.bottomError)<6);
 for(let i=1;i<=6;i++)assert.ok(report.views['body-'+i].spill.current.shoulders<20);
 assert.ok(report.views['body-6'].spill.current.wrists>report.views['body-6'].spill.initial.wrists);
});

test('Father 04 preserves both central neck and head, joint lengths and shared wrist pivot',
 {skip:(!donor||!portrait)&&'Set ROOK_DONOR and FATHER_PORTRAIT'},()=>{
 const fit=prepareFatherStance(donor);
 assert.deepEqual(fit.data.detections['body-3'].hands.left,[]);
 for(const [id,side] of Object.entries({'body-3':'right','body-5':'left'}))
  assert.ok(Object.keys(fit.marks[id]).every(k=>k.startsWith(side)));
 for(const s of ['left','right'])assert.deepEqual(fit.joints[s+'-wrist'].rest,fit.joints[s+'-hand-0'].rest);
 const lengths=a=>a.slice(1).map((p,i)=>Math.hypot(...p.map((x,j)=>x-a[i][j])));
 for(const [name,chain] of Object.entries(fit.skin.digits)){
  const original=lengths(fit.baseline.digits[name]);
  for(const [i,n] of lengths(chain).entries())assert.ok(Math.abs(original[i]-n)<1e-6,name);
 }
 const {proof}=fatherHead(fit,portrait);
 const expected=structuredClone(report);
 delete expected.page;
 for(const v of Object.values(expected.views))delete v.spill;
 assert.deepEqual(auditFatherStance(fit,proof),expected);
});

test('Father 04 serves the embedded eight views at native size without exposing the source mesh',
 {skip:!site&&'Set FATHER_STANCE'},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.doesNotMatch(html,/"vertices"|"triangles"|fetch\(/);
 assert.equal((html.match(/<button data-cell=/g)||[]).length,37);
 const frames=[...html.matchAll(/<image class="blue" width="(\d+)" height="(\d+)" href="data:image\/png;base64,([^"]+)"/g)];
 assert.equal(frames.length,32);
 for(const [,w,h,src] of frames){
  const {width,height}=pngInfo(Buffer.from(src,'base64'));
  const scale=h==='724'?2:1;
  assert.deepEqual([width,height],[+w*scale,+h*scale]);
 }
 assert.throws(()=>exportFatherStance(null,null,site,null),/fresh/);
});
