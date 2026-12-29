import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from '../scripts/play/reference-set.mjs';
import {guardArt} from '../scripts/play/guard-measure.mjs';
import {prepareGuardStance} from '../scripts/play/guard-stance-review.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {guardClothAudit,guardTopology,guardStrapFit} from '../scripts/play/guard-shirt-audit.mjs';
import {guardDressed,exportGuardShirt} from '../scripts/play/guard-shirt-review.mjs';
import {guardUniformMaps} from '../scripts/play/guard-shirt-pigment.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';

const {ROOK_DONOR:donor,GUARD_PORTRAIT:portrait,GUARD_STANCE:stance,GUARD_SHIRT:site}=process.env;
const report=JSON.parse(readFileSync(join(guardArt,'../guard-shirt-05.json')));

test('Guard 05 checks for an isolated vertex fan even on two closed pieces',()=>{
 const vertices=[[0,0,0],[1,0,0],[0,1,0],[0,0,1],[-1,0,0],[0,-1,0],[0,0,-1]];
 const tet=[[0,1,2],[0,2,3],[0,3,1],[1,3,2]];
 const triangles=tet.concat(tet.map(t=>t.map(i=>i&&i+3)));
 assert.equal(guardTopology({vertices,triangles}).badFans,1);
});

test('Guard 05 regenerates the same panels, all sewn attachments and the locked underlayer',
 {skip:!donor||!portrait||!stance},()=>{
 const {parts,inputs,skin}=guardDressed(prepareGuardStance(donor),portrait,stance);
 assert.deepEqual(inputs,report.inputs);
 assert.equal(digest(JSON.stringify(parts)),report.mesh);
 assert.deepEqual(guardClothAudit(skin,parts),report.clearance);
 assert.deepEqual(guardStrapFit(parts),report.straps);
 for(const side of ['Left','Right']){
  for(const name of ['harness','shoulder pad','cuff','quilt','elbow patch','wrist snap']){
   const label=side+' '+name;
   assert.ok(parts.some(m=>m.name===label),label);
  }
 }
 assert.equal(parts.filter(m=>m.name.startsWith('Zip tooth ')).length,212);
 assert.ok(parts.some(m=>m.name==='Utility pouch'));
});

test('Guard 05 keeps the harness snug at the shoulders and over the rear channels',()=>{
 for(const {maxMm,endMaxMm,points} of Object.values(report.straps)){
  assert.ok(maxMm<12&&endMaxMm<3);
  assert.equal(points,16*161);
 }
});

test('Guard 05 uses his own twill, loop, quilt, metal and collar swatches',{skip:!donor},()=>{
 const sheets=readShirtArt(guardArt,['body','rear','face']);
 const {data}=prepareGuardStance(donor),atlas=guardUniformMaps(sheets,data.views);
 assert.equal(Object.keys(atlas).length,11);
 for(const {map,id,x,y,w,h} of Object.values(atlas)){
  const source=sheets[id.split('-')[0]],[ox,oy]=data.views[id].cell;
  let count=0;
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
   const k=4*((oy+y+v)*source.w+ox+x+u),p=(v+y)*map.w+x+u;
   if(map.distance[p])continue;
   count++;
   for(let j=0;j<3;j++)assert.equal(source.pixels[k+j],map.rgb[3*p+j]);
  }
  assert.equal(count,map.count);
  assert.ok(count>0);
 }
});

test('Guard 05 audits the whole turn, inner sides, shoulders, neckline and exact cuff cuts',()=>{
 const c=report.clearance,t=c.topology;
 assert.equal(c.body+c.self+t.badFans+t.flat,0);
 assert.equal(t.openings.length,4);
 assert.equal(t.euler,-2);
 assert.equal(t.components,1);
 assert.deepEqual(c.detached,[]);
 assert.ok(c.hardware>0&&c.sewn>0);
 assert.equal(Object.keys(report.results).length,8);
 assert.deepEqual(report.turns.map(t=>t.yaw),Array.from({length:24},(_,i)=>15*i));
 assert.equal(new Set(report.turns.map(t=>t.render)).size,24);
 for(const t of report.turns)
  assert.equal(t.exposed+t.throatLeaks+t.lightLeaks+t.missingBackfaces+t.crop,0,String(t.yaw));
});

test('Guard 05 comparison is read-only and contains all eight original views and 24 turns',{skip:!site},async()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.equal((html.match(/<figure>/g)||[]).length,8);
 assert.equal((html.match(/<details>/g)||[]).length,24);
 assert.throws(()=>exportGuardShirt(donor,portrait,stance,site,join(site,'report.json')),/fresh/);
 const server=stanceServer(site,report);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const base='http://127.0.0.1:'+server.address().port;
  assert.equal((await fetch(base,{method:'POST'})).status,403);
  assert.equal((await fetch(base+'/notes')).status,404);
  assert.equal(await (await fetch(base)).text(),html);
 }finally{server.close()}
});
