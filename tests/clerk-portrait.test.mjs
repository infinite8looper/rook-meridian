import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {castViewer} from './cast-viewer-vm.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {digest} from '../scripts/play/reference-set.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {clerkArt,registerClerk,measureClerk,eyeLevel} from '../scripts/play/clerk-measure.mjs';
import {exportClerk} from '../scripts/play/clerk-portrait.mjs';
import {clerkFinish,clerkIslands} from '../scripts/play/clerk-pigment.mjs';
import {auditClerk} from '../scripts/play/clerk-audit.mjs';

const {ROOK_DONOR:donor,CLERK_03:site,CLERK_BASELINE:gallery}=process.env;
const file=name=>readFileSync(join(clerkArt,name));
const raw=JSON.parse(file('detections.json')),meta=JSON.parse(file('reference.json'));
const report=JSON.parse(file('../clerk-portrait-03.json'));

test('Clerk 03 measures the motor pool clerk and preserves the six raw portrait cells',()=>{
 assert.equal(meta.role,'clerk');
 assert.equal(meta.height,1820);
 assert.equal(report.detections,digest(file('detections.json')));
 for(const [name,hash] of Object.entries(raw.sources))assert.equal(digest(file(name+'.png')),hash);
 assert.equal(report.eyeHeight,+eyeLevel.toFixed(3));
 assert.equal(Object.keys(report.smallHeads).length,8);
 assert.equal(Object.keys(report.landmarks).length,28);
 assert.equal(raw.views['face-4'].face.length,0);
 assert.ok(raw.views['face-3'].face[473]&&raw.views['face-5'].face[468]);
 for(const row of Object.values(report.landmarks)){
  assert.ok(row.used.length>=2);
  assert.ok(row.used.every(id=>['face-1','face-3','face-5'].includes(id)));
 }
 for(const [id,v] of Object.entries(report.cameras)){
  if(id==='face-4')assert.equal(v.marks,0);
  else assert.ok(v.marks>=21&&v.mean<7);
 }
 assert.throws(()=>registerClerk({meta:{...meta,role:'orderly'}}),/motor pool clerk/);
 assert.throws(()=>exportClerk('',clerkArt),/fresh/);
});

test('Clerk 03 measurements repeat, remove the far irises and retain observed eye surfaces',{skip:!donor},()=>{
 const {joints,detections}=measureClerk(donor);
 assert.equal(detections['face-3'].face[473],null);
 assert.equal(detections['face-5'].face[468],null);
 for(const [key,record] of Object.entries(report.landmarks)){
  const j=joints[key];
  assert.deepEqual(j.marks,record.observed);
  assert.deepEqual((j.surface||j.xyz).map(v=>+v.toFixed(3)),record.xyz);
  if(j.surface)assert.ok(Math.abs(j.xyz[2]+16-j.surface[2])<.0001);
 }
});

test('Clerk pigment islands separate ears, hair, lips, brows and iris even before colour rejection',()=>{
 const marker=[83,65,55,255];
 const face={w:1536,pixels:Buffer.alloc(1536*1024*4,Buffer.from(marker))};
 const maps=clerkIslands(face,raw.views);
 for(const [key,m] of Object.entries(maps)){
  assert.ok(m.count>120,key);
  assert.ok(m.rgb.every((v,i)=>v===marker[i%3]));
 }
 assert.equal(Object.keys(maps).length,24);
 for(const group of [['face','iris','mouth','brow','crop','lipHair','scruff','throat','rimR','rimL'],
   ['profileR','earR','fadeR','bristleR','neckR'],['whorl','nape'],['profileL','earL','fadeL','bristleL','neckL']]){
  for(const [i,a] of group.entries())for(const b of group.slice(i+1)){
   assert.ok(maps[a].distance.every((d,j)=>d||maps[b].distance[j]),a+' shares source pixels with '+b);
  }
 }
 for(const [x,y] of [[206,175],[313,175],[258,293],[199,149],[255,46]])assert.ok(maps.face.distance[x+y*512]>0);
 const sample=(x,y,z)=>{
  const pixels=new Uint8ClampedArray([128,169,188,255]);
  const views=Object.fromEntries(Object.entries(raw.views).map(([id,d])=>[id,{cell:d.cell,width:512,height:512}]));
  registerClerk({meta,views,detections:structuredClone(raw.views)});
  clerkFinish([{kind:'skin'}],pixels,[0],[x,y,z],[1],1,1,{face,clerk:maps},views,true,0,1);
  return [...pixels];
 };
 const back=sample(0,1670,-68),front=sample(0,1670,113);
 maps.face.rgb.fill(0);
 assert.deepEqual(sample(0,1670,-68),back);
 assert.notDeepEqual(sample(0,1670,113),front);
 assert.deepEqual(sample(0,1400,51),[128,169,188,255]);
});

test('Clerk 03 compares gallery and portrait separately and checks each near eye in profile',()=>{
 for(const [key,{gallery,portrait}] of Object.entries(report.results)){
  assert.ok(portrait.iou>gallery.iou,key);
  assert.ok(portrait.iou>.93&&portrait.sharedRGB<21,key);
 }
 assert.equal(report.turns.length,24);
 for(const [i,row] of report.turns.entries()){
  assert.equal(row.yaw,15*i);
  assert.equal(row.blue+row.crown,0,'yaw '+row.yaw);
 }
 for(const [i,near,far] of [[6,'right','left'],[18,'left','right']]){
  const q=report.turns[i];
  assert.ok(q[near+'Iris']>10&&q[near+'White']>80);
  assert.equal(q[far+'Iris']+q[far+'White'],0);
 }
 const rear=report.turns[12];
 assert.equal(rear.rightWhite+rear.rightIris+rear.leftWhite+rear.leftIris,0);
});

test('Clerk export closes the scalp seam and keeps the oral insert inside the head',{skip:!site},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.equal(digest(readFileSync(join(site,'check.html'))),report.comparison);
 if(gallery)assert.equal(digest(readFileSync(join(gallery,'index.html'))),report.previous);
 assert.throws(()=>auditClerk(site,gallery,site),/fresh/);
 const {model,views,joints}=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 assert.equal(Object.keys(views).length,6);
 assert.equal(model.filter(m=>m.fibre).length,report.fibres);
 const [skin,seal,r,l,mass]=model;
 assert.deepEqual([skin.kind,seal.kind,r.kind,l.kind,mass.control],['skin','mouth','eye','eye','mass']);
 assert.ok(mass.vertices.length>500);
 for(const [key,count] of [['hair',12000],['ends',3500],['brows',480]]){
  const set=model.filter(m=>m.control===key&&m.fibre);
  assert.ok(set.length>count,key);
  assert.ok(set.every(m=>m.vertices.every(p=>p.every(Number.isFinite))));
 }
 const high=model.reduce((max,m)=>m.vertices.reduce((v,p)=>Math.max(v,p[1]),max),0);
 assert.ok(Math.abs(high-1743)<1.6);
 const shell={vertices:skin.vertices.concat(seal.vertices),triangles:skin.triangles.concat(seal.triangles.map(t=>t.map(i=>i+skin.vertices.length)))};
 const {count,hits}=crossings(shell,()=>true);
 assert.equal(count,report.headTest.triangles);
 assert.equal(hits.length,0);
 const scaled=JSON.parse(readFileSync(join(site,'joints.json')));
 for(const [i,k] of ['face-468','face-473'].entries()){
  assert.deepEqual(skin.eyes[i],joints[k].rest);
  assert.deepEqual(scaled[k].rest,skin.eyes[i].map(v=>+(v*1820/1743).toFixed(4)));
 }
});

test('Clerk viewer restores eye focus, turn, layers, sampling and comparison opacity',{skip:!site},async()=>{
 const {el,paint,notes,context,run}=await castViewer(site,'?view=face-3&focus=gaze&marks');
 el('ends').checked=false;el('fine').checked=true;
 el('solid').onkeydown({key:'ArrowRight',preventDefault(){}});
 const iris=paint();
 assert.equal(el('view').options.length,6);
 el('pinmode').checked=true;
 el('solid').onclick({clientX:128,clientY:142});
 el('comment').value='Check the near eye';
 await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes.length,1);
 assert.deepEqual([notes[0].view,notes[0].turn,notes[0].focus],['face-3',5,'gaze']);
 assert.equal(notes[0].flags.length,10);
 assert.equal(notes[0].flags.at(-1),'1');
 el('view').value='face-4';el('view').onchange();
 el('bare').onclick();el('fine').checked=false;
 assert.equal(el('focus').value,'full');
 assert.ok(!paint().equals(iris));
 el('saved').children[0].onclick();
 assert.ok(paint().equals(iris));
 assert.ok(el('fine').checked&&!el('ends').checked);
 const state={};
 context.document.body.style={setProperty:(k,v)=>state[k]=v};
 context.document.body.classList={toggle:(k,v)=>state[k]=v};
 run('check.html');
 el('old').checked=true;el('old').oninput();
 for(const t of [0,50,100]){
  el('mix').value=t;el('mix').oninput();
  assert.deepEqual(state,{old:true,overlay:true,'--mix':t/100});
 }
});

test('Clerk pin log accepts only its own portrait settings in a scratch site',{skip:!site},async()=>{
 const parent=mkdtempSync(join(tmpdir(),'clerk-pins-')),local=join(parent,'site');
 mkdirSync(local);
 for(const f of ['index.html','body.obj','hair.obj','wardrobe.obj','joints.json','face.png','body.png','rear.png'])
  symlinkSync(resolve(site,f),join(local,f));
 const {server,study}=serveLayers(local);
 try{
  assert.equal(study,report.study);
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port,url=origin+'/notes';
  const note={study,view:'face-3',surface:'solid',focus:'ear',turn:5,zoom:1,x:42,y:58,text:'Scratch',flags:'1111111111'};
  const send=n=>fetch(url,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(n)});
  for(const wrong of [{study:'gallery'},{flags:'111111111'},{view:'body-1'},{focus:'feet'}])assert.equal((await send({...note,...wrong})).status,400);
  assert.equal((await send(note)).status,200);
  const {notes}=await (await fetch(url)).json();
  assert.equal(notes.length,1);
  const {time,...saved}=notes[0];
  assert.ok(Date.parse(time));
  assert.deepEqual(saved,note);
 }finally{
  await new Promise(r=>server.close(r));
  rmSync(parent,{recursive:true,force:true});
 }
});
