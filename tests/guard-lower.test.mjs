import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {guardArt} from '../scripts/play/guard-measure.mjs';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {guardBoots} from '../scripts/play/guard-boots.mjs';
import {guardLowerColors,guardLegFabric,guardLowerHelpers,guardLowerFinish} from '../scripts/play/guard-lower-pigment.mjs';
import {guardFloor,guardLowerAudit} from '../scripts/play/guard-lower-audit.mjs';
import {prepareGuardLower,exportGuardLower} from '../scripts/play/guard-lower-review.mjs';

const archive=id=>JSON.parse(readFileSync(join(guardArt,'../guard-'+id+'.json')));
const proof=archive('lower-06'),shirt=archive('shirt-05');
const {ROOK_DONOR:donor,GUARD_PORTRAIT:portrait,GUARD_STANCE:stance,GUARD_SHIRT:upper,GUARD_LOWER:site}=process.env;

test('Guard 06 carries the earlier body and coat through all registered views and 24 covered turns',()=>{
 assert.deepEqual(proof.inputs,{...shirt.inputs,shirt:shirt.page,coat:shirt.mesh});
 assert.equal(proof.role,'guard');
 assert.equal(proof.revision,6);
 assert.equal(Object.keys(proof.results).length,8);
 for(const [id,r] of Object.entries(proof.results)){
  const limit=id.startsWith('rear')?15.5:id==='body-1'||id==='body-4'?5:7;
  assert.ok(r.meanPx<limit,id);
  assert.equal(r.samples,2*(r.rows[1]-r.rows[0]+1));
  const foot=proof.floor[id];
  assert.ok(Math.abs(foot.offsetPx)<(id.startsWith('rear')?18:12)&&foot.belowCellPx<3.5);
  for(const [i,mark] of foot.marks.entries()){
   if(mark===null)assert.ok(foot.errors[i]===null&&(id==='body-3'||id==='body-5'));
   else assert.ok(Math.abs(foot.rows[i]-mark-foot.errors[i])<.001);
  }
  assert.equal(foot.rows.length,2);
  assert.ok(Math.abs(Math.max(...foot.rows)-foot.painted-foot.offsetPx)<.001);
 }
 assert.equal(new Set(Object.values(proof.floor).map(m=>m.detail)).size,8);
 assert.deepEqual(proof.turns.map(t=>t.yaw),Array.from({length:24},(_,i)=>i*15));
 assert.equal(new Set(proof.turns.map(t=>t.render)).size,24);
 assert.ok(proof.turns.every(t=>!t.exposed&&!t.clipped&&!t.missing&&!t.gaps&&t.pants>0&&t.boot>0));
});

test('Guard 06 has only a waist and two cuff openings, supported boots and no rounded crossings',()=>{
 const {hits,issues,degenerate,bottom,trousers,boots,contacts,detached}=proof.clearance;
 assert.deepEqual(hits,{body:0,upper:0,self:0,between:0});
 assert.deepEqual(issues,{});
 assert.deepEqual(detached,[]);
 assert.ok(Object.values(contacts).every(n=>n>0));
 assert.equal(degenerate,0);
 assert.equal(bottom,0);
 assert.deepEqual(trousers,{components:1,flat:0,badFans:0,euler:-1,openings:[264,262,524]});
 assert.deepEqual(boots.map(b=>b.side),['Right','Left']);
 for(const b of boots){
  assert.ok(b.heel>100&&b.ball>100);
  assert.deepEqual(b.topology,{components:1,flat:0,badFans:0,euler:1,openings:[104]});
  assert.equal(b.eyelets,16);
  assert.equal(b.laces,19);
 }
});

test('Guard 06 uses his own ten material patches and replays all lower dyes in isolation',()=>{
 const sheets=readShirtArt(guardArt),maps=guardLegFabric(sheets);
 assert.equal(Object.keys(maps).length,10);
 for(const m of Object.values(maps)){
  const [key,x,y,w,h]=m.rect;
  assert.ok(key==='body'||key==='rear');
  assert.equal(m.count,w*h);
  const sheet=sheets[key];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=4*((y+j)*sheet.w+i+x);
   for(let c=0;c<3;c++)assert.equal(m.rgb[3*(j*w+i)+c],sheet.pixels[k+c]);
  }
 }
 const replay=runInNewContext([...guardLowerHelpers,guardLowerFinish,'guardLowerFinish'].join('\n'));
 const parts=guardBoots();
 for(const m of parts)assert.equal(guardLowerColors[m.kind],'#808080');
 const model=[{kind:'form'},{kind:'bootHide',layer:'coat'},
  ...Object.keys(guardLowerColors).map(kind=>({kind,layer:'lower',name:'Right'})),...parts];
 const ids=model.map((_,i)=>i),xyz=model.flatMap(m=>m.vertices?.[0]??[144,421,53]);
 const original=Uint8ClampedArray.from(model.flatMap(()=>[128,128,128,255]));
 function dye(fn,on){
  const pixels=original.slice();
  fn(model,pixels,ids,xyz,ids.map(()=>1),model.length,1,{...sheets},{},on,0,1);
  return pixels;
 }
 const out=dye(replay,true);
 assert.deepEqual(out,dye(guardLowerFinish,true));
 assert.deepEqual(dye(replay,false),original);
 assert.deepEqual(out.slice(0,8),original.slice(0,8));
 for(let i=2;i<model.length;i++)assert.notDeepEqual(out.slice(i*4,i*4+4),original.slice(i*4,i*4+4));
});

test('Guard 06 reproduces the complete lower mesh and the clearance and floor checks',
 {skip:!(donor&&portrait&&stance&&upper)},()=>{
 const {inputs,data,skin,coat,parts}=prepareGuardLower(donor,portrait,stance,upper);
 assert.deepEqual(inputs,proof.inputs);
 assert.equal(digest(JSON.stringify(parts)),proof.mesh);
 assert.equal(parts.length,proof.parts);
 for(const m of parts)assert.equal(guardLowerColors[m.kind],'#808080');
 for(const side of ['Right','Left']){
  for(const name of ['cargo bag','pocket snap 0','pocket snap 1','pocket flap','knee guard','rear welt','boot padded cuff'])
   assert.ok(parts.some(m=>m.name===side+' '+name));
 }
 assert.equal(parts.reduce((s,p)=>s+p.triangles.length,0),proof.triangles);
 assert.equal(new Set(parts.map(m=>m.name)).size,parts.length);
 assert.deepEqual(guardLowerAudit(skin,coat,parts),proof.clearance);
 for(const [id,foot] of Object.entries(guardFloor(data.views,parts)))
  assert.deepEqual({...foot,detail:proof.floor[id].detail},proof.floor[id]);
});

test('Guard 06 review includes uncropped foot pairs, isolated details and a read-only server',
 {skip:!site},async t=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),proof.page);
 const images=[...html.matchAll(/src="data:image\/png;base64,([^"]+)"/g)];
 assert.equal(images.length,64);
 const size=i=>{
  const {width,height}=pngInfo(Buffer.from(images[i][1],'base64'));
  return [width,height];
 };
 for(let i=16;i<32;i+=2)assert.deepEqual(size(i+1),size(i).map(v=>v*2));
 for(let i=32;i<40;i++)assert.deepEqual(size(i),[800,580]);
 for(let i=40;i<64;i++)assert.deepEqual(size(i),[552,930]);
 assert.throws(()=>exportGuardLower(null,null,null,null,site,null),/new study/);
 const server=stanceServer(site,proof);
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal(digest(await (await fetch(url)).text()),proof.page);
 assert.equal((await fetch(url,{method:'POST'})).status,403);
 assert.equal((await fetch(url+'/missing')).status,404);
});
