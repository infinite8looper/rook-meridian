import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,copyFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {digest} from '../scripts/play/reference-set.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {garmentContacts} from '../scripts/play/patient-shirt-audit.mjs';
import {castViewer} from './cast-viewer-vm.mjs';
import {preparePatientStance} from '../scripts/play/patient-stance.mjs';
import {assemblePatient,exportPatientStanding,switches,previous} from '../scripts/play/patient-standing.mjs';
import {patientDisplay,patientContact} from '../scripts/play/patient-standing-material.mjs';
import {project} from '../scripts/play/reference-tailor.mjs';
import {readStanding,standingRenderer,patientAngle} from '../scripts/play/patient-standing-render.mjs';
import {verifyPatient} from '../scripts/play/patient-standing-audit.mjs';

const report=JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/patient-standing-08.json',import.meta.url)));
const {PATIENT_STANDING:site,PATIENT_PORTRAIT:portrait,ROOK_DONOR:donor}=process.env;
const review=!site&&'Set PATIENT_STANDING to the 08 folder';
const build=(!portrait||!donor)&&'Set PATIENT_PORTRAIT and ROOK_DONOR';
const hash=value=>digest(JSON.stringify(value));
let data;
const load=()=>data??=readStanding(site);

test('Patient 08 preserves earlier cuts, layers and fitted cameras through every review view',()=>{
 assert.equal(report.prior,previous.page);
 assert.equal(report.frozen.upper,previous.base.upper);
 assert.equal(report.frozen.lower,previous.base.lower);
 assert.equal(report.frozen.nails,previous.checks.geometry);
 assert.equal(report.frozen.body,previous.base.geometry);
 assert.equal(report.collar.strict.body,0);
 assert.equal(report.collar.strict.self,0);
 assert.ok(report.collar.clearance.mm>.25);
 const frames=Object.values(report.views);
 assert.equal(frames.length,14);
 assert.equal(frames.filter(f=>f.previous).length,8);
 for(const [name,v] of Object.entries(report.views)){
  assert.ok(v.overlap>0&&v.rgb>0);
  if(v.previous){
   assert.equal(v.camera[0],previous.base.cameras[name][0]);
   assert.equal(v.previous.blue,0);
  }
 }
 assert.equal(Object.keys(report.details).length,24);
 assert.deepEqual(report.turns.map(t=>t.yaw),Array.from({length:24},(_,i)=>15*i));
 for(const t of report.turns)assert.ok(t.hand>0&&!t.border);
 for(const t of [...report.turns,...frames,...Object.values(report.details)])assert.equal(t.blue,0);
 assert.equal(new Set(report.turns.flatMap(t=>t.nails)).size,10);
});

test('Patient 08 shadow sampling distinguishes a recess from flat cloth and distant bodies',()=>{
 const d=new Float32Array(51*51).fill(1/8000),at=51*25+25;
 assert.equal(patientContact(at,51,51,d,2),0);
 d[at]=1/8011;assert.ok(patientContact(at,51,51,d,2)>.8);
 d[at]=1/8100;assert.equal(patientContact(at,51,51,d,2),0);
});

test('Patient 08 rebuild keeps every oriented head triangle, hair strand, nail and clothing piece',{skip:build},()=>{
 const fit=preparePatientStance(donor),{model,data}=assemblePatient(fit,portrait);
 assert.equal(hash(model),report.geometry);
 assert.deepEqual(verifyPatient(model),{frozen:report.frozen,collar:report.collar});
 // Hair tips and the turned band overlap in elevation. Test actual
 // triangles on all strands that reach the top of this garment.
 const panels=model.filter(m=>m.stand);
 const top=Math.max(...panels.flatMap(m=>m.vertices.map(p=>p[1])));
 const nape=model.filter(m=>m.layer==='hair'&&m.vertices.some(p=>p[1]<=top));
 assert.ok(nape.length);
 const vertices=[],triangles=[];
 for(const strand of nape){
  const offset=vertices.length;
  vertices.push(...strand.vertices);
  triangles.push(...strand.triangles.map(t=>t.map(j=>j+offset)));
 }
 assert.equal(garmentContacts({vertices,triangles},panels).counts.body,0);
 assert.deepEqual(model[0].digits,fit.skin.digits);
 const old=JSON.parse(readFileSync(join(portrait,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 assert.equal(hash(old.model.slice(1)),hash(model.slice(1,old.model.length)));
 for(const [id,v] of Object.entries(data.views)){
  if(v.previous)assert.deepEqual(v.previous.camera,fit.original[id].camera);
  else assert.deepEqual(v.camera,old.views[id].camera);
 }
});

test('Patient 08 one skin partitions into two render groups, and all nine switches are independent',{skip:review},()=>{
 const {model,page}=load();
 assert.equal(page,report.page);
 assert.equal(hash(model),report.geometry);
 assert.equal(model.filter(m=>m.kind==='body').length,1);
 assert.equal(model.length,report.parts);
 const display=patientDisplay(model),visible=()=>[2,2,1];
 const [body,palm]=display(k=>k==='base',visible,4,4);
 assert.equal(body.vertices,palm.vertices);
 assert.equal(palm.triangles.length,report.handFaces);
 const set=new Set([...body.triangles,...palm.triangles]);
 assert.equal(set.size,report.body);
 assert.ok(model[0].triangles.every(t=>set.has(t)));
 assert.equal(Object.keys(switches).length,9);
 const all=display(()=>true,visible,4,4);
 assert.ok(all.some(m=>m.stand&&m.kind==='lining'));
 for(const key of Object.keys(switches)){
  const only=display(k=>k===key,visible,4,4),except=display(k=>k!==key,visible,4,4);
  assert.ok(only.length&&only.every(m=>(m.control||m.layer)===key));
  assert.equal(only.length+except.length,all.length);
 }
 assert.equal(display(()=>true,()=>[-1,-1,0],4,4).length,0);
});

test('Patient 08 uncovered torso stays blue when materials are enabled',{skip:review},()=>{
 const state=load(),draw=standingRenderer(site,state),v=state.views['body-1'];
 const box={x:115,y:202,w:120,h:197,ss:1,enabled:k=>k==='base'};
 const plain=draw(v,{...box,materials:false}),colored=draw(v,box);
 assert.ok(colored.stats.blue>18000);
 assert.equal(colored.stats.throat,0);
 assert.deepEqual(colored.pixels,plain.pixels);
});

test('Patient 08 tracks residual shoulder coverage between the standard turn frames',{skip:review},()=>{
 const v=patientAngle(-56),[u,t]=project(v,[0,1438,32]),scale=2/v.scale;
 const draw=standingRenderer(site,load());
 const {stats}=draw(v,{x:u-350/scale,y:t-250/scale,w:700/scale,h:500/scale,scale,ss:1});
 assert.ok(stats.band>17000);
 assert.equal(stats.blue,2);
});

test('Patient 08 hand pin restores framing, rendering controls, camera, angle and zoom',{skip:review},async()=>{
 assert.throws(()=>exportPatientStanding('','',site),/fresh standing/);
 const {el,paint,notes,run,context}=await castViewer(site,'?view=rear-1&focus=right&previous&fast&marks');
 assert.equal(el('view').options.length,14);
 assert.ok(el('focus').options.some(o=>o.value==='collar'));
 assert.ok(el('previous').checked&&!el('fine').checked);
 for(const key of Object.keys(switches))assert.ok(el(key).checked);
 const first=paint();
 el('previous').checked=false;el('previous').oninput();
 assert.ok(!paint().equals(first));
 el('previous').checked=true;el('nails').checked=false;
 el('ends').checked=false;el('zoom').value=1.25;
 el('solid').onkeydown({key:'ArrowLeft',preventDefault(){}});
 const saved=paint();
 el('pinmode').checked=true;el('solid').onclick({clientX:139,clientY:177});
 el('comment').value='Test wrist';await el('pin').onsubmit({preventDefault(){}});
 const pin=notes[0];
 assert.equal(pin.focus,'right');assert.equal(pin.zoom,1.25);assert.equal(pin.turn,-5);
 assert.equal(pin.flags.length,16);
 el('view').value='face-2';el('focus').value='collar';el('view').onchange();
 el('nails').checked=true;el('ends').checked=true;el('previous').checked=false;
 const rough=paint();
 el('fine').checked=true;el('fine').oninput();assert.ok(!paint().equals(rough));
 el('saved').children[0].onclick();assert.ok(paint().equals(saved));
 assert.ok(el('previous').checked&&!el('fine').checked&&!el('nails').checked&&!el('ends').checked);
 const flags={};
 context.document.body.classList={toggle:(key,t)=>flags[key]=t};
 context.document.body.style={setProperty:(key,t)=>flags[key]=t};
 run('check.html');
 el('amount').value=33;el('amount').oninput();
 for(const key of ['prior','large']){el(key).checked=true;el(key).oninput()}
 assert.ok(flags.prior&&flags.overlay&&flags.large);assert.equal(flags['--amount'],.33);
 const check=readFileSync(join(site,'check.html'),'utf8');
 assert.equal(digest(check),report.comparison);
 assert.equal(check.split('data:image/png;base64,').length-1,108);
});

test('Patient 08 independent loopback notes round-trip inside a disposable copy',{skip:review},async()=>{
 const tmp=mkdtempSync(join(tmpdir(),'patient-08-pin-')),copy=join(tmp,'study');
 let server;
 try{
  mkdirSync(copy);
  for(const file of ['index.html','check.html','face.png','body.png','rear.png','hair.obj','body.obj','wardrobe.obj','joints.json'])
   copyFileSync(join(site,file),join(copy,file));
  const service=serveLayers(copy);
  server=service.server;
  assert.equal(service.study,report.study);
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  const origin='http://127.0.0.1:'+server.address().port,url=origin+'/notes';
  const send=n=>fetch(url,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(n)});
  const note={study:report.study,text:'Isolated shoulder',view:'face-2',focus:'collar',surface:'art',
   zoom:1.3,turn:35,x:82,y:126,flags:'1111101111010101'};
  assert.equal((await send({...note,flags:note.flags.slice(1)})).status,400);
  assert.equal((await send({...note,view:'body-1'})).status,400);
  assert.equal((await send(note)).status,200);
  const {notes,study}=await (await fetch(url)).json();
  assert.equal(study,report.study);assert.equal(notes.length,1);
  const {time,...stored}=notes[0];
  assert.ok(time);assert.deepEqual(stored,note);
  assert.equal((await fetch(origin+'/check.html',{method:'HEAD'})).status,200);
 }finally{server?.close();rmSync(tmp,{recursive:true,force:true})}
});
