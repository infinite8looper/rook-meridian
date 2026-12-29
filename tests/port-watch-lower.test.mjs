import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';
import {prepareLower,exportLower} from '../scripts/play/port-watch-lower-review.mjs';
import {lowerCheck} from '../scripts/play/port-watch-lower-audit.mjs';
import {topology} from '../scripts/play/port-watch-shirt-audit.mjs';

const read=id=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/port-watch-'+id+'.json',import.meta.url)));
const prior=read('shirt-05'),record=read('lower-06');
const {ROOK_DONOR:donor,PORT_WATCH_05:shirt,PORT_WATCH_06:site}=process.env;

test('Port watch 06 checks both boots, trouser leg openings, tread contact and hand spacing',()=>{
 const {shell,cuts,samples,groundMm,contacts,footAboveSoleMm}=record.clearance;
 assert.deepEqual(record.inputs,{body:prior.inputs.geometry,shirt:prior.page,coat:prior.mesh,
  stance:read('stance-04').page,portrait:read('portrait-03').page});
 assert.deepEqual(shell.map(m=>m.euler),[-1,0,0,2,2]);
 assert.deepEqual(shell.map(m=>m.rings.length),[3,2,2,0,0]);
 assert.deepEqual(cuts,{body:0,hands:0,coat:0,self:0,feet:0,cuff:0});
 assert.ok(samples.waist>2.5&&samples.waistUnderCoat>3);
 assert.ok(samples.leftHandVertex>9&&samples.rightHandVertex>9);
 assert.ok(samples.ankle>4&&samples.heel>4&&samples.ankleUnderCuff>3.5);
 assert.equal(groundMm,0);
 assert.ok(footAboveSoleMm>5);
 assert.deepEqual(contacts,[14,14]);
});
test('Port watch lower fit retains the original rear material source, eight camera pairs and separate boot errors',()=>{
 assert.equal(record.clearance.sewn.self,0);
 assert.ok(record.clearance.shell.every(t=>t.connected&&!t.pinches));
 assert.ok(record.turns.every(row=>!row.missing));
 for(const swatch of Object.values(record.pigment)){
  assert.match(swatch.name,/^(body-4|body-1|body-3|rear-1)$/);
  assert.ok(swatch.count>0&&swatch.count<=swatch.rect[2]*swatch.rect[3]);
 }
 assert.ok(record.pigment.eyelet.mean[0]>record.pigment.leather.mean[0]+30);
 assert.deepEqual(Object.keys(record.results),Object.keys(prior.results));
 for(const [id,v] of Object.entries(record.results)){
  const rear=id.startsWith('rear-');
  assert.ok(v.meanPx>0&&v.meanPx<(rear?17:id==='body-2'?6:id==='body-6'?4.3:3),id);
  assert.ok(record.footwear[id].meanPx<(rear?23:9),id);
  assert.ok(record.footwear[id].rows[0]>v.rows[0]);
  assert.ok(record.footwear[id].samples>40);
  const boot=record.footwear[id];
  assert.equal(boot.offset,boot.bottom-boot.painted);
  assert.ok(Math.abs(boot.offset)<=(rear?18:10));
 }
 assert.equal(record.turns.length,30);
 assert.deepEqual(record.turns.slice(0,24).map(t=>t.yaw),Array.from({length:24},(_,i)=>15*i));
 assert.equal(new Set(record.turns.map(t=>t.render)).size,30);
 assert.equal(record.turns.at(-1).pitch,-90);
});

test('Port watch lower fit reproduces from the original donor, measurements and 05 coat',{skip:!(donor&&shirt)},()=>{
 const {parts,skin,coat,atlas}=prepareLower(donor,shirt);
 assert.equal(parts.length,record.parts);
 assert.equal(digest(JSON.stringify(parts)),record.mesh);
 assert.deepEqual(atlas.swatches,record.pigment);
 assert.equal(parts.filter(m=>m.name==='Eyelet').length,36);
 assert.equal(parts.filter(m=>m.name==='Cross lace').length,32);
 assert.equal(parts.filter(m=>m.name.endsWith('Slash pocket')).length,2);
 for(const m of parts.filter(p=>p.kind==='eyelet')){
  const shape=topology(m);
  assert.equal(shape.euler,0);
  assert.deepEqual(shape.rings,[]);
  assert.ok(shape.connected&&!shape.pinches);
 }
 for(const k of ['Back flap','Turned hem','Bellows pocket','Pocket lid','Knee overlay','Fly fastening','Backstay','Eyestay','Round cap','Heel block','Forefoot lug'])
  assert.ok(parts.some(m=>m.name.endsWith(k)),k);
 for(const sign of [1,-1]){
  for(const name of ['Forefoot lug','Heel block']){
   const points=parts.filter(m=>m.name===name&&sign*m.vertices[0][0]>0).flatMap(m=>m.vertices);
   assert.equal(Math.min(...points.map(p=>p[1])),0);
  }
  assert.ok(parts.some(m=>m.name==='Backstay'&&m.vertices[0][0]*sign>0));
 }
 assert.deepEqual(lowerCheck(skin,coat,parts),record.clearance);
});

test('Port watch 06 archived page serves only the frozen comparison',{skip:!site},async t=>{
 const page=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(page),record.page);
 const images=[...page.matchAll(/data:image\/png;base64,([^"]+)/g)].map(m=>pngInfo(Buffer.from(m[1],'base64')));
 assert.equal(images.length,46);
 for(let i=0;i<16;i+=2){
  assert.equal(images[i].width*2,images[i+1].width);
  assert.equal(images[i].height*2,images[i+1].height);
 }
 for(const [i,{w,h}] of record.turns.entries())assert.deepEqual([images[16+i].width,images[16+i].height],[w,h]);
 assert.throws(()=>exportLower(null,null,site,null),/fresh/);
 const server=stanceServer(site,record);
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal(digest(await (await fetch(url)).text()),record.page);
 assert.equal((await fetch(url,{method:'POST'})).status,403);
 assert.equal((await fetch(url+'/report.json')).status,404);
});
