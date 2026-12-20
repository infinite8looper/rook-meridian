import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,copyFileSync,mkdirSync,mkdtempSync,rmSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {digest} from '../scripts/play/reference-set.mjs';
import {daughterArt} from '../scripts/play/daughter-measure.mjs';
import {daughterReport} from '../scripts/play/daughter-shirt-audit.mjs';
import {exportDaughterStanding,switches} from '../scripts/play/daughter-standing.mjs';
import {standingFinish,restoreField} from '../scripts/play/daughter-standing-finish.mjs';
import {auditDaughterStanding,loadDaughterStanding,daughterTurn,daughterFrame} from '../scripts/play/daughter-standing-audit.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {castViewer} from './cast-viewer-vm.mjs';

const {DAUGHTER_08:site,DAUGHTER_03:portrait}=process.env;
const report=daughterReport('standing-08'),prior=daughterReport('hands-07');
const hash=x=>digest(JSON.stringify(x));
let loaded;
const study=()=>loaded??=loadDaughterStanding(site);
test('08 compares the clothed daughter with all 14 paintings and covers every turn',()=>{
 assert.equal(report.study,'daughter-standing-08');
 assert.equal(report.hands,prior.page);
 assert.equal(report.portrait,daughterReport('portrait-03').page);
 assert.equal(Object.keys(report.views).length,14);
 assert.equal(Object.values(report.views).filter(v=>v.previous).length,8);
 for(const v of Object.values(report.views)){
  assert.equal(v.covered,0);
  assert.ok(v.overlap>.74&&v.ends>0&&v.hair>0);
  if(v.previous)assert.ok(v.hands>0&&v.previous.covered===0);
 }
 assert.equal(report.turn.length,24);
 for(const [j,r] of report.turn.entries()){
  assert.equal(r.yaw,15*j);
  assert.equal(r.border+r.covered+r.technical,0);
  for(const k of ['hand','head','hair','ends','coat','jeans','boots'])assert.ok(r[k]>0,k);
 }
 assert.equal(Object.keys(switches).length,10);
 assert.throws(()=>exportDaughterStanding(null,null,null,null,null,null,daughterArt),/fresh daughter/);
});

test('08 preserves the fitted standing registration, portrait details and prior garment geometry',
 {skip:!site||!portrait},()=>{
 const {model,views,joints,page}=study();
 assert.equal(page,report.page);
 assert.equal(digest(readFileSync(join(site,'check.html'))),report.comparison);
 assert.deepEqual(JSON.parse(readFileSync(join(site,'audit.json'))),report);
 assert.throws(()=>auditDaughterStanding(site,true),/fresh daughter/);
 const old=JSON.parse(readFileSync(join(portrait,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 assert.equal(hash(model.slice(1,old.model.length)),hash(old.model.slice(1)));
 for(const [id,v] of Object.entries(old.views)){
  assert.deepEqual(views[id].camera,v.camera);assert.ok(views[id].collar);
 }
 for(const [id,m] of Object.entries(daughterReport('stance-04').views)){
  for(const [view,ref] of [[views[id],m.current],[views[id].previous,m.prior]]){
   for(const [i,x] of [view.camera[0],view.center,view.scale,view.level].entries())assert.ok(Math.abs(x-ref[i])<.001,id);
  }
 }
 for(const side of ['right','left'])assert.deepEqual(joints[side+'-hand-9'].rest,model[0].digits[side+'-middle'][0]);
 const bottoms=model.filter(m=>m.group==='lower').map(({group,required,fabric,control,parent,...m})=>({...m,layer:fabric}));
 assert.equal(hash(bottoms),prior.lower);
 const tops=model.filter(m=>m.group==='upper').map(({group,required,control,parent,...m})=>{
  if(m.kind==='knit')m.layer='knit';
  if(m.name===m.kind)delete m.name;
  return m;
 });
 assert.equal(hash(tops),prior.upper);
 const nails=model.filter(m=>m.kind==='nail').map(({group,...m})=>({...m,layer:'hands'}));
 assert.equal(hash(nails),prior.mesh);
});

test('The public model omits the covered body and all layer combinations retain opaque clothing',
 {skip:!site},()=>{
 const {model,display,sheets,views}=study();
 const skin=model.filter(m=>m.kind==='skin'),hands=model.filter(m=>m.kind==='hand');
 assert.equal(skin.length,1);assert.equal(hands.length,1);
 assert.ok(skin[0].vertices.every(([,y])=>y>1320));
 assert.ok(hands[0].vertices.every(([x,y])=>Math.abs(x)>115&&y<887));
 assert.ok(model.every(m=>!m.areas&&m.kind!=='body'));
 const file=readFileSync(join(site,'body.obj'),'utf8');
 assert.match(file,/o knit_knit/);assert.match(file,/o denim_Straight_jeans/);
 assert.equal(file.match(/^o leather_/gm).length,2);
 assert.doesNotMatch(file,/Flight_base|o body_/);
 const show=()=>[1,1,1];
 const keys=Object.keys(switches).filter(k=>!['mass','hair','brows','ends'].includes(k));
 // Hair controls do not gate any garment. Sweep every garment flag mask.
 for(let i=0;i<1<<keys.length;i++){
  const enabled=k=>keys.includes(k)&&!!(i&(1<<keys.indexOf(k)));
  const pieces=display(enabled,show,3,3,i%2);
  const required=pieces.filter(m=>m.required&&!m.inside);
  assert.deepEqual([...new Set(required.map(m=>m.control))],['knit','jeans','boots']);
  assert.equal(required.filter(m=>m.control==='boots').length,4);
  for(const m of required)assert.equal(m.kind==='technical',!enabled(m.control));
  assert.ok(pieces.every(m=>!m.parent||enabled(m.parent)));
 }
 const blue=display(()=>false,show,3,3);
 const ids=blue.flatMap((m,i)=>m.kind==='technical'?[i]:[]);
 for(const textured of [true,false]){
  const rgb=new Uint8ClampedArray(ids.length*4).fill(160);
  const xyz=ids.flatMap(i=>blue[i].vertices[0]);
  standingFinish(blue,rgb,ids,xyz,ids.map(()=>1),ids.length,1,sheets,views,textured,0,1);
  for(let i=0;i<rgb.length;i+=4)assert.ok(rgb[i]<rgb[i+1]&&rgb[i+1]<rgb[i+2]&&rgb[i+3]===255);
 }
 const frame=daughterFrame(study(),daughterTurn(149),1,()=>false);
 assert.ok(frame.count.technical>100000&&frame.count.hand&&frame.count.head);
 assert.equal(frame.count.covered+frame.border,0);
});

test('Switching the raincoat changes the measured contact field at the original wrist',
 {skip:!site},()=>{
 const {model}=study();
 const [coat,knit]=model[0].fields.map(restoreField);
 const sample=model.find(m=>m.kind==='hand').vertices.filter(([,y])=>y>803&&y<816);
 assert.ok(sample.length>150);
 const value=field=>sample.reduce((n,p)=>n+field.at(...p),0)/sample.length;
 assert.ok(value(coat)>value(knit)+.04);
});

test('08 viewer ignores outfit URL shortcuts and replays the layer, turn and camera state of a pin',
 {skip:!site},async()=>{
 const {el,notes,paint,run,context}=await castViewer(site,'?view=rear-1&focus=right&previous&outfit=bare&marks&fast');
 assert.equal(el('view').options.length,14);
 for(const k of Object.keys(switches))assert.ok(el(k).checked,k);
 el('zoom').value=1.2;
 el('detail').checked=false;
 const solid=el('solid');
 solid.onkeydown({key:'ArrowRight',preventDefault(){}});
 const hand=paint();
 el('pinmode').checked=true;
 solid.onclick({clientX:136,clientY:171});
 el('comment').value='Right cuff shadow';
 await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes.length,1);
 const note=notes[0];
 assert.equal(note.flags.length,16);
 assert.equal(note.flags.slice(-2),'10');
 assert.equal(note.turn,5);assert.equal(note.zoom,1.2);assert.equal(note.focus,'right');
 el('previous').checked=false;el('previous').oninput();
 assert.ok(!paint().equals(hand));
 el('view').value='face-4';el('view').onchange();
 assert.equal(el('focus').value,'full');
 el('focus').value='collar';el('focus').onchange();
 const nape=paint();
 el('bare').onclick();
 assert.ok(el('mass').checked&&!el('knit').checked&&!el('boots').checked);
 assert.ok(!paint().equals(nape));
 el('fine').checked=true;el('fine').oninput();
 el('saved').children[0].onclick();
 assert.equal(el('view').value,'rear-1');
 assert.ok(el('previous').checked&&el('coat').checked&&!el('detail').checked&&!el('fine').checked);
 assert.ok(paint().equals(hand));
 const state={},a={dataset:{standing:'body-2'}};
 context.document.body.classList={toggle:(k,v)=>state[k]=v};
 context.document.body.style={setProperty:(k,v)=>state[k]=v};
 context.document.querySelectorAll=()=>[a];
 run('check.html');
 el('mix').value=47;el('mix').oninput();assert.equal(state['--opacity'],.47);
 el('old').checked=true;el('old').oninput();assert.equal(state.old,true);
 assert.equal(a.href,'./?view=body-2&previous');
 const frames=new Set();
 for(let yaw=0;yaw<360;yaw+=15){
  el('turn').value=yaw;el('turn').oninput();
  assert.equal(el('angle').textContent,yaw+'°');
  assert.ok(el('frame').src.startsWith('data:image/png;base64,'));
  frames.add(digest(el('frame').src));
 }
 assert.equal(frames.size,24);
});

test('08 HTTP pin roundtrip uses a private scratch log and rejects the 03 pin version',
 {skip:!site},async()=>{
 const temp=mkdtempSync(join(tmpdir(),'daughter-standing-pins-')),copy=join(temp,'08');
 mkdirSync(copy);
 try{
  for(const name of readdirSync(site))if(/\.(obj|png|json|html)$/.test(name))copyFileSync(join(site,name),join(copy,name));
  const {server,study,log}=serveLayers(copy);
  assert.equal(resolve(log),join(temp,'rook-layers-'+report.log.slice(0,16)+'.jsonl'));
  assert.equal(study,report.log);
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  try{
   const origin='http://127.0.0.1:'+server.address().port;
   const read=async()=>await(await fetch(origin+'/notes')).json();
   const post=async note=>(await fetch(origin+'/notes',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(note)})).status;
   const first={study,text:'Scratch cuff',view:'body-1',focus:'left',surface:'solid',zoom:1.1,turn:17,x:42,y:73,flags:'1001001101001010'};
   assert.deepEqual(await read(),{study,notes:[]});
   assert.equal(await post({...first,study:daughterReport('portrait-03').study}),400);
   assert.equal(await post({...first,flags:'1111111111'}),400);
   assert.equal(await post(first),200);
   const second={...first,view:'face-2',focus:'collar',surface:'art',text:'Hood lining'};
   assert.equal(await post(second),200);
   assert.deepEqual((await read()).notes.map(({time,...p})=>p),[first,second]);
   assert.equal((await fetch(origin+'/check.html',{method:'HEAD'})).status,200);
   assert.equal((await fetch(origin+'/skin.obj')).status,404);
  }finally{server.close()}
 }finally{rmSync(temp,{recursive:true,force:true})}
});
