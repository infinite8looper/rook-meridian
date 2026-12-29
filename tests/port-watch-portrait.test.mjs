import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {castViewer} from './cast-viewer-vm.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {digest} from '../scripts/play/reference-set.mjs';
import {watchArt,prepareWatch} from '../scripts/play/port-watch-measure.mjs';
import {watchModel,exportWatch} from '../scripts/play/port-watch-portrait.mjs';
import {auditWatch,contacts} from '../scripts/play/port-watch-audit.mjs';
const proof=JSON.parse(readFileSync(join(watchArt,'../port-watch-portrait-03.json')));
const {ROOK_DONOR:donor,WATCH_BASELINE:base,WATCH_PORTRAIT:site}=process.env;

test('The officer has an individual six-view comparison and a separate helmet',()=>{
 const ref=JSON.parse(readFileSync(join(watchArt,'reference.json')));
 assert.equal(ref.role,'port-watch');
 assert.equal(ref.height,1800);
 assert.equal(Object.keys(proof.results).length,6);
 for(const {gallery,portrait} of Object.values(proof.results)){
  assert(portrait.iou>gallery.iou);
  assert(Number.isFinite(portrait.sharedRGB));
 }
 assert.equal(proof.parts.wardrobe,99);
 assert.equal(proof.contacts.strict,0);
 assert.throws(()=>exportWatch('',watchArt),/new study/);
});

test('Single-sided profile picks, separate brow, hair, helmet and sling regenerate without skin crossings',{skip:!donor},()=>{
 const data=prepareWatch(donor);
 for(const [key,hidden,near] of [['face-468','face-5','face-3'],['face-473','face-3','face-5']]){
  const j=data.joints[key];
  assert.equal(j.marks[hidden],undefined);
  assert(j.marks[near]);
  assert.equal(j.apex[2]-j.xyz[2],16);
 }
 const model=watchModel(data);
 assert.equal(model.filter(m=>m.fibre).length,proof.fibres);
 for(const mesh of model){
  if(mesh.layer==='wardrobe')assert(['hair','ends'].includes(mesh.control));
  if(mesh.fibre)assert.equal(mesh.layer,'hair');
 }
 assert.deepEqual(contacts(model),proof.contacts);
});

test('The registered study serves head, cropped hair and kit in separate downloads',{skip:!site},()=>{
 const {study,server}=serveLayers(site);
 server.close();
 assert.equal(study,proof.study);
 const read=name=>readFileSync(join(site,name),'utf8');
 assert.equal(digest(read('index.html')),proof.page);
 assert.equal(digest(read('check.html')),proof.comparison);
 assert.match(read('index.html'),/Helmet OBJ/);
 assert.match(read('index.html'),/hair:'Helmet'/);
 const names=['body','hair','wardrobe'].map(s=>read(s+'.obj'));
 assert.equal(new Set(names.map(digest)).size,3);
 assert(names.every(s=>s.length>10000));
 assert.equal((read('check.html').match(/data:image\/png;base64,/g)||[]).length,51);
});

test('The archived viewer restores the precise helmet, strap, rotation and sampling flags',{skip:!site},async()=>{
 const {el,paint,notes}=await castViewer(site,'?view=face-3&focus=ear');
 const on=paint();
 el('ends').checked=false;
 el('ends').oninput();
 assert(!on.equals(paint()));
 el('solid').onkeydown({key:'ArrowRight',preventDefault(){}});
 const saved=paint();
 el('pinmode').checked=true;
 el('solid').onclick({clientX:153,clientY:147});
 el('comment').value='Inspect the lobe without the sling';
 await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes.length,1);
 assert.equal(notes[0].flags.length,10);
 assert.equal(notes[0].turn,5);
 el('bare').onclick();
 assert(!saved.equals(paint()));
 el('saved').children[0].onclick();
 assert.equal(el('ends').checked,false);
 assert(el('hair').checked);
 assert(saved.equals(paint()));
});

test('The rendered comparisons replay against the archived officer baseline',{skip:!site||!base},()=>{
 const replay=auditWatch(site,base);
 assert.deepEqual(replay.results,proof.results);
 assert.deepEqual(replay.contacts,proof.contacts);
});
