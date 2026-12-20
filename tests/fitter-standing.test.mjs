import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync,symlinkSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {digest} from '../scripts/play/reference-set.mjs';
import {neckCut} from '../scripts/play/cast-portrait.mjs';
import {exportFitterStanding,fitterDisplay,switches} from '../scripts/play/fitter-standing.mjs';
import {loadFitterStanding,fitterStandingAudit} from '../scripts/play/fitter-standing-audit.mjs';
import {castViewer} from './cast-viewer-vm.mjs';

const read=id=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/fitter-'+id+'.json',import.meta.url)));
const site=process.env.FITTER_STANDING;
const proof=read('standing-08');
const hash=value=>digest(JSON.stringify(value));

test('Motor pool fitter 08 keeps the body continuous and accessories with their supports',()=>{
 const body={vertices:[1310,1350,1460,930,928,925].map(y=>[0,y,0]),areas:['neck','neck','neck','rarm','rarm','rarm'],
  triangles:[[0,1,2],[0,3,4],[3,4,5]],axes:{id:'Fitter'}};
 const parts=[['coat','steel'],['coat','drill'],['lower','wiping'],['lower','pants'],['lower','bootHide'],['lower','bootBrass']];
 const display=fitterDisplay([body,...parts.map(([layer,kind])=>({layer,kind,vertices:body.vertices}))]);
 const pick=k=>display(k,()=>[1,1],2,2);
 const [hand,head,form,...cloth]=pick(k=>k!=='trousers'&&k!=='boots');
 assert.deepEqual(cloth.map(m=>m.kind),['steel','drill']);
 assert.deepEqual(pick(k=>k!=='coat'&&k!=='hardware').slice(3).map(m=>m.kind),['wiping','pants','bootHide']);
 assert.deepEqual(pick(k=>k==='base').map(m=>m.kind),['hand','skin','form']);
 assert.equal(hand.axes,body.axes);
 for(const [i,m] of [head,form,hand].entries()){
  assert.deepEqual(m.vertices,body.triangles[i].map(j=>body.vertices[j]));
  assert.deepEqual(m.triangles,[[0,1,2]]);
 }
 assert.equal(Object.keys(switches).length,9);
});

test('Motor pool fitter 08 checks the fitted and initial cameras, native framing and 24 unclipped turns',()=>{
 const hands=read('hands-07');
 const {handsPage,lowerPage,details,refit,...inputs}=proof.inputs;
 assert.equal(handsPage,hands.page);
 assert.equal(lowerPage,hands.prior);
 assert.match(details,/^[0-9a-f]{64}$/);
 assert.deepEqual(inputs,hands.base);
 assert.equal(proof.geometry,hands.base.body);
 assert.equal(refit.pieces,34);
 assert.deepEqual(refit.clearance.detached,[]);
 assert.equal(refit.clearance.body+refit.clearance.self+refit.contact.crossings,0);
 const {legs,base,crown,hair}=refit.limits;
 assert.ok(base>legs&&crown<hair);
 assert.deepEqual(refit.contact.cuffs,hands.contact.cuffs);
 assert.equal(proof.study,'fitter-standing-08');
 assert.equal(proof.samples,4);
 assert.equal(Object.keys(proof.views).length,14);
 assert.equal(proof.turn.length,24);
 for(const [id,v] of Object.entries(proof.views)){
  const portrait=id.startsWith('face');
  assert.equal(!!v.previous,!portrait);
  assert.equal(!!v.earlier,portrait);
  for(const frame of portrait?[v,v.earlier]:[v,v.previous]){
   assert.ok(frame.overlap>.72&&frame.overlap<=1&&frame.rgb<26,id);
   assert.equal(frame.counts.form,0);
   for(const k of ['head','hair','coat'])assert.ok(frame.counts[k],id+' '+k);
   if(!portrait){
    for(const k of ['boots','hand','trousers'])assert.ok(frame.counts[k],id+' '+k);
    assert.equal(frame.border>0,/^body-[2356]$/.test(id));
   }
  }
 }
 for(const [index,v] of proof.turn.entries()){
  assert.equal(v.yaw,index*15);
  assert.equal(v.border+v.form,0);
  for(const k of ['head','hand','coat','hair','trousers','boots'])assert.ok(v[k]>(k==='head'&&Math.abs(v.yaw-180)<=15?2500:4000),k+' at '+v.yaw);

 }
 assert.ok(proof.turn[0].nail>0&&proof.turn[0].rag>0&&proof.turn[0].hardware>0&&proof.turn[0].laces>0);
 // A sliver of the outer eyelets shows behind each turned-out foot.
 assert.ok(proof.turn[12].laces<proof.turn[0].laces*.02);
 assert.equal(proof.turn[12].rag,0);
});

test('Motor pool fitter 08 keeps the 04 head, 05 coat and 06 lower layers on a continuous body',{skip:!site},()=>{
 assert.throws(()=>exportFitterStanding(null,null,null,null,null,null,site),/fresh/);
 assert.throws(()=>fitterStandingAudit(site,true),/fresh/);
 const {model,display,page,views,colors,joints}=loadFitterStanding(site);
 assert.deepEqual(JSON.parse(readFileSync(join(site,'audit.json'))),proof);
 assert.equal(page,proof.page);
 assert.equal(digest(readFileSync(join(site,'check.html'))),proof.comparison);
 assert.equal(model.length,proof.pieces);
 assert.equal(hash(joints),proof.joints);
 const saved=JSON.parse(readFileSync(join(site,'joints.json')));
 const unit=read('stance-04').head.nominalMm/1743;
 assert.deepEqual(Object.keys(saved),Object.keys(joints));
 for(const [key,joint] of Object.entries(joints)){
  for(const field of ['xyz','rest'])if(joint[field]){
   assert.deepEqual(saved[key][field],joint[field].map(n=>+(n*unit).toFixed(4)),key+' '+field);
  }
 }
 assert.equal(hash(model[0].axes),proof.axes);
 assert.deepEqual(model[0].review,proof.inputs);
 const firstCloth=model.findIndex(m=>m.layer==='coat');
 assert.ok(firstCloth>500);
 assert.equal(hash(model.slice(1,firstCloth)),proof.inputs.details);
 assert.equal(colors.form,'#359be0');
 const {vertices,triangles}=neckCut(model[0],1484);
 assert.equal(hash([vertices,triangles]),read('stance-04').head.portraitCut);
 assert.equal(hash([model[0].vertices,model[0].triangles]),proof.geometry);
 const upper=read('shirt-05');
 assert.equal(proof.geometry,upper.inputs.body);
 assert.equal(proof.inputs.portrait,read('portrait-03').page);
 assert.equal(proof.inputs.stance,read('stance-04').page);
 assert.equal(proof.inputs.shirt,upper.page);
 assert.equal(proof.inputs.lowerPage,read('lower-06').page);
 const refit=model.filter(m=>m.layer==='coat'&&m.kind!=='innerDrill');
 assert.equal(hash(refit),proof.inputs.refit.mesh);
 const clothing=display(k=>k!=='pattern',()=>[1,1],2,2).filter(m=>m.layer==='coat');
 assert.ok(clothing.every(m=>!m.earlier));
 assert.equal(hash(clothing.slice(0,upper.parts)),upper.mesh);
 assert.equal(hash(clothing.slice(upper.parts,upper.parts+2)),proof.inputs.cuffs);
 assert.equal(hash(clothing.slice(upper.parts+2)),proof.inputs.turns);
 assert.equal(hash(model.filter(m=>m.kind==='fitterNail').map(m=>({...m,layer:'nails'}))),proof.inputs.nails);
 assert.equal(hash(model.filter(m=>m.layer==='lower')),read('lower-06').mesh);
 assert.equal(proof.inputs.lower,read('lower-06').mesh);
 const bodyViews=Object.values(views).filter(v=>v.previous);
 assert.deepEqual(bodyViews.map(v=>v.camera[0]),[0,37,90,180,-90,-35,139,-140]);
 assert.deepEqual(bodyViews.map(v=>v.previous.camera[0]),[0,40,90,180,-90,-40,140,-140]);
 assert.deepEqual(Object.values(views).filter(v=>!v.previous).map(v=>v.camera[0]),[0,33.5,90,180,-90,-34]);
 assert.equal(Object.values(views).filter(v=>v.collar).length,6);
 const draw=enabled=>display(enabled,()=>[1,1,0],10,10);
 const open=draw(k=>!['coat','boots','hair'].includes(k));
 assert.ok(open.every(m=>m.layer!=='coat'&&!m.kind.startsWith('boot')&&m.kind!=='wave'));
 assert.ok(open.some(m=>m.kind==='form')&&open.some(m=>m.kind==='roots'));
 assert.equal(open.filter(m=>m.kind==='fitterNail').length,10);
 const full=draw(()=>true);
 assert.equal(full.filter(m=>m.earlier).length,proof.inputs.refit.pieces);
 for(const key of Object.keys(switches))if(key!=='pattern')assert.ok(draw(k=>k!==key).length<full.length,key);
});

test('Motor pool fitter 08 restores pin state and all comparison controls from the exported scripts',{skip:!site},async()=>{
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
 el('coat').checked=false;el('coat').oninput();
 assert.ok(!paint().equals(nape));
 el('coat').checked=true;el('coat').oninput();
 el('pattern').checked=false;el('pattern').oninput();
 assert.ok(!paint().equals(nape));
 el('fine').checked=true;el('fine').oninput();
 el('saved').children[0].onclick();
 assert.equal(el('view').value,'rear-1');
 assert.ok(el('previous').checked&&el('coat').checked&&el('pattern').checked&&!el('fine').checked);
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

test('Motor pool fitter 08 validates the versioned pin log in an isolated review',{skip:!site},async()=>{
 const root=mkdtempSync(join(tmpdir(),'fitter-pins-')),local=join(root,'site');
 mkdirSync(local);
 for(const file of ['index.html','body.obj','hair.obj','wardrobe.obj','body.png','face.png','rear.png','joints.json'])
  symlinkSync(resolve(site,file),join(local,file));
 const {server,study,log}=serveLayers(local);
 try{
  assert.equal(study,proof.log);
  assert.equal(resolve(log),join(root,'rook-layers-'+study.slice(0,16)+'.jsonl'));
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port,url=origin+'/notes';
  const post=note=>fetch(url,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(note)});
  const note={study,view:'face-4',focus:'collar',text:'Inspect fold',flags:'1111111111111110',turn:5,zoom:1.2,x:31,y:4,surface:'solid'};
  assert.equal((await post({...note,study:'other'})).status,400);
  assert.equal((await post({...note,flags:'1111111111'})).status,400);
  assert.equal((await post({...note,focus:'gaze'})).status,400);
  assert.equal((await post({...note,view:'body-2'})).status,400);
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
