import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,copyFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {digest} from '../scripts/play/reference-set.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {prepareTobinStance} from '../scripts/play/tobin-stance-review.mjs';
import {standingTobin,exportTobinStanding,prior,switches} from '../scripts/play/tobin-standing.mjs';
import {tobinDisplay} from '../scripts/play/tobin-standing-finish.mjs';
import {readTobin09,shots,audit} from '../scripts/play/tobin-standing-audit.mjs';
import {castViewer} from './cast-viewer-vm.mjs';

const report=JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/tobin-standing-09.json',import.meta.url)));
const {TOBIN_STANDING:site,ROOK_DONOR:donor,TOBIN_PORTRAIT:portrait}=process.env;
const review=!site&&'Set TOBIN_STANDING to Tobin 09';
const rebuild=(!donor||!portrait)&&'Set ROOK_DONOR and TOBIN_PORTRAIT to the donor and Tobin 03';
const key=m=>digest(JSON.stringify(m));
let study;
const load=()=>study??=readTobin09(site);

test('Tobin 09 compares fourteen painted views, sixteen detail crops and the full turn',()=>{
 assert.equal(report.prior,prior.page);
 const kit=JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/tobin-apron-07.json',import.meta.url)));
 assert.equal(prior.fixed.gear,kit.mesh);
 const views=Object.values(report.views),previous=views.flatMap(v=>v.previous?[v.previous]:[]);
 assert.equal(views.length,14);
 assert.equal(previous.length,8);
 for(const [id,v] of Object.entries(report.views)){
  assert.deepEqual(v.camera,prior.neck[id].camera);
  assert.ok(v.overlap>0&&v.overlap<=1&&v.rgb>0);
 }
 const oldWins=Object.entries(report.views).filter(([,v])=>v.previous&&v.overlap<v.previous.overlap);
 assert.deepEqual(oldWins.map(([id])=>id),['body-1','body-4']);
 assert.ok(views.filter(v=>v.previous).every(v=>v.border===0));
 assert.deepEqual(report.turns.filter(t=>t.collar).map(t=>[t.yaw,t.collar]),[[45,1.25],[315,1.5]]);
 assert.equal(Object.keys(report.details).length,16);
 assert.deepEqual(report.turns.map(t=>t.yaw),Array.from({length:24},(_,i)=>15*i));
 assert.ok(report.turns.every(t=>t.border===0&&t.hand>0));
 assert.deepEqual(new Set(report.turns.flatMap(t=>t.nails)),new Set(Object.keys(prior.plates)));
 for(const t of [...report.turns,...views,...previous,...Object.values(report.details)])assert.equal(t.blue,0);
});

test('A rebuild keeps the rounded 04 skin, 03 hair and eye meshes and each clothing layer intact',{skip:rebuild},()=>{
 const fit=prepareTobinStance(donor);
 const {model,data}=standingTobin(fit,portrait);
 assert.equal(key(model),report.geometry);
 assert.equal(key(model[0]),prior.fixed.body);
 assert.deepEqual(model[0].digits,fit.skin.digits);
 const old=JSON.parse(readFileSync(join(portrait,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 assert.equal(key(old.model.slice(1)),key(model.slice(1,old.model.length)));
 for(const [id,v] of Object.entries(data.views)){
  if(v.previous){
   for(const k of ['camera','center','level','scale','sin','cos','rollSin','rollCos']){
    assert.deepEqual(v.previous[k],fit.original[id][k]);
   }
  }else assert.deepEqual(v.camera,old.views[id].camera);
 }
 assert.notEqual(data.views['rear-1'].scale,data.views['rear-1'].previous.scale);
 for(const [layer,k] of [['shirt','shirt'],['lower','lower'],['apron','gear']]){
  assert.equal(key(model.filter(m=>m.layer===layer)),prior.fixed[k]);
 }
});

test('Tobin keeps one continuous skin and hides the calipers with their pocket',{skip:review},()=>{
 const {model,page}=load();
 assert.equal(page,report.page);
 assert.equal(model.length,report.parts);
 assert.equal(model.filter(m=>m.kind==='skin').length,1);
 assert.equal(model[0].triangles.length,report.body);
 assert.equal(key(model),report.geometry);
 const display=tobinDisplay(model),show=()=>[2,2,1];
 const all=display(()=>true,show,4,4);
 assert.equal(all.length,model.length);
 assert.ok(all.some(m=>m.kind==='steel'));
 const without=display(k=>k!=='apron',show,4,4);
 assert.ok(!without.some(m=>m.layer==='apron'));
 const tools=display(k=>k!=='tools',show,4,4);
 assert.ok(!tools.some(m=>m.name?.startsWith('Calipers')));
 assert.ok(tools.some(m=>m.kind==='pouch'));
 const trousers=display(k=>k==='trousers',show,4,4);
 assert.ok(trousers.length>0&&trousers.every(m=>m.layer==='lower'&&!m.kind.startsWith('boot')));
 const boots=display(k=>k==='boots',show,4,4);
 assert.ok(boots.length>0&&boots.every(m=>m.kind.startsWith('boot')));
 assert.ok(display(()=>true,()=>[-2,-2,1],4,4).every(m=>m.kind==='roots'));
});

test('Tobin shows the covered abdomen in blue after garment removal',{skip:review},()=>{
 const data=load(),draw=shots(site,data),v=data.views['body-1'];
 const frame={x:190,y:204,w:82,h:101,enabled:k=>k==='base',ss:1};
 const textured=draw(v,frame),blue=draw(v,{...frame,on:false});
 assert.ok(textured.stats.blue>7800);
 assert.equal(textured.stats.throat,0);
 assert.deepEqual(textured.pixels,blue.pixels);
 const fitted=draw(v,{...frame,enabled:()=>true});
 assert.equal(fitted.stats.blue,0);
 assert.notDeepEqual(fitted.pixels,blue.pixels);
});

test('Tobin 09 saved hand restores previous camera, turn, zoom, calipers and sample grid',{skip:review},async()=>{
 assert.throws(()=>exportTobinStanding('','',site),/new study/);
 assert.throws(()=>audit(site,join(site,'index.html')),/fresh/);
 const {el,notes,paint,context,run}=await castViewer(site,'?view=rear-1&focus=right&previous&fast&marks');
 assert.equal(el('view').options.length,14);
 assert.ok(el('focus').options.some(o=>o.value==='collar'));
 assert.ok(el('previous').checked&&!el('fine').checked);
 for(const k of Object.keys(switches))assert.ok(el(k).checked);
 const fitted=paint();
 el('previous').checked=false;el('previous').oninput();assert.ok(!paint().equals(fitted));
 el('previous').checked=true;el('tools').checked=false;el('boots').checked=false;
 el('zoom').value=1.3;
 el('solid').onkeydown({key:'ArrowRight',preventDefault(){}});
 const before=paint();
 el('pinmode').checked=true;el('solid').onclick({clientX:121,clientY:155});
 el('comment').value='Isolated cuff';await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes[0].focus,'right');assert.equal(notes[0].zoom,1.3);assert.equal(notes[0].turn,5);
 assert.equal(notes[0].flags.length,16);
 el('view').value='face-1';el('focus').value='gaze';el('view').onchange();
 el('tools').checked=true;el('boots').checked=true;
 const fast=paint();
 el('fine').checked=true;el('fine').oninput();assert.ok(!paint().equals(fast));
 el('saved').children[0].onclick();assert.ok(paint().equals(before));
 assert.ok(el('previous').checked&&!el('fine').checked&&!el('tools').checked&&!el('boots').checked);
 const state={};
 context.document.body.classList={toggle:(k,v)=>state[k]=v};
 context.document.body.style={setProperty:(k,v)=>state[k]=v};
 run('check.html');el('mix').value=37;el('mix').oninput();el('previous').checked=true;el('previous').oninput();
 assert.ok(state.overlay&&state.prior);assert.equal(state['--mix'],.37);
 const html=readFileSync(join(site,'check.html'),'utf8');
 assert.equal(digest(html),report.comparison);
 assert.equal(html.split('data:image/png;base64,').length-1,92);
});

test('Tobin 09 accepts collar pins only in an isolated copy of the complete review',{skip:review},async()=>{
 const tmp=mkdtempSync(join(tmpdir(),'tobin-review-')),isolated=join(tmp,'copy');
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
