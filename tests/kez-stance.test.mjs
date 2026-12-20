import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {prepareKezStance,stanceMarks} from '../scripts/play/kez-stance.mjs';
import {auditStance,head04,selectMode} from '../scripts/play/kez-stance-audit.mjs';
import {engineering,exportStance} from '../scripts/play/kez-stance-review.mjs';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';

const json=name=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/'+name,import.meta.url)));
const report=json('kez-stance-05.json');
const {ROOK_DONOR:donor,KEZ_DETAIL:portrait,KEZ_STANCE:site}=process.env;
const skip=!site?'Set KEZ_STANCE to the frozen comparison':false;

test('Kez 01 excludes occluded limbs and uses only detected hand sets',()=>{
 const observations=json('kez-01/detections.json');
 const marks=stanceMarks(observations.views);
 assert.equal(Object.keys(marks).length,8);
 for(const n of ['body-3','body-5','rear-1','rear-2']){
  const side=n==='body-3'||n==='rear-1'?'right':'left';
  const fingers=Object.keys(marks[n]).filter(k=>k.includes('hand-'));
  assert.equal(fingers.length,21);
  assert.ok(fingers.every(k=>k.startsWith(side)));
 }
 for(const n of ['body-1','body-2','body-4','body-6'])
  assert.equal(Object.keys(marks[n]).filter(k=>k.includes('hand-')).length,42);
 assert.equal(report.sheets.body.current.pose.n,60);
 assert.equal(report.sheets.rear.current.fingers.n,40);
});

test('Kez 05 keeps mixed camera and geometry results and the rear bias visible',()=>{
 assert.deepEqual(report.order,['initial','camerasOnly','stanceOnly','current']);
 const {body,rear}=report.sheets;
 for(const sheet of [body,rear])for(const name of ['pose','fingers','shoulders','wrists','thumbs','tips'])
  assert.ok(sheet.current[name].mean<sheet.initial[name].mean,name);
 assert.ok(body.stanceOnly.fingers.mean>body.initial.fingers.mean);
 assert.ok(body.current.shoulders.max>body.initial.shoulders.max);
 for(const id of ['rear-1','rear-2']){
  const v=report.views[id];
  assert.ok(v.nearHand.current.bottomError>20);
  assert.ok(v.signedY.knee>v.signedY.shoulder+20);
 }
 assert.ok(report.views['rear-1'].spill.current.feet>report.views['rear-1'].spill.initial.feet);
 assert.notEqual(report.views['body-2'].current[0],-report.views['body-6'].current[0]);
});

test('The engineering body is a flat blue mask independent of surface shading',()=>{
 const n=9,rgba=new Uint8ClampedArray(4*n).fill(255);
 const ids=new Uint16Array(n),depth=new Float32Array(n).fill(1);
 rgba[16]=0;
 engineering([],rgba,ids,new Float32Array(3*n),depth,3,3);
 assert.deepEqual([...rgba.slice(16,20)],[55,154,220,255]);
});

test('The Kez donor regenerates all marks and both cut surfaces match 04 exactly',
 {skip:!donor||!portrait?'Set ROOK_DONOR and KEZ_DETAIL':false},()=>{
 const fit=prepareKezStance(donor);
 for(const [name,j] of Object.entries(fit.joints)){
  assert.deepEqual(j.xyz,fit.data.joints[name].xyz);
  assert.ok(j.rest.every(Number.isFinite));
 }
 assert.equal(selectMode(fit,'stanceOnly').views,fit.original);
 assert.equal(selectMode(fit,'camerasOnly').skin,fit.baseline);
 const {proof}=head04(fit,portrait);
 assert.equal(proof.page,json('kez-portrait-04.json').page);
 const result=auditStance(fit,proof);
 assert.equal(result.surface.initial.crossings,350);
 assert.equal(result.surface.current.crossings,0);
 const archived=structuredClone(report);
 delete archived.page;
 for(const [id,row] of Object.entries(archived.views)){
  assert.ok(row.spill.current.shoulders<row.spill.initial.shoulders,id);
  delete row.spill;
 }
 assert.deepEqual(result,archived);
});

test('The read-only Kez 05 page has 32 correct-size overlays, two sheets and no mesh',{skip},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.doesNotMatch(html,/\.obj|"vertices"|"triangles"|fetch\(/);
 assert.equal((html.match(/<button data-cell=/g)||[]).length,36);
 const images=Array.from(html.matchAll(/<image [^>]+?href="data:image\/png;base64,([^"]+)"/g));
 assert.equal(images.length,34);
 for(const image of images){
  const pixels=Buffer.from(image[1],'base64');
  pngInfo(pixels);
  if(image[0].startsWith('<image class="blue"'))assert.equal(pixels.readUInt32BE(20),1448);
 }
 assert.throws(()=>exportStance(donor,portrait,site,'unused'),/fresh/);
});

test('Published controls select all four combinations, overlay, landmarks and enlargement',{skip},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 const controls={},overlay={setAttribute(k,v){this[k]=v}},mark={};
 const card={dataset:{cell:'rear-2'},querySelector:k=>k==='use.overlay'?overlay:k==='small'?mark:{cloneNode:()=>({})}};
 const rows=report.order.map(summary=>({dataset:{summary}}));
 const state={},document={
  getElementById:id=>controls[id]??={dataset:{label:id}},
  querySelectorAll:k=>k==='[data-cell]'?[card]:rows,
  body:{style:{setProperty:(k,v)=>state[k]=v},classList:{toggle:(k,v)=>state[k]=v}}
 };
 document.getElementById('opacity').value=56;
 runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document});
 for(const [raw,prior,mode] of [[false,false,'current'],[false,true,'stanceOnly'],[true,true,'initial'],[true,false,'camerasOnly']]){
  controls.raw.checked=raw;controls.prior.checked=prior;controls.raw.oninput();
  assert.equal(overlay.href,'#rear-2-'+mode);
  assert.equal(rows.find(r=>!r.hidden).dataset.summary,mode);
 }
 controls.opacity.value=25;controls.opacity.oninput();
 controls.points.checked=true;controls.points.oninput();
 assert.equal(state['--mix'],.25);assert.equal(state.show,true);
 controls.zoom={replaceChildren:()=>state.zoom=true};
 controls.enlarged.showModal=()=>state.open=true;
 controls.enlarged.close=()=>state.open=false;
 card.textContent='Rear left';card.onclick();
 assert.ok(state.open&&state.zoom);
 controls.close.onclick();assert.equal(state.open,false);
});
