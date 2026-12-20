import assert from 'node:assert/strict';
import test from 'node:test';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {selectMode} from '../scripts/play/cast-stance-audit.mjs';
import {height,preparePatientStance} from '../scripts/play/patient-stance.mjs';
import {patientHead,auditStance} from '../scripts/play/patient-stance-audit.mjs';
import {exportPatientStance,servePatientStance} from '../scripts/play/patient-stance-review.mjs';

const audit=name=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/patient-'+name+'.json',import.meta.url)));
const report=audit('stance-04'),portrait=audit('portrait-03');
const {ROOK_DONOR:donor,PATIENT_PORTRAIT:head,PATIENT_STANCE:site}=process.env;
const archived=!site&&'Set PATIENT_STANCE to the archived comparison';
const read=()=>readFileSync(join(site,'index.html'),'utf8');

test('Patient 04 preserves the difference between the portrait crown and nominal stature',()=>{
 assert.equal(report.head.page,portrait.page);
 assert.equal(report.head.fibres,portrait.fibres);
 assert.equal(report.head.crownMm,height);
 assert.equal(report.head.nominalMm,audit('01/reference').height);
 assert.equal(report.head.differenceMm,-16.321);
 assert.equal(report.surface.topology.euler,2);
 assert.equal(report.surface.current.crossings,0);
 assert.equal(report.surface.initial.crossings,386);
 for(const d of Object.values(report.surface.current.handThighVertexGapMm))assert.ok(d>14);
});

test('Patient 04 checks visible fingertips, profile exclusions, and both rear head offsets separately',()=>{
 const {body,rear}=report.sheets;
 assert.deepEqual(report.order,['initial','camerasOnly','stanceOnly','current']);
 assert.equal(body.current.pose.n,60);
 assert.equal(body.current.tips.n,50);
 assert.equal(rear.current.wrists.n,2);
 assert.equal(rear.current.tips.n,10);
 for(const sheet of [body,rear])for(const key of ['pose','fingers','shoulders','thumbs','tips'])
  assert.ok(sheet.current[key].mean<sheet.initial[key].mean,key);
 assert.ok(rear.current.wrists.mean>rear.initial.wrists.mean);
 assert.ok(body.stanceOnly.pose.mean>body.initial.pose.mean);
 assert.ok(report.views['body-6'].spill.current.shoulders>report.views['body-6'].spill.initial.shoulders);
 for(const id of ['rear-1','rear-2']){
  const row=report.views[id];
  assert.ok(Math.abs(row.headCheck.offset[0])>10);
  assert.ok(Math.abs(row.nearHand.current.bottomError)<3);
 }
});

test('Patient 04 leaves space for soles and records occluded floor marks as missing',()=>{
 for(const [side,{boundsMm,heelGapMm,forefootGapMm}] of Object.entries(report.feet)){
  assert.ok(boundsMm[1][0]>26&&heelGapMm>28&&forefootGapMm>27);
  assert.deepEqual(report.restMm[side+'-wrist'],report.restMm[side+'-hand-0']);
  const levels=['shoulder','elbow','wrist','knee','ankle'].map(k=>report.restMm[side+'-'+k][1]);
  assert.ok(levels.every((v,i)=>!i||v<levels[i-1]));
  for(const [id,row] of Object.entries(report.views)){
   const occluded=id==='body-3'&&side==='left'||id==='body-5'&&side==='right';
   const foot=row.feet[side];
   for(const k of ['gap','heelGap','forefootGap']){
    if(occluded)assert.equal(foot[k],null);
    else assert.ok(foot[k]>3);
   }
  }
 }
});

test('Patient rebuild retains the full cut, eyes and every fibre on a closed donor surface',
 {skip:(!donor||!head)&&'Set ROOK_DONOR and PATIENT_PORTRAIT'},()=>{
 const fit=preparePatientStance(donor);
 for(const [name,j] of Object.entries(fit.joints)){
  assert.deepEqual(j.xyz,fit.data.joints[name].xyz);
  assert.ok(j.rest.every(Number.isFinite));
 }
 for(const p of Object.values(fit.measured))assert.ok(p.used.every(id=>id.startsWith('body-')));
 for(const [id,side] of Object.entries({'body-3':'right','body-5':'left'}))
  assert.ok(Object.keys(fit.marks[id]).every(k=>k.startsWith(side)));
 assert.equal(selectMode(fit,'stanceOnly').views,fit.original);
 assert.equal(selectMode(fit,'camerasOnly').skin,fit.baseline);
 const {proof}=patientHead(fit,head);
 const expected=structuredClone(report);
 delete expected.page;
 for(const v of Object.values(expected.views))delete v.spill;
 assert.deepEqual(auditStance(fit,proof),expected);
});

test('Patient 04 uses 1774 × 887 and 1086 × 1448 sheets with 32 matched blue overlays',{skip:archived},()=>{
 const html=read();
 assert.equal(digest(html),report.page);
 assert.doesNotMatch(html,/\.obj|"vertices"|"triangles"|fetch\(/);
 assert.equal((html.match(/<button data-cell=/g)||[]).length,36);
 assert.match(html,/<image id="body" width="1774" height="887"/);
 assert.match(html,/<image id="rear" width="1086" height="1448"/);
 const embedded=[...html.matchAll(/<image class="blue" width="(\d+)" height="(\d+)" href="data:image\/png;base64,([^"]+)"/g)];
 assert.equal(embedded.length,32);
 for(const [,w,h,src] of embedded){
  const {width,height}=pngInfo(Buffer.from(src,'base64'));
  const scale=h==='887'?2:1;
  assert.equal(width,scale*Number(w));
  assert.equal(height,scale*Number(h));
 }
 assert.throws(()=>exportPatientStance('','',site,'unused'),/fresh/);
});

test('Patient 04 switches camera and shape independently, with a read-only loopback page',{skip:archived},async()=>{
 const html=read(),controls={},state={};
 const overlay={setAttribute:(k,v)=>state[k]=v};
 const card={dataset:{cell:'rear-2'},querySelector:k=>k==='use.overlay'?overlay:{cloneNode:()=>({})}};
 const rows=report.order.map(summary=>({dataset:{summary}}));
 const document={getElementById:id=>controls[id]??={dataset:{label:id}},
  querySelectorAll:k=>k==='[data-cell]'?[card]:rows,
  body:{style:{setProperty:(k,v)=>state[k]=v},classList:{toggle:(k,v)=>state[k]=v}}};
 document.getElementById('opacity').value=56;
 runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document});
 for(const mode of report.order){
  controls.raw.checked=['initial','camerasOnly'].includes(mode);
  controls.prior.checked=['initial','stanceOnly'].includes(mode);
  controls.raw.oninput();
  assert.equal(state.href,'#rear-2-'+mode);
  assert.equal(rows.find(r=>!r.hidden).dataset.summary,mode);
 }
 controls.points.checked=true;controls.points.oninput();
 controls.opacity.value=25;controls.opacity.oninput();
 assert.equal(state['--mix'],.25);assert.ok(state.show);
 controls.zoom={replaceChildren:()=>state.zoom=true};
 controls.enlarged.showModal=()=>state.open=true;
 controls.enlarged.close=()=>state.open=false;
 card.textContent='Rear left';card.onclick();
 assert.ok(state.open&&state.zoom);
 controls.close.onclick();assert.ok(!state.open);
 const server=servePatientStance(site);
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 try{
  const root='http://127.0.0.1:'+server.address().port;
  assert.equal(digest(await (await fetch(root)).text()),report.page);
  assert.equal((await fetch(root,{method:'POST'})).status,403);
  assert.equal((await fetch(root+'/body.obj')).status,404);
 }finally{server.close()}
});
