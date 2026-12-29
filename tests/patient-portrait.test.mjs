import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from '../scripts/play/reference-set.mjs';
import {intervals} from '../scripts/play/cast-wardrobe.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {patientArt,preparePatient,galleryPatient} from '../scripts/play/patient-measure.mjs';
import {formAudit} from '../scripts/play/patient-form.mjs';
import {patientPortrait} from '../scripts/play/patient-skin.mjs';
import {patientHair} from '../scripts/play/patient-hair.mjs';
import {patientCharts,patientHelpers,patientFinish} from '../scripts/play/patient-material.mjs';
import {exportPatient} from '../scripts/play/patient-portrait.mjs';
import {patientRoots,auditPatient} from '../scripts/play/patient-portrait-audit.mjs';
import {castViewer} from './cast-viewer-vm.mjs';

const {ROOK_DONOR:donor,PATIENT_BASELINE:gallery,PATIENT_PORTRAIT:site}=process.env;
const report=name=>readFileSync(join(patientArt,'../patient-'+name+'-03.json'));
const form=JSON.parse(report('form')),review=JSON.parse(report('portrait'));
const rebuild=(!donor||!gallery)&&'Set ROOK_DONOR and PATIENT_BASELINE to donor and neutral-cast-02/patient';
const inspect=!site&&'Set PATIENT_PORTRAIT to patient-portrait-03';
const observations=readFileSync(join(patientArt,'detections.json'));

test('Patient 03 preserves the missing detections and registers only observed profile features',()=>{
 assert.equal(digest(observations),form.detections);
 assert.equal(digest(report('form')),review.form);
 const {views}=JSON.parse(observations);
 assert.equal(Object.keys(form.rows).length,14);
 assert.equal(views['rear-2'].hands.right.length,0);
 assert.deepEqual(form.rows['rear-2'].hands,['left']);
 for(const i of [3,5]){
  const id='face-'+i,row=form.rows[id];
  assert.equal(views[id].face.length,0);
  assert.equal(row.face,0);
  assert.ok(row.picks[i===3?468:473]);assert.ok(!row.picks[i===3?473:468]);
  assert.ok(form.after.views[id].profile.meanPx<form.before.views[id].profile.meanPx);
  const [r,l]=form.after.views[id].eyePixels;
  assert.ok(i===3?r>60&&l===0:l>60&&r===0);
 }
 assert.equal(form.after.strictCrossings,0);
 assert.ok(form.after.views['face-2'].landmarks.meanPx>form.before.views['face-2'].landmarks.meanPx);
 for(const [key,hash] of Object.entries(form.sources))assert.equal(digest(readFileSync(join(patientArt,key+'.png'))),hash);
});

test('Patient 03 pigment padding never introduces black pixels or shares beard and scalp samples with skin',()=>{
 const {views}=JSON.parse(observations);
 const pixels=Buffer.alloc(1536*1024*4,Buffer.from([128,108,102,255]));
 const charts=patientCharts({w:1536,pixels},views);
 for(const [name,m] of Object.entries(charts)){
  assert.ok(m.count>100,name);
  for(let i=0;i<m.rgb.length;i+=3){
   if(m.rgb[i]!==128||m.rgb[i+1]!==108||m.rgb[i+2]!==102)assert.fail('Changed padding in '+name);
  }
 }
 for(const [a,b] of [['front','silver'],['throat','silver'],['right','temple'],['earR','temple'],
  ['nape','temple'],['bare','temple'],['left','earL']]){
  assert.ok(charts[a].distance.every((d,i)=>d||charts[b].distance[i]),a+' / '+b);
 }
});

test('Patient 03 direct comparison keeps all six views, limited silhouette gains and colour regressions',()=>{
 assert.equal(review.previous,form.gallery);
 assert.equal(Object.keys(review.results).length,6);
 for(const {gallery,portrait} of Object.values(review.results))assert.ok(portrait.iou>gallery.iou);
 assert.ok(review.results['face-1'].portrait.sharedRGB>review.results['face-1'].gallery.sharedRGB);
 assert.deepEqual(review.turns.map(t=>t.yaw),Array.from({length:24},(_,i)=>i*15));
 assert.ok(review.turns.every(t=>t.boundary===0&&t.hair>0&&t.skin>0));
 assert.equal(review.turns[12].eyes,0);
 assert.equal(review.turns[12].beard,0);
 assert.ok(Object.values(review.roots).every(v=>v.minimum>0&&v.outside===0));
});

test('Patient 03 rebuilds his own measured skin, eyes, corrected standing mask and individual roots',{skip:rebuild},()=>{
 const data=preparePatient(donor);
 assert.deepEqual(formAudit(data,galleryPatient(gallery)),form);
 const head=data.detections['body-3'].contours;
 // Two tufts on the same loop straddle the visible part at row 24.
 assert.equal(head.length,1);
 for(let y=21;y<160;y++)assert.equal(intervals(head,y+.5).length,y===24?2:1);
 for(const [k,j] of Object.entries(data.joints))if(k.startsWith('face-')){
  assert.ok(!j.used.includes('face-2')&&!j.used.includes('face-6'));
 }
 const portrait=patientPortrait(data);
 const model=portrait.concat(patientHair(portrait[0]));
 assert.deepEqual(patientRoots(model),review.roots);
 assert.equal(model.reduce((t,m)=>t+m.triangles.length,0),review.triangles);
 assert.equal(model.filter(m=>m.fibre).length,review.fibres);
 if(site){
  const actual=JSON.parse(readFileSync(join(site,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
  assert.equal(digest(JSON.stringify(actual.model)),digest(JSON.stringify(model)));
 }
});

test('Patient 03 immutable workbook matches the archive and contains the complete neutral shader',{skip:inspect},()=>{
 assert.throws(()=>exportPatient('',site),/new patient/);
 assert.throws(()=>auditPatient(site,'',join(site,'check.html')),/fresh study/);
 const {study,server}=serveLayers(site);server.close();
 assert.equal(study,review.study);
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),review.page);
 assert.equal(digest(readFileSync(join(site,'check.html'))),review.comparison);
 for(const f of [...patientHelpers,patientFinish])assert.ok(html.includes(String(f)));
 assert.ok(html.includes('data-portrait-only')&&html.includes('data-flags="10"'));
});

test('Patient 03 pin replay restores beard, fine sampling, oblique close-up and turn in isolation',{skip:inspect},async()=>{
 const {el,notes,paint,context,run}=await castViewer(site,'?view=face-2&focus=jaw&marks&fast');
 assert.equal(el('view').options.length,6);
 assert.ok(el('skin').checked&&!el('fine').checked);
 const dressed=paint();
 el('ends').checked=false;el('ends').oninput();
 const visible=paint();assert.ok(!visible.equals(dressed));
 el('solid').onkeydown({key:'ArrowRight',preventDefault(){}});
 const original=paint();el('pinmode').checked=true;
 el('solid').onclick({clientX:134,clientY:167});
 el('comment').value='Synthetic jaw';await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes[0].flags.length,10);assert.equal(notes[0].turn,5);assert.equal(notes[0].focus,'jaw');
 el('view').value='face-3';el('focus').value='ear';el('view').onchange();
 el('ends').checked=true;el('fine').checked=true;
 el('saved').children[0].onclick();assert.ok(paint().equals(original));
 assert.ok(!el('fine').checked&&!el('ends').checked);
 const state={};
 context.document.body.classList={toggle:(k,v)=>state[k]=v};
 context.document.body.style={setProperty:(k,v)=>state[k]=v};
 run('check.html');
 for(const n of [0,50,100]){
  el('mix').value=n;el('mix').oninput();assert.ok(state.overlay);assert.equal(state['--mix'],n/100);
 }
});
