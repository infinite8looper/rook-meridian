import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {png} from '../scripts/play/cast-png.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {fatherArt} from '../scripts/play/father-measure.mjs';
import {prepareFatherStance} from '../scripts/play/father-stance-review.mjs';
import {fatherHandsRig,fatherCrops,fatherPair,fatherTurn} from '../scripts/play/father-hands-render.mjs';
import {fatherTips,fatherSamples,fatherWaist} from '../scripts/play/father-hands-audit.mjs';
import {exportFatherHands,serveFatherHands} from '../scripts/play/father-hands-review.mjs';

const read=id=>JSON.parse(readFileSync(join(fatherArt,'../father-'+id+'.json')));
const {ROOK_DONOR:donor,FATHER_PORTRAIT:portrait,FATHER_HANDS:site}=process.env;
const report=read('hands-07');

test('Father 07 uses the original cameras, frozen body and garments, and native painting pixels',()=>{
 const {base,results,collar,swatches}=report;
 const upper=read('shirt-05'),lower=read('lower-06');
 assert.equal(report.actor,'father');
 assert.equal(report.revision,7);
 assert.equal(base.prior,lower.page);
 assert.equal(base.lower,lower.mesh);
 assert.equal(base.shirt,upper.mesh);
 for(const [k,v] of Object.entries(lower.base))assert.deepEqual(base[k],v);
 assert.deepEqual(base.sources,upper.sources);
 assert.equal(results.length,14);
 assert.equal(new Set(results.map(r=>r.id+r.side)).size,14);
 assert.equal(new Set(collar.map(r=>r.id)).size,14);
 assert.equal(Object.keys(swatches).length,23);
 assert.equal(swatches.rightNail.count,16);
 assert.equal(swatches.leftNail.count,13);
 const {rects}=JSON.parse(readFileSync(join(fatherArt,'reference.json')));
 const sheets=readShirtArt(fatherArt,['face','body','rear']);
 for(const r of [...results,...collar]){
  const [sheet,index]=r.id.split('-'),[u,v,w,h]=rects[sheet][index-1];
  const [x,y,a,b]=r.box,art=sheets[sheet];
  assert.ok(x>=0&&y>=0&&x+a<=w&&y+b<=h);
  const pixels=Buffer.alloc(a*b*4);
  for(let j=0;j<b;j++)for(let i=0;i<a;i++){
   const source=4*((v+y+j)*art.w+(u+x+i));
   pixels.writeUInt32BE(art.pixels.readUInt32BE(source),4*(j*a+i));
  }
  assert.equal(digest(png(pixels,a,b)),r.painting,r.id);
  assert.equal(r.w*b,r.h*a);
  assert.equal(r.samples.blue,0);
  assert.ok(r.samples.coat>0);
  if(r.side)assert.ok(r.samples.hand>0);
 }
});

test('Father 07 separates partial observations and preserves native tip errors',()=>{
 assert.deepEqual(report.results.filter(r=>r.partial).map(r=>[r.id,r.side,r.tips.length]),
  [['rear-1','left',0],['rear-2','right',5]]);
 for(const [group,n] of [['body',50],['rear',15]]){
  const rows=report.results.filter(r=>r.id.startsWith(group));
  const tips=rows.flatMap(r=>r.tips);
  assert.equal(tips.length,n);
  assert.equal(report.errors[group].tips,n);
  for(const {joint,detected,px} of tips){
   const d=Math.hypot(...detected.map((x,i)=>x-joint[i]));
   assert.ok(Math.abs(d-px)<.002);
  }
  const mean=tips.reduce((s,t)=>s+t.px,0)/n;
  assert.ok(Math.abs(report.errors[group].meanPx-mean)<.001);
  assert.equal(report.errors[group].maxPx,Math.max(...tips.map(t=>t.px)));
 }
});

test('Father 07 covers the throat and waist and shows all ten nail plates without crossings',()=>{
 const {contacts:{cloth,plates},detail,nails,turns}=report;
 assert.equal(plates.count,10);
 assert.equal(plates.crossings,0);
 assert.ok(plates.triangles>nails.reduce((s,t)=>s+t.triangles,0));
 assert.deepEqual([cloth.body,cloth.self,cloth.betweenLayers],[0,0,0]);
 assert.ok(cloth.attachment>0);
 const visible=Object.assign({},...detail.map(d=>d.samples.nails));
 assert.equal(Object.keys(visible).length,10);
 for(const {key,widthMm,lengthMm} of nails){
  assert.ok(visible[key]>300,key);
  assert.ok(widthMm>4&&lengthMm>4);
 }
 assert.deepEqual(turns.map(t=>t.angle),Array.from({length:24},(_,i)=>15*i));
 for(const key of ['collar','right','left'])assert.equal(new Set(turns.map(t=>t[key].png)).size,24);
 for(const t of turns){
  for(const key of ['collar','right','left']){
   const s=t[key].samples;
   assert.equal(s.blue+s.gaps+s.edge,0,key+' '+t.angle);
   assert.ok(s.coat>0);
   if(key!=='collar')assert.ok(s.hand>10000);
  }
  assert.equal(t.waist.blue+t.waist.unexpected,0);
  assert.ok(t.waist.coat&&t.waist.denim&&t.waist.hand);
 }
 assert.ok(turns[0].waist.shirt>0);
 assert.equal(turns[12].waist.shirt,0);
});

test('Father 07 replays joint measurements and representative closeups without writing a site',
 {skip:(!donor||!portrait)&&'Set ROOK_DONOR and FATHER_PORTRAIT'},()=>{
 const fit=prepareFatherStance(donor),rig=fatherHandsRig(fit,portrait),crops=fatherCrops(rig);
 assert.deepEqual(rig.base,report.base);
 assert.equal(rig.model.slice(0,4).reduce((s,m)=>s+m.triangles.length,0),fit.skin.triangles.length);
 for(const r of report.results)assert.deepEqual(fatherTips(fit,r.id,r.side),r.tips);
 for(const r of [report.results[0],report.results.at(-1),report.collar.at(-2)]){
  const samples={};
  const {pixels,w,h}=fatherPair(rig,r.side?crops.hands:crops.neck,r.id,r.box,fatherSamples(samples));
  assert.deepEqual(samples,r.samples);
  assert.equal(digest(png(pixels,w,h)),r.png);
 }
 for(const t of [report.turns[3],report.turns[12]]){
  assert.deepEqual(fatherWaist(rig,crops.hands,t.angle),t.waist);
  const {pixels,w,h}=fatherTurn(rig,crops.neck,t.angle,null);
  assert.equal(digest(png(pixels,w,h)),t.collar.png);
 }
});

test('Father 07 read-only viewer matches each recorded PNG and supports opacity and tip markers',
 {skip:!site&&'Set FATHER_HANDS'},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.throws(()=>exportFatherHands(null,null,site,'unused'),/new destinations/);
 assert.doesNotMatch(html,/"vertices"|"triangles"|fetch\(|\.obj/);
 const expected=[...report.results,...report.collar.slice(8),...report.collar.slice(0,8)]
  .flatMap(r=>[r.painting,r.painting,r.png]);
 for(const r of report.detail)expected.push(r.png);
 for(const t of report.turns)expected.push(t.right.png,t.left.png,t.collar.png);
 const hashes=Array.from(html.matchAll(/data:image\/png;base64,([\w+/=]+)/g),m=>pngInfo(Buffer.from(m[1],'base64')).hash);
 assert.deepEqual(hashes,expected);
 const ui={mix:{value:'100'},tips:{checked:false},strength:{}},state={};
 const document={getElementById:id=>ui[id],body:{
  classList:{toggle:(k,v)=>state[k]=v},style:{setProperty:(k,v)=>state[k]=v}}};
 runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document});
 assert.equal(state.marks,false);
 ui.mix.value='47';ui.mix.oninput();ui.tips.checked=true;ui.tips.onchange();
 assert.deepEqual(state,{'--opacity':.47,marks:true});
 assert.equal(ui.strength.textContent,'47%');
 const server=serveFatherHands(site);
 server.address=()=>({port:9146});
 function status(method,url,host='127.0.0.1:9146'){
  const response={writeHead(code){this.code=code;return this},end(){}};
  server.emit('request',{method,url,headers:{host}},response);
  return response.code;
 }
 assert.equal(status('GET','/'),200);
 assert.equal(status('HEAD','/index.html'),200);
 assert.equal(status('POST','/'),403);
 assert.equal(status('GET','/','example.test'),403);
 assert.equal(status('GET','/mesh'),404);
});
