import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from '../scripts/play/reference-set.mjs';
import {vanArt,calibrateVan,prepareVan,vanEye} from '../scripts/play/van-esch-measure.mjs';
import {vanIslands,vanFinish} from '../scripts/play/van-esch-pigment.mjs';
import {exportVan} from '../scripts/play/van-esch-portrait.mjs';
import {vanTurns} from '../scripts/play/van-esch-turns.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {castViewer} from './cast-viewer-vm.mjs';

const {ROOK_DONOR:donor,VAN_ESCH_03:site,VAN_ESCH_BASELINE:baseline}=process.env;
const file=name=>readFileSync(join(vanArt,name));
const proof=JSON.parse(file('../van-esch-portrait-03.json'));
const raw=JSON.parse(file('detections.json'));
const meta=JSON.parse(file('reference.json'));

test('Van Esch retains all three source sheets and keeps obliques out of the head solve',()=>{
 assert.equal(meta.role,'van-esch');
 assert.equal(meta.height,1743);
 assert.equal(proof.detections,digest(file('detections.json')));
 assert.equal(proof.eyeHeight,+vanEye.toFixed(3));
 for(const [id,hash] of Object.entries(raw.sources))assert.equal(digest(file(id+'.png')),hash);
 assert.equal(raw.views['face-3'].face.length,0);
 assert.ok(raw.views['face-5'].face[468]);
 assert.equal(Object.keys(proof.landmarks).length,26);
 assert.deepEqual(proof.landmarks['face-468'].used,['face-1','face-3']);
 assert.deepEqual(proof.landmarks['face-473'].used,['face-1','face-5']);
 for(const p of Object.values(proof.landmarks))assert.ok(p.used.every(id=>['face-1','face-3','face-5'].includes(id)));
 for(const {frame,points,mean} of Object.values(proof.cameras)){
  if(frame[0]===180)assert.equal(points,0);
  else assert.ok(mean<7&&points>=20);
 }
 assert.throws(()=>calibrateVan({meta:{role:'unknown'}}),/Van Esch 01/);
 assert.throws(()=>exportVan('',vanArt),/fresh output/);
});

test('Van Esch repairs the truncated rear silhouette and solves anatomical eye centres',{skip:!donor},()=>{
 const {detections,views,joints}=prepareVan(donor);
 const rear=detections['rear-1'].contours.flat().map(p=>p[1]);
 assert.equal(Math.min(...rear),27);
 assert.equal(Math.max(...rear),1385);
 assert.equal(views['rear-1'].scale,(1385-27)/1743);
 assert.equal(detections['face-3'].face[473],null);
 assert.equal(detections['face-5'].face[468],null);
 for(const [id,row] of Object.entries(proof.landmarks)){
  const joint=joints[id];
  assert.deepEqual(row.observed,joint.marks);
  assert.deepEqual(row.xyz,(joint.surface||joint.xyz).map(x=>+x.toFixed(3)));
  if(joint.surface)assert.ok(Math.abs(joint.surface[2]-joint.xyz[2]-15.6)<.001);
 }
});

test('Painted ear, face, hair, scarf, throat and chin islands have clean boundaries',()=>{
 const face={w:1536,pixels:Buffer.alloc(4*1536*1024)};
 const marker=[142,69,45,255];
 face.pixels.fill(Buffer.from(marker));
 const maps=vanIslands(face,raw.views);
 for(const [key,{count,rgb}] of Object.entries(maps)){
  assert.ok(count>40,key);
  assert.ok(rgb.every((x,i)=>x===marker[i%3]),key);
 }
 for(const [x,y] of [[227,211],[323,208],[276,307],[320,188],[271,67]])assert.ok(maps.face.distance[y*512+x]>0);
 assert.equal(maps.lips.distance[310*512+279],0);
 assert.equal(maps.face.distance[235*512+236],0);
 for(const group of [['face','lips','lower','chin','neck','fringe'],['face','lips','lower','beard','neck','fringe','moustache'],['sweepR','cheekR'],['sweepL','cheekL'],['right','earR','crownR','silk','throat'],['left','earL','crownL']]){
  for(const [i,key] of group.entries())for(const other of group.slice(i+1)){
   assert.ok(maps[key].distance.every((d,j)=>d||maps[other].distance[j]),key+' overlaps '+other);
  }
 }
 const sample=(x,y,z)=>{
  const rgba=new Uint8ClampedArray([130,178,201,255]);
  vanFinish([{kind:'skin'}],rgba,[0],[x,y,z],[1],1,1,{face,van:maps},proofViews(),true,0,1);
  return [...rgba];
 };
 function proofViews(){
  const views=Object.fromEntries(Object.entries(raw.views).map(([id,{cell}])=>[id,{cell,width:cell[2],height:cell[3],camera:[140],center:250}]));
  calibrateVan({meta,views,detections:structuredClone(raw.views)});
  return views;
 }
 const back=sample(0,1584,-68),cheek=sample(32,1597,103);
 maps.face.rgb.fill(0);
 assert.deepEqual(sample(0,1584,-68),back);
 assert.notDeepEqual(sample(32,1597,103),cheek);
});

if(site){
 const page=readFileSync(join(site,'index.html'),'utf8');
 const {model,views,detections}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 const [head,right,left,mouth]=model;

 test('Six Van Esch comparison cards use the archived pages and measured frames',()=>{
  const {server,study}=serveLayers(site);
  server.close();
  assert.equal(study,proof.study);
  assert.equal(digest(page),proof.page);
  assert.equal(digest(readFileSync(join(site,'check.html'))),proof.comparison);
  if(baseline)assert.equal(digest(readFileSync(join(baseline,'index.html'))),proof.previous);
  assert.equal(Object.keys(views).length,6);
  for(const [id,v] of Object.entries(views)){
   assert.deepEqual(v.camera.map(x=>+x.toFixed(3)),proof.cameras[id].frame);
   const {gallery,portrait}=proof.results[id];
   assert.ok(portrait.iou>gallery.iou&&portrait.iou>.90,id);
   assert.ok(portrait.sharedRGB<33,id);
  }
  assert.equal(detections['face-3'].face[473],null);
  assert.equal(detections['face-5'].face[468],null);
  assert.equal(model.filter(m=>m.fibre).length,proof.fibres);
  assert.deepEqual([head.kind,right.kind,left.kind,mouth.kind],['skin','eye','eye','mouth']);
  assert.ok(head.vertices.every(([,y])=>y>1300));
  assert.deepEqual(head.eyes,[468,473].map(n=>proof.landmarks['face-'+n].centre));
 });

 test('Rounded head and lip closure have no strict crossings',()=>{
  const shell={vertices:head.vertices.concat(mouth.vertices),triangles:head.triangles.concat(mouth.triangles.map(t=>t.map(i=>i+head.vertices.length)))};
  const {count,hits}=crossings(shell,()=>true);
  assert.ok(count>130000);
  assert.deepEqual(hits,[]);
 });

 test('24 turns cover the crown and occiput and expose the correct near iris and sclera',()=>{
  const turns=vanTurns(site);
  assert.equal(turns.length,24);
  for(const p of turns)assert.equal(p.blue+p.scalp,0,'yaw '+p.yaw);
  for(const [i,near,far] of [[6,'right','left'],[18,'left','right']]){
   assert.ok(turns[i][near+'Iris']>7&&turns[i][near+'White']>40);
   assert.equal(turns[i][far+'Iris']+turns[i][far+'White'],0);
  }
  assert.equal(turns[12].rightIris+turns[12].leftIris,0);
 });

 test('Van Esch pins restore profile, iris frame, independent scarf visibility and fine sampling',async()=>{
  const {el,notes,paint,run,context}=await castViewer(site,'?view=face-3&focus=gaze&marks&trace');
  el('fine').checked=true;
  el('scarf').checked=false;
  const eye=paint();
  assert.equal(el('view').options.length,6);
  el('pinmode').checked=true;el('solid').onclick({clientX:140,clientY:136});
  el('comment').value='Scratch near iris check';
  await el('pin').onsubmit({preventDefault(){}});
  assert.equal(notes[0].flags.length,11);
  assert.equal(notes[0].flags[10],'1');
  assert.equal(notes[0].flags[5],'0');
  el('view').value='face-4';el('view').onchange();
  el('bare').onclick();el('fine').checked=false;
  assert.equal(el('focus').value,'full');
  assert.ok(!paint().equals(eye));
  el('saved').children[0].onclick();assert.ok(paint().equals(eye));
  assert.equal(el('fine').checked,true);
  assert.equal(el('scarf').checked,false);
  const state={};
  context.document.body.classList={toggle:(id,v)=>state[id]=v};
  context.document.body.style={setProperty:(id,v)=>state[id]=v};
  run('check.html');
  el('old').checked=true;el('old').oninput();
  el('mix').value='43';el('mix').oninput();
  assert.deepEqual(state,{old:true,overlay:true,'--mix':.43});
 });
}
