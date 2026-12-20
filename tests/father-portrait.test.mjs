import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from '../scripts/play/reference-set.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {fatherArt,prepareFather} from '../scripts/play/father-measure.mjs';
import {fatherCharts} from '../scripts/play/father-pigment.mjs';
import {fatherFormAudit} from '../scripts/play/father-measure-audit.mjs';
import {exportFather,fatherPortrait,fatherHelpers,fatherFinish} from '../scripts/play/father-portrait.mjs';
import {castViewer} from './cast-viewer-vm.mjs';

const {ROOK_DONOR:donor,FATHER_BASELINE:baseline,FATHER_PORTRAIT:site}=process.env;
const json=name=>JSON.parse(readFileSync(join(fatherArt,name)));
const form=json('../father-form-03.json'),audit=json('../father-portrait-03.json');

test('The father’s feature rays exclude both obliques and all hidden profile eyes',()=>{
 assert.equal(form.role,'father');
 assert.equal(form.baseline,audit.previous);
 assert.equal(form.picks.length,21);
 for(const mark of form.picks){
  assert.ok(mark.used.includes('face-1'));
  assert.ok(mark.used.every(k=>['face-1','face-3','face-5'].includes(k)));
  assert.ok(mark.surface.every(Number.isFinite)&&mark.obliqueError.length===2);
 }
 const eye=n=>form.picks.find(p=>p.name.endsWith(' '+n));
 assert.deepEqual(eye(468).used,['face-1','face-3']);
 assert.deepEqual(eye(473).used,['face-1','face-5']);
 assert.ok(eye(152).observed['face-3'][1]>=350);
 assert.ok(eye(152).observed['face-5'][1]>=350);
});

test('Profile, chin and visible ear measurements have fixed sample counts',()=>{
 const {gallery,fitted}=form;
 for(const key of ['face-3','face-5']){
  const view=fitted.views[key];
  assert.equal(view.profile.rows,191);
  assert.ok(view.profile.meanPx<1.4&&view.profile.meanPx<gallery.views[key].profile.meanPx);
  assert.equal(view.eyePixels[key==='face-3'?1:0],0);
 }
 assert.equal(fitted.strictCrossings,0);
 assert.equal(fitted.ears.count,160);
 assert.ok(fitted.ears.meanPx<1.6);
 assert.ok(fitted.chin.every(c=>c.count===23&&c.meanPx<4));
 for(const key of ['face-1','face-2','face-6'])
  assert.ok(fitted.views[key].landmarks.meanPx<gallery.views[key].landmarks.meanPx);
});

test('Hair, checked collar and eye interiors stay outside the front skin chart',()=>{
 const maps=fatherCharts(readShirtArt(fatherArt,['face']),json('detections.json').views);
 const includes=(chart,x,y)=>chart.distance[y*chart.w+x]===0;
 for(const [x,y] of [[209,194],[306,193],[256,290],[301,85],[199,166],[326,413],[127,253]])
  assert.ok(!includes(maps.face,x,y));
 assert.ok(includes(maps.face,197,241));
 assert.ok(includes(maps.lip,264,286));
 assert.ok(includes(maps.wave,270,51));
 assert.ok(!includes(maps.neck,201,432));
 assert.ok(includes(maps.earR,212,219)&&includes(maps.earL,299,210));
});

test('The donor produces the archived form and separated head, lining and fibres',{skip:!donor||!baseline},()=>{
 assert.deepEqual(fatherFormAudit(donor,baseline),form);
 const model=fatherPortrait(prepareFather(donor));
 const [skin]=model,lining=model.find(m=>m.kind==='mouth');
 assert.equal(Math.min(...skin.vertices.map(p=>p[1])),1465);
 assert.ok(lining&&model.filter(m=>m.kind==='eye').length===2);
 const vertices=[...skin.vertices,...lining.vertices],offset=skin.vertices.length;
 const triangles=[...skin.triangles,...lining.triangles.map(t=>t.map(i=>i+offset))];
 assert.deepEqual(crossings({vertices,triangles},()=>true,(a,b)=>(a.t[0]<offset)!==(b.t[0]<offset)).hits,[]);
 assert.equal(model.reduce((n,m)=>n+m.triangles.length,0),audit.triangles);
 if(site){
  const html=readFileSync(join(site,'index.html'),'utf8');
  const actual=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
  assert.equal(digest(JSON.stringify(actual.model)),digest(JSON.stringify(model)));
  assert.ok(!actual.views['face-4'].gaze);
 }
});

test('Father 03 viewer and comparison belong to the same immutable study',{skip:!site},()=>{
 assert.throws(()=>exportFather('',site),/new father/);
 const {study,server}=serveLayers(site);
 server.close();
 assert.equal(study,audit.study);
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),audit.page);
 assert.equal(digest(readFileSync(join(site,'check.html'))),audit.comparison);
 for(const fn of [...fatherHelpers,fatherFinish])assert.ok(html.includes(String(fn)));
});

test('Father 03 replays a turned profile pin with the same isolated layers',{skip:!site},async()=>{
 const {el,notes,paint}=await castViewer(site,'?view=face-3&focus=ear&fast');
 assert.ok(el('skin').checked&&!el('fine').checked);
 const all=paint();
 el('hair').checked=false;el('hair').oninput();
 assert.ok(!paint().equals(all));
 el('solid').onkeydown({key:'ArrowRight',preventDefault(){}});
 const turned=paint();
 el('pinmode').checked=true;
 el('solid').onclick({clientX:142,clientY:146});
 el('comment').value='Test ear rim';await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes[0].focus,'ear');assert.equal(notes[0].turn,5);assert.equal(notes[0].flags.length,10);
 el('view').value='face-4';el('view').onchange();
 assert.equal(el('focus').value,'full');
 el('fine').checked=true;el('hair').checked=true;
 el('saved').children[0].onclick();
 assert.ok(!el('hair').checked&&!el('fine').checked&&paint().equals(turned));
});
