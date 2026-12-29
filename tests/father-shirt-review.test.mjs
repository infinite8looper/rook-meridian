import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {verifyFatherGarment} from '../scripts/play/father-garment-archive.mjs';
import {fatherArt} from '../scripts/play/father-measure.mjs';
import {prepareFatherStance} from '../scripts/play/father-stance-review.mjs';
import {fatherTailoring} from '../scripts/play/father-tailoring.mjs';
import {fatherShirtColors} from '../scripts/play/father-shirt-pigment.mjs';
import {fatherPanel,fatherStuds,fatherShirtTurns,reviewFatherShirt,
 exportFatherShirt,serveFatherShirt} from '../scripts/play/father-shirt-review.mjs';

const read=id=>JSON.parse(readFileSync(join(fatherArt,'../father-'+id+'.json')));
const {ROOK_DONOR:donor,FATHER_PORTRAIT:portrait,FATHER_SHIRT:site}=process.env;
const observations=[[194,192],[192,240],[190,283],[188,325],[187,368]];

test('Father 05 rejects detached, pinched or doubled panels and duplicate snaps',()=>{
 const panel={name:'sample',vertices:[[],[],[],[]],triangles:[[0,1,2],[0,2,3]]};
 assert.deepEqual(fatherPanel(panel,1).loops,[4]);
 assert.throws(()=>fatherPanel(panel,2),/openings/);
 assert.throws(()=>fatherPanel({...panel,triangles:[[0,1,2]]},1),/Detached/);
 assert.throws(()=>fatherPanel({...panel,triangles:[[0,1,2],[0,1,3]]},1),/Invalid edge/);
 const pinch={vertices:[[],[],[],[],[]],triangles:[[0,1,2],[0,3,4]]};
 assert.throws(()=>fatherPanel(pinch,1),/Pinched/);
 const stud={name:'Right storm stud 1',layer:'coat',kind:'steel'};
 assert.throws(()=>fatherStuds({},[stud,stud]),/Expected one/);
});

test('Father 05 distinguishes the shirt opening from a sleeve leak and exposed blue',()=>{
 function patch(x,layer,kind){
  const vertices=[[x,994,104],[x+10,994,104],[x,1005,104]];
  return {layer,kind,vertices,triangles:[[0,1,2]]};
 }
 const model=[patch(-170,'base','body'),patch(0,'shirt','check'),patch(150,'shirt','check')];
 const {diagnostics:[front]}=fatherShirtTurns({model,sheets:{},colors:{body:'#808080',check:'#808080'}});
 assert.ok(front.exposed>0);
 assert.ok(front.unexpected>0&&front.unexpected<front.shirt);
 assert.equal(front.clipped,0);
});

test('Father 05 main panels and inner faces agree with the measured build',()=>{
 const report=read('shirt-05'),parts=fatherTailoring();
 assert.deepEqual(report.topology,{shirt:fatherPanel(parts[0],4),coat:fatherPanel(parts[1],3)});
 verifyFatherGarment(parts,report.mesh);
 assert.equal(report.parts,parts.length);
 assert.equal(report.triangles,parts.reduce((n,m)=>n+m.triangles.length,0));
 assert.deepEqual(new Set(parts.map(p=>p.layer)),new Set(['coat','shirt']));
 assert.equal(new Set(parts.map(p=>p.layer+'/'+p.name)).size,parts.length);
 for(const m of parts)assert.ok(Object.hasOwn(fatherShirtColors,m.kind),m.name);
 for(const m of parts.slice(0,2)){
  const inside=parts.find(p=>p.layer===m.layer&&p.name===m.name+' inside');
  assert.equal(inside.kind,m.layer==='coat'?'lining':'check');
  assert.ok(inside.triangles.length>0);
 }
 for(const key of ['body','self','betweenLayers'])assert.equal(report.contacts[key],0);
 assert.deepEqual(report.contacts.issues,{});
});

test('Father 05 keeps the 04 geometry and eight cameras and records every storm stud and turn',()=>{
 const report=read('shirt-05'),prior=read('stance-04');
 assert.equal(report.revision,5);
 assert.equal(report.actor,'father');
 assert.equal(report.base.head,prior.head.page);
 assert.equal(report.base.stance,prior.page);
 // Rounded skin and triangle order regenerated independently from 04.
 assert.equal(report.base.geometry,'ce7fefb5fb08b011d30de90887d53b310cb5db8022fc790baca30a4e8af1a1c9');
 for(const k of ['face','body','rear'])
  assert.equal(report.sources[k],digest(readFileSync(join(fatherArt,k+'.png'))));
 assert.equal(Object.keys(report.swatches).length,11);
 assert.ok(Object.values(report.swatches).every(n=>n>40));
 assert.equal(Object.keys(report.results).length,8);
 for(const [id,v] of Object.entries(prior.views)){
  assert.deepEqual(report.base.cameras[id],v.current);
  const r=report.results[id];
  assert.equal(r.samples,2*(1+r.rows[1]-r.rows[0]));
  assert.ok(r.meanPx>=Math.abs(r.meanCentreShiftPx)-.001);
  assert.ok(r.meanAbsoluteWidthErrorPx<=2*r.meanPx+.002);
  assert.ok(r.meanPx<(id.startsWith('rear')?33:8),id);
 }
 assert.deepEqual(report.studs.map(s=>s.observed),observations);
 for(const [i,s] of report.studs.entries()){
  assert.equal(s.name,'Right storm stud '+(i+1));
  assert.ok(s.visibleSamples>0);
  const error=Math.hypot(...s.point.map((p,j)=>p-observations[i][j]));
  assert.ok(Math.abs(error-s.error)<.002&&s.error<1,s.name);
 }
 assert.deepEqual(report.turns.map(t=>t.angle),Array.from({length:24},(_,i)=>15*i));
 assert.equal(new Set(report.turns.map(t=>t.png)).size,24);
 assert.ok(report.turns[0].shirt>0&&report.turns[0].lining>0);
 for(const t of report.turns){
  assert.ok(t.coat>90000);
  for(const k of ['clipped','exposed','unexpected'])assert.equal(t[k],0,k+' at '+t.angle);
 }
});

test('Father 05 replays the contacts, swatches, projections and renders without writing a site',
 {skip:(!donor||!portrait)&&'Set ROOK_DONOR and FATHER_PORTRAIT'},()=>{
 const {page,...expected}=read('shirt-05');
 const report=reviewFatherShirt(prepareFatherStance(donor),portrait,fatherTailoring());
 assert.deepEqual(report,expected);
});

test('Father 05 frozen page embeds eight pairs, 24 turn frames and local overlay controls',
 {skip:!site&&'Set FATHER_SHIRT'},()=>{
 const report=read('shirt-05'),html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.throws(()=>exportFatherShirt(null,null,site,'unused'),/fresh/);
 assert.doesNotMatch(html,/"vertices"|"triangles"|fetch\(|\.obj/);
 const frames=[...html.matchAll(/data:image\/png;base64,([\w+/=]+)/g)].map(m=>Buffer.from(m[1],'base64'));
 assert.equal(frames.length,40);
 for(let i=0;i<16;i+=2){
  const a=pngInfo(frames[i]),b=pngInfo(frames[i+1]);
  assert.equal(b.width,a.width*2);
  assert.equal(b.height,a.height*2);
 }
 for(const [i,t] of report.turns.entries())assert.equal(digest(frames[16+i]),t.png);
 const ui={overlay:{},large:{},mix:{value:'50'}},output={},state={};
 const document={getElementById:id=>ui[id],querySelector:()=>output,body:{
  classList:{toggle:(k,v)=>state[k]=v},style:{setProperty:(k,v)=>state[k]=v}}};
 runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document});
 ui.mix.value='67';ui.mix.oninput();ui.large.checked=true;ui.large.oninput();
 assert.equal(output.textContent,'67%');
 assert.deepEqual(state,{'--amount':.67,large:true,overlay:true});
 ui.overlay.checked=false;ui.overlay.oninput();
 assert.equal(state.overlay,false);
 // Exercise the read-only handler without binding a port.
 const server=serveFatherShirt(site);
 server.address=()=>({port:9140});
 function status(method,url,host='127.0.0.1:9140'){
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
