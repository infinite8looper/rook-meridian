import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,copyFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {digest} from '../scripts/play/reference-set.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {castViewer} from './cast-viewer-vm.mjs';
import {prepareMedicStance} from '../scripts/play/medic-stance.mjs';
import {assembleMedic,exportMedicStanding,switches,previous} from '../scripts/play/medic-standing.mjs';
import {initialBody,fittedZip,roundLobe} from '../scripts/play/medic-standing-trim.mjs';
import {medicShirt} from '../scripts/play/medic-shirt-details.mjs';
import {medicDisplay} from '../scripts/play/medic-standing-material.mjs';
import {project} from '../scripts/play/reference-tailor.mjs';
import {readStanding,standingRenderer,medicAngle} from '../scripts/play/medic-standing-render.mjs';
import {verifyMedic} from '../scripts/play/medic-standing-audit.mjs';

const report=JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/medic-standing-08.json',import.meta.url)));
const {MEDIC_STANDING:site,MEDIC_PORTRAIT:portrait,ROOK_DONOR:donor}=process.env;
const review=!site&&'Set MEDIC_STANDING to the 08 folder';
const build=(!portrait||!donor)&&'Set MEDIC_PORTRAIT and ROOK_DONOR';
const hash=value=>digest(JSON.stringify(value));
let data;
const load=()=>data??=readStanding(site);

test('Medic 08 preserves earlier cuts, layers and fitted cameras through every review view',()=>{
 assert.equal(report.prior,previous.page);
 assert.equal(report.frozen.upper,previous.base.upper);
 assert.equal(report.frozen.lower,previous.base.lower);
 assert.equal(report.frozen.nails,previous.checks.geometry);
 assert.equal(report.frozen.body,previous.base.geometry);
 assert.equal(report.nominalMm,1675);
 assert.equal(report.collar.hair+report.collar.skin,0);
 assert.ok(report.collar.hairGap.tested>0&&report.collar.hairGap.mm>6);
 assert.equal(report.fibres,10473);
 assert.equal(report.collar.lowHair,1537.053);
 assert.equal(report.frozen.portrait,JSON.parse(readFileSync(
  new URL('../docs/art-reference/hearth/medic-portrait-03.json',import.meta.url))).geometry);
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
 for(const t of report.turns)assert.ok(t.hand>0&&t.jacket&&t.trousers&&t.boots&&!t.border);
 for(const t of [...report.turns,...frames,...Object.values(report.details)])assert.equal(t.blue,0);
 assert.equal(new Set(report.turns.flatMap(t=>t.nails)).size,10);
});

test('Medic 08 verifies the welded neck boundary and rejects a moved face vertex',{skip:review},()=>{
 const {model,views}=load(),[face,...rest]=model;
 const prior=initialBody(face);
 assert.equal(hash([prior.vertices,prior.triangles]),previous.base.geometry);
 assert.equal(hash([face.vertices,face.triangles]),report.collar.body);
 assert.equal(hash(roundLobe(prior)),hash(face));
 const changed=new Set(face.lobe.map(([i])=>i));
 const normal=(m,t)=>{
  const [a,b,c]=t.map(i=>m.vertices[i]);
  const p=b.map((x,j)=>x-a[j]),q=c.map((x,j)=>x-a[j]);
  return [0,1,2].map(j=>p[(j+1)%3]*q[(j+2)%3]-p[(j+2)%3]*q[(j+1)%3]);
 };
 assert.equal(changed.size,report.collar.lobe);
 for(const t of face.triangles)if(t.some(j=>changed.has(j))){
  const a=normal(prior,t),b=normal(face,t);
  assert.ok(a.reduce((v,x,j)=>v+x*b[j],0)>0,'Reversed skin at '+t.join(','));
 }
 const hair=model.filter(m=>m.layer==='hair');
 for(const strand of hair)assert.ok(strand.vertices.every(([x,y,z])=>y>=1580||Math.abs(x)>=47||z<=50));
 const upper=model.filter(m=>m.layer==='jacket');
 assert.equal(hash(upper),report.collar.upper);
 assert.equal(hash(upper),hash(fittedZip(medicShirt())));
 assert.equal(report.collar.self,0);
 assert.equal(report.collar.changed,17);
 const links=report.collar.seams;
 assert.ok(links['Throat inset / Turned collar rim']>0);
 assert.ok(links['Pull bar 0 / Slider']>0);
 const connected=new Set(['Turned collar rim','Turned collar','Turned collar bottom','Slate medic uniform']);
 const pairs=Object.keys(links).map(k=>k.split(' / '));
 for(const name of connected)for(const [a,b] of pairs){
  if(name===a)connected.add(b);
  if(name===b)connected.add(a);
 }
 const frozen=medicShirt();
 for(const [i,part] of upper.entries())if(hash(part)!==hash(frozen[i]))assert.ok(connected.has(part.name),part.name);
 const teeth=upper.find(m=>m.name==='Teeth 1');
 const slider=upper.find(m=>m.name==='Slider');
 const inset=upper.find(m=>m.name==='Throat inset');
 const top=m=>Math.max(...m.vertices.map(p=>p[1]));
 assert.ok(top(slider)>1463&&top(teeth)>1467&&top(inset)>1490);
 const vertices=[...face.vertices],index=vertices.findIndex(p=>p[1]>1570);
 assert.ok(index>=0);
 const [x,y,z]=vertices[index];
 vertices[index]=[x+.001,y,z];
 assert.throws(()=>verifyMedic([{...face,vertices},...rest],views),/changed body/);
});

test('Medic 08 exports measurements in one scale from the floor to the highest braid',{skip:review},()=>{
 const {joints,model}=load();
 const records=JSON.parse(readFileSync(join(site,'joints.json')));
 const scale=p=>p.map(v=>+(v*report.scaleToNominal).toFixed(4));
 for(const [id,j] of Object.entries(joints))for(const field of ['rest','xyz','apex'])
  if(j[field])assert.deepEqual(records[id][field],scale(j[field]));
 const group=layer=>layer==='base'?'body':layer==='hair'?'hair':'wardrobe';
 let floor=Infinity,crest=-Infinity;
 for(const kind of ['body','hair','wardrobe']){
  const pieces=model.filter(m=>group(m.layer)===kind);
  let count=0;
  const obj=readFileSync(join(site,kind+'.obj'),'utf8');
  for(const row of obj.matchAll(/^v ([-\d.]+) ([-\d.]+) ([-\d.]+)$/gm)){
   const y=Number(row[2]);count++;
   if(kind==='wardrobe')floor=Math.min(floor,y);
   if(kind==='hair')crest=Math.max(crest,y);
  }
  assert.equal(count,pieces.reduce((sum,m)=>sum+m.vertices.length,0));
 }
 assert.equal(floor,0);assert.equal(crest,report.nominalMm);
});

test('Medic 08 rebuild keeps every oriented head triangle, hair strand, nail and clothing piece',{skip:build},()=>{
 const fit=prepareMedicStance(donor),{model,data}=assembleMedic(fit,portrait);
 assert.equal(hash(model),report.geometry);
 assert.deepEqual(verifyMedic(model,data.views),{frozen:report.frozen,collar:report.collar,fibres:report.fibres,nominalMm:report.nominalMm,scaleToNominal:report.scaleToNominal});
 const low=model.filter(m=>m.layer==='hair').reduce((d,m)=>m.vertices.reduce((v,p)=>Math.min(v,p[1]),d),Infinity);
 const high=model.filter(m=>m.layer==='jacket').reduce((d,m)=>m.vertices.reduce((v,p)=>Math.max(v,p[1]),d),0);
 assert.equal(low,report.collar.lowHair);assert.equal(high,report.collar.top);
 assert.deepEqual(model[0].digits,fit.skin.digits);
 const old=JSON.parse(readFileSync(join(portrait,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 assert.equal(hash(old.model.slice(1)),hash(model.slice(1,old.model.length)));
 for(const [id,v] of Object.entries(data.views)){
  if(v.previous)assert.deepEqual(v.previous.camera,fit.original[id].camera);
  else assert.deepEqual(v.camera,old.views[id].camera);
 }
});

test('Medic 08 one skin partitions into two render groups, and the rear badge hides with the uniform',{skip:review},()=>{
 const {model,page,detections}=load();
 assert.equal(detections['rear-1'].hands.left,undefined);
 assert.equal(page,report.page);
 assert.equal(hash(model),report.geometry);
 assert.equal(model.filter(m=>m.kind==='skin').length,1);
 assert.equal(model.length,report.parts);
 const display=medicDisplay(model),visible=()=>[2,2,1];
 const [body,palm]=display(k=>k==='base',visible,4,4);
 assert.equal(body.vertices,palm.vertices);
 assert.equal(palm.triangles.length,report.handFaces);
 const set=new Set([...body.triangles,...palm.triangles]);
 assert.equal(set.size,report.body);
 assert.ok(model[0].triangles.every(t=>set.has(t)));
 assert.equal(Object.keys(switches).length,9);
 const all=display(()=>true,visible,4,4);
 assert.ok(all.some(m=>m.kind==='lining')&&all.some(m=>m.kind==='reverse'));
 const patch=m=>/^(Back square|Badge |Cross )/.test(m.name);
 assert.equal(all.filter(patch).length,16);
 for(const key of Object.keys(switches)){
  const except=display(k=>k!==key,visible,4,4);
  const expected=all.filter(m=>key==='patches'? !patch(m):(m.control||m.layer)!==key);
  assert.ok(expected.length<all.length);
  assert.ok(expected.length===except.length&&except.every((m,i)=>m===expected[i]));
 }
 assert.equal(display(()=>true,()=>[-1,-1,0],4,4).length,0);
});

test('Medic 08 uncovered torso stays blue when materials are enabled',{skip:review},()=>{
 const state=load(),draw=standingRenderer(site,state),v=state.views['body-1'];
 const box={x:214,y:172,w:66,h:141,ss:1,enabled:k=>k==='base'};
 const plain=draw(v,{...box,materials:false}),colored=draw(v,box);
 assert.ok(colored.stats.blue>9000);
 assert.equal(colored.stats.throat,0);
 assert.deepEqual(colored.pixels,plain.pixels);
 for(let i=0;i<plain.pixels.length;i+=4)if(plain.pixels[i+3]){
  const [r,g,b]=plain.pixels.subarray(i,i+3);
  assert.ok(r===65&&g===154&&b===218);
 }
});

test('Medic 08 body and waist stay covered in intermediate views',{skip:review},()=>{
 const draw=standingRenderer(site,load());
 for(const angle of [-52,101,216]){
  const v=medicAngle(angle),[u,t]=project(v,[0,1106,21]),scale=1.12/v.scale;
  const {stats}=draw(v,{x:u-334/scale,y:t-446/scale,w:668/scale,h:892/scale,scale,ss:1});
  assert.ok(stats.jacket>1000&&stats.hand>700&&stats.trousers>1000);
  assert.equal(stats.blue,0);
 }
});

test('Medic 08 raised uniform collar presents no seam breaks through both obliques',{skip:review},()=>{
 const {model,...data}=load();
 const neck=model.filter(m=>m.layer==='jacket'&&m.vertices.some(p=>p[1]>1370));
 const body=model[0];
 const triangles=body.triangles.filter(t=>t.some(i=>body.vertices[i][1]>1370));
 const draw=standingRenderer(site,{...data,model:[{...body,triangles,handFaces:[]},...neck]});
 for(let yaw=-75;yaw<=75;yaw+=3){
  const v=medicAngle(yaw),[x,y]=project(v,[0,1497,47]);
  const {stats}=draw(v,{x:x-58,y:y-33,w:116,h:66,scale:5,ss:1,materials:false});
  assert.equal(stats.blue,0,'neck at '+yaw);
  assert.ok(stats.jacket>0&&stats.throat>0);
 }
});

test('Medic 08 hand pin restores framing, rendering controls, camera, angle and zoom',{skip:review},async()=>{
 assert.throws(()=>exportMedicStanding('','',site),/fresh standing/);
 const {el,paint,notes,run,context}=await castViewer(site,'?view=rear-1&focus=right&previous&fast&marks');
 assert.equal(el('view').options.length,14);
 assert.ok(el('focus').options.some(o=>o.value==='collar'));
 assert.ok(el('previous').checked&&!el('fine').checked);
 for(const key of Object.keys(switches))assert.ok(el(key).checked);
 const first=paint();
 el('previous').checked=false;el('previous').oninput();
 assert.ok(!paint().equals(first));
 el('previous').checked=true;el('nails').checked=false;el('patches').checked=false;
 el('ends').checked=false;el('zoom').value=1.25;
 el('solid').onkeydown({key:'ArrowLeft',preventDefault(){}});
 const saved=paint();
 el('pinmode').checked=true;el('solid').onclick({clientX:139,clientY:177});
 el('comment').value='Test wrist';await el('pin').onsubmit({preventDefault(){}});
 const pin=notes[0];
 assert.equal(pin.focus,'right');assert.equal(pin.zoom,1.25);assert.equal(pin.turn,-5);
 assert.equal(pin.flags.length,16);
 el('view').value='face-2';el('focus').value='collar';el('view').onchange();
 el('nails').checked=true;el('patches').checked=true;el('ends').checked=true;el('previous').checked=false;
 const rough=paint();
 el('fine').checked=true;el('fine').oninput();assert.ok(!paint().equals(rough));
 el('saved').children[0].onclick();assert.ok(paint().equals(saved));
 assert.ok(el('previous').checked&&!el('fine').checked&&!el('nails').checked&&!el('patches').checked&&!el('ends').checked);
 const flags={};
 context.document.body.classList={toggle:(key,t)=>flags[key]=t};
 context.document.body.style={setProperty:(key,t)=>flags[key]=t};
 run('check.html');
 for(const n of [0,50,100]){
  el('amount').value=n;el('amount').oninput();
  assert.ok(flags.overlay);assert.equal(flags['--amount'],n/100);
 }
 for(const key of ['prior','large']){el(key).checked=true;el(key).oninput()}
 assert.ok(flags.prior&&flags.overlay&&flags.large);
 const check=readFileSync(join(site,'check.html'),'utf8');
 assert.equal(digest(check),report.comparison);
 assert.equal(check.split('data:image/png;base64,').length-1,108);
});

test('Medic 08 independent loopback notes round-trip inside a disposable copy',{skip:review},async()=>{
 const tmp=mkdtempSync(join(tmpdir(),'medic-08-pin-')),copy=join(tmp,'study');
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
