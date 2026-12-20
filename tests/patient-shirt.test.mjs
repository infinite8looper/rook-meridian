import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {once} from 'node:events';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {patientArt} from '../scripts/play/patient-measure.mjs';
import {patientShirt} from '../scripts/play/patient-shirt.mjs';
import {preparePatientStance} from '../scripts/play/patient-stance.mjs';
import {patientSwatches} from '../scripts/play/patient-coat-pigment.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {garmentContacts,garmentClearance,garmentTopology,panelGap,frontButtons} from '../scripts/play/patient-shirt-audit.mjs';
import {shirtBase,lining,servePatientShirt,exportPatientShirt} from '../scripts/play/patient-shirt-review.mjs';

const read=name=>JSON.parse(readFileSync(join(patientArt,'../patient-'+name+'.json')));
const report=read('shirt-05'),prior=read('stance-04'),parts=patientShirt();
const {ROOK_DONOR:donor,PATIENT_PORTRAIT:portrait,PATIENT_SHIRT:site}=process.env;

test('patient 05 keeps one open coat with two sleeve openings and separate shirt details',()=>{
 assert.equal(report.mesh,digest(JSON.stringify(parts)));
 assert.equal(new Set(parts.map(p=>p.name)).size,report.parts);
 assert.equal(parts.reduce((n,p)=>n+p.triangles.length,0),report.triangles);
 assert.deepEqual(new Set(parts.map(p=>p.layer)),new Set(['coat','shirt']));
 for(const m of parts)assert.deepEqual(garmentTopology(m),report.topology[m.name]);
 assert.equal(report.topology['Worn coat'].loops.length,3);
 assert.equal(report.topology['Patterned shirt'].loops.length,1);
 const inside=lining(parts);
 assert.equal(inside.length,report.lining);
 for(const m of inside){
  const p=parts.find(p=>p.vertices===m.vertices);
  assert.equal(m.kind,'lining');
  assert.deepEqual(m.triangles,p.triangles.map(([a,b,c])=>[a,c,b]));
 }
 const pinch={vertices:[[],[],[],[],[]],triangles:[[0,1,2],[0,3,4]]};
 assert.throws(()=>garmentTopology(pinch),/Pinch/);
});

test('patient 05 preserves the stance, both registered paintings and eight measured camera frames',()=>{
 assert.equal(report.base.geometry,prior.surface.geometry);
 assert.equal(report.base.head,prior.head.page);
 assert.equal(report.base.stance,prior.page);
 for(const sheet of ['body','rear'])
  assert.equal(report.sources[sheet],digest(readFileSync(join(patientArt,sheet+'.png'))));
 assert.equal(Object.keys(report.results).length,8);
 for(const [id,v] of Object.entries(prior.views)){
  assert.deepEqual(report.base.cameras[id],v.current);
  const result=report.results[id];
  assert.equal(result.samples,(result.rows[1]-result.rows[0]+1)*2);
  assert.ok(result.meanPx>=Math.abs(result.meanCentreShiftPx)-.001);
  assert.ok(result.meanPx<(id.startsWith('rear')?13:7.3));
 }
 assert.equal(Object.keys(report.swatches).length,13);
 assert.ok(Object.values(report.swatches).every(n=>n>=75));
 assert.deepEqual(report.turns.map(t=>t.angle),Array.from({length:24},(_,i)=>15*i));
 assert.equal(new Set(report.turns.map(t=>t.png)).size,24);
 for(const t of report.turns){
  assert.ok(t.fabric>90000&&t.lining>0);
  assert.equal(t.clipped,0);
  assert.equal(t.exposed,0);
 }
});

test('patient 05 keeps skin clear, seated fasteners and no self crossings',()=>{
 const base=[[0,0,0],[8,0,0],[0,8,0]];
 assert.equal(panelGap(base,[[1,1,3],[2,1,4],[1,2,4]]),3);
 assert.equal(panelGap(base,[[3,-1,4],[5,-1,4],[4,-3,6]]),Math.sqrt(17));
 const {counts,buttons}=report.contacts;
 assert.equal(counts.body,0);
 assert.equal(counts.self,0);
 const studs=parts.filter(p=>['brass','horn'].includes(p.kind));
 assert.equal(studs.length,11);
 for(const m of studs)assert.ok(buttons[m.name]>0);
 assert.equal(report.buttons.length,5);
 for(const b of report.buttons)assert.ok(b.error<.1);
 for(const [k,gap] of Object.entries(report.clearance))assert.ok(gap.mm>=(k.endsWith('Cuff')?10:2.9));
});

test('regenerate patient 05 clearances, cameras, pigment and contact audit on the patient donor',
 {skip:!donor||!portrait},()=>{
 const fit=preparePatientStance(donor);
 assert.deepEqual(shirtBase(fit,portrait).base,report.base);
 assert.deepEqual(garmentContacts(fit.skin,parts),report.contacts);
 assert.deepEqual(garmentClearance(fit.skin,parts),report.clearance);
 assert.deepEqual(frontButtons(fit.views['body-1'],parts),report.buttons);
 const maps=patientSwatches(readShirtArt(patientArt),fit.views);
 assert.deepEqual(Object.fromEntries(Object.entries(maps).map(([id,m])=>[id,m.count])),report.swatches);
 for(const id of ['linen','pocket','metal'])for(const other of ['chest','frontSleeve'])
  assert.ok(maps[id].distance.every((d,i)=>d||maps[other].distance[i]));
});

test('patient 05 frozen controls, turn images and read-only routes',{skip:!site},async t=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.throws(()=>exportPatientShirt(null,null,site,null),/fresh/);
 assert.doesNotMatch(html,/"vertices"|"triangles"|\.obj|fetch\(/);
 const images=[...html.matchAll(/data:image\/png;base64,([\w+/=]+)/g)].map(m=>Buffer.from(m[1],'base64'));
 assert.equal(images.length,40);
 for(let i=0;i<8;i++){
  const {width,height}=pngInfo(images[2*i]),render=pngInfo(images[2*i+1]);
  assert.equal(render.width,width*2);
  assert.equal(render.height,height*2);
 }
 for(const [i,view] of report.turns.entries())assert.equal(digest(images[i+16]),view.png);
 const ui={overlay:{},mix:{value:'50'},large:{}},state={},out={};
 const document={getElementById:id=>ui[id],querySelector:()=>out,body:{
  classList:{toggle:(key,value)=>state[key]=value},style:{setProperty:(k,v)=>state[k]=v}}};
 runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document});
 ui.mix.value='73';ui.mix.oninput();ui.large.checked=true;ui.large.oninput();
 assert.equal(out.textContent,'73%');
 assert.deepEqual(state,{'--amount':.73,overlay:true,large:true});
 ui.overlay.checked=false;ui.overlay.oninput();assert.equal(state.overlay,false);
 const server=servePatientShirt(site);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal(digest(await (await fetch(url)).text()),report.page);
 assert.equal((await fetch(url+'/index.html',{method:'HEAD'})).status,200);
 assert.equal((await fetch(url+'/body.obj')).status,404);
 assert.equal((await fetch(url,{method:'POST'})).status,403);
});
