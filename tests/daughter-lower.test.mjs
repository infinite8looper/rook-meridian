import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {inflateSync} from 'node:zlib';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {daughterReport} from '../scripts/play/daughter-shirt-audit.mjs';
import {daughterArt} from '../scripts/play/daughter-measure.mjs';
import {lowerAudit} from '../scripts/play/daughter-lower-audit.mjs';
import {exportDaughterLower,serveDaughterLower} from '../scripts/play/daughter-lower-review.mjs';
import {daughterBoots,grooves} from '../scripts/play/daughter-boots.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {panelEdges} from '../scripts/play/cast-pattern.mjs';

const {ROOK_DONOR:donor,DAUGHTER_03:portrait,DAUGHTER_04:stance,DAUGHTER_05:shirt,DAUGHTER_06:site}=process.env;
const proof=daughterReport('lower-06'),old=daughterReport('shirt-05');
test('Daughter 06 preserves the standing form, upper garments and all eight cameras',()=>{
 assert.equal(proof.shirt,old.page);
 assert.equal(proof.stance,old.stance);
 assert.equal(proof.shape,old.geometry);
 assert.equal(proof.upper,old.mesh);
 assert.deepEqual(proof.source,old.source);
 for(const [key,hash] of Object.entries(proof.source))assert.equal(digest(readFileSync(join(daughterArt,key+'.png'))),hash);
 assert.equal(Object.keys(proof.views).length,8);
 for(const [k,m] of Object.entries(proof.views)){
  assert.deepEqual(m.camera,old.views[k].camera);
  for(const p of [m.jeans,m.boots]){
   assert.equal(p.samples,2*(p.rows[1]-p.rows[0]+1));
   assert.ok(p.meanPx<=(k.startsWith('rear')?18:p===m.jeans?5:9),k);
  }
 }
 for(const {rect:[sheet,x,y,w,h],samples,rgb} of Object.values(proof.swatches)){
  assert.ok(sheet==='body'||sheet==='rear');
  const info=pngInfo(readFileSync(join(daughterArt,sheet+'.png')));
  assert.ok(x>=0&&y>=0&&x+w<=info.width&&y+h<=info.height);
  assert.ok(samples>0&&samples<=w*h&&rgb.every(x=>x>0&&x<255));
 }
 assert.throws(()=>exportDaughterLower(null,null,null,null,daughterArt,''),/fresh 06/);
});

test('Denim and boots clear the jacket, hands, ankles and contact plane in the archived fit',()=>{
 const {shells,counts,cuts}=proof.structure;
 assert.deepEqual(shells.map(m=>[m.euler,m.loops.length]),[[-1,3],[1,1],[1,1]]);
 assert.deepEqual(cuts,{form:0,hands:0,upper:0,self:0,jeans:0,boots:0,ankle:0});
 assert.deepEqual(counts,{denim:1,leather:2,tongue:2,facing:4,eyelet:24,lace:12,cross:10,fly:1,brass:1,pocket:2,scoop:2,loop:2});
 const g=proof.spacingMm;
 assert.ok(g.waistForm>1&&g.waistKnit>.45&&g.heel>6&&g.ankle>6&&g.bootCuff>5);
 assert.ok(g.footAboveWelt>6&&g.knee>7&&g.leftHand>7&&g.rightHand>11);
 assert.equal(g.ground,0);
 assert.deepEqual(proof.turns.map(r=>r.yaw),Array.from({length:24},(_,i)=>15*i));
 assert.equal(Object.keys(proof.details).length,10);
 for(const row of [...proof.turns,...Object.values(proof.views),...Object.values(proof.details)])assert.equal(row.blue,0);
 for(const row of proof.turns)assert.ok(row.hand&&row.leather&&row.cloth);
});

test('Both continuous boot shells reach the floor on their heel and forefoot with a raised arch',()=>{
 const parts=daughterBoots();
 for(const m of parts.slice(0,2)){
  assert.equal(panelEdges(m).length,1);
  assert.equal(crossings(m,()=>true).hits.length,0);
  const ground=m.vertices.filter(([,y])=>y===0);
  assert.ok(ground.some(([,y,z])=>z< -30)&&ground.some(([,y,z])=>z>55));
  assert.ok(m.vertices.every(([,y,z])=>y>=0&&(Math.abs(z)>=8||y>=9)));
  assert.deepEqual(m.vertices.at(-1),[m.side*142,grooves(142,49),49]);
  const sole=new Set(m.triangles.slice(0,m.soleFaces).flat());
  const leather=new Set(m.triangles.slice(m.soleFaces).flat());
  assert.equal([...sole].filter(i=>leather.has(i)).length,144);
 }
});

test('Regenerate all pieces, strict crossing checks, spacing and materials from her own references',
 {skip:!donor||!portrait||!stance||!shirt},()=>{
 const {report,lower}=lowerAudit(donor,portrait,stance,shirt);
 const {details,page,turns,views,...expected}=proof;
 assert.deepEqual(report,{...expected,turns:[],views:{}});
 for(const m of lower)assert.ok(m.vertices.every(p=>p.every(Number.isFinite)),m.name);
});

test('The review embeds eight clothed comparisons, ten detail crops and 24 angles',{skip:!site},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),proof.page);
 assert.doesNotMatch(html,/fetch\(|\/notes|"vertices"|\.obj/);
 const images=[...html.matchAll(/<img alt="([^"]+)" src="data:image\/png;base64,([^"]+)"/g)];
 assert.equal(images.length,50);
 assert.equal(images.filter(m=>m[1]==='Painting').length,8);
 for(const [j,[,title,s]] of images.entries()){
  if(title==='Painting')continue;
  const bytes=Buffer.from(s,'base64'),{width:w,height:h}=pngInfo(bytes);
  if(j<16)assert.equal(h,812);
  if(j>=26)assert.equal(h,820);
  const img=inflateSync(bytes.subarray(41,41+bytes.readUInt32BE(33)));
  assert.equal(img.length,h*(w*4+1));
  let n=0;
  for(let y=0;y<h;y++)for(let p=1+y*(w*4+1);p<(y+1)*(w*4+1);p+=4){
   if(img[p+3]<255)continue;
   n++;
   if(img[p]===55&&img[p+1]===154&&img[p+2]===220)throw Error('Unexpected blue body sample in '+title);
  }
  assert.ok(n>32000,title);
 }
});

test('The local 06 controls blend and enlarge without a write endpoint',{skip:!site},async()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 const values={},slots={},tile={querySelector:()=>({textContent:'Boots',cloneNode:()=>({})})};
 const document={getElementById:id=>slots[id]??={},querySelectorAll:()=>[tile],
  body:{classList:{toggle:(k,v)=>values[k]=v},style:{setProperty:(k,v)=>values[k]=v}}};
 document.getElementById('mix').value=60;
 runInNewContext(html.match(/<script>([\s\S]+)<\/script>/)[1],{document});
 slots.overlay.checked=true;slots.overlay.oninput();assert.ok(!slots.mix.disabled);
 slots.mix.value=35;slots.mix.oninput();assert.equal(values['--mix'],.35);
 slots.detail={replaceChildren:()=>values.copy=true};
 slots.zoom={showModal:()=>values.open=true,close:()=>values.open=false};
 tile.onclick();assert.ok(values.open&&values.copy);assert.equal(slots.caption.textContent,'Boots');
 slots.close.onclick();assert.equal(values.open,false);
 const server=serveDaughterLower(site);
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
