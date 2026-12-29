import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {mairArt} from '../scripts/play/mair-measure.mjs';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {mairBoots} from '../scripts/play/mair-boots.mjs';
import {mairBootDetails} from '../scripts/play/mair-boot-details.mjs';
import {mairLowerColors,mairLowerMaps,mairLowerHelpers,mairLowerFinish} from '../scripts/play/mair-lower-pigment.mjs';
import {mairFloor,mairLowerAudit} from '../scripts/play/mair-lower-audit.mjs';
import {prepareMairLower,exportMairLower} from '../scripts/play/mair-lower-review.mjs';

const archive=id=>JSON.parse(readFileSync(join(mairArt,'../mair-'+id+'.json')));
const proof=archive('lower-06'),shirt=archive('shirt-05');
const {ROOK_DONOR:donor,MAIR_PORTRAIT:portrait,MAIR_STANCE:stance,MAIR_SHIRT:upper,MAIR_LOWER:site}=process.env;

test('Mair 06 carries the earlier body and coat through all registered views and 24 covered turns',()=>{
 assert.deepEqual(proof.inputs,{...shirt.inputs,shirt:shirt.page,coat:shirt.mesh});
 assert.equal(proof.role,'mair');
 assert.equal(proof.revision,6);
 assert.equal(Object.keys(proof.results).length,8);
 for(const [id,r] of Object.entries(proof.results)){
  const limit=id.startsWith('rear')||id==='body-2'?16:id==='body-1'||id==='body-4'?5:8;
  assert.ok(r.meanPx<limit,id);
  assert.equal(r.samples,2*(r.rows[1]-r.rows[0]+1));
  const foot=proof.floor[id];
  assert.ok(foot.offsetPx<14&&foot.belowCellPx<3);
  assert.equal(foot.rows.length,2);
  assert.ok(Math.abs(Math.max(...foot.rows)-foot.painted-foot.offsetPx)<.001);
 }
 assert.equal(new Set(Object.values(proof.floor).map(m=>m.detail)).size,8);
 assert.deepEqual(proof.turns.map(t=>t.yaw),Array.from({length:24},(_,i)=>i*15));
 assert.equal(new Set(proof.turns.map(t=>t.render)).size,24);
 assert.ok(proof.turns.every(t=>!t.exposed&&!t.clipped&&t.pants>0&&t.boot>0));
});

test('Mair 06 has only a waist and two cuff openings, supported boots and no rounded crossings',()=>{
 const {hits,first,degenerate,bottom,openings,boots}=proof.clearance;
 assert.deepEqual(hits,{body:0,coat:0,self:0,between:0});
 assert.deepEqual(first,{});
 assert.equal(degenerate,0);
 assert.equal(bottom,0);
 assert.deepEqual(openings,[72,72,632]);
 assert.deepEqual(boots.map(b=>b.side),['Right','Left']);
 for(const b of boots){
  assert.ok(b.collar&&b.heel>100&&b.ball>100);
  assert.deepEqual(b.openings,[160]);
  assert.equal(b.eyelets,10);
  assert.equal(b.laces,9);
 }
});

test('Mair 06 replays calibrated shades and leaves skin and the earlier coat alone',()=>{
 const sheets=readShirtArt(mairArt),maps=mairLowerMaps(sheets);
 const swatch=m=>[m.count,...m.base.map(Math.round)];
 assert.deepEqual([maps.outer,maps.front,maps.counter,maps.toe,maps.heel,maps.eye].map(swatch),
  [[10611,62,51,45],[2650,41,35,31],[968,86,71,63],[175,116,95,81],[784,93,76,66],[1,172,146,123]]);
 const replay=runInNewContext([...mairLowerHelpers,mairLowerFinish,'mairLowerFinish'].join('\n'));
 const parts=[...mairBoots(),...mairBootDetails(1),...mairBootDetails(-1)];
 for(const m of parts)assert.equal(mairLowerColors[m.kind],'#808080');
 const model=[{kind:'form'},{kind:'bootHide',layer:'apron'},
  {kind:'trouser',layer:'lower',vertices:[[144,303,54]]},...parts];
 const ids=model.map((_,i)=>i),xyz=model.flatMap(m=>m.vertices?.[0]??[0,0,0]);
 const original=Uint8ClampedArray.from(model.flatMap(()=>[128,128,128,255]));
 function dye(fn,on){
  const pixels=original.slice();
  fn(model,pixels,ids,xyz,null,model.length,1,sheets,{},on,0,1);
  return pixels;
 }
 const out=dye(replay,true);
 assert.deepEqual(out,dye(mairLowerFinish,true));
 assert.deepEqual(dye(replay,false),original);
 assert.deepEqual(out.slice(0,8),original.slice(0,8));
 for(let i=2;i<model.length;i++)assert.notDeepEqual(out.slice(i*4,i*4+4),original.slice(i*4,i*4+4));
});

test('Mair 06 reproduces the complete lower mesh and the clearance and floor checks',
 {skip:!(donor&&portrait&&stance&&upper)},()=>{
 const {inputs,data,skin,coat,parts}=prepareMairLower(donor,portrait,stance,upper);
 assert.deepEqual(inputs,proof.inputs);
 assert.equal(digest(JSON.stringify(parts)),proof.mesh);
 assert.equal(parts.length,proof.parts);
 assert.equal(parts.reduce((s,p)=>s+p.triangles.length,0),proof.triangles);
 assert.equal(new Set(parts.map(m=>m.name)).size,parts.length);
 assert.deepEqual(mairLowerAudit(skin,coat,parts),proof.clearance);
 for(const [id,foot] of Object.entries(mairFloor(data.views,parts)))
  assert.deepEqual({...foot,detail:proof.floor[id].detail},proof.floor[id]);
});

test('Mair 06 review includes uncropped foot pairs, isolated details and a read-only server',
 {skip:!site},async t=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),proof.page);
 const images=[...html.matchAll(/src="data:image\/png;base64,([^"]+)"/g)];
 assert.equal(images.length,60);
 const size=i=>{
  const {width,height}=pngInfo(Buffer.from(images[i][1],'base64'));
  return [width,height];
 };
 for(let i=16;i<32;i+=2)assert.deepEqual(size(i+1),size(i).map(v=>v*2));
 for(let i=32;i<36;i++)assert.deepEqual(size(i),[800,580]);
 for(let i=36;i<60;i++)assert.deepEqual(size(i),[558,758]);
 assert.throws(()=>exportMairLower(null,null,null,null,site,null),/new study/);
 const server=stanceServer(site,proof);
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal(digest(await (await fetch(url)).text()),proof.page);
 assert.equal((await fetch(url,{method:'POST'})).status,403);
 assert.equal((await fetch(url+'/missing')).status,404);
});
