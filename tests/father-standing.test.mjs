import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,copyFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {digest} from '../scripts/play/reference-set.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {castViewer} from './cast-viewer-vm.mjs';
import {prepareFatherStance,fatherHead} from '../scripts/play/father-stance-review.mjs';
import {assembleFather,exportFatherStanding,switches} from '../scripts/play/father-standing.mjs';
import {fatherDisplay} from '../scripts/play/father-standing-material.mjs';
import {fatherReport,readStanding,standingRenderer} from '../scripts/play/father-standing-render.mjs';
import {verifyFather} from '../scripts/play/father-standing-audit.mjs';

const audit=fatherReport('standing-08'),prior=fatherReport('hands-07');
const {FATHER_STANDING:site,FATHER_PORTRAIT:portrait,ROOK_DONOR:donor}=process.env;
const review=!site&&'Set FATHER_STANDING to the 08 folder';
const build=(!donor||!portrait)&&'Set ROOK_DONOR and FATHER_PORTRAIT';
const hash=x=>digest(JSON.stringify(x));
let current;
const load=()=>current??=readStanding(site);

test('Father 08 records the frozen head, checked shirt, raincoat, lower garments and ten nails',()=>{
 assert.equal(audit.prior,prior.page);
 assert.equal(audit.frozen.head,fatherReport('stance-04').head.geometry);
 for(const k of ['upper','lower','nails'])assert.equal(audit.frozen[k],prior.base[k]);
 assert.equal(prior.contacts.plates.count,10);
 assert.equal(prior.contacts.plates.crossings,0);
 assert.equal(prior.contacts.cloth.body,0);
 assert.equal(prior.contacts.cloth.betweenLayers,0);
 for(const row of [...prior.results,...prior.collar]){
  const key=row.id+'-'+(row.side||'collar');
  if(audit.details[key])assert.equal(audit.details[key].painting,row.painting,key);
 }
});

test('Father 08 checks all matched views, earlier registrations, 24 details and a full turn',()=>{
 const frames=Object.values(audit.views),details=Object.values(audit.details);
 assert.equal(frames.length,14);
 assert.equal(frames.filter(v=>v.previous).length,8);
 assert.equal(details.length,24);
 for(const [id,t] of Object.entries(audit.views)){
  assert.ok(t.overlap>0&&t.rgb>0);
  if(t.previous){
   assert.equal(t.camera[0],prior.base.cameras[id][0]);
   assert.equal(t.previous.blue,0,id);
   assert.equal(t.border,0,id);
  }
 }
 assert.deepEqual(audit.turns.map(v=>v.yaw),Array.from({length:24},(_,i)=>15*i));
 for(const frame of audit.turns){
  assert.equal(frame.border,0,frame.yaw+'°');
  assert.ok(frame.hand&&frame.coat&&frame.jeans&&frame.boots);
 }
 const beds=new Set(audit.turns.flatMap(v=>v.nails));
 assert.deepEqual([...beds].sort(),prior.nails.map(m=>m.key).sort());
 for(const view of [...frames,...details,...audit.turns])assert.equal(view.blue,0);
});

test('Father 08 groups preserve the oriented 04 surface and all archived portrait details',{skip:build},()=>{
 const fit=prepareFatherStance(donor),{proof}=fatherHead(fit,portrait);
 assert.equal(proof.geometry,audit.frozen.head);
 const {model,data}=assembleFather(fit,portrait);
 assert.equal(hash(model),audit.geometry);
 assert.deepEqual(verifyFather({model,views:data.views},prior),{groups:audit.groups,frozen:audit.frozen});
 assert.equal(hash(model[0].digits),hash(fit.skin.digits));
 // Compare the actual ordered corner triples. Boundary vertices occur
 // in multiple draw groups, but every oriented triangle occurs once.
 const signatures=parts=>parts.flatMap(m=>m.triangles.map(t=>t.map(i=>m.vertices[i].join(',')).join('/'))).sort();
 assert.equal(hash(signatures(model.slice(0,4))),hash(signatures([fit.skin])));
 const old=JSON.parse(readFileSync(join(portrait,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 assert.equal(hash(old.model.slice(1)),audit.frozen.features);
 for(const [id,v] of Object.entries(data.views)){
  if(v.previous)assert.deepEqual(v.previous.camera,fit.original[id].camera);
  else assert.deepEqual(v.camera,old.views[id].camera);
 }
});

test('Father 08 independently toggles all garments and grooming layers without changing the stored groups',{skip:review},()=>{
 const {page,model}=load();
 assert.equal(page,audit.page);assert.equal(model.length,audit.parts);
 assert.equal(hash(model),audit.geometry);
 assert.equal(model.reduce((n,m)=>n+m.triangles.length,0),audit.triangles);
 const display=fatherDisplay(model),show=()=>[1,1,2];
 const key=m=>m.layer==='lower'?(m.kind.startsWith('shoe')?'boots':'trousers'):m.control||m.layer;
 assert.equal(Object.keys(switches).length,9);
 for(const layer of ['base',...Object.keys(switches)]){
  const only=display(k=>k===layer,show,3,3),rest=display(k=>k!==layer,show,3,3);
  assert.ok(only.length&&only.every(m=>key(m)===layer));
  assert.ok(rest.every(m=>key(m)!==layer));
  assert.equal(only.length+rest.length,model.length);
 }
 assert.equal(display(()=>true,()=>[-1,-1,3],3,3).length,0);
});

test('Father 08 covered torso stays blue with the shirt and waterproof removed',{skip:review},()=>{
 const data=load(),draw=standingRenderer(site,data),v=data.views['body-1'];
 const box={x:174,y:205,w:80,h:108,enabled:key=>key==='base',ss:1};
 const on=draw(v,box),off=draw(v,{...box,materials:false});
 assert.ok(on.stats.blue>7500);
 assert.equal(on.stats.throat,0);
 assert.equal(digest(on.image),digest(off.image));
});

test('Father 08 marked hand pin restores the prior camera and matching displayed pixels',{skip:review},async()=>{
 assert.throws(()=>exportFatherStanding('','',site),/fresh standing/);
 const {el,paint,notes,context,run}=await castViewer(site,'?view=rear-1&focus=right&previous&fast&marks');
 assert.equal(el('view').options.length,14);
 assert.ok(el('focus').options.some(o=>o.value==='collar'));
 assert.ok(el('previous').checked&&!el('fine').checked);
 for(const key of Object.keys(switches))assert.ok(el(key).checked);
 const initial=paint();
 el('previous').checked=false;el('previous').oninput();assert.ok(!paint().equals(initial));
 el('previous').checked=true;el('nails').checked=false;el('ends').checked=false;
 el('zoom').value=1.25;
 el('solid').onkeydown({key:'ArrowLeft',preventDefault(){}});
 const before=paint();
 el('pinmode').checked=true;el('solid').onclick({clientX:139,clientY:177});
 el('comment').value='Isolated wrist';await el('pin').onsubmit({preventDefault(){}});
 const [note]=notes;
 assert.equal(note.focus,'right');assert.equal(note.turn,-5);assert.equal(note.zoom,1.25);
 assert.equal(note.flags,'1111101101010110');
 el('view').value='face-2';el('focus').value='collar';el('view').onchange();
 el('nails').checked=true;el('ends').checked=true;el('previous').checked=false;
 const quick=paint();
 el('fine').checked=true;el('fine').oninput();
 assert.ok(!paint().equals(quick));
 el('saved').children[0].onclick();
 assert.ok(paint().equals(before));
 assert.ok(el('previous').checked&&!el('fine').checked&&!el('nails').checked&&!el('ends').checked);
 const state={};
 context.document.body.classList={toggle:(key,t)=>state[key]=t};
 context.document.body.style={setProperty:(key,t)=>state[key]=t};
 run('check.html');
 for(const [button,mix] of [['painting',0],['model',1],['half',.5]]){
  el(button).onclick();assert.equal(state['--mix'],mix);
 }
 for(const key of ['large','earlier']){el(key).checked=true;el(key).oninput()}
 assert.ok(state.earlier&&state.overlay&&state.large);
 const html=readFileSync(join(site,'check.html'),'utf8');
 assert.equal(digest(html),audit.comparison);
 assert.equal(html.split('data:image/png;base64,').length-1,108);
});

// Exercise the real append/read handler in a private directory. No
// network socket is opened and the reviewer's pin log is never read.
test('Father 08 accepts collar pins only with the complete flag set and the right view',{skip:review},async()=>{
 const root=mkdtempSync(join(tmpdir(),'father-standing-pin-')),copy=join(root,'site');
 let server;
 try{
  mkdirSync(copy);
  for(const name of ['index.html','check.html','body.png','rear.png','face.png','joints.json','body.obj','wardrobe.obj','hair.obj'])
   copyFileSync(join(site,name),join(copy,name));
  const service=serveLayers(copy);
  server=service.server;
  assert.equal(service.study,audit.study);
  assert.equal(server.listening,false);
  server.address=()=>({port:0});
  const request=body=>new Promise((resolve,reject)=>{
   const req=Readable.from(body?[JSON.stringify(body)]:[]);
   Object.assign(req,{method:body?'POST':'GET',url:'/notes',headers:{host:'127.0.0.1:0',origin:'http://127.0.0.1:0','content-type':'application/json'}});
   const res={setHeader(){},writeHead(code){this.status=code;return this},
    end(payload){try{resolve({status:this.status,body:JSON.parse(payload)})}catch(e){reject(e)}}};
   server.emit('request',req,res);
  });
  const pin={study:audit.study,view:'face-2',focus:'collar',surface:'art',text:'Isolated neck',
   zoom:1.5,turn:15,x:164,y:336,flags:'1111101101010110'};
  assert.equal((await request({...pin,view:'body-1'})).status,400);
  assert.equal((await request({...pin,flags:pin.flags.slice(1)})).status,400);
  assert.equal((await request(pin)).status,200);
  const {body}=await request();
  assert.equal(body.study,audit.study);assert.equal(body.notes.length,1);
  const {time,...stored}=body.notes[0];assert.ok(time);assert.deepEqual(stored,pin);
 }finally{server?.close();rmSync(root,{recursive:true,force:true})}
});
