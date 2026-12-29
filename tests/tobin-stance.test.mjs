import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {prepareTobinStance,head03,exportTobinStance} from '../scripts/play/tobin-stance-review.mjs';
import {auditBody,selectMode,stanceMarks} from '../scripts/play/cast-stance-audit.mjs';
import {digest} from '../scripts/play/reference-set.mjs';

const {ROOK_DONOR:donor,TOBIN_PORTRAIT:portrait,TOBIN_STANCE:site}=process.env;
const json=name=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/'+name,import.meta.url)));
const report=json('tobin-stance-04.json');

test('Only visible Tobin hand sets supply the comparison',()=>{
 const marks=stanceMarks(json('tobin-01/detections.json').views);
 assert.equal(Object.keys(marks).length,8);
 for(const [id,side] of [['body-3','right'],['body-5','left'],['rear-1','right'],['rear-2','left']]){
  const fingers=Object.keys(marks[id]).filter(key=>key.includes('-hand-'));
  assert.equal(fingers.length,21);
  assert.ok(fingers.every(key=>key.startsWith(side)));
 }
 assert.equal(report.sheets.body.current.fingers.n,200);
 assert.equal(report.sheets.rear.current.fingers.n,40);
});

test('Tobin retains the portrait, clears the webbing and keeps all thirty phalanges at length',
 {skip:!donor||!portrait},()=>{
 const fit=prepareTobinStance(donor);
 const {proof}=head03(fit,portrait);
 assert.deepEqual(proof,report.head);
 assert.ok(proof.shoulders>0);
 assert.equal(proof.page,json('tobin-portrait-03.json').page);
 let segments=0;
 for(const [name,chain] of Object.entries(fit.skin.digits)){
  function length(c,i){return Math.hypot(...c[i].map((x,k)=>x-c[i-1][k]))}
  for(let i=1;i<chain.length;i++){
   assert.ok(Math.abs(length(chain,i)-length(fit.baseline.digits[name],i))<1e-9,name);
   segments++;
  }
 }
 assert.equal(segments,30);
 assert.equal(selectMode(fit,'stanceOnly').views,fit.original);
 assert.equal(selectMode(fit,'camerasOnly').skin,fit.baseline);
 const audit=auditBody(fit,proof,{actor:'Tobin',revision:4,cut:1480});
 assert.deepEqual(audit.sheets,report.sheets);
 assert.deepEqual(audit.surface,report.surface);
 assert.equal(audit.surface.initial.crossings,285);
 assert.equal(audit.surface.current.crossings,0);
 for(const g of Object.values(audit.sheets)){
  assert.ok(g.current.tips.mean<g.initial.tips.mean);
  assert.ok(g.current.pose.mean<g.initial.pose.mean);
 }
});

test('The Tobin comparison exposes camera and shape separately without exporting anatomy',{skip:!site},()=>{
 const page=readFileSync(join(site,'index.html'),'utf8');
 assert.throws(()=>exportTobinStance('', '',site,'unused'),/fresh/);
 assert.equal(digest(page),report.page);
 assert.ok(page.includes('Tobin · Standing 04'));
 assert.equal(page.split('data:image/png;base64,').length-1,34);
 assert.equal(page.split('<button data-cell=').length-1,36);
 assert.ok(!page.includes('vertices')&&!page.includes('triangles'));
 for(const id of Object.keys(report.views))for(const mode of report.order){
  assert.ok(page.includes('id="'+id+'-'+mode+'"'));
 }
});
