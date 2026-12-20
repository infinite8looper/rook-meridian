import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync,symlinkSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {digest} from '../scripts/play/reference-set.mjs';
import {neckCut} from '../scripts/play/cast-portrait.mjs';
import {exportVanStanding,vanDisplay,vanColors} from '../scripts/play/van-esch-standing.mjs';
import {wrapCheck} from '../scripts/play/van-esch-standing-wrap.mjs';
import {loadStanding,standingAudit} from '../scripts/play/van-esch-standing-audit.mjs';
import {castViewer} from './cast-viewer-vm.mjs';

const read=id=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/van-esch-'+id+'.json',import.meta.url)));
const proof=read('standing-08'),site=process.env.VAN_ESCH_08;
const hash=value=>digest(JSON.stringify(value));

test('Van Esch 08 checks the fitted and initial cameras plus all 24 dressed turns',()=>{
 assert.equal(proof.study,'van-esch-standing-08');
 assert.equal(proof.samples,4);
 assert.deepEqual(proof.wrap.cuts,{skin:0,cloth:0,self:0});
 assert.ok(proof.wrap.count>100000);
 assert.equal(proof.curls,368);
 assert.equal(Object.keys(proof.views).length,14);
 assert.equal(proof.turn.length,24);
 for(const [id,v] of Object.entries(proof.views)){
  assert.ok(v.rgb<29&&v.overlap>.85);
  assert.equal(v.counts.form,0);
  assert.ok(v.counts.hair&&v.counts.head&&v.counts.coat);
  if(id.startsWith('face'))assert.equal(v.previous,undefined);
  else{
   assert.ok(v.overlap>v.previous.overlap);
   assert.equal(v.previous.counts.form,0);
   for(const k of ['boots','hand','trousers'])assert.ok(v.counts[k]&&v.previous.counts[k]);
  }
 }
 for(const [index,v] of proof.turn.entries()){
  assert.equal(v.yaw,index*15);
  assert.equal(v.border+v.form,0);
  for(const k of ['hand','coat','hair','trousers','boots'])assert.ok(v[k]>4000,k+' at '+v.yaw);
  // The raised roll and loose curls cover most skin at the nape.
  assert.ok(v.head+v.hair>47000);
  if(Math.abs(v.yaw-180)<45)assert.ok(v.head>0&&v.head<4000);
  else assert.ok(v.head>4000);
 }
 assert.ok(proof.turn[0].nail>0);
});

test('Van Esch 08 partitions a shared surface, keeping hidden regions engineering blue',()=>{
 const body={triangles:[[0,1,2],[1,2,3],[3,4,5]],areas:['neck','neck','neck','Larm','Larm','Larm'],
  vertices:[1500,1480,1475,888,830,806].map(y=>[0,y,0])};
 const display=vanDisplay([body]);
 const [head,form,hands]=display(()=>true,()=>[1,1,0],2,2);
 assert.deepEqual(head.triangles,[body.triangles[0]]);
 assert.deepEqual(form.triangles,[body.triangles[1]]);
 assert.deepEqual(hands.triangles,[body.triangles[2]]);
 assert.equal(vanColors([form])[form.kind],'#80a7b7');
 assert.equal(display(()=>false,()=>[1,1,0],2,2)[0].triangles.length,0);
});

test('Van Esch 08 restores his own head, hands, nails and both garment meshes exactly',{skip:!site},()=>{
 assert.throws(()=>exportVanStanding(null,null,null,null,null,null,site),/fresh/);
 assert.throws(()=>standingAudit(site,true),/fresh/);
 const {model,display,page,views}=loadStanding(site),prior=read('hands-07').geometry;
 assert.equal(page,proof.page);
 assert.equal(digest(readFileSync(join(site,'check.html'))),proof.comparison);
 assert.deepEqual(JSON.parse(readFileSync(join(site,'audit.json'))),proof);
 assert.equal(model.length,proof.pieces);
 assert.equal(model.filter(m=>m.fibre).length,10279+proof.curls);
 assert.deepEqual(wrapCheck(model),proof.wrap);
 const {vertices,triangles}=neckCut(model[0],1475);
 assert.equal(hash([vertices,triangles]),read('stance-04').head.geometry);
 assert.equal(hash([model[0].vertices,model[0].triangles]),prior.geometry);
 assert.equal(hash(model.filter(m=>m.group==='nail').map(({group,...m})=>({...m,layer:'hands'}))),prior.nails);
 for(const [key,layers] of [['shirt-05',['coat']],['lower-06',['boots','trousers']]]){
  assert.equal(hash(model.filter(m=>layers.includes(m.layer)&&!m.addition).map(({control,parent,...m})=>m)),read(key).mesh);
 }
 assert.equal(Object.values(views).filter(v=>v.previous).length,8);
 const open=display(k=>!['coat','boots','hair'].includes(k),()=>[1,1,0],10,10);
 assert.ok(open.every(m=>!['coat','boots'].includes(m.layer)&&m.control!=='hair'));
 assert.ok(open.some(m=>m.kind==='form')&&open.some(m=>m.kind==='nail'));
});

test('Van Esch 08 restores pin state and all comparison controls from the exported scripts',{skip:!site},async()=>{
 const {el,notes,paint,run,context}=await castViewer(site,'?view=rear-1&focus=right&marks&previous&fast');
 assert.equal(el('view').options.length,14);
 const solid=el('solid');
 el('zoom').value=1.2;
 solid.onkeydown({key:'ArrowRight',preventDefault(){}});
 const hand=paint();
 el('pinmode').checked=true;
 solid.onclick({clientX:136,clientY:171});
 el('comment').value='Check right cuff';
 await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes.length,1);
 const note=notes[0];
 assert.equal(note.flags.length,16);
 assert.equal(note.flags.slice(-2),'10');
 assert.deepEqual([note.turn,note.zoom,note.focus,note.view],[5,1.2,'right','rear-1']);
 el('previous').checked=false;el('previous').oninput();
 assert.ok(!paint().equals(hand));
 el('view').value='face-4';el('view').onchange();
 assert.equal(el('focus').value,'full');
 el('focus').value='collar';el('focus').onchange();
 const nape=paint();
 el('mass').checked=false;el('mass').oninput();
 assert.ok(!paint().equals(nape));
 el('fine').checked=true;el('fine').oninput();
 el('saved').children[0].onclick();
 assert.equal(el('view').value,'rear-1');
 assert.ok(el('previous').checked&&el('mass').checked&&!el('fine').checked);
 assert.ok(paint().equals(hand));
 el('view').value='face-3';
 el('view').onchange();
 el('focus').value='gaze';
 el('focus').onchange();
 const eyes=paint();
 el('fine').checked=true;
 el('fine').oninput();
 assert.ok(!paint().equals(eyes));
 const state={},a={dataset:{view:'body-2'}};
 context.document.body.classList={toggle:(k,v)=>state[k]=v};
 context.document.body.style={setProperty:(k,v)=>state[k]=v};
 context.document.querySelectorAll=()=>[a];
 run('check.html');
 el('mix').value=47;el('mix').oninput();
 assert.equal(state['--amount'],.47);
 el('previous').checked=true;el('previous').oninput();
 assert.ok(state.old);
 assert.equal(a.href,'./?view=body-2&previous');
 const frames=new Set();
 for(let yaw=0;yaw<360;yaw+=15){
  el('turn').value=yaw;el('turn').oninput();
  assert.equal(el('yaw').textContent,yaw+'°');
  assert.ok(el('frame').src.startsWith('data:image/png;base64,'));
  frames.add(digest(el('frame').src));
 }
 assert.equal(frames.size,24);
});

test('Van Esch 08 validates the versioned pin log in an isolated review',{skip:!site},async()=>{
 const root=mkdtempSync(join(tmpdir(),'van-esch-pins-')),local=join(root,'site');
 mkdirSync(local);
 for(const file of ['index.html','body.obj','hair.obj','wardrobe.obj','body.png','face.png','rear.png','joints.json'])
  symlinkSync(resolve(site,file),join(local,file));
 const {server,study}=serveLayers(local);
 try{
  assert.equal(study,proof.log);
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port,url=origin+'/notes';
  const post=note=>fetch(url,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(note)});
  const note={study,view:'face-4',focus:'collar',text:'Inspect fold',flags:'1111111111111110',turn:5,zoom:1.2,x:31,y:4,surface:'solid'};
  assert.equal((await post({...note,study:'other'})).status,400);
  assert.equal((await post({...note,flags:'1111111111'})).status,400);
  assert.equal((await post(note)).status,200);
  const {notes}=await (await fetch(url)).json();
  assert.equal(notes.length,1);
  const {time,...saved}=notes[0];
  assert.ok(Date.parse(time));
  assert.deepEqual(saved,note);
 }finally{
  await new Promise(r=>server.close(r));
  rmSync(root,{recursive:true,force:true});
 }
});
