import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {castViewer} from './cast-viewer-vm.mjs';
import {checkKezRoots} from '../scripts/play/kez-portrait-audit.mjs';
import {exportKez} from '../scripts/play/review-kez.mjs';
import {kezShadow} from '../scripts/play/kez-finish.mjs';
import {digest} from '../scripts/play/reference-set.mjs';

const site=process.env.KEZ_PORTRAIT,skip=!site&&'Set KEZ_PORTRAIT to the frozen study';
test('Contact follows the enabled hair bed',()=>{
 const point=[40,1670,91];
 const light=kezShadow([{vertices:[point],control:'bed'}]);
 assert.ok(light(...point)>.75);
 assert.equal(light(40,1670,115),0);
 assert.equal(kezShadow([])(...point),0);
});
test('Kez fibre roots, switches and audit agree with the actual export',{skip},()=>{
 const audit=JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/kez-portrait-03.json',import.meta.url)));
 const html=readFileSync(join(site,'index.html'),'utf8');
 const {model}=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 assert.equal(digest(html),audit.page);
 assert.equal(digest(readFileSync(join(site,'check.html'))),audit.comparison);
 assert.deepEqual(checkKezRoots(model),audit.roots);
 assert.deepEqual(audit.roots.failures,[]);
 assert.ok(audit.roots.longestEdgeMm<11);
 assert.deepEqual(new Set(model.filter(m=>m.layer==='hair').map(m=>m.control)),new Set(['bed','curls','brows','moustache']));
 assert.throws(()=>exportKez('',site),/fresh review folder/);
});
test('Viewer changes layers and restores a synthetic profile pin',{skip},async()=>{
 const {el,notes,context,paint,run}=await castViewer(site,'?view=face-1&marks');
 const full=paint();
 assert.equal(el('view').options.length,6);
 for(const key of ['bed','curls','brows','moustache','skin']){
  el(key).checked=false;el(key).oninput();assert.ok(!paint().equals(full),key);
  el(key).checked=true;
 }
 el('view').value='face-3';el('focus').value='gaze';el('view').onchange();
 el('fine').checked=true;
 const solid=el('solid');
 solid.onpointerdown({pointerId:0,clientX:15});
 solid.onpointermove({clientX:41});
 const moving=paint();
 solid.onlostpointercapture();
 const still=paint();
 assert.ok(!moving.equals(still));
 el('pinmode').checked=true;solid.onclick({clientX:154,clientY:174});
 el('comment').value='Synthetic Kez review';
 await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes[0].flags.length,9);
 assert.equal(notes[0].focus,'gaze');
 el('view').value='face-4';el('view').onchange();
 assert.equal(el('focus').value,'full');
 el('saved').children[0].onclick();
 assert.ok(paint().equals(still));
 const state={};
 context.document.body.classList={toggle:(name,x)=>state[name]=x};
 context.document.body.style={setProperty:(name,x)=>state[name]=x};
 run('check.html');
 el('old').checked=true;el('old').oninput();
 assert.equal(state.old,true);
 el('mix').value='50';el('mix').oninput();
 assert.equal(state.overlay,true);
 assert.equal(state['--mix'],.5);
});
