import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from '../scripts/play/reference-set.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {fitterArt,prepareFitter} from '../scripts/play/fitter-measure.mjs';
import {fitterMaps,fitterFinish} from '../scripts/play/fitter-pigment.mjs';
import {fitterHairMaps} from '../scripts/play/fitter-waves.mjs';
import {portraitHelpers,exportFitter,fitterPortrait} from '../scripts/play/fitter-portrait.mjs';
import {fitterRoots,fitterCrossings,auditFitter} from '../scripts/play/fitter-portrait-audit.mjs';
import {castViewer} from './cast-viewer-vm.mjs';

const {ROOK_DONOR:donor,FITTER_PORTRAIT:site,FITTER_BASELINE:baseline}=process.env;
const file=join(fitterArt,'../fitter-portrait-03.json');
const report=JSON.parse(readFileSync(file));

test('Fitter 03 uses the near iris in each profile and reserves the obliques for comparison',()=>{
 assert.equal(report.anchors.length,21);
 const find=id=>report.anchors.find(a=>a.id==='face-'+id);
 assert.deepEqual(find(152).marks,{'face-1':[266,370],'face-3':[395,364],'face-5':[127,365]});
 for(const a of report.anchors){
  assert.ok(a.point.every(Number.isFinite));
  assert.ok(a.marks['face-1']);
  assert.ok(Object.keys(a.marks).every(k=>['face-1','face-3','face-5'].includes(k)));
 }
 for(const [id,side] of [[468,3],[473,5]]){
  const eye=find(id);
  assert.deepEqual(Object.keys(eye.marks),['face-1','face-'+side]);
  for(const n of [2,6])assert.ok(eye.obliques['face-'+n].error<5.2);
 }
});

test('Fitter 03 skin samples and hair fields have no shared native pixels',{skip:!donor},()=>{
 const {views}=prepareFitter(donor),sheets=readShirtArt(fitterArt,['face']);
 const skin=fitterMaps(sheets,views),hair=fitterHairMaps(sheets,views);
 const rects={1:[216,30,88,25],3:[245,111,37,41],4:[196,103,144,125]};
 assert.equal(Object.keys(skin).length,11);
 for(const [key,{map,v}] of Object.entries(skin)){
  const h=hair.fields.find(f=>f.v===v).map;
  assert.ok(map.count>2000&&h.count>11000);
  assert.equal(h.distance.reduce((s,d,i)=>s+(!d&&!map.distance[i]),0),0,key);
  const n=Number(v.name.slice(-1)),samples=rects[n]?[rects[n]]:[];
  if(n===3)samples.push([287,214,23,33]);
  for(const [x,y,w,t] of samples)for(let i=0;i<t;i++)for(let j=0;j<w;j++)
   assert.ok(map.distance[(y+i)*512+x+j]>0,key+' vs hair patch');
 }
});

test('Fitter 03 regenerates the rounded crown, face and lip backing without strict self crossings',{skip:!donor},()=>{
 const model=fitterPortrait(prepareFitter(donor));
 assert.deepEqual(fitterRoots(model),report.roots);
 assert.deepEqual(fitterCrossings(model),{skinWithRecess:0,cap:0});
 assert.equal(model.reduce((n,m)=>n+m.triangles.length,0),report.triangles);
 if(site){
  const html=readFileSync(join(site,'index.html'),'utf8');
  const archived=JSON.parse(html.match(/joints\}=(.+);\n/)[1]).model;
  const shape=model=>digest(JSON.stringify(model.map(m=>[m.vertices,m.triangles])));
  assert.equal(shape(model),shape(archived));
 }
});

test('Fitter 03 serves a distinct pin namespace and read-only comparisons',{skip:!site},()=>{
 const {study,server}=serveLayers(site);server.close();
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(study,report.study);
 assert.equal(digest(html),report.page);
 assert.equal(digest(readFileSync(join(site,'check.html'))),report.comparison);
 if(baseline)assert.equal(digest(readFileSync(join(baseline,'index.html'))),report.previous);
 for(const fn of [...portraitHelpers,fitterFinish])assert.ok(html.includes(String(fn)));
 assert.throws(()=>exportFitter(donor,site),/fresh Fitter/);
 assert.throws(()=>auditFitter(site,baseline,file),/fresh comparison/);
});

test('Fitter 03 replays an isolated eye pin with a changed orbit and hair state',{skip:!site},async()=>{
 const {el,paint,notes}=await castViewer(site,'?view=face-1&focus=gaze&fast');
 const initial=paint();
 el('hair').checked=false;el('hair').oninput();
 el('zoom').value=1.2;
 el('solid').onkeydown({key:'ArrowRight',preventDefault(){}});
 const turned=paint();
 assert.ok(!turned.equals(initial));
 el('pinmode').checked=true;
 el('solid').onclick({clientX:135,clientY:140});
 el('comment').value='Inner lid';await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes[0].flags.length,10);
 assert.equal(notes[0].turn,5);
 assert.equal(notes[0].focus,'gaze');
 el('view').value='face-4';el('view').onchange();
 assert.equal(el('focus').value,'full');
 el('fine').checked=true;el('hair').checked=true;
 el('saved').children[0].onclick();
 assert.ok(!el('fine').checked&&!el('hair').checked);
 assert.ok(paint().equals(turned));
});

test('Fitter 03 full turn keeps the near eyes and sideburns in frame',()=>{
 assert.deepEqual(report.turns.map(t=>t.yaw),Array.from({length:24},(_,n)=>n*15));
 assert.equal(new Set(report.turns.map(t=>t.raster)).size,24);
 for(const t of report.turns){
  assert.equal(t.crop,0);assert.equal(t.centreLeaks,0);assert.ok(t.hair>7000);
  if(!t.yaw)assert.ok([...t.sideburns,...t.eyes].every(x=>x>150));
  if(t.yaw>=135&&t.yaw<=225)assert.deepEqual(t.eyes,[0,0]);
  if(t.yaw===90||t.yaw===270){
   const i=+(t.yaw===270);
   assert.ok(t.eyes[i]>30&&t.sideburns[i]>1800);
   assert.equal(t.eyes[1-i],0);
  }
 }
 assert.equal(Object.values(report.roots).reduce((n,r)=>n+r.count,0),report.fibres);
 for(const r of Object.values(report.roots)){
  assert.equal(r.loose+r.buriedEnds,0);
  assert.ok(r.leastBurial>.3);
 }
 for(const {gallery,portrait} of Object.values(report.results)){
  assert.ok(portrait.iou>gallery.iou);
  assert.ok(portrait.sharedRGB<17);
 }
});
