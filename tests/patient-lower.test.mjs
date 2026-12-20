import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {once} from 'node:events';
import {runInNewContext} from 'node:vm';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {patientArt} from '../scripts/play/patient-measure.mjs';
import {patientLower,lowerLining} from '../scripts/play/patient-lower.mjs';
import {patientShirt} from '../scripts/play/patient-shirt.mjs';
import {preparePatientStance} from '../scripts/play/patient-stance.mjs';
import {shirtBase} from '../scripts/play/patient-shirt-review.mjs';
import {garmentTopology} from '../scripts/play/patient-shirt-audit.mjs';
import {lowerAudit,lowerGroups} from '../scripts/play/patient-lower-audit.mjs';
import {lowerSwatches} from '../scripts/play/patient-lower-pigment.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {feetAt,servePatientLower,exportPatientLower} from '../scripts/play/patient-lower-review.mjs';

const fixture=id=>JSON.parse(readFileSync(join(patientArt,'../patient-'+id+'.json')));
const report=fixture('lower-06'),prior=fixture('shirt-05'),parts=patientLower();
const {ROOK_DONOR:donor,PATIENT_PORTRAIT:portrait,PATIENT_LOWER:site}=process.env;

test('patient 06 fits one fork and both ankles with all trim attached',()=>{
 assert.equal(digest(JSON.stringify(parts)),report.mesh);
 assert.equal(parts.length,report.parts);
 assert.equal(parts.reduce((n,m)=>n+m.triangles.length,0),report.triangles);
 assert.equal(new Set(parts.map(m=>m.name)).size,parts.length);
 for(const m of parts)assert.deepEqual(garmentTopology(m),report.topology[m.name]);
 assert.equal(report.topology['Work trousers'].loops.length,3);
 assert.equal(parts.filter(p=>p.kind==='grommet').length,12);
 assert.equal(parts.filter(p=>p.kind==='lace').length,10);
 assert.equal(parts.filter(p=>p.kind==='seatPatch'&&p.name.startsWith('Back pocket')).length,2);
 assert.ok(parts.find(p=>p.kind==='rip').vertices.every(p=>p[0]<0));
 const groups=lowerGroups(report.topology,report.joins);
 assert.deepEqual(groups,report.groups);
 assert.equal(Object.values(groups).reduce((a,b)=>a+b),parts.length);
 const disconnected=Object.fromEntries(Object.entries(report.joins).filter(([k])=>!k.includes('Trouser button')));
 assert.throws(()=>lowerGroups(report.topology,disconnected),/Detached/);
 for(const m of lowerLining(parts)){
  const p=parts.find(p=>p.vertices===m.vertices);
  assert.deepEqual(m.triangles,p.triangles.map(([a,b,c])=>[a,c,b]));
 }
});

test('patient 06 keeps both heel and forefoot on the floor with room for each foot and hand',()=>{
 assert.deepEqual(report.base,prior.base);
 assert.equal(report.upper,digest(JSON.stringify(patientShirt())));
 assert.deepEqual(report.sources,prior.sources);
 for(const [name,hash] of Object.entries(report.sources))
  assert.equal(digest(readFileSync(join(patientArt,name+'.png'))),hash);
 for(const k of ['self','upper','between','body'])assert.equal(report.counts[k],0);
 for(const k of ['ankle','legs','hands','coat','seat','shirt','footbed','upperBoot','heel','rightHem','leftHem'])
  assert.ok(report.gaps[k].mm>2);
 for(const foot of report.feet.bounds){
  assert.equal(foot.mm[1][0],0);
  assert.ok(foot.heel&&foot.forefoot);
 }
 for(const id of Object.keys(prior.results)){
  const m=report.results[id],r=report.feet.rows[id];
  assert.equal(m.samples,(m.rows[1]-m.rows[0]+1)*2);
  assert.ok(m.meanPx>=Math.abs(m.meanCentreShiftPx)-.001);
  assert.ok(m.meanPx<(id.startsWith('rear')?14.1:7.1));
  assert.equal(r.axis,r.painted);
  assert.equal(r.difference,+(Math.max(...r.soles)-r.painted).toFixed(3));
  assert.ok(r.difference>6&&r.difference<16);
 }
});

test('patient 06 independently samples denim, sole, heel and laces over 24 turns',()=>{
 for(const id of ['front','back','side','vamp','heel','cap','toe','quarter','welt','laces','metal'])
  assert.ok(report.swatches[id]>30);
 assert.equal(report.turns.length,24);
 assert.equal(new Set(report.turns.map(t=>t.png)).size,24);
 for(const [i,t] of report.turns.entries()){
  assert.equal(t.angle,i*15);
  assert.equal(t.exposed,0);
  assert.equal(t.clipped,0);
  assert.ok(t.fabric>60000&&t.reverse>0&&t.extraCoverage<=t.reverse);
 }
 assert.ok(report.turns.some(t=>t.extraCoverage>0));
 assert.deepEqual(report.details.map(d=>d.angle),[0,45,90,180,270,'floor']);
});

test('regenerate patient 06 shell clearances, groups, shoe projections and material samples',
 {skip:!donor||!portrait},()=>{
 const fit=preparePatientStance(donor);
 assert.deepEqual(shirtBase(fit,portrait).base,report.base);
 const audit=lowerAudit(fit.skin,patientShirt(),parts);
 for(const [key,value] of Object.entries(audit))assert.deepEqual(value,report[key]);
 assert.deepEqual(feetAt(fit.views,parts),report.feet);
 const maps=lowerSwatches(readShirtArt(patientArt),fit.views);
 assert.deepEqual(Object.fromEntries(Object.entries(maps).map(([id,m])=>[id,m.count])),report.swatches);
 assert.ok(maps.front.distance[605*maps.front.w+235]>0);
 assert.ok(maps.metal.distance.every((d,i)=>d||maps.front.distance[i]));
});

test('patient 06 read-only inspection includes eight pairs, 24 turns and six detail plates',{skip:!site},async t=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.throws(()=>exportPatientLower(null,null,site,null),/fresh/);
 assert.doesNotMatch(html,/"vertices"|"triangles"|\.obj|fetch\(/);
 const images=[...html.matchAll(/data:image\/png;base64,([\w+/=]+)/g)].map(m=>Buffer.from(m[1],'base64'));
 assert.equal(images.length,46);
 for(let i=0;i<8;i++){
  const {width,height}=pngInfo(images[2*i]),render=pngInfo(images[2*i+1]);
  assert.equal(render.width,width*2);
  assert.equal(render.height,height*2);
 }
 for(const [i,view] of [...report.turns,...report.details].entries())assert.equal(digest(images[i+16]),view.png);
 const ui={overlay:{},mix:{value:'50'},large:{}},state={},out={};
 const document={getElementById:id=>ui[id],querySelector:()=>out,body:{
  classList:{toggle:(key,value)=>state[key]=value},style:{setProperty:(k,v)=>state[k]=v}}};
 runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document});
 for(const value of [0,50,100]){
  ui.mix.value=String(value);ui.mix.oninput();
  assert.equal(out.textContent,value+'%');
  assert.equal(state['--amount'],value/100);
  assert.ok(state.overlay);
 }
 ui.large.checked=true;ui.large.oninput();assert.ok(state.large);
 ui.overlay.checked=false;ui.overlay.oninput();assert.equal(state.overlay,false);
 const server=servePatientLower(site);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal(digest(await (await fetch(url)).text()),report.page);
 assert.equal((await fetch(url+'/index.html',{method:'HEAD'})).status,200);
 assert.equal((await fetch(url+'/notes')).status,404);
 assert.equal((await fetch(url+'/body.obj')).status,404);
 assert.equal((await fetch(url,{method:'POST'})).status,403);
});
