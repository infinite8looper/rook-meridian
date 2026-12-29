import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {castViewer} from './cast-viewer-vm.mjs';
import {marrPad,marrSample} from '../scripts/play/marr-material.mjs';
import {marrMasks} from '../scripts/play/marr-cameras.mjs';
import {exportMarr} from '../scripts/play/review-marr.mjs';

test('Padding and every bilinear tap keep only the marked material',()=>{
 const w=512,n=w*w,pixels=new Uint8Array(4*n),allowed=new Uint8Array(n);
 for(let i=0;i<n;i++){
  const x=i%w,y=i>>9;
  allowed[i]=x>240&&x<265&&y>252&&y<260?1:0;
  pixels.set(allowed[i]?[76,81,93,255]:[255,0,255,255],4*i);
 }
 const map=marrPad({pixels,w},[0,0,w,w],allowed);
 for(let i=0;i<n;i++)if(map.atlas[3*i]!==76||map.atlas[3*i+1]!==81||map.atlas[3*i+2]!==93)assert.fail('Contaminated tap '+i);
 for(const tile of [true,false])for(const x of [-50.1,.11,243.5,266.13,511.75,698.4]){
  const out=[0,0,0];marrSample(map,x,x*.73,out,1,tile);
  assert.deepEqual(out.map(Math.round),[76,81,93]);
 }
 assert.throws(()=>marrPad({pixels,w},[0,0,w,w],new Uint8Array(n)),/No interior/);
});

test('Marr mask corrections preserve source evidence, shoulders and ankle gaps',()=>{
 const {views}=JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/marr-01/detections.json',import.meta.url)));
 const source=structuredClone(views);
 marrMasks(views);
 for(const [id,obs] of Object.entries(views))assert.deepEqual(obs.originalContours??obs.contours,source[id].contours);
 for(const key of ['face-1','face-6'])assert.ok(views[key].contours[0].some(([x,y])=>x===0&&y===512));
 assert.equal(views['body-4'].contours.length,1);
 assert.equal(views['rear-2'].contours.length,3);
 const corrected=structuredClone(views);
 marrMasks(views);
 assert.deepEqual(views,corrected);
});

const site=process.env.MARR_REVIEW;
test('Frozen viewer runs the real material sampler, inspection controls and local pin state',
 {skip:!site&&'Set MARR_REVIEW to a local frozen export'},async()=>{
 assert.throws(()=>exportMarr('',site),/new review folder/);
 const {nodes,notes,el,context,paint,run}=await castViewer(site);
 const dressed=paint();
 const revision=readFileSync(join(site,'index.html'),'utf8').match(/Olin Marr · Neutral study (0[345678])/)[1];
 if(revision!=='03'){
  assert.equal(typeof nodes.fine?.oninput,'function');
  const comparison=readFileSync(join(site,'check.html'),'utf8');
  assert.ok(comparison.includes('Show study 0'+(Number(revision)-1)));
  if(revision==='05')assert.equal(comparison.split('&focus=collar').length-1,6);
  assert.equal(comparison.split('data:image/png;base64,').length-1,revision==='07'?80:['06','08'].includes(revision)?92:74);
  el('fine').checked=true;el('fine').oninput();assert.ok(paint().equals(dressed));
  el('edge').checked=false;el('edge').oninput();assert.equal(paint().equals(dressed),false);
  el('fine').checked=false;el('fine').oninput();assert.ok(paint().equals(dressed));
  el('edge').checked=true;
 }
 assert.equal(el('view').options.length,14);
 for(const key of ['hair','skin','band','jacket','shirt']){
  el(key).checked=false;el(key).oninput();
  assert.equal(paint().equals(dressed),false,key);
  el(key).checked=true;
 }
 el('bare').onclick();assert.equal(paint().equals(dressed),false);
 el('dressed').onclick();assert.ok(paint().equals(dressed));
 el('solid').onkeydown({key:'ArrowRight',preventDefault(){}});assert.equal(paint().equals(dressed),false);
 el('reset').onclick();assert.ok(paint().equals(dressed));
 for(const [view,focus] of [['face-3','ear'],['face-2','jaw'],['body-1','left'],['body-3','right'],['body-4','torso'],['rear-2','feet']]){
  el('view').value=view;el('focus').value=focus;el('view').onchange();paint();
 }
 el('pinmode').checked=true;el('solid').onclick({clientX:100,clientY:150});
 el('comment').value='synthetic in memory only';await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes[0].flags.length,11);assert.equal(notes[0].focus,'feet');assert.equal(notes[0].view,'rear-2');
 el('saved').children[0].onclick();paint();
 if(revision>='05'){
  el('view').value='face-4';el('focus').value='collar';el('view').onchange();paint();
  el('pinmode').checked=true;el('solid').onclick({clientX:160,clientY:110});
  el('comment').value='Nape in memory only';await el('pin').onsubmit({preventDefault(){}});
  assert.equal(notes[1].focus,'collar');assert.equal(notes[1].view,'face-4');
  el('view').value='body-1';el('view').onchange();paint();
  assert.equal(el('focus').value,'full');
 }
 if(revision==='08'){
  el('view').value='face-3';el('focus').value='gaze';el('view').onchange();const eye=paint();
  el('pinmode').checked=true;el('solid').onclick({clientX:110,clientY:170});
  el('comment').value='Synthetic iris';await el('pin').onsubmit({preventDefault(){}});
  assert.equal(notes[2].focus,'gaze');assert.equal(notes[2].view,'face-3');
  el('view').value='face-4';el('view').onchange();paint();
  assert.equal(el('focus').value,'full');
  el('saved').children.find(c=>c.textContent.includes('Synthetic iris')).onclick();
  assert.ok(paint().equals(eye));
 }
 const state={};
 context.document.body.classList={toggle:(id,v)=>state[id]=v};
 context.document.body.style={setProperty:(id,v)=>state[id]=v};
 run('check.html');
 for(const value of [0,50,100]){
  el('mix').value=value;el('mix').oninput();
  assert.equal(state.overlay,true);assert.equal(state['--mix'],value/100);
 }
 el('old').checked=true;el('old').oninput();assert.equal(state.old,true);
});
