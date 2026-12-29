import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {doctorStance,doctorTorso} from '../scripts/play/doctor-stance.mjs';
import {doctorStanceAudit} from '../scripts/play/doctor-stance-audit.mjs';
import {doctorControls} from '../scripts/play/doctor-stance-review.mjs';
import {doctorArt} from '../scripts/play/doctor-measure.mjs';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';

const {ROOK_DONOR:donor,DOCTOR_04:portrait,DOCTOR_05:review}=process.env;
const report=JSON.parse(readFileSync(join(doctorArt,'../doctor-stance-05.json')));
const meta=JSON.parse(readFileSync(join(doctorArt,'reference.json')));

test('Doctor 05 uses her own observed turn, immutable detections and four camera/shape comparisons',()=>{
 assert.throws(()=>doctorStance({meta:{role:'other',revision:1}}),/doctor-01/);
 assert.deepEqual(report.sheets,meta.hashes);
 assert.equal(report.detections,digest(readFileSync(join(doctorArt,'detections.json'))));
 assert.equal(Object.keys(report.cameras).length,8);
 for(const [id,{prior,current}] of Object.entries(report.cameras)){
  const [kind,n]=id.split('-');
  assert.equal(prior[0],meta.views[kind][n-1]);
  if(Math.abs(prior[0])%90===0)assert.equal(current[0],prior[0]);
  assert.equal(prior[3],current[3]);
  const pixels=meta.rects[kind][n-1][3];
  assert.ok(Math.abs((prior[2]-current[2])*pixels/prior[3])<=(kind==='body'?2:7)+1e-6);
 }
 for(const name of ['initial','camerasOnly','shapeOnly','fitted']){
  const mode=report[name];
  assert.deepEqual(Object.keys(mode.views),Object.keys(report.cameras));
  assert.deepEqual([mode.body.points.count,mode.body.fingers.count,mode.body.tips.count],[60,200,50]);
  assert.deepEqual([mode.rear.points.count,mode.rear.fingers.count,mode.rear.tips.count],[23,80,20]);
 }
 const {initial,shapeOnly,fitted}=report;
 for(const sheet of ['body','rear']){
  for(const k of ['points','fingers','tips'])assert.ok(fitted[sheet][k].mean<initial[sheet][k].mean);
  for(const k of ['shoulders','chest'])assert.ok(shapeOnly[sheet].coverage[k].outside<initial[sheet].coverage[k].outside);
 }
 for(const id of ['body-1','body-4'])assert.ok(fitted.views[id].sections[1390].every(d=>d<0));
 for(const id of ['body-3','body-5'])assert.ok(fitted.views[id].sections[1270].every(d=>d<0));
 assert.equal(fitted.rear.tips.worst,'rear-1 left thumb 3');
 assert.ok(fitted.rear.tips.max>initial.rear.tips.max);
 assert.equal(fitted.rear.points.worst,'rear-2 left ankle');
});

test('Doctor torso profile moves the chest back and preserves the head, neck and hands',()=>{
 for(const p of [[42,1425,47],[21,1539,114],[183,1480,42],[220,780,30],[-100,500,12]])assert.deepEqual(doctorTorso(p),p);
 assert.ok(doctorTorso([40,1270,135])[2]<110);
 assert.ok(doctorTorso([210,1390,0])[0]<180);
 assert.ok(doctorTorso([-210,1390,0])[0]>-180);
});

test('Doctor standing audit reproduces the body, relaxes strict cuts and preserves digit lengths and measured xyz',{skip:!donor},()=>{
 let masks=0;
 const {fit,data,audit}=doctorStanceAudit(donor,({pixels})=>{
  let ink=0;
  for(let k=0;k<pixels.length;k+=4)if(pixels[k+3]){
   const rgb=(pixels[k]<<16)|(pixels[k+1]<<8)|pixels[k+2];
   if((rgb!==0x3babf0&&rgb!==0xff5e4f)||pixels[k+3]!==255)assert.fail('Unexpected full body shading');
   ink++;
  }
  assert.ok(ink>20000);
  masks++;
 });
 assert.equal(masks,32);
 assert.deepEqual(audit,report);
 assert.equal(audit.skin.initial.strict,467);
 assert.equal(audit.skin.fitted.strict,0);
 assert.deepEqual(fit.body.triangles,fit.original.triangles);
 assert.ok(fit.body.vertices.every(p=>p.every(Number.isFinite)));
 for(const [id,j] of Object.entries(fit.joints))assert.deepEqual(j.xyz,data.joints[id].xyz);
 const length=(p,q)=>Math.hypot(...p.map((v,k)=>v-q[k]));
 for(const [key,finger] of Object.entries(fit.body.digits)){
  const original=fit.original.digits[key];
  assert.deepEqual(finger[0],original[0]);
  for(let i=1;i<4;i++)assert.ok(Math.abs(length(finger[i-1],finger[i])-length(original[i-1],original[i]))<1e-10);
 }
 // The portrait cut includes part of each deltoid. Only those lateral
 // shoulder vertices below the base of the head are allowed to move.
 const indices=[...new Set(fit.original.triangles.filter(t=>t.every(i=>fit.original.vertices[i][1]>=1415)).flat())];
 assert.equal(indices.length,17824);
 let protectedCount=0;
 for(const i of indices){
  const [x,y]=fit.original.vertices[i];
  if(Math.abs(x)<=124||y>=1470){
   assert.deepEqual(fit.body.vertices[i],fit.original.vertices[i]);
   protectedCount++;
  }
 }
 assert.equal(protectedCount,17738);
 if(portrait){
  const page=readFileSync(join(portrait,'index.html'),'utf8');
  const head=JSON.parse(page.match(/joints\}=(.+);\n/)[1]).model[0];
  assert.deepEqual(indices.map(i=>fit.original.vertices[i]),head.vertices);
 }
});

test('Doctor standing controls switch each shape and camera independently and reopen the corresponding crop',()=>{
 let input,click,opacity,clean;
 const elements={initial:{},prior:{},marks:{checked:true},blend:{value:'52'},close:{},detail:{},
  enlarge:{open:false,showModal(){this.open=true},close(){this.open=false}}};
 const panels=['fit-current','fit-prior','initial-current','initial-prior'].map(id=>({id,
  querySelector:key=>({innerHTML:id+key})}));
 const document={getElementById:id=>elements[id],querySelectorAll:()=>panels,
  body:{style:{setProperty:(k,v)=>{opacity=v}},classList:{toggle:(k,v)=>{clean=v}}},
  querySelector:()=>({addEventListener:(k,fn)=>{input=fn}}),addEventListener:(k,fn)=>{click=fn}};
 runInNewContext('('+doctorControls.toString()+')()',{document});
 click({target:{closest:()=>({dataset:{key:'rear-2-right'}})}});
 assert.ok(elements.enlarge.open);
 for(const p of panels){
  elements.initial.checked=p.id.startsWith('initial');
  elements.prior.checked=p.id.endsWith('prior');
  input();
  assert.deepEqual(panels.filter(q=>!q.hidden),[p]);
  assert.equal(elements.detail.innerHTML,p.id+'[data-key="rear-2-right"]');
 }
 elements.blend.value='0';
 elements.marks.checked=false;
 input();
 assert.equal(opacity,0);
 assert.equal(clean,true);
 elements.close.onclick();
 assert.equal(elements.enlarge.open,false);
});

test('The served doctor sheet contains only the two clothed sources, blue overlays, hand details and measurements',{skip:!review},()=>{
 const files=readdirSync(review);
 assert.equal(files.length,92);
 assert.deepEqual(JSON.parse(readFileSync(join(review,'audit.json'))),report);
 const html=readFileSync(join(review,'index.html'),'utf8');
 assert.ok(html.includes(doctorControls.toString()));
 assert.equal((html.match(/<button type="button" data-key="/g)??[]).length,88);
 assert.equal((html.match(/<main /g)??[]).length,4);
 for(const file of files){
  assert.ok(html.includes(file)||file==='index.html');
  if(!file.endsWith('.png'))continue;
  const {width,height,hash}=pngInfo(readFileSync(join(review,file)));
  if(['body.png','rear.png'].includes(file))assert.equal(hash,meta.hashes[file.split('.')[0]]);
  else if(/-(left|right)\.png$/.test(file))assert.equal(width,height);
  else{
   const [,kind,index]=file.match(/(body|rear)-(\d)\.png$/);
   assert.deepEqual([width,height],meta.rects[kind][index-1].slice(2));
  }
 }
});
