import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from '../scripts/play/reference-set.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {guardArt,prepareGuard} from '../scripts/play/guard-measure.mjs';
import {guardMaps,guardFinish} from '../scripts/play/guard-pigment.mjs';
import {portraitHelpers,exportGuard,guardPortrait} from '../scripts/play/guard-portrait.mjs';
import {guardRoots,guardCrossings,shellClearance,auditGuard} from '../scripts/play/guard-portrait-audit.mjs';
import {castViewer} from './cast-viewer-vm.mjs';

const {ROOK_DONOR:donor,GUARD_PORTRAIT:site,GUARD_BASELINE:baseline}=process.env;
const file=join(guardArt,'../guard-portrait-03.json');
const report=JSON.parse(readFileSync(file));

test('Guard 03 measures the painted chin and uses only the near eye in each profile',()=>{
 assert.equal(report.anchors.length,21);
 const find=id=>report.anchors.find(a=>a.id==='face-'+id);
 assert.deepEqual(find(152).marks,{'face-1':[271,385],'face-3':[396,388],'face-5':[132,388]});
 for(const a of report.anchors){
  assert.ok(a.point.every(Number.isFinite));
  assert.ok(a.marks['face-1']);
  assert.ok(Object.keys(a.marks).every(k=>['face-1','face-3','face-5'].includes(k)));
 }
 for(const [id,side] of [[468,3],[473,5]]){
  const eye=find(id);
  assert.deepEqual(Object.keys(eye.marks),['face-1','face-'+side]);
  for(const n of [2,6])assert.ok(eye.obliques['face-'+n].error<5);
  const iris=report.iris.find(i=>i.id===eye.id);
  assert.deepEqual(Object.keys(iris.errors),['face-1','face-2','face-'+side,'face-6']);
  assert.ok(iris.errors['face-1']<2);
  assert.ok(iris.errors['face-'+side]<6);
 }
});

test('Guard 03 keeps skin, ear, curl and helmet swatches disjoint in their native cells',{skip:!donor},()=>{
 const {views}=prepareGuard(donor),sheets=readShirtArt(guardArt,['face']);
 const maps=Object.entries(guardMaps(sheets,views));
 assert.equal(maps.length,16);
 for(const [i,[key,{v,map}]] of maps.entries()){
  assert.ok(map.count>=900,key);
  for(const [other,b] of maps.slice(i+1))if(v===b.v){
   assert.equal(map.distance.reduce((s,d,j)=>s+(!d&&!b.map.distance[j]),0),0,key+' vs '+other);
  }
  if(key==='front')for(const [x,y] of [[221,197],[321,197],[230,175],[317,175],[138,215],[379,212]])assert.ok(map.distance[y*512+x]>0);
 }
});

test('Guard shell test catches a crossing even when all fibre vertices are outside its bins',()=>{
 const shell={kind:'navy',layer:'wardrobe',vertices:[[0,0,0],[20,0,0],[0,20,0]],triangles:[[0,1,2]]};
 const hair={name:'Test strand',layer:'hair',vertices:[[1,1,-8],[1,1,8],[2,2,8]],triangles:[[0,1,2]]};
 assert.equal(shellClearance([shell,hair]).strict,1);
 hair.vertices[0][2]=7;
 assert.equal(shellClearance([shell,hair]).strict,0);
});

test('Guard 03 reconstructs the fitted head with all hair outside the skin at the tips and inside at the roots',{skip:!donor},()=>{
 const model=guardPortrait(prepareGuard(donor));
 assert.deepEqual(guardRoots(model),report.roots);
 assert.deepEqual(guardCrossings(model),report.crossings);
 assert.equal(model.reduce((n,m)=>n+m.triangles.length,0),report.triangles);
 if(site){
  const html=readFileSync(join(site,'index.html'),'utf8');
  const archived=JSON.parse(html.match(/joints\}=(.+);\n/)[1]).model;
  assert.equal(digest(JSON.stringify(model)),digest(JSON.stringify(archived)));
  const saved=JSON.parse(readFileSync(join(site,'joints.json')));
  for(const key of ['face-468','face-473']){
   const anchor=report.anchors.find(t=>t.id===key);
   assert.deepEqual(saved[key].pupil,anchor.point.map(x=>+(x*1780/1743).toFixed(4)));
  }
 }
});

test('Guard 03 serves the exact pin namespace, local renderer and gallery baseline',{skip:!site},()=>{
 const {study,server}=serveLayers(site);server.close();
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(study,report.study);
 assert.equal(digest(html),report.page);
 assert.equal(digest(readFileSync(join(site,'check.html'))),report.comparison);
 if(baseline)assert.equal(digest(readFileSync(join(baseline,'index.html'))),report.previous);
 for(const fn of [...portraitHelpers,guardFinish])assert.ok(html.includes(String(fn)));
 assert.throws(()=>exportGuard(donor,site),/fresh Guard/);
 assert.throws(()=>auditGuard(site,baseline,file),/fresh comparison/);
});

test('Guard 03 replays an isolated ear pin after changing the orbit, helmet and camera',{skip:!site},async()=>{
 const {el,paint,notes}=await castViewer(site,'?view=face-3&focus=ear&fast');
 const initial=paint();
 el('ends').checked=false;el('ends').oninput();
 const bare=paint();
 assert.ok(!bare.equals(initial));
 el('zoom').value=1.2;
 el('solid').onkeydown({key:'ArrowRight',preventDefault(){}});
 const turned=paint();
 assert.ok(!turned.equals(bare));
 el('pinmode').checked=true;
 el('solid').onclick({clientX:135,clientY:140});
 el('comment').value='Check the helix';await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes[0].flags.length,10);
 assert.equal(notes[0].turn,5);
 assert.equal(notes[0].focus,'ear');
 el('view').value='face-4';el('view').onchange();
 assert.equal(el('focus').value,'full');
 el('fine').checked=true;el('ends').checked=true;
 el('saved').children[0].onclick();
 assert.ok(!el('fine').checked&&!el('ends').checked);
 assert.ok(paint().equals(turned));
});

test('Guard 03 keeps the helmet in view and exposes only the near eye in profile',()=>{
 assert.deepEqual(report.turns.map(t=>t.yaw),Array.from({length:24},(_,n)=>n*15));
 assert.equal(new Set(report.turns.map(t=>t.raster)).size,24);
 for(const t of report.turns){
  assert.equal(t.crop+t.centreLeaks,0);
  assert.ok(t.curls>2000&&t.helmet>9000&&t.hardware>140);
  if(!t.yaw)assert.ok([...t.sideburns,...t.eyes].every(x=>x>150)&&t.beard>500);
  if(t.yaw>=135&&t.yaw<=225)assert.deepEqual(t.eyes,[0,0]);
  if(t.yaw===90||t.yaw===270){
   const i=+(t.yaw===270);
   assert.ok(t.eyes[i]>20&&t.sideburns[i]>700);
   assert.equal(t.eyes[1-i],0);
  }
 }
 assert.equal(Object.values(report.roots).reduce((n,r)=>n+r.count,0),report.fibres);
 for(const r of Object.values(report.roots)){
  assert.equal(r.loose+r.buriedEnds,0);
  assert.ok(r.leastBurial>.18);
 }
 const {skinRecessHelmet,helmet,rootShell,hair}=report.crossings;
 assert.equal(skinRecessHelmet+helmet+rootShell+hair.strict,0);
 assert.ok(hair.checked>700000&&hair.candidates>0);
 for(const {gallery,portrait} of Object.values(report.results)){
  assert.ok(portrait.iou>gallery.iou);
  assert.ok(portrait.sharedRGB<21);
 }
});
