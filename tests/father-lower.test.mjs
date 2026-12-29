import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {digest} from '../scripts/play/reference-set.mjs';
import {verifyFatherGarment} from '../scripts/play/father-garment-archive.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {fatherArt} from '../scripts/play/father-measure.mjs';
import {prepareFatherStance} from '../scripts/play/father-stance-review.mjs';
import {fatherDenim} from '../scripts/play/father-jean-detail.mjs';
import {fatherPanel} from '../scripts/play/father-shirt-review.mjs';
import {fatherBoots} from '../scripts/play/father-boots.mjs';
import {fatherDenimHelpers,fatherDenimMaps,fatherDenimFinish} from '../scripts/play/father-denim-pigment.mjs';
import {fatherLowerStudy,exportFatherLower} from '../scripts/play/father-lower-review.mjs';

const load=id=>JSON.parse(readFileSync(join(fatherArt,'../father-'+id+'.json')));
const report=load('lower-06'),shirt=load('shirt-05');
const {ROOK_DONOR:donor,FATHER_PORTRAIT:portrait,FATHER_LOWER:site}=process.env;

test('Father 06 reuses the registered upper body and adds one continuous denim surface',()=>{
 assert.deepEqual(report.base,shirt.base);
 assert.equal(report.prior,shirt.page);
 const denim=fatherDenim(),parts=[...denim,...fatherBoots()];
 verifyFatherGarment(parts,report.mesh);
 assert.throws(()=>verifyFatherGarment(parts,shirt.mesh),/Unexpected father garment/);
 const vertices=parts[0].vertices.slice();
 vertices[0]=vertices[0].slice();
 vertices[0][0]+=.000001;
 assert.throws(()=>verifyFatherGarment([{...parts[0],vertices},...parts.slice(1)],report.mesh),/Unexpected father garment/);
 assert.equal(report.parts,parts.length);
 assert.deepEqual(report.topology,fatherPanel(denim[0],3));
 assert.equal(report.topology.euler,-1);
 assert.equal(denim.filter(m=>m.name.includes('patch pocket')).length,2);
 assert.equal(denim.filter(m=>m.name.includes('felled seam')).length,2);
 for(const k of ['upper','self','body'])assert.equal(report.jeans[k],0);
 for(const k of ['trousers','self','body'])assert.equal(report.shoes[k],0);
 assert.ok(report.shoes.cuffVertexGapMm>7);
});

test('Father 06 distinguishes ground support from projected boot and sleeve offsets',()=>{
 for(const shoe of report.floor.contact)assert.ok(shoe.heel>0&&shoe.forefoot>0);
 assert.equal(report.shoes.floorMm,0);
 assert.equal(Object.keys(report.results).length,8);
 for(const [id,v] of Object.entries(report.results)){
  assert.ok(v.meanPx<(id.startsWith('rear')?17:8));
  const row=report.floor.rows[id];
  assert.ok(row.lowBy>2&&row.lowBy<11);
 }
 assert.equal(report.turns.length,24);
 assert.equal(new Set(report.turns.map(v=>v.png)).size,24);
 for(const v of report.turns){
  assert.equal(v.clipped+v.exposed,0);
  assert.ok(v.boots>0&&v.denim>0);
 }
 assert.equal(report.details.length,4);
 assert.ok(report.details.every(d=>d.clipped===0));
 assert.ok(report.details.at(-1).tread>1000);
});

test('Father 06 dyes keep the two welt samples separate and replay without affecting other materials',()=>{
 const sheets=readShirtArt(fatherArt,['rear']);
 const maps=fatherDenimMaps(sheets);
 assert.equal(maps.welt.count,report.dyed.denim.welt);
 assert.notEqual(maps.welt.count,report.dyed.boots.welt);
 const replay=runInNewContext([...fatherDenimHelpers,fatherDenimFinish,'fatherDenimFinish'].join('\n'));
 const run=fn=>{
  const pixels=new Uint8ClampedArray(12).fill(128);
  fn([{kind:'denim',layer:'lower'},{kind:'shoeFoam',layer:'lower'},{kind:'denim',layer:'shirt'}],
   pixels,[0,1,2],[140,350,15,100,70,30,85,1160,105],[1,1,1],3,1,{rear:sheets.rear},{},true);
  return [...pixels];
 };
 const result=run(replay);
 assert.deepEqual(result,run(fatherDenimFinish));
 assert.ok(result[0]<100);
 assert.ok(result.slice(4).every(v=>v===128));
});

test('Father 06 embeds eight pairs, 24 turns, four boot details and no mesh',
 {skip:!site&&'Set FATHER_LOWER'},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.equal((html.match(/src="data:image\/png;base64,/g)||[]).length,44);
 assert.doesNotMatch(html,/"vertices"|"triangles"|fetch\(/);
 assert.throws(()=>exportFatherLower(null,null,site,'unused'),/fresh/);
});

test('Father 06 reconstructs the archived contacts and all views',
 {skip:(!donor||!portrait)&&'Set ROOK_DONOR and FATHER_PORTRAIT'},()=>{
 const {page,...expected}=report;
 assert.deepEqual(fatherLowerStudy(prepareFatherStance(donor),portrait),expected);
});
