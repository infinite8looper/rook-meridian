import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {once} from 'node:events';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {patientArt} from '../scripts/play/patient-measure.mjs';
import {patientShirt} from '../scripts/play/patient-shirt.mjs';
import {patientLower} from '../scripts/play/patient-lower.mjs';
import {preparePatientStance} from '../scripts/play/patient-stance.mjs';
import {patientNails} from '../scripts/play/patient-nails.mjs';
import {patientHandMaps} from '../scripts/play/patient-hand-pigment.mjs';
import {handMeasurements,nailChecks} from '../scripts/play/patient-hand-audit.mjs';
import {handBase,servePatientHands,exportPatientHands} from '../scripts/play/patient-hand-review.mjs';

const fixture=id=>JSON.parse(readFileSync(join(patientArt,'../patient-'+id+'.json')));
const r=fixture('hands-07'),lower=fixture('lower-06');
const {ROOK_DONOR:donor,PATIENT_PORTRAIT:portrait,PATIENT_HANDS:site}=process.env;

test('patient 07 preserves both outfits, the 04 standing mesh, cameras, paintings and 03 portrait',()=>{
 assert.equal(r.base.head,fixture('portrait-03').page);
 assert.equal(r.base.stance,fixture('stance-04').page);
 assert.equal(r.base.geometry,lower.base.geometry);
 assert.deepEqual(r.base.cameras,lower.base.cameras);
 assert.equal(r.base.upper,digest(JSON.stringify(patientShirt())));
 assert.equal(r.base.lower,digest(JSON.stringify(patientLower())));
 for(const [name,hash] of Object.entries(r.base.sources))
  assert.equal(hash,digest(readFileSync(join(patientArt,name+'.png'))));
 assert.equal(Object.keys(r.swatches).length,18);
 assert.ok(Object.values(r.swatches).every(n=>n>=20));
});

test('patient 07 keeps every nail seated at its own fingertip and clear of clothing',()=>{
 assert.equal(Object.keys(r.checks.report).length,10);
 for(const [name,m] of Object.entries(r.checks.report)){
  assert.ok(m.chainCosine>.97&&m.bedToTipMm<16);
  assert.equal(m.shape.euler,1);
  assert.deepEqual(m.shape.loops,[36]);
  assert.ok(m.bedCrossings>0);
  assert.ok(Math.abs(m.axialOffsetMm)<1.3);
  assert.ok(r.detail[name.split('-')[0]].nails.nails[name]>200);
 }
 assert.deepEqual(r.checks.failures,{self:0,otherNail:0,clothing:0,remoteSkin:0});
 assert.ok(r.checks.minGap.mm>8);
 for(const d of Object.values(r.detail)){
  assert.deepEqual(d.base.nails,{});
  assert.notEqual(d.base.image,d.nails.image);
  assert.equal(d.base.clipped+d.nails.clipped,0);
 }
});

test('patient 07 records two partial palms, both hands per turn and all original cameras',()=>{
 assert.equal(Object.keys(r.collar).length,8);
 assert.deepEqual(Object.keys(r.collar),Object.keys(r.results));
 const hands=Object.values(r.results).flatMap(v=>Object.values(v));
 assert.equal(hands.length,14);
 assert.equal(hands.filter(m=>m.partial).length,2);
 assert.ok(r.results['rear-1'].left.partial&&r.results['rear-2'].right.partial);
 assert.equal(r.summary.body.tips,50);assert.equal(r.summary.rear.tips,10);
 assert.ok(r.summary.body.surfaceMean<3.8&&r.summary.rear.surfaceMean<8);
 for(const m of hands){
  assert.equal(m.joints.length,m.partial?0:21);
  assert.equal(m.tips.length,m.partial?0:5);
  for(const [id,x,y,u,v,error,joint,gap] of m.tips){
   assert.ok(id%4===0&&Math.abs(Math.hypot(x-u,y-v)-error)<.002);
   assert.ok(Number.isFinite(joint)&&(gap===null||Number.isFinite(gap)));
  }
 }
 assert.deepEqual(r.turns.map(t=>t.angle),Array.from({length:24},(_,i)=>i*15));
 const turned=r.turns.flatMap(t=>[t.right,t.left]);
 assert.equal(new Set(turned.map(m=>m.image)).size,48);
 for(const m of [...turned,...hands]){
  assert.equal(m.clipped,0);assert.equal(m.blue,0);
  assert.ok(m.hand>5000&&m.sleeve>0);
  assert.ok(m.meanRGB[0]>m.meanRGB[1]&&m.meanRGB[1]>m.meanRGB[2]);
 }
});

test('regenerate patient nail fitting, clearances, digit projections and both hands’ swatches',
 {skip:!donor||!portrait},()=>{
 const fit=preparePatientStance(donor);
 const {base,upper,lower}=handBase(fit,portrait);
 assert.deepEqual(base,r.base);
 const nails=patientNails(fit.skin),audit=nailChecks(fit.skin,nails,upper,lower);
 assert.deepEqual(audit,r.checks);
 const {results,summary}=handMeasurements(fit,audit);
 assert.deepEqual(summary,r.summary);
 for(const [id,sides] of Object.entries(results))for(const [side,m] of Object.entries(sides)){
  const frozen=r.results[id][side];
  assert.deepEqual(frozen.joints,m.joints);
  assert.deepEqual(frozen.tips.map(row=>row.slice(0,7)),m.tips);
 }
 const maps=patientHandMaps(readShirtArt(patientArt),fit.views);
 assert.deepEqual(Object.fromEntries(Object.entries(maps).map(([k,v])=>[k,v.count])),r.swatches);
 for(const part of ['Wrist','Thumb','Nail']){
  const l=maps['left'+part],q=maps['right'+part];
  assert.ok(l.distance.every((d,i)=>d||q.distance[i]));
 }
});

test('patient 07 fingertip overlay controls, comparison images and read-only archive',{skip:!site},async t=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),r.page);
 assert.throws(()=>exportPatientHands(null,null,site,null),/fresh/);
 assert.doesNotMatch(html,/"vertices"|"triangles"|\.obj|fetch\(/);
 const images=[...html.matchAll(/data:image\/png;base64,([\w+/=]+)/g)].map(m=>Buffer.from(m[1],'base64'));
 assert.equal(images.length,96);
 assert.equal(html.match(/<circle /g).length,120);
 const hollow=Object.values(r.results).flatMap(v=>Object.values(v)).flatMap(m=>m.tips)
  .filter(t=>t[7]===null||t[7]>2.5).length;
 assert.equal(html.match(/style="fill:none/g)?.length??0,hollow);
 for(let i=0;i<28;i+=2){
  const ref=pngInfo(images[i]),model=pngInfo(images[i+1]),scale=ref.width===102?3:2;
  assert.equal(model.width,ref.width*scale);assert.equal(model.height,ref.height*scale);
 }
 const ui={overlay:{},amount:{value:'50'},large:{},tips:{}},state={},output={};
 const document={getElementById:id=>ui[id],querySelector:()=>output,body:{
  classList:{toggle:(key,value)=>state[key]=value},style:{setProperty:(k,v)=>state[k]=v}}};
 runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document});
 for(const value of [0,50,100]){
  ui.amount.value=String(value);ui.amount.oninput();
  assert.equal(output.textContent,value+'%');
  assert.equal(state['--mix'],value/100);
  assert.ok(state.overlay);
 }
 ui.large.checked=true;ui.large.oninput();assert.ok(state.large);
 ui.tips.checked=true;ui.tips.oninput();assert.ok(state.tips);
 ui.overlay.checked=false;ui.overlay.oninput();assert.equal(state.overlay,false);
 const server=servePatientHands(site);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal(digest(await (await fetch(url)).text()),r.page);
 assert.equal((await fetch(url+'/index.html',{method:'HEAD'})).status,200);
 assert.equal((await fetch(url+'/notes')).status,404);
 assert.equal((await fetch(url+'/body.obj')).status,404);
 assert.equal((await fetch(url,{method:'POST'})).status,403);
});
