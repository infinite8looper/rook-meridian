import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync,symlinkSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {digest} from '../scripts/play/reference-set.mjs';
import {watchCut} from '../scripts/play/port-watch-skin.mjs';
import {exportWatchStanding,watchDisplay,watchColors,packPanel,unpackPanel} from '../scripts/play/port-watch-standing.mjs';
import {arrangementCheck,originalPiece} from '../scripts/play/port-watch-standing-detail.mjs';
import {loadStanding,standingAudit} from '../scripts/play/port-watch-standing-audit.mjs';
import {castViewer} from './cast-viewer-vm.mjs';

const read=id=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/port-watch-'+id+'.json',import.meta.url)));
const proof=read('standing-08'),site=process.env.PORT_WATCH_08;
const hash=value=>digest(JSON.stringify(value));

test('Port watch 08 checks the fitted and initial cameras plus all 24 dressed turns',()=>{
 assert.equal(proof.study,'port-watch-standing-08');
 assert.equal(proof.samples,4);
 assert.deepEqual(proof.changes.cuts,{body:0,cloth:0,skin:0});
 assert.ok(proof.changes.count>220000);
 assert.equal(proof.changes.added,54);

 assert.equal(proof.fibres,read('portrait-03').fibres);
 assert.equal(Object.keys(proof.views).length,14);
 assert.equal(proof.turn.length,24);

 assert.equal(Object.values(proof.views).filter(v=>v.previous&&v.overlap>v.previous.overlap).length,6);
 for(const [id,v] of Object.entries(proof.views)){
  assert.ok(v.rgb<(id.startsWith('face')?23:18)&&v.overlap>(id.startsWith('face')?.78:.81),id);
  assert.equal(v.counts.form,0);
  assert.ok(v.counts.hair&&v.counts.head&&v.counts.coat);
  if(id.startsWith('face'))assert.equal(v.previous,undefined);
  else{
   const offset=v.overlap-v.previous.overlap;
   assert.ok(offset > -.02,id);
   if(id.startsWith('body'))assert.ok(offset>0,id);
   assert.equal(v.previous.counts.form,0);
   for(const k of ['boots','hand','trousers'])assert.ok(v.counts[k]&&v.previous.counts[k]);
  }
 }
 for(const [index,v] of proof.turn.entries()){
  assert.equal(v.yaw,index*15);
  assert.equal(v.border+v.form,0);
  for(const k of ['hand','coat','wardrobe','trousers','boots'])assert.ok(v[k]>4000,k+' at '+v.yaw);
  assert.ok(v.head+v.hair+v.wardrobe>35000&&v.hair>350);
  assert.ok(v.head>5100);
 }
 assert.ok(proof.turn[0].nail>0);
});

test('Port watch 08 partitions a shared surface, keeping hidden regions engineering blue',()=>{
 const body={triangles:[[0,1,2],[1,2,3],[3,4,5]],areas:['neck','neck','neck','Larm','Larm','Larm'],
  vertices:[1500,1480,1475,888,830,806].map(y=>[0,y,0])};
 const display=watchDisplay([body]);
 const [head,form,hands]=display(()=>true,()=>[1,1,0],2,2);
 assert.deepEqual(head.triangles,[body.triangles[0]]);
 assert.deepEqual(form.triangles,[body.triangles[1]]);
 assert.deepEqual(hands.triangles,[body.triangles[2]]);
 assert.equal(watchColors([form])[form.kind],'#4498d8');
 assert.equal(display(()=>false,()=>[1,1,0],2,2)[0].triangles.length,0);
});

test('The packed sleeves retain every filtering tap up to the fifth padded pixel',()=>{
 const w=24,h=3,n=w*h;
 const distance=Uint16Array.from({length:n},(_,i)=>Math.abs(i%w-10));
 const rgb=Uint8Array.from({length:n*3},(_,i)=>(31*i+27)%256);
 const restored=unpackPanel(packPanel({w,h,distance,rgb}));
 for(let i=0;i<n;i++)if(distance[i]<=7){
  assert.equal(restored.distance[i],distance[i]);
  assert.deepEqual(restored.rgb.slice(i*3,i*3+3),rgb.slice(i*3,i*3+3));
 }else assert.ok(restored.distance[i]>7);
});

test('Port watch 08 restores his source head, hands, nails and both garment meshes exactly',{skip:!site},()=>{
 assert.throws(()=>exportWatchStanding(null,null,null,null,null,null,site),/fresh/);
 assert.throws(()=>standingAudit(site,true),/fresh/);
 const {model,display,page,views,joints}=loadStanding(site),prior=read('hands-07').geometry;
 assert.equal(page,proof.page);
 assert.equal(digest(readFileSync(join(site,'check.html'))),proof.comparison);
 assert.deepEqual(JSON.parse(readFileSync(join(site,'audit.json'))),proof);
 assert.equal(model.length,proof.pieces);
 assert.equal(model.filter(m=>m.fibre).length,proof.fibres);
 const {count,cuts}=arrangementCheck(model);
 assert.deepEqual(cuts,proof.changes.cuts);
 assert.equal(count,proof.changes.count);
 const measures=JSON.parse(readFileSync(join(site,'joints.json')));
 const unit=read('stance-04').head.nominalMm/1743;
 for(const [key,q] of Object.entries(joints)){
  for(const k of ['xyz','rest','apex'])if(q[k]){
   assert.deepEqual(measures[key][k],q[k].map(t=>+(unit*t).toFixed(4)),key+' '+k);
  }
 }
 const head=model[0];
 assert.equal(model.filter(m=>m.addition&&m.name.endsWith('waist backing')).length,2);
 assert.equal(model.filter(m=>m.addition&&m.name.endsWith('roller return')).length,2);
 const nape=model.filter(m=>m.addition&&m.name==='Nape web');
 assert.equal(nape.length,1);
 // The depth map seam at the nose must never project onto the nape.
 assert.ok(nape[0].vertices.every(([x,y,z])=>Math.abs(x)<77&&z> -80&&z<58&&y>1535&&y<1574));
 assert.equal(nape[0].parent,'ends');
 const noNape=display(k=>k!=='nape',()=>[1,1,0],10,10);
 assert.ok(!noNape.some(m=>m.control==='nape'));
 assert.ok(noNape.some(m=>m.name==='Chin sling'));
 assert.ok(model.some(m=>m.addition&&m.name==='Collar roll'));
 const {vertices,triangles}=watchCut(head);
 assert.equal(hash([vertices.map(p=>p.map(x=>+x.toFixed(3))),triangles]),prior.roundedPortraitCut);
 assert.equal(hash([head.vertices,head.triangles]),prior.geometry);
 if(process.env.PORT_WATCH_03){
  const original=JSON.parse(readFileSync(join(process.env.PORT_WATCH_03,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
  assert.equal(hash(model.filter(m=>m.layer==='wardrobe'&&!m.addition)),hash(original.model.filter(m=>m.layer==='wardrobe')));
  assert.equal(hash(model.filter(m=>m.layer==='hair')),
   hash(original.model.filter(m=>m.layer==='hair')));
 }
 assert.equal(hash(model.filter(m=>m.group==='nail').map(({group,...m})=>({...m,layer:'hands'}))),prior.nails);
 for(const [key,layers] of [['shirt-05',['coat']],['lower-06',['boots','trousers']]]){
  assert.equal(hash(model.filter(m=>layers.includes(m.layer)&&!m.addition).map(originalPiece)),read(key).mesh);
 }
 assert.equal(Object.values(views).filter(v=>v.previous).length,8);
 const open=display(k=>!['coat','boots','hair','ends'].includes(k),()=>[1,1,0],10,10);
 assert.ok(open.every(m=>!['coat','boots'].includes(m.layer)&&!['hair','ends'].includes(m.control)));
 assert.ok(open.some(m=>m.kind==='form')&&open.some(m=>m.kind==='nail'));
});

test('Port watch 08 restores pin state and all comparison controls from the exported scripts',{skip:!site},async()=>{
 const {el,notes,paint,run,context}=await castViewer(site,'?view=rear-1&focus=right&marks&previous&fast');
 assert.equal(el('view').options.length,14);
 assert.ok(el('ends').checked);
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
 el('nape').checked=false;el('nape').oninput();
 assert.ok(!paint().equals(nape));
 el('fine').checked=true;el('fine').oninput();
 el('saved').children[0].onclick();
 assert.equal(el('view').value,'rear-1');
 assert.ok(el('previous').checked&&el('nape').checked&&el('ends').checked&&!el('fine').checked);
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
 for(const n of [0,50,100]){
  el('mix').value=n;el('mix').oninput();
  assert.equal(state['--amount'],n/100);
 }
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

test('Port watch 08 validates the versioned pin log in an isolated review',{skip:!site},async()=>{
 const root=mkdtempSync(join(tmpdir(),'port-watch-pins-')),local=join(root,'site');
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
