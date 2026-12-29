import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {castViewer} from './cast-viewer-vm.mjs';
import {kezPigment} from '../scripts/play/kez-pigment.mjs';
import {kezDetail} from '../scripts/play/kez-detail.mjs';
import {kezDetailRoots} from '../scripts/play/kez-detail-audit.mjs';
import {exportKez04,frozenKez03} from '../scripts/play/review-kez-detail.mjs';
import {digest} from '../scripts/play/reference-set.mjs';

const old=process.env.KEZ_PORTRAIT,site=process.env.KEZ_DETAIL;
const skip=!old||!site?'Set KEZ_PORTRAIT and KEZ_DETAIL for both archived studies':false;
test('The extra eye and neck maps exclude curl texels and exposed eyeballs',()=>{
 const pixels=Buffer.alloc(1536*1024*4);
 for(let i=0;i<pixels.length;i+=4)pixels.set([124,85,45,255],i);
 const sheet={w:1536,pixels};
 const views=Object.fromEntries(Array.from({length:6},(_,i)=>['face-'+(i+1),{cell:[512*(i%3),512*Math.floor(i/3),512,512]}]));
 const detail=kezDetail(sheet,views),maps=kezPigment(sheet,views);
 for(const [key,map] of Object.entries(detail)){
  const hair=key==='neckR'?maps.hairRight:key==='neckL'?maps.hairLeft:maps.hairFront;
  for(let j=0;j<map.distance.length;j++)if(!map.distance[j]&&!hair.distance[j])assert.fail(key+' overlaps '+j);
  assert.ok(map.count>1500);
 }
 for(const [name,x] of [['right',234],['left',328]]){
  assert.ok(detail[name].distance[193*512+x]>3);
  assert.equal(detail[name].distance[203*512+x],0);
 }
});
test('04 preserves the earlier cameras and poles and checks all roots on exported surfaces',{skip},()=>{
 const proof=JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/kez-portrait-04.json',import.meta.url)));
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.throws(()=>exportKez04(old,site),/fresh folder/);
 assert.equal(digest(html),proof.page);
 assert.equal(digest(readFileSync(join(site,'check.html'))),proof.comparison);
 const {model,views}=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const previous=JSON.parse(frozenKez03(old).match(/joints\}=(.+);\n/)[1]);
 assert.deepEqual(views,previous.views);
 assert.deepEqual(model.slice(1,3),previous.model.slice(1,3));
 assert.deepEqual(kezDetailRoots(model),proof.roots);
 assert.deepEqual(proof.roots.failures,[]);
 assert.equal(proof.crossings,0);
 for(const [id,near] of [['face-3',0],['face-5',1]]){
  const area=proof.views[id].globeArea[1];
  assert.ok(area[near]>40);
  assert.equal(area[1-near],0);
 }
 assert.equal(proof.views['face-1'].gaze.count,9180);
 assert.ok(proof.views['face-1'].gaze.after<12);
});
test('04 pin replay restores fine sampling, view, materials and brows',{skip},async()=>{
 const {el,paint,notes,run,context}=await castViewer(site,'?view=face-1&focus=gaze');
 el('fine').checked=true;
 const full=paint();
 el('brows').checked=false;el('brows').oninput();
 const saved=paint();assert.ok(!full.equals(saved));
 el('pinmode').checked=true;
 el('solid').onclick({clientX:123,clientY:151});el('comment').value='Isolated eye test';
 await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes[0].flags.length,10);
 assert.equal(notes[0].flags.at(-1),'1');
 el('fine').checked=false;el('skin').checked=false;el('brows').checked=true;
 el('view').value='face-4';el('view').onchange();
 assert.equal(el('focus').value,'full');
 el('saved').children[0].onclick();
 assert.ok(el('fine').checked&&el('skin').checked&&!el('brows').checked);
 assert.ok(saved.equals(paint()));
 el('fine').checked=false;el('fine').oninput();assert.ok(!saved.equals(paint()));
 const state={};
 context.document.body.classList={toggle:(k,x)=>state[k]=x};
 context.document.body.style={setProperty:(k,x)=>state[k]=x};
 run('check.html');
 el('old').checked=true;el('old').oninput();assert.equal(state.old,true);
 el('mix').value='50';el('mix').oninput();
 assert.equal(state.overlay,true);assert.equal(state['--mix'],.5);
});
