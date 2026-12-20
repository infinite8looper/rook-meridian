import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from '../scripts/play/reference-set.mjs';
import {fitterArt} from '../scripts/play/fitter-measure.mjs';
import {prepareFitterStance} from '../scripts/play/fitter-stance-review.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {fitterClothAudit,fitterTopology} from '../scripts/play/fitter-shirt-audit.mjs';
import {fitterDressed,exportFitterShirt} from '../scripts/play/fitter-shirt-review.mjs';
import {fitterFabric,fitterDrillColors} from '../scripts/play/fitter-shirt-pigment.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';

const {ROOK_DONOR:donor,FITTER_PORTRAIT:portrait,FITTER_STANCE:stance,FITTER_SHIRT:site}=process.env;
const report=JSON.parse(readFileSync(join(fitterArt,'../fitter-shirt-05.json')));

test('Fitter 05 checks for an isolated vertex fan even on two closed pieces',()=>{
 const vertices=[[0,0,0],[1,0,0],[0,1,0],[0,0,1],[-1,0,0],[0,-1,0],[0,0,-1]];
 const tet=[[0,1,2],[0,2,3],[0,3,1],[1,3,2]];
 const triangles=tet.concat(tet.map(t=>t.map(i=>i&&i+3)));
 assert.equal(fitterTopology({vertices,triangles}).badFans,1);
});

test('Fitter 05 regenerates the same panels, all sewn attachments and the locked underlayer',
 {skip:!donor||!portrait||!stance},()=>{
 const {parts,inputs,skin}=fitterDressed(prepareFitterStance(donor),portrait,stance);
 assert.deepEqual(inputs,report.inputs);
 assert.equal(digest(JSON.stringify(parts)),report.mesh);
 assert.deepEqual(fitterClothAudit(skin,parts),report.clearance);
 for(const p of parts)assert.ok(Object.hasOwn(fitterDrillColors,p.kind),p.name);
 for(const side of ['Left','Right']){
  for(const name of ['undercollar','point return','collar leaf','cuff','chest pocket','snap']){
   const label=side+' '+name;
   assert.ok(parts.some(m=>m.name===label),label);
  }
  assert.equal(parts.filter(m=>m.name.startsWith(side+' breast tooth ')).length,29);
 }
 assert.equal(parts.filter(m=>m.name.startsWith('Centre tooth ')).length,162);
});

test('Fitter 05 uses the original shoulder, pocket, knit and collar swatches',{skip:!donor},()=>{
 const sheets=readShirtArt(fitterArt,['body','rear','face']);
 const fabric=fitterFabric(sheets);
 assert.equal(Object.keys(fabric).length,9);
 for(const {rect:[sheet,x,y,w,h],rgb,count} of Object.values(fabric)){
  const source=sheets[sheet];
  assert.equal(count,w*h);
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
   const k=4*((y+v)*source.w+x+u),p=3*(v*w+u);
   for(let j=0;j<3;j++)assert.equal(source.pixels[k+j],rgb[p+j]);
  }
 }
});

test('Fitter 05 audits the whole turn, inner sides, shoulders, neckline and exact cuff cuts',()=>{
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

test('Fitter 05 comparison is read-only and contains all eight original views and 24 turns',{skip:!site},async()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.equal((html.match(/<figure>/g)||[]).length,8);
 assert.equal((html.match(/<details>/g)||[]).length,24);
 assert.throws(()=>exportFitterShirt(donor,portrait,stance,site,join(site,'report.json')),/fresh/);
 const server=stanceServer(site,report);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const base='http://127.0.0.1:'+server.address().port;
  assert.equal((await fetch(base,{method:'POST'})).status,403);
  assert.equal((await fetch(base+'/notes')).status,404);
  assert.equal(await (await fetch(base)).text(),html);
 }finally{server.close()}
});
