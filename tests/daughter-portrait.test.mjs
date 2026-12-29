import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from '../scripts/play/reference-set.mjs';
import {daughterArt,calibrateDaughter} from '../scripts/play/daughter-measure.mjs';
import {daughterMeasurements} from '../scripts/play/daughter-measure-audit.mjs';
import {daughterIslands,daughterFinish} from '../scripts/play/daughter-pigment.mjs';
import {exportDaughter} from '../scripts/play/daughter-portrait.mjs';
import {daughterTurns} from '../scripts/play/daughter-turns.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {castViewer} from './cast-viewer-vm.mjs';

const {ROOK_DONOR:donor,DAUGHTER_03:site,DAUGHTER_BASELINE:baseline}=process.env;
const file=name=>readFileSync(join(daughterArt,name));
const proof=JSON.parse(file('../daughter-measure-03.json'));
const marks=JSON.parse(file('detections.json')).views;

test('Daughter keeps her original six face cells and the child calibration separate',()=>{
 for(const [sheet,hash] of Object.entries(proof.sheets))assert.equal(digest(file(sheet+'.png')),hash);
 assert.equal(digest(file('detections.json')),proof.detections);
 assert.equal(proof.height,1342);
 assert.equal(proof.eyeHeight,1577.716);
 assert.deepEqual(proof.contours,{'body-5':[7,6],'face-1':[25,24]});
 assert.equal(Object.keys(proof.marks).length,24);
 for(const p of Object.values(proof.marks))assert.ok(p.used.every(id=>['face-1','face-3','face-5'].includes(id)));
 assert.deepEqual(proof.marks['face-468'].used,['face-1','face-3']);
 assert.deepEqual(proof.marks['face-473'].used,['face-1','face-5']);
 for(const e of Object.values(proof.errors))assert.ok(e.after<e.before&&e.max<11);
 assert.throws(()=>calibrateDaughter({meta:{role:'daughter',sex:'female'}}),/daughter-01/);
 assert.throws(()=>exportDaughter('',daughterArt),/fresh output/);
});

test('Daughter camera and corrected measurements rebuild from checked local inputs',{skip:!donor||!baseline},()=>{
 const {data,audit}=daughterMeasurements(donor,baseline);
 assert.deepEqual(audit,proof);
 for(const [n,id] of [[3,473],[5,468]]){
  assert.ok(marks['face-'+n].face[id]);
  assert.equal(data.detections['face-'+n].face[id],null);
 }
});

test('Daughter pigment pads every island and keeps eyes and lips out of cheek colour',()=>{
 const face={w:1536,pixels:Buffer.alloc(4*1536*1024)};
 const marker=[95,29,131,255];
 face.pixels.fill(Buffer.from(marker));
 const maps=daughterIslands(face,marks,true);
 for(const [key,{count,rgb}] of Object.entries(maps)){
  assert.ok(count>20,key);
  assert.ok(rgb.every((x,i)=>x===marker[i%3]),key);
 }
 for(const [x,y] of [[223,206],[317,204],[272,298],[214,174]])assert.ok(maps.face.distance[y*512+x]>0);
 for(const keys of [['face','lips','throat','brow','crown'],['right','earR'],['left','earL']]){
  for(const [i,key] of keys.entries())for(const other of keys.slice(i+1)){
   assert.ok(maps[key].distance.every((d,j)=>d||maps[other].distance[j]),key+' overlaps '+other);
  }
 }
 assert.equal(maps.lips.distance[298*512+272],0);
 assert.equal(maps.face.distance[255*512+212],0);
});

if(site){
 const page=readFileSync(join(site,'index.html'),'utf8');
 const {model,views,detections,joints}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 const [head,right,left,mouth]=model;
 test('Daughter export keeps the study and its six comparison pairs frozen',()=>{
  const report=JSON.parse(file('../daughter-portrait-03.json'));
  assert.equal(digest(page),report.page);
  assert.equal(digest(readFileSync(join(site,'check.html'))),report.comparison);
  assert.equal(report.previous,proof.gallery);
  const {server,study}=serveLayers(site);
  server.close();
  assert.equal(study,report.study);
  assert.equal(Object.keys(views).length,6);
  for(const id of Object.keys(views)){
   assert.match(id,/^face-[1-6]$/);
   assert.equal(views[id].camera[0],proof.cameras[id].now[0]);
   const {gallery,portrait}=report.results[id];
   assert.ok(portrait.iou>gallery.iou);
   assert.ok(portrait.sharedRGB<25);
  }
  assert.equal(detections['face-3'].face[473],null);
  assert.equal(detections['face-5'].face[468],null);
  assert.equal(views['face-3'].picks.length,19);
  assert.equal(Object.keys(joints).length,24);
  assert.ok(model.every(m=>m.layer==='base'||m.layer==='hair'));
  assert.deepEqual([head.kind,right.kind,left.kind,mouth.kind],['skin','eye','eye','mouth']);
  assert.ok(head.vertices.every(([,y])=>y>1249));
  const exported=JSON.parse(readFileSync(join(site,'joints.json')));
  assert.deepEqual(exported['face-468'].rest,head.eyes[0].map(x=>+(x*1342/1743).toFixed(4)));
 });
 test('Daughter head and closed inner lips have no strict triangle crossings',()=>{
  const shell={vertices:head.vertices.concat(mouth.vertices),triangles:head.triangles.concat(mouth.triangles.map(t=>t.map(i=>i+head.vertices.length)))};
  const {count,hits}=crossings(shell,()=>true);
  assert.ok(count>130000);
  assert.deepEqual(hits,[]);
 });
 test('Daughter curl masses meet at the full part and down the back',()=>{
  const [a,b]=model.filter(m=>m.control==='mass');
  for(let i=0;i<=70;i++)assert.deepEqual(a.vertices[i],b.vertices[i]);
  for(let i=70;i<a.vertices.length;i+=71)assert.deepEqual(a.vertices[i],b.vertices[i]);
  assert.ok(model.filter(m=>m.fibre&&m.kind==='hair').length>4500);
 });
 test('Daughter leaves the covered form blue and keeps face pigment off the rear of the head',()=>{
  const face={w:1536,pixels:Buffer.alloc(4*1536*1024,255)};
  const maps=daughterIslands(face,views,true);
  const sample=(x,y,z)=>{
   const rgba=new Uint8ClampedArray([130,178,201,255]);
   daughterFinish([head],rgba,[0],[x,y,z],[1],1,1,{face,daughter:maps},views,true);
   return Array.from(rgba);
  };
  assert.deepEqual(sample(23,1330,35),[130,178,201,255]);
  const back=sample(0,1550,-100),pinna=sample(-94,1542,-19),temple=sample(-62,1632,99);
  maps.earL.rgb.fill(0);maps.left.rgb.fill(0);
  assert.deepEqual(sample(-94,1542,-19),pinna);
  assert.deepEqual(sample(-62,1632,99),temple);
  for(let y=180;y<320;y++)maps.face.rgb.fill(0,3*y*512,3*(y+1)*512);
  assert.deepEqual(sample(0,1550,-100),back);
  assert.notDeepEqual(sample(0,1550,145),back);
 });
 test('Daughter shows the near iris and sclera alone in profile, with no posterior scalp gaps in 24 turns',()=>{
  const turns=daughterTurns(site);
  for(const p of turns)assert.equal(p.blue+p.scalp,0,'yaw '+p.yaw);
  assert.equal(turns.length,24);
  for(const [i,near,far] of [[6,'right','left'],[18,'left','right']]){
   assert.ok(turns[i][near+'Iris']>40&&turns[i][near+'White']>18);
   assert.equal(turns[i][far+'Iris']+turns[i][far+'White'],0);
  }
  assert.equal(turns[12].rightIris+turns[12].leftIris,0);
 });
 test('Daughter replays the profile eye frame and ten flags using isolated notes',async()=>{
  const {el,notes,paint,run,context}=await castViewer(site,'?view=face-3&focus=gaze&marks&trace');
  el('fine').checked=true;
  const face=paint();
  assert.equal(el('view').options.length,6);
  el('pinmode').checked=true;el('solid').onclick({clientX:141,clientY:134});
  el('comment').value='Isolated eyelid check';
  await el('pin').onsubmit({preventDefault(){}});
  assert.equal(notes[0].flags.length,10);
  assert.equal(notes[0].flags[9],'1');
  el('view').value='face-4';el('view').onchange();
  el('bare').onclick();el('fine').checked=false;
  assert.equal(el('focus').value,'full');
  assert.ok(!paint().equals(face));
  el('saved').children[0].onclick();assert.ok(paint().equals(face));
  assert.equal(el('fine').checked,true);
  const state={};
  context.document.body.classList={toggle:(id,v)=>state[id]=v};
  context.document.body.style={setProperty:(id,v)=>state[id]=v};
  run('check.html');
  el('old').checked=true;el('old').oninput();
  for(const v of [0,50,100]){
   el('mix').value=String(v);el('mix').oninput();
   assert.deepEqual(state,{old:true,overlay:true,'--mix':v/100});
  }
 });
}
