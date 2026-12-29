import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,copyFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {digest} from '../scripts/play/reference-set.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {prepareKezStance} from '../scripts/play/kez-stance.mjs';
import {standingKez,exportKezStanding,prior,switches} from '../scripts/play/kez-standing.mjs';
import {kezDisplay} from '../scripts/play/kez-standing-materials.mjs';
import {readKez09,shots} from '../scripts/play/kez-standing-audit.mjs';
import {castViewer} from './cast-viewer-vm.mjs';

const report=JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/kez-standing-09.json',import.meta.url)));
const {KEZ_STANDING:site,ROOK_DONOR:donor,KEZ_DETAIL:portrait}=process.env;
const review=!site&&'Set KEZ_STANDING to Kez 09';
const rebuild=(!donor||!portrait)&&'Set ROOK_DONOR and KEZ_DETAIL to the donor and Kez 04';
const key=m=>digest(JSON.stringify(m));
let study;
const load=()=>study??=readKez09(site);

test('Kez 09 has all fitted views, original cameras and a full turn with ten visible nail beds',()=>{
 assert.equal(report.prior,prior.page);
 const entries=Object.entries(report.views);
 assert.equal(entries.length,14);
 const body=entries.filter(([,v])=>v.previous);
 assert.equal(body.length,8);
 for(const [name,v] of body){
  assert.deepEqual(v.camera,prior.neck[name].camera);
  assert.ok(v.overlap>v.previous.overlap);
  assert.equal(v.border,0);
 }
 assert.deepEqual(body.filter(([,v])=>v.meanJoint>v.previous.meanJoint).map(([k])=>k),['body-2','body-4']);
 assert.equal(Object.keys(report.details).length,12);
 assert.deepEqual(report.turns.map(t=>t.yaw),Array.from({length:24},(_,i)=>15*i));
 assert.ok(report.turns.every(t=>t.border===0&&t.hand>0));
 assert.equal(new Set(report.turns.flatMap(t=>t.nails)).size,10);
 for(const t of [...report.turns,...Object.values(report.views),...Object.values(report.details)])assert.equal(t.blue,0);
 assert.deepEqual(report.turns.filter(t=>t.collar>0).map(t=>[t.yaw,t.collar]),[[45,.75],[315,1]]);
});

test('Kez 09 rebuild preserves every oriented 04 face triangle, hair, 05 pose and 06–07 garments',{skip:rebuild},()=>{
 const fit=prepareKezStance(donor);
 const {model,data}=standingKez(fit,portrait);
 assert.equal(key(model),report.geometry);
 assert.deepEqual(model[0].digits,fit.skin.digits);
 assert.deepEqual(model[0].vertices.slice(0,fit.skin.vertices.length).filter(p=>p[1]<1464),
  fit.skin.vertices.filter(p=>p[1]<1464));
 const old=JSON.parse(readFileSync(join(portrait,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 assert.equal(key(old.model.slice(1)),key(model.slice(1,old.model.length)));
 for(const [id,v] of Object.entries(data.views)){
  if(v.previous)assert.deepEqual(v.previous.camera,fit.original[id].camera);
  else assert.deepEqual(v.camera,old.views[id].camera);
 }
 assert.equal(key(model.filter(m=>m.layer==='shirt')),prior.fixed.jacket);
 assert.equal(key(model.filter(m=>['trousers','boots'].includes(m.layer))),prior.fixed.lower);
});

test('Kez 09 one skin and render-only material partitions preserve all body triangles',{skip:review},()=>{
 const {model,page}=load();
 assert.equal(page,report.page);
 assert.equal(model.length,report.parts);
 assert.equal(model.filter(m=>m.kind==='body').length,1);
 const display=kezDisplay(model),show=()=>[2,2,1];
 const [base,palm]=display(k=>k==='base',show,4,4);
 assert.equal(base.vertices,palm.vertices);
 assert.equal(palm.triangles.length,report.hands);
 assert.equal(base.triangles.length+palm.triangles.length,report.body);
 const set=new Set([...base.triangles,...palm.triangles]);
 assert.ok(model[0].triangles.every(t=>set.has(t)));
 const all=display(()=>true,show,4,4);
 assert.ok(all.some(m=>m.inside));
 const trim=new Set(['brass','thread','lace']);
 for(const name of trim)assert.ok(all.some(m=>m.kind===name));
 const plain=display(k=>!['stitch','laces'].includes(k),show,4,4);
 assert.ok(!plain.some(m=>trim.has(m.kind)));
 assert.equal(display(k=>k==='stitch'||k==='laces',show,4,4).length,0);
 assert.equal(display(()=>true,()=>[-2,-2,1],4,4).length,0);
});

test('Kez 09 garment removal leaves the covered torso in engineering blue',{skip:review},()=>{
 const data=load(),draw=shots(site,data),v=data.views['body-1'];
 const frame={x:192,y:133,w:108,h:171,enabled:k=>k==='base',ss:1};
 const textured=draw(v,frame),blue=draw(v,{...frame,on:false});
 assert.ok(textured.stats.blue>15000);
 assert.equal(textured.stats.throat,0);
 assert.deepEqual(textured.pixels,blue.pixels);
});

test('Kez 09 saved hand restores previous camera, turn, zoom, trim and sample grid',{skip:review},async()=>{
 assert.throws(()=>exportKezStanding('','',site),/new study/);
 const {el,notes,paint,context,run}=await castViewer(site,'?view=rear-1&focus=right&previous&fast&marks');
 assert.equal(el('view').options.length,14);
 assert.ok(el('focus').options.some(o=>o.value==='collar'));
 assert.ok(el('previous').checked&&!el('fine').checked);
 for(const k of Object.keys(switches))assert.ok(el(k).checked);
 const fitted=paint();
 el('previous').checked=false;el('previous').oninput();assert.ok(!paint().equals(fitted));
 el('previous').checked=true;el('stitch').checked=false;el('laces').checked=false;
 el('zoom').value=1.3;
 el('solid').onkeydown({key:'ArrowRight',preventDefault(){}});
 const before=paint();
 el('pinmode').checked=true;el('solid').onclick({clientX:121,clientY:155});
 el('comment').value='Isolated cuff';await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes[0].focus,'right');assert.equal(notes[0].zoom,1.3);assert.equal(notes[0].turn,5);
 assert.equal(notes[0].flags.length,16);
 el('view').value='face-1';el('focus').value='gaze';el('view').onchange();
 el('stitch').checked=true;el('laces').checked=true;
 const fast=paint();
 el('fine').checked=true;el('fine').oninput();assert.ok(!paint().equals(fast));
 el('saved').children[0].onclick();assert.ok(paint().equals(before));
 assert.ok(el('previous').checked&&!el('fine').checked&&!el('stitch').checked&&!el('laces').checked);
 const state={};
 context.document.body.classList={toggle:(k,v)=>state[k]=v};
 context.document.body.style={setProperty:(k,v)=>state[k]=v};
 run('check.html');el('mix').value=37;el('mix').oninput();el('previous').checked=true;el('previous').oninput();
 assert.ok(state.overlay&&state.prior);assert.equal(state['--mix'],.37);
 const html=readFileSync(join(site,'check.html'),'utf8');
 assert.equal(digest(html),report.comparison);
 assert.equal(html.split('data:image/png;base64,').length-1,84);
});

test('Kez 09 accepts collar pins only in an isolated copy of the complete review',{skip:review},async()=>{
 const tmp=mkdtempSync(join(tmpdir(),'kez-review-')),isolated=join(tmp,'copy');
 mkdirSync(isolated);
 let server;
 try{
  for(const f of ['face.png','rear.png','body.png','body.obj','wardrobe.obj','hair.obj','joints.json','index.html','check.html'])
   copyFileSync(join(site,f),join(isolated,f));
  const client=serveLayers(isolated);
  server=client.server;
  assert.equal(client.study,report.study);
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  const post=note=>fetch(origin+'/notes',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(note)});
  const note={study:client.study,text:'Local test',view:'face-2',focus:'collar',surface:'art',x:60,y:120,zoom:1,turn:15,flags:'1'.repeat(16)};
  assert.equal((await post({...note,flags:'1'.repeat(10)})).status,400);
  assert.equal((await post({...note,view:'body-1'})).status,400);
  const saved=await (await post(note)).json();
  assert.equal(saved.notes.length,1);assert.equal(saved.notes[0].focus,'collar');
  assert.equal((await fetch(origin+'/check.html',{method:'HEAD'})).status,200);
 }finally{server?.close();rmSync(tmp,{recursive:true,force:true})}
});
