import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {runInNewContext} from 'node:vm';
import {digest,pngInfo,referenceSet} from '../scripts/play/reference-set.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {tobinArt} from '../scripts/play/tobin-measure.mjs';
import {prepareTobinStance} from '../scripts/play/tobin-stance-review.mjs';
import {handMaps,verifyHandArt} from '../scripts/play/tobin-hands-pigment.mjs';
import {tobinHandFrames,nailMask,finishTobinHands,finishTobinPortrait} from '../scripts/play/tobin-hands.mjs';
import {tobinPigments,tobinPlates,fingerMarks,fingerOffset} from '../scripts/play/tobin-hands-audit.mjs';
import {handCamera} from '../scripts/play/tobin-hands-render.mjs';
import {exportTobinHands} from '../scripts/play/tobin-hands-review.mjs';

const {ROOK_DONOR:donor,TOBIN_PORTRAIT:portrait,TOBIN_HANDS:site}=process.env;
const archive=k=>JSON.parse(readFileSync(join(tobinArt,'../tobin-'+k+'.json')));
const report=archive('hands-08'),stance=archive('stance-04');
const views={};
for(const {name,cells} of referenceSet(tobinArt).images){
 for(const [i,cell] of cells.entries())views[name+'-'+(i+1)]={cell};
}
const sheets=readShirtArt(tobinArt,['body','rear','face']);

test('Tobin 08 traces fifteen patches inside his own 01 cells and excludes propagated samples',()=>{
 assert.deepEqual(verifyHandArt(),report.fixed.art);
 const maps=handMaps(sheets,views);
 assert.deepEqual(tobinPigments(maps),report.pigment);
 assert.equal(Object.keys(maps).length,15);
 for(const [id,{cell,polygon,mean,count}] of Object.entries(report.pigment)){
  const [,,w,h]=views[cell].cell;
  assert.ok(polygon.every(([x,y])=>x>=0&&x<w&&y>=0&&y<h));
  assert.equal(maps[id].distance.filter(d=>!d).length,count);
  assert.ok(count<maps[id].w*maps[id].h);
  assert.ok(mean[0]>mean[1]&&mean[1]>mean[2]);
 }
 assert.equal(maps.rightNail.count,17);
 assert.equal(maps.leftNail.count,20);
});

test('Both skin stages leave clothing, transparent samples and the portrait boundary alone',()=>{
 const meshes=[{kind:'skin',layer:'base'},{kind:'skin',layer:'shirt'},{kind:'steel',layer:'apron'},{kind:'boot',layer:'lower'}];
 const ids=[0,1,2,3,0,0,0,0],xyz=[240,958,7, 240,958,7, 240,958,7, 240,958,7, 240,958,7, 0,1480,57, 14,1433,51, 16,925,17];
 const base=new Uint8ClampedArray(ids.length*4).fill(128);
 const p=base.slice(),depth=ids.map((_,i)=>i===4?0:1/8000);
 const args=[meshes,p,ids,xyz,depth,ids.length,1,sheets,views];
 finishTobinHands(...args,false);
 finishTobinPortrait(...args,false,0,1);
 assert.deepEqual(p,base);
 finishTobinHands(...args,true,{},1);
 assert.notDeepEqual(p.slice(0,3),base.slice(0,3));
 assert.deepEqual(p.slice(3,24),base.slice(3,24));
 assert.notDeepEqual(p.slice(24,27),base.slice(24,27));
 assert.deepEqual(p.slice(27),base.slice(27));
 const before=p.slice();
 finishTobinPortrait(...args,true,0,1);
 assert.deepEqual(p.slice(0,20),before.slice(0,20));
 assert.deepEqual(p.slice(28),before.slice(28));
 assert.deepEqual(depth,ids.map((_,i)=>i===4?0:1/8000));
});

test('The locked 03 head, 04 stance and 05–06 layers stay registered in all 52 crops',()=>{
 assert.deepEqual(report.fixed.portrait,stance.head);
 assert.equal(report.fixed.stance,stance.page);
 assert.equal(report.fixed.shirt,archive('shirt-05').mesh);
 assert.equal(report.fixed.lower,archive('lower-06').mesh);
 assert.equal(Object.keys(report.hands).length,14);
 assert.equal(Object.keys(report.neck).length,14);
 assert.equal(report.turns.length,24);
 for(const tile of [...Object.values(report.hands),...Object.values(report.neck),...report.turns]){
  assert.equal(tile.above,0);
  assert.equal(tile.offRegion,0);
 }
 assert.ok(report.neck['face-1'].pixels>10000);
 assert.equal(report.neck['face-4'].pixels,0);
 assert.equal(report.hands['rear-1-left'].belowWrist,0);
 assert.equal(report.hands['rear-2-right'].belowWrist,0);
 for(const [id,entry] of Object.entries(report.hands)){
  if(entry.markers)assert.ok(entry.belowWrist>7000);
  for(const [name,patch] of Object.entries(entry.colour)){
   assert.ok(patch.count<=report.pigment[name].count,id);
   if(name.endsWith('Arm'))assert.ok(patch.count>4000&&patch.mae<30);
  }
 }
 const visible=new Set();
 for(const [i,{yaw,side,nails,pixels}] of report.turns.entries()){
  assert.equal(yaw,i*15);
  assert.equal(side,i<12?'right':'left');
  assert.ok(pixels>28000);
  for(const [id,n] of Object.entries(nails))if(n>10)visible.add(id);
 }
 assert.deepEqual(visible,new Set(Object.keys(report.plates)));
});

test('The rounded 04 mesh has ten separate connected nail beds and reproduces 240 finger marks',
 {skip:!donor},()=>{
 const fit=prepareTobinStance(donor),frames=tobinHandFrames(fit.skin);
 for(const [i,[x,y]] of fit.skin.vertices.entries()){
  if(y<=646||y>=1140)continue;
  assert.equal(Math.abs(x)>(y<940?184.5:165),fit.skin.areas[i].endsWith('arm'));
 }
 assert.equal(digest(JSON.stringify(fit.skin)),report.fixed.body);
 assert.equal(digest(JSON.stringify(fit.skin.digits)),report.fixed.digits);
 assert.deepEqual(tobinPlates({fit,frames}),report.plates);
 assert.equal(Object.keys(report.plates).length,10);
 for(const f of Object.values(frames).flat()){
  assert.ok(nailMask(f,...fit.skin.vertices[f.id+10]).r<.5);
  assert.equal(nailMask(f,...f.joints[0].p),undefined);
  assert.ok(report.plates[f.key].vertices>=20);
 }
 let n=0;
 for(const v of Object.values(fit.data.views)){
  const sides=Object.keys(fit.data.detections[v.name]?.hands??{});
  for(const side of [...sides,'neck']){
   const a=handCamera(v,side);
   assert.ok(a.left>=0&&a.top>=0&&a.left+a.width/a.scale<=v.width+1e-6&&a.top+a.height/a.scale<=v.height+1e-6);
   if(side==='neck')continue;
   const marks=fingerMarks(fit,v,side);
   const d=fingerOffset(marks);
   assert.deepEqual(d,report.hands[v.name+'-'+side].markers);
   if(!d)continue;
   n+=d.n;
   if(v.name.startsWith('rear-'))assert.ok(d.dy>15);
  }
 }
 assert.equal(n,240);
 assert.equal(digest(JSON.stringify(fit.skin)),report.fixed.body);
});

test('The offline sheet supports overlay, construction, landmarks and stepping through enlarged pairs',
 {skip:!site},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.throws(()=>exportTobinHands('', '',site,'unused'),/fresh/);
 assert.doesNotMatch(html,/\.obj|"vertices"|"triangles"|fetch\(/);
 const imgs=[...html.matchAll(/data:image\/png;base64,([^"]+)/g)].map(m=>pngInfo(Buffer.from(m[1],'base64')));
 assert.equal(imgs.length,83);
 assert.equal(imgs.filter(p=>p.width===370&&p.height===758).length,28);
 assert.equal(imgs.filter(p=>p.width===472&&p.height===313).length,28);
 assert.equal(imgs.filter(p=>p.width===270&&p.height===570).length,24);
 assert.equal(html.split('<button class="tile">').length-1,52);
 assert.equal(html.split('<circle ').length-1,504);
 const nodes={},state={};
 const buttons=['Arm','Neck'].map(textContent=>({querySelector:()=>({textContent,cloneNode:()=>textContent})}));
 const document={getElementById:id=>nodes[id]??={},querySelectorAll:()=>buttons,
  body:{classList:{toggle:(k,v)=>state[k]=v},style:{setProperty:(k,v)=>state[k]=v}}};
 nodes.mix={value:50};
 runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document});
 assert.equal(nodes.mix.disabled,true);
 for(const k of ['overlay','marks','plain']){
  nodes[k].checked=true;nodes[k].oninput();assert.equal(state[k],true);
 }
 assert.equal(nodes.mix.disabled,false);
 nodes.mix.value=72;nodes.mix.oninput();assert.equal(state['--level'],.72);
 nodes.zoom.showModal=()=>state.open=true;
 nodes.zoom.close=()=>state.open=false;
 nodes.detail={replaceChildren:t=>state.focus=t};
 buttons[0].onclick();assert.ok(state.open);assert.equal(state.focus,'Arm');
 nodes.next.onclick();assert.equal(state.focus,'Neck');
 nodes.zoom.onkeydown({key:'ArrowLeft'});assert.equal(state.focus,'Arm');
 nodes.close.onclick();assert.equal(state.open,false);
});

test('The donor and archived portrait rebuild the exact 08 page and all measurements',
 {skip:!donor||!portrait},()=>{
 const dir=mkdtempSync(join(tmpdir(),'tobin-hands-'));
 try{
  const site=join(dir,'site'),file=join(dir,'report.json');
  const replay=exportTobinHands(donor,portrait,site,file);
  assert.equal(digest(readFileSync(join(site,'index.html'))),report.page);
  assert.deepEqual(replay,report);
  assert.deepEqual(JSON.parse(readFileSync(file)),report);
 }finally{
  rmSync(dir,{recursive:true,force:true});
 }
});
