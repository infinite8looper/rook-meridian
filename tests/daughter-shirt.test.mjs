import {test} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {runInNewContext} from 'node:vm';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {daughterArt} from '../scripts/play/daughter-measure.mjs';
import {daughterReport,auditDaughterShirt} from '../scripts/play/daughter-shirt-audit.mjs';
import {exportDaughterShirt,serveDaughterShirt} from '../scripts/play/daughter-shirt-review.mjs';

const {ROOK_DONOR:donor,DAUGHTER_03:portrait,DAUGHTER_04:standing,DAUGHTER_05:site}=process.env;
const proof=daughterReport('shirt-05'),old=daughterReport('stance-04');

test('Daughter 05 retains her 04 geometry and uses only her own painted material samples',()=>{
 assert.equal(proof.stance,old.page);
 assert.equal(proof.geometry,old.mesh.geometry);
 assert.deepEqual(proof.source,old.frame.source);
 for(const [k,hash] of Object.entries(proof.source))assert.equal(digest(readFileSync(join(daughterArt,k+'.png'))),hash);
 for(const [name,{rgb:[r,g,b],samples,sheetRect:[sheet,x,y,w,h]}] of Object.entries(proof.pigment)){
  const {width,height}=pngInfo(readFileSync(join(daughterArt,sheet+'.png')));
  assert.ok(samples&&samples<=w*h&&x>=0&&y>=0&&x+w<=width&&y+h<=height);
  if(['knit','rib','waist'].includes(name))assert.ok(r>g&&g>b);
  else if(name!=='stud')assert.ok(b>g&&g>r);
 }
 assert.throws(()=>exportDaughterShirt('',null,null,daughterArt,''),/new 05/);
});

test('Daughter 05 has separate nested surfaces and fourteen seated snaps',()=>{
 const {boundaries,cuts,handVertexDistances}=proof.structure;
 assert.deepEqual(boundaries.slice(0,4).map(m=>[m.loops.length,m.euler]),[[4,-2],[3,-1],[1,1],[2,0]]);
 assert.deepEqual(cuts,{body:0,knitSelf:0,knitToCoat:0,raincoat:0});
 for(const hand of Object.values(handVertexDistances)){
  assert.ok(hand.samples>6000&&hand.knitMm>12&&hand.coatMm>4);
 }
 assert.ok(proof.hairAboveCoatMm>5);
 assert.equal(proof.snaps.marks.length,14);
 assert.ok(proof.snaps.meanPx<2.1);
 assert.equal(Object.keys(proof.views).length,8);
 assert.deepEqual(proof.turns.map(m=>m.yaw),Array.from({length:24},(_,i)=>15*i));
 for(const frame of [...Object.values(proof.views),...proof.turns]){
  assert.equal(frame.bodyThroughCoat,0);assert.equal(frame.bodyThroughKnit,0);
  assert.equal(frame.knitOutsideOpening,0);
 }
 assert.ok(proof.turns[0].openWaist>0&&proof.turns[0].openKnit>1000);
 for(const i of [6,12,18])assert.equal(proof.turns[i].openKnit+proof.turns[i].openWaist,0);
 for(const [id,{edges}] of Object.entries(proof.views)){
  assert.ok(edges.meanPx<(id.startsWith('rear')?25:5),id);
  assert.equal(edges.samples,2*(edges.rows[1]-edges.rows[0]+1));
 }
});

test('Reconstruct the fixed blue form and retest strict garment crossings',{skip:!donor||!portrait||!standing},()=>{
 const {report,parts,form}=auditDaughterShirt(donor,portrait,standing);
 const {page,views,turns,...fixed}=proof;
 assert.deepEqual({...report,views,turns},{...fixed,views,turns});
 assert.ok(form.every(m=>['body','hair'].includes(m.kind)));
 for(const m of parts)assert.ok(m.vertices.every(p=>p.every(Number.isFinite)));
});

test('The 05 review has eight reference crops and both clothed modes in every view and turn',{skip:!site},()=>{
 const page=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(page),proof.page);
 assert.doesNotMatch(page,/fetch\(|\/notes|"vertices"|\.obj/);
 const images=[...page.matchAll(/<img class="(art|raincoat|sweater)" [^>]*src="data:image\/png;base64,([^"]+)"/g)];
 assert.equal(images.length,72);
 assert.equal(images.filter(m=>m[1]==='art').length,8);
 for(const [j,[,mode,s]] of images.entries()){
  if(mode==='art')continue;
  const image=Buffer.from(s,'base64'),{width,height}=pngInfo(image);
  assert.equal(height,j<24?676:516);
  const rgba=inflateSync(image.subarray(41,41+image.readUInt32BE(33)));
  assert.equal(rgba.length,height*(4*width+1));
  let flat=0,knit=0,coat=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const i=(1+4*width)*y+4*x+1,r=rgba[i],g=rgba[i+1],b=rgba[i+2];
   if(!rgba[i+3])continue;
   if(r===55&&g===154&&b===220)flat++;
   if(y<height*.8&&r>g&&g>1.4*b)knit++;
   if(y>height*.22&&y<height*.66&&b>g&&g>r&&b<190)coat++;
  }
  assert.ok(flat>500);
  assert.ok(mode==='sweater'?knit>14000:coat>12000);
 }
});

test('The archived 05 controls change layers, blend and enlarge locally',{skip:!site},()=>{
 const page=readFileSync(join(site,'index.html'),'utf8'),values={},slots={};
 const tile={querySelector:()=>({textContent:'Right profile',cloneNode:()=>({})})};
 const document={getElementById:id=>slots[id]??={},querySelectorAll:()=>[tile],
  body:{classList:{toggle:(k,v)=>values[k]=v},style:{setProperty:(k,v)=>values[k]=v}}};
 document.getElementById('mix').value=60;
 runInNewContext(page.match(/<script>([\s\S]+)<\/script>/)[1],{document});
 for(const enabled of [true,false]){
  slots.knit.checked=enabled;slots.knit.oninput();assert.equal(values.inner,enabled);
  slots.overlay.checked=enabled;slots.overlay.oninput();assert.equal(slots.mix.disabled,!enabled);
  slots.mix.value=enabled?39:100;slots.mix.oninput();assert.equal(values['--mix'],slots.mix.value/100);
 }
 slots.detail={replaceChildren:()=>values.copy=true};
 slots.zoom={showModal:()=>values.open=true,close:()=>values.open=false};
 tile.onclick();assert.ok(values.open&&values.copy);assert.equal(slots.caption.textContent,'Right profile');
 slots.close.onclick();assert.equal(values.open,false);
});

test('05 serves the frozen page and denies writing or access to any other resource',{skip:!site},async()=>{
 const server=serveDaughterShirt(site);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const url='http://127.0.0.1:'+server.address().port;
  const result=await fetch(url);
  assert.equal(digest(Buffer.from(await result.arrayBuffer())),proof.page);
  assert.equal((await fetch(url+'/index.html',{method:'HEAD'})).status,200);
  assert.equal((await fetch(url+'/notes')).status,404);
  assert.equal((await fetch(url,{method:'POST'})).status,403);
 }finally{server.close()}
});
