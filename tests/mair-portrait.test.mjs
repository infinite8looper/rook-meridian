import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from '../scripts/play/reference-set.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {castViewer} from './cast-viewer-vm.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {mairArt,prepareMair} from '../scripts/play/mair-measure.mjs';
import {mairAtlas,mairFinish} from '../scripts/play/mair-pigment.mjs';
import {hairMaps} from '../scripts/play/mair-hair.mjs';
import {portraitHelpers,exportMair} from '../scripts/play/mair-portrait.mjs';

const {ROOK_DONOR:donor,MAIR_PORTRAIT:site}=process.env;
const report=JSON.parse(readFileSync(join(mairArt,'../mair-portrait-03.json')));

test('Mair 03 triangulates only visible profile features and records both oblique residuals',()=>{
 assert.equal(report.anchors.length,21);
 for(const a of report.anchors){
  assert.ok(a.marks['face-1']);
  assert.ok(Object.keys(a.marks).every(k=>['face-1','face-3','face-5'].includes(k)));
  assert.ok(a.point.every(Number.isFinite));
  assert.ok(['face-2','face-6'].every(k=>Number.isFinite(a.error[k])));
 }
 for(const [id,side] of [['face-468','face-3'],['face-473','face-5']])
  assert.deepEqual(Object.keys(report.anchors.find(a=>a.id===id).marks),['face-1',side]);
});

test('Mair 03 skin islands and wave samples remain disjoint in all six original cells',{skip:!donor},()=>{
 const {views}=prepareMair(donor);
 const sheets=readShirtArt(mairArt,['face']);
 const skin=mairAtlas(sheets,views),hair=hairMaps(sheets);
 const cells={face:1,neck:1,cheekR:2,right:3,earR:3,throatR:3,nape:4,left:5,earL:5,throatL:5,cheekL:6};
 assert.deepEqual(Object.keys(skin).sort(),Object.keys(cells).sort());
 for(const [key,id] of Object.entries(cells)){
  const island=skin[key],field=hair.root.flow[id-1],view=views['face-'+id];
  assert.equal(field.center,view.center);
  assert.equal(field.scale,view.scale);
  assert.ok(Math.abs(field.s-view.sin)<1e-8);
  assert.ok(Math.abs(field.row-(view.level-1607)*view.scale-256)<1e-6);
  assert.ok(island.count>1800);
  assert.equal(field.map.distance.reduce((n,d,i)=>n+(!d&&!island.distance[i]),0),0,key);
  for(const patch of Object.values(hair)){
   const [x,y,w,h]=patch.rect;
   if(x<view.cell[0]||x>=view.cell[0]+512||y<view.cell[1]||y>=view.cell[1]+512)continue;
   for(let j=0;j<h;j++)for(let i=0;i<w;i++)
    assert.ok(island.distance[(y+j-view.cell[1])*512+x+i-view.cell[0]]>0,key+' vs '+patch.rect);
  }
 }
});

test('Mair turn keeps both hoops, near eyes and stray hairs in frame',()=>{
 assert.deepEqual(report.turns.map(t=>t.yaw),Array.from({length:24},(_,i)=>15*i));
 assert.equal(new Set(report.turns.map(t=>t.raster)).size,24);
 for(const t of report.turns){
  assert.equal(t.crop,0);
  assert.ok(t.hoops[0]+t.hoops[1]>10);
  if(t.yaw===0)assert.ok([...t.eyes,...t.hoops].every(n=>n>10));
  if(t.yaw===180)assert.deepEqual(t.eyes,[0,0]);
 }
 const mean=(key,metric)=>Object.values(report.results).reduce((n,v)=>n+v[key][metric]/6,0);
 assert.ok(mean('gallery','iou')<mean('portrait','iou'));
 assert.ok(mean('gallery','sharedRGB')>mean('portrait','sharedRGB'));
});

test('Mair 03 archived viewer matches all material helpers and the pin namespace',{skip:!site},()=>{
 const {study,server}=serveLayers(site);server.close();
 assert.equal(study,report.study);
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.equal(digest(readFileSync(join(site,'check.html'))),report.comparison);
 for(const fn of [...portraitHelpers,mairFinish])assert.ok(html.includes(String(fn)));
 assert.throws(()=>exportMair(donor,site),/new Mair portrait/);
});

test('Mair ear pin captures turn, fine sampling and the separate hoop toggle',{skip:!site},async()=>{
 const {el,paint,notes}=await castViewer(site,'?view=face-3&focus=ear&fast');
 const all=paint();
 el('jewellery').checked=false;
 el('jewellery').oninput();
 assert.ok(!paint().equals(all));
 el('solid').onkeydown({key:'ArrowRight',preventDefault(){}});
 const turned=paint();
 el('pinmode').checked=true;
 el('solid').onclick({clientX:154,clientY:138});
 el('comment').value='Check attachment';await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes[0].flags.length,11);assert.equal(notes[0].turn,5);
 assert.equal(notes[0].focus,'ear');
 el('view').value='face-4';el('view').onchange();
 el('fine').checked=true;el('jewellery').checked=true;
 el('saved').children[0].onclick();
 assert.ok(!el('fine').checked&&!el('jewellery').checked);
 assert.ok(paint().equals(turned));
});
