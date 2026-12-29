import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';
import {prepareLower,exportLower} from '../scripts/play/van-esch-lower-review.mjs';
import {lowerCheck} from '../scripts/play/van-esch-lower-audit.mjs';
import {pieces} from '../scripts/play/van-esch-lower-pigment.mjs';

const read=id=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/van-esch-'+id+'.json',import.meta.url)));
const prior=read('shirt-05'),record=read('lower-06');
const {ROOK_DONOR:donor,VAN_ESCH_05:shirt,VAN_ESCH_06:site}=process.env;

test('Van Esch 06 checks both boots, trouser leg openings, tread contact and hand spacing',()=>{
 const {shell,cuts,samples,groundMm,contacts,footAboveSoleMm}=record.clearance;
 assert.deepEqual(record.inputs,{body:prior.inputs.geometry,shirt:prior.page,coat:prior.mesh,
  stance:read('stance-04').page,portrait:read('portrait-03').page});
 assert.deepEqual(shell.map(m=>m.euler),[-1,0,0,2,2]);
 assert.deepEqual(shell.map(m=>m.loops.length),[3,2,2,0,0]);
 assert.deepEqual(cuts,{body:0,hands:0,coat:0,self:0,feet:0,cuff:0});
 assert.ok(samples.waist>2.5&&samples.waistUnderCoat>6);
 assert.ok(samples.leftHandVertex>18&&samples.rightHandVertex>26);
 assert.ok(samples.ankle>6&&samples.heel>6&&samples.ankleUnderCuff>9);
 assert.equal(groundMm,0);
 assert.ok(footAboveSoleMm>5);
 assert.deepEqual(contacts,[12,12]);
});
test('Van Esch lower fit retains the original rear material source, eight camera pairs and separate boot errors',()=>{
 const source=new URL('../docs/art-reference/hearth/van-esch-01/rear.png',import.meta.url);
 assert.equal(digest(readFileSync(source)),record.pigment.source);
 for(const [k,cell] of Object.entries(pieces)){
  const p=record.pigment.patches[k];
  assert.deepEqual(p.cell,cell);
  assert.ok(p.count>0&&p.count<=cell[2]*cell[3]);
 }
 assert.deepEqual(Object.keys(record.results),Object.keys(prior.results));
 for(const [id,v] of Object.entries(record.results)){
  const rear=id.startsWith('rear-');
  assert.ok(v.meanPx>0&&v.meanPx<(rear?11:4.6),id);
  assert.ok(record.footwear[id].meanPx<(rear?21.5:6.25),id);
  assert.ok(record.footwear[id].rows[0]>v.rows[0]);
  assert.ok(record.footwear[id].samples>40);
 }
 assert.equal(record.turns.length,28);
 assert.deepEqual(record.turns.slice(0,24).map(t=>t.yaw),Array.from({length:24},(_,i)=>15*i));
 assert.equal(new Set(record.turns.map(t=>t.render)).size,28);
 assert.equal(record.turns.at(-1).pitch,-90);
});

test('Van Esch lower fit reproduces from the original donor, measurements and 05 coat',{skip:!(donor&&shirt)},()=>{
 const {parts,skin,coat,atlas}=prepareLower(donor,shirt);
 assert.equal(parts.length,record.parts);
 assert.equal(digest(JSON.stringify(parts)),record.mesh);
 assert.deepEqual(atlas.sampling,record.pigment);
 assert.equal(parts.filter(m=>m.name==='Rolled eyelet').length,24);
 assert.equal(parts.filter(m=>m.name==='Crossed lace').length,20);
 assert.equal(parts.filter(m=>m.name==='Spade pocket').length,2);
 assert.deepEqual(lowerCheck(skin,coat,parts),record.clearance);
});

test('Van Esch 06 archived page serves only the frozen comparison',{skip:!site},async t=>{
 const page=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(page),record.page);
 const images=[...page.matchAll(/data:image\/png;base64,([^"]+)/g)].map(m=>pngInfo(Buffer.from(m[1],'base64')));
 assert.equal(images.length,44);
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
