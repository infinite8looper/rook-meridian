import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {inflateSync} from 'node:zlib';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {daughterArt} from '../scripts/play/daughter-measure.mjs';
import {prepareDaughterStance} from '../scripts/play/daughter-stance.mjs';
import {daughterStanceAudit} from '../scripts/play/daughter-stance-audit.mjs';
import {exportDaughterStance,sections,serveDaughterStance} from '../scripts/play/daughter-stance-review.mjs';

const {ROOK_DONOR:donor,DAUGHTER_03:portrait,DAUGHTER_04:site}=process.env;
const proof=JSON.parse(readFileSync(join(daughterArt,'../daughter-stance-04.json')));
const source=JSON.parse(readFileSync(join(daughterArt,'../daughter-portrait-03.json')));
const near=['body-3','body-5','rear-1','rear-2'];

test('Daughter 04 uses her 03 portrait, own stature and eight clothed views',()=>{
 assert.equal(proof.head.page,source.page);
 assert.equal(proof.frame.statureMm,1342);
 assert.equal(proof.frame.eyeLine,1577.8);
 assert.equal(proof.frame.hairFibres,5670);
 assert.equal(proof.head.boundary,68);
 assert.equal(proof.head.fixedVertices,67501);
 assert.equal(proof.head.fixedFaces,134904);
 assert.ok(Math.abs(proof.frame.crownMm-1342)<2);
 assert.equal(Object.keys(proof.views).length,8);
 for(const [key,hash] of Object.entries(proof.frame.source))assert.equal(digest(readFileSync(join(daughterArt,key+'.png'))),hash);
 for(const {alignment} of Object.values(proof.views)){
  assert.ok(alignment.current.leftGap>3&&alignment.current.rightGap>3);
 }
 assert.ok(proof.views['body-4'].alignment.eyes.length===0);
 for(const id of near){
  const {current,artHand}=proof.views[id].detail;
  assert.ok(current.heelGap>2&&current.toeGap>10,id);
  if(id.startsWith('body'))assert.ok(current.hand.every((p,i)=>Math.abs(p-artHand[i])<2.5));
  else assert.ok(Math.abs(proof.views[id].alignment.eyes[0].dx)>30,'preserve the rear head-turn discrepancy');
 }
 for(const side of Object.values(proof.frame.soles))assert.ok(side.mm>20&&side.mm<27);
 for(const set of Object.values(proof.sheets)){
  for(const k of ['pose','wrists','fingers','tips','thumbs'])assert.ok(set.current[k].mean<set.initial[k].mean,k);
 }
 assert.throws(()=>exportDaughterStance('',null,daughterArt,'unused'),/new 04/);
});

test('Daughter 04 has one unbroken head and body surface and no self-crossing wrists or toes',{skip:!donor||!portrait},()=>{
 const fit=prepareDaughterStance(donor,portrait);
 assert.ok(!Object.keys(fit.marks['body-2']).some(k=>k.startsWith('left-hand-')));
 assert.ok(Object.keys(fit.marks['body-3']).every(k=>k.startsWith('right-')));
 assert.ok(Object.keys(fit.marks['body-5']).every(k=>k.startsWith('left-')));
 assert.ok(fit.skin.vertices.every(p=>p.every(Number.isFinite)));
 assert.equal(fit.skin.vertices.length,proof.mesh.vertices);
 const [flat,hands,head]=sections(fit.skin);
 assert.equal(flat.triangles.length+hands.triangles.length+head.triangles.length,fit.skin.triangles.length);
 assert.ok(head.triangles.every(t=>t.every(i=>fit.skin.vertices[i][1]>=1360)));
 assert.ok(hands.triangles.every(t=>t.every(i=>fit.skin.areas[i].endsWith('arm')&&fit.skin.vertices[i][1]<868)));
 const actual=daughterStanceAudit(fit),expected=structuredClone(proof);
 delete expected.page;
 for(const view of Object.values(expected.views))delete view.spill;
 assert.deepEqual(actual,expected);
 assert.equal(actual.mesh.loops,0);
 assert.equal(actual.mesh.euler,2);
 assert.equal(actual.mesh.pinches,0);
 assert.ok(actual.mesh.componentsComplete);
 assert.deepEqual(crossings(fit.skin,()=>true).hits,[]);
 assert.equal(actual.surface.current.crossings,0);
 assert.ok(Object.values(actual.surface.current.handThighVertexGapMm).every(gap=>gap>15));
 const i=fit.skin.vertices.findIndex(p=>p[1]>1540);
 fit.skin.vertices[i][0]+=.001;
 assert.throws(()=>fit.portrait.verify(fit.skin),/Moved daughter/);
});

// The shared PNG encoder uses one unfiltered RGBA IDAT chunk per image.
function blueImage(buffer){
 const {width,height}=pngInfo(buffer);
 assert.equal(height,1448);
 assert.equal(buffer.subarray(37,41).toString(),'IDAT');
 const raw=inflateSync(buffer.subarray(41,41+buffer.readUInt32BE(33)));
 assert.equal(raw.length,(1+4*width)*height);
 let opaque=0,flat=0;
 for(let i=0;i<raw.length;i+=4*width+1){
  if(raw[i]!==0)throw Error('Unexpected PNG filter');
  for(let p=i+1;p<i+4*width+1;p+=4){
   if(!raw[p+3])continue;
   opaque++;
   if(raw[p]>raw[p+1]||raw[p+1]>raw[p+2])throw Error('Unexpected colour in the engineering material');
   if(raw[p]===55&&raw[p+1]===154&&raw[p+2]===220)flat++;
  }
 }
 assert.ok(opaque>80000&&flat>opaque*.55);
}

test('The archived page contains only source sheets and 32 blue overlays without meshes or live notes',{skip:!site},()=>{
 const page=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(page),proof.page);
 assert.doesNotMatch(page,/fetch\(|\.obj|"vertices"|\/notes/);
 const images=[...page.matchAll(/<image [^>]*?href="data:image\/png;base64,([^"]+)"/g)];
 assert.equal(images.length,34);
 for(const [i,m] of images.entries()){
  const b=Buffer.from(m[1],'base64');
  if(i<2)assert.equal(digest(b),proof.frame.source[i?'rear':'body']);
  else blueImage(b);
 }
});

test('Daughter stance switches initial and current cameras independently and enlarges the hand crop',{skip:!site},()=>{
 const page=readFileSync(join(site,'index.html'),'utf8');
 const label={},slots={},values={},layers=proof.order.map(summary=>({dataset:{summary}}));
 const card={dataset:{cell:'body-5'},textContent:'Left hand',querySelector(key){
  if(key==='small')return label;
  if(key==='use.overlay')return {setAttribute:(name,value)=>values[name]=value};
  return {cloneNode:()=>({})};
 }};
 const document={body:{style:{setProperty:(k,v)=>values[k]=v},classList:{toggle:(k,v)=>values[k]=v}},
  getElementById:key=>slots[key]??={dataset:{label:key}},querySelectorAll:key=>key==='[data-cell]'?[card]:layers};
 document.getElementById('opacity').value='56';
 runInNewContext(page.match(/<script>([\s\S]+)<\/script>/)[1],{document});
 for(const mode of proof.order){
  slots.raw.checked=['initial','camerasOnly'].includes(mode);
  slots.prior.checked=['initial','stanceOnly'].includes(mode);
  slots.raw.oninput();
  assert.equal(values.href,'#body-5-'+mode);
  assert.equal(label.textContent,'body-5-'+mode);
  assert.deepEqual(layers.filter(row=>!row.hidden).map(row=>row.dataset.summary),[mode]);
 }
 for(const opacity of [0,50,100]){
  slots.opacity.value=opacity;slots.opacity.oninput();assert.equal(values['--mix'],opacity/100);
 }
 slots.points.checked=true;slots.points.oninput();assert.equal(values.show,true);
 slots.zoom={replaceChildren:()=>values.zoom=true};
 slots.enlarged.showModal=()=>values.open=true;slots.enlarged.close=()=>values.open=false;
 card.onclick();assert.ok(values.open&&values.zoom);
 slots.close.onclick();assert.equal(values.open,false);
});

test('The frozen stance serves its own read-only page on loopback',{skip:!site},async()=>{
 const server=serveDaughterStance(site);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const url='http://127.0.0.1:'+server.address().port;
  const res=await fetch(url);
  assert.equal(res.status,200);assert.equal(digest(Buffer.from(await res.arrayBuffer())),proof.page);
  assert.equal((await fetch(url+'/notes')).status,404);
  assert.equal((await fetch(url,{method:'POST'})).status,403);
 }finally{server.close()}
});
