import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {inflateSync} from 'node:zlib';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {daughterReport} from '../scripts/play/daughter-shirt-audit.mjs';
import {daughterArt} from '../scripts/play/daughter-measure.mjs';
import {daughterHandMaps} from '../scripts/play/daughter-hands-pigment.mjs';
import {handAudit} from '../scripts/play/daughter-hands-audit.mjs';
import {handCards,detailCards} from '../scripts/play/daughter-hands-render.mjs';
import {exportDaughterHands,serveDaughterHands} from '../scripts/play/daughter-hands-review.mjs';

const {ROOK_DONOR:donor,DAUGHTER_03:portrait,DAUGHTER_04:stance,DAUGHTER_05:shirt,
 DAUGHTER_06:lower,DAUGHTER_07:site}=process.env;
const proof=daughterReport('hands-07'),base=daughterReport('lower-06');
test('Daughter 07 keeps the same 04 form, outfit and eight standing cameras',()=>{
 for(const key of ['shape','upper','lower','shirt','stance','source'])assert.deepEqual(proof[key],base[key]);
 assert.equal(proof.jeans,base.page);
 assert.deepEqual(Object.keys(proof.views),handCards.map(card=>card.id));
 assert.equal(new Set(handCards.map(card=>card.view)).size,8);
 for(const {id,view} of handCards){
  const v=proof.views[id],rear=view.startsWith('rear');
  assert.deepEqual(v.camera,base.views[view].camera);
  assert.deepEqual(v.rectangle.slice(2),rear?[152,204]:[76,102]);
  assert.equal(v.marks,id==='body-2-left'?0:20);
  assert.equal(v.samples.blue,0);
  assert.ok(v.samples.hand>20000&&v.samples.sleeve>10000);
  assert.equal(Object.keys(v.byDigit).length,5);
  if(v.marks)assert.ok(v.meanPx>0&&v.meanPx<(rear?26:3.5),id);
  else assert.deepEqual([v.meanPx,...Object.values(v.byDigit)],[null,null,null,null,null,null]);
 }
 assert.throws(()=>exportDaughterHands(null,null,null,null,null,daughterArt,''),/fresh 07/);
});

test('Hand, cuff and nail colours use nine masked daughter-01 swatches',()=>{
 for(const [file,hash] of Object.entries(proof.source))assert.equal(digest(readFileSync(join(daughterArt,file+'.png'))),hash);
 const maps=daughterHandMaps();
 assert.equal(Object.keys(maps).length,9);
 for(const [key,m] of Object.entries(maps)){
  const [sheet,x,y,w,h]=m.rect;
  const info=pngInfo(readFileSync(join(daughterArt,sheet+'.png')));
  assert.ok(['body','rear'].includes(sheet)&&x>=0&&y>=0&&x+w<=info.width&&y+h<=info.height);
  assert.ok(m.count>0&&m.count<=w*h);
  assert.deepEqual(proof.swatches[key],{rect:m.rect,samples:m.count,rgb:m.base.map(n=>+n.toFixed(3))});
 }
 assert.equal(maps.rightNail.count,12);
 assert.equal(maps.leftNail.count,15);
 for(const key of ['left','right'])assert.ok(maps[key].base[0]>maps.crease.base[0]&&maps[key].base[0]<maps[key+'Nail'].base[0]);
});

test('Each fitted plate has one rounded rim and appears on the correct visible hand',()=>{
 assert.deepEqual(proof.cuts,{skin:0,clothes:0,otherNail:0,self:0});
 assert.equal(new Set(proof.plates.map(m=>m.finger)).size,10);
 assert.equal(proof.plates.length,10);
 for(const m of proof.plates){
  const [side,digit]=m.finger.split('-');
  assert.ok(['left','right'].includes(side)&&['thumb','index','middle','ring','pinky'].includes(digit));
  assert.deepEqual(m.edges,[32]);
  assert.equal(m.vertices-(m.faces+32)/2,1);
  assert.ok(m.widthMm>4&&m.widthMm<8&&m.lengthMm>3&&m.lengthMm<8);
  assert.ok(m.liftMm[0]>.05&&m.liftMm[1]<.35);
  assert.ok(proof.details[side+'-nails'].samples.nails[m.finger]>300);
 }
 assert.equal(proof.occlusion.samples,42);
 for(const side of ['right','left']){
  const {fingers,palm,cuff}=proof.occlusion[side];
  assert.ok(fingers.peak>.48&&fingers.count>4000);
  assert.ok(cuff.mean>palm.mean+.2&&cuff.mean<.8);
 }
 assert.deepEqual(Object.keys(proof.details),detailCards().map(c=>c.id));
 for(const {samples:s} of Object.values(proof.details))assert.ok(s.blue===0&&s.hand>100000&&s.contact>10000&&s.contact<s.hand);
});

test('Rebuild the 04–06 fit, plates, contact field and native finger errors',
 {skip:!donor||!portrait||!stance||!shirt||!lower},()=>{
 const {report,nails,skin,field}=handAudit(donor,portrait,stance,shirt,lower);
 const {page,details,...expected}=structuredClone(proof);
 for(const view of Object.values(expected.views))delete view.samples;
 assert.deepEqual(report,{...expected,details:{}});
 for(const m of nails){
  assert.ok(m.vertices.every(p=>p.every(Number.isFinite)));
  assert.ok(m.vertices.every(p=>Math.hypot(...p.map((x,i)=>x-skin.digits[m.name][3][i]))<16));
 }
 for(const cells of field.bins)assert.ok(cells.every(x=>x>=0&&x<=1));
});

test('Fourteen clothed pairs and sixteen details have distinct contact passes and no visible blue form',{skip:!site},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),proof.page);
 assert.doesNotMatch(html,/fetch\(|\/notes|"vertices"|\.obj/);
 const images=[...html.matchAll(/<img alt="([^"]+)" src="data:image\/png;base64,([^"]+)"/g)];
 assert.equal(images.length,74);
 assert.equal(images.filter(m=>m[1]==='Painting').length,14);
 let shaded;
 for(const [,title,s] of images){
  const bytes=Buffer.from(s,'base64'),{width:w,height:h}=pngInfo(bytes);
  if(title==='Painting'){assert.equal(w/h,76/102);continue}
  assert.ok((w===456&&h===612)||(w===448&&h===570)||(w===620&&h===420));
  const raw=inflateSync(bytes.subarray(41,41+bytes.readUInt32BE(33)));
  assert.equal(raw.length,h*(w*4+1));
  if(title==='Contact shade')shaded=raw;
  else{assert.equal(raw.length,shaded.length);assert.ok(!raw.equals(shaded))}
  let opaque=0;
  for(let y=0;y<h;y++)for(let p=1+y*(w*4+1);p<(y+1)*(w*4+1);p+=4){
   if(raw[p+3]<255)continue;
   opaque++;
   assert.ok(raw[p]!==55||raw[p+1]!==154||raw[p+2]!==220);
  }
  assert.ok(opaque>30000);
 }
});

test('07 controls blend both passes and serve the pinned sheet read-only on loopback',{skip:!site},async()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 const values={},slots={},tile={querySelector:()=>({textContent:'Nail review',cloneNode:()=>({})})};
 const document={getElementById:id=>slots[id]??={},querySelectorAll:()=>[tile],
  body:{classList:{toggle:(k,v)=>values[k]=v},style:{setProperty:(k,v)=>values[k]=v}}};
 document.getElementById('mix').value=60;
 document.getElementById('shade').checked=true;
 runInNewContext(html.match(/<script>([\s\S]+)<\/script>/)[1],{document});
 assert.equal(values.plain,false);assert.equal(slots.mix.disabled,true);
 slots.overlay.checked=true;slots.overlay.oninput();
 slots.mix.value=35;slots.mix.oninput();
 slots.shade.checked=false;slots.shade.oninput();
 assert.ok(!slots.mix.disabled&&values.plain&&values.overlay);
 assert.equal(values['--mix'],.35);
 slots.detail={replaceChildren:()=>values.copy=true};
 slots.zoom={showModal:()=>values.open=true,close:()=>values.open=false};
 tile.onclick();assert.ok(values.open&&values.copy);assert.equal(slots.caption.textContent,'Nail review');
 slots.close.onclick();assert.equal(values.open,false);
 const server=serveDaughterHands(site);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const url='http://127.0.0.1:'+server.address().port;
  const response=await fetch(url);
  assert.equal(digest(Buffer.from(await response.arrayBuffer())),proof.page);
  assert.equal((await fetch(url+'/index.html',{method:'HEAD'})).status,200);
  assert.equal((await fetch(url+'/notes')).status,404);
  assert.equal((await fetch(url,{method:'POST'})).status,403);
 }finally{server.close()}
});
