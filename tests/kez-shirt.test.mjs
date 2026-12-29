import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {kezShirt} from '../scripts/play/kez-shirt-detail.mjs';
import {kezCanvas,dyeCanvas} from '../scripts/play/kez-shirt-pigment.mjs';
import {checkShirt,coverage,distanceSquared,frontStuds,shirtSkin} from '../scripts/play/kez-shirt-audit.mjs';
import {prepareKezStance} from '../scripts/play/kez-stance.mjs';
import {head04} from '../scripts/play/kez-stance-audit.mjs';
import {panelEdges} from '../scripts/play/cast-pattern.mjs';
import {exportKezShirt} from '../scripts/play/kez-shirt-review.mjs';

const load=name=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/kez-'+name+'.json',import.meta.url)));
const report=load('shirt-06');
const {ROOK_DONOR:donor,KEZ_DETAIL:portrait,KEZ_SHIRT:site}=process.env;
const skip=!site?'Set KEZ_SHIRT to the exported comparison':false;
const parts=kezShirt();
test('Kez has one continuous shell, two cuffs, one chest pocket, a rear yoke and five centre snaps',()=>{
 assert.equal(digest(JSON.stringify(parts)),report.mesh);
 const loops=panelEdges(parts[0]);
 assert.equal(loops.length,4);
 const wrists=loops.filter(loop=>loop.every(p=>p[1]<860));
 assert.equal(wrists.length,2);
 assert.ok(wrists.some(a=>a.every(p=>p[0]<-190)));
 assert.ok(wrists.some(a=>a.every(p=>p[0]>190)));
 const pockets=parts.filter(m=>m.kind==='pocket');
 assert.equal(pockets.length,1);assert.ok(pockets[0].vertices.every(p=>p[0]<0));
 assert.ok(parts.some(m=>m.name==='Rear yoke fold'&&m.vertices.every(p=>p[2]<0)));
 assert.equal(parts.filter(m=>m.name.startsWith('Front snap')).length,5);
 assert.equal(parts.filter(m=>m.name.startsWith('Cuff snap')).length,2);
 assert.ok(report.studs.every(q=>q.distance<.5));
});

test('Triangle separation covers interior feet, skew edges, endpoint and parallel distances',()=>{
 const a=[[0,0,0],[5,0,0],[0,5,0]];
 for(const [b,want] of [
  [[[1,1,2],[2,1,3],[2,2,5]],4],
  [[[2,-2,1],[2,1,1],[3,0,3]],1],
  [[[6,0,0],[8,0,0],[6,-2,1]],1],
  [[[0,0,3],[5,0,3],[0,5,3]],9],
  [[[1,-2,-2],[1,-2,2],[3,-4,2]],4]
 ]){
  assert.equal(distanceSquared(a,b),want);
  assert.equal(distanceSquared(b,a),want);
 }
});

test('Kez 06 uses its own 01 pigment and the fixed 05 cameras with the archived 04 head',()=>{
 const stance=load('stance-05'),source=load('01/reference');
 assert.equal(report.stance,stance.page);
 assert.deepEqual(report.head,stance.head);
 assert.equal(report.pigment.body,source.hashes.body);
 assert.equal(report.pigment.rear,source.hashes.rear);
 assert.equal(Object.keys(report.views).length,8);
 for(const [id,v] of Object.entries(report.views)){
  assert.equal(v.camera[0],stance.views[id].current[0]);
  assert.equal(+v.camera[1].toFixed(3),stance.views[id].current[1]);
  assert.equal(v.samples,2*(v.rows[1]-v.rows[0]));
 }
 assert.ok(report.views['body-1'].mean<2&&report.views['body-4'].mean<2);
 assert.ok(report.views['rear-1'].mean>10);
});

test('The rounded shirt clears the regenerated body, including both cut halves at the neck',
 {skip:!donor||!portrait?'Set ROOK_DONOR and KEZ_DETAIL':false},()=>{
 const fit=prepareKezStance(donor),{model}=head04(fit,portrait);
 const skin=shirtSkin(fit,model),test=checkShirt(skin,parts);
 assert.equal(digest(JSON.stringify(skin[0])),report.body);
 assert.deepEqual(test,report.geometry);
 assert.equal(test.collisions.skin,0);assert.equal(test.collisions.self,0);
 assert.ok(test.collisions.betweenPieces>0);
 assert.equal(Object.values(test.joins).reduce((a,b)=>a+b),test.collisions.betweenPieces);
 assert.ok(Object.values(test.clearance).every(row=>row.mm>1.8));
 assert.deepEqual(frontStuds(fit.views['body-1'],parts),report.studs);
 assert.deepEqual(coverage(skin[0],parts),Array(24).fill(0));
 const maps=kezCanvas(fit.views);
 for(const [name,n] of Object.entries(report.pigment.samples))assert.equal(maps[name].count,n);
 assert.ok(maps.front.distance[371*maps.front.w+247]>0);
 assert.ok(maps.front.distance[205*maps.front.w+251]>0);
 const sample=[],dye=dyeCanvas(maps);
 dye('canvas',120,1033,-72,.8,sample,0);
 assert.ok(sample.every(Number.isFinite)&&sample[0]>sample[2]);
});

test('Kez 06 freezes 8 paired turnarounds and 24 intermediate angles without body downloads',{skip},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.throws(()=>exportKezShirt(donor,portrait,site,'unused'),/fresh/);
 assert.doesNotMatch(html,/\.obj|"vertices"|"triangles"|fetch\(/);
 const images=Array.from(html.matchAll(/data:image\/png;base64,([^"]+)/g));
 assert.equal(images.length,50);
 const pngs=images.map(a=>pngInfo(Buffer.from(a[1],'base64')));
 assert.equal(pngs.filter(p=>p.height===734).length,24);
 assert.equal(pngs.filter(p=>p.height===346&&p.width===340).length,24);
 assert.equal((html.match(/<clipPath /g)||[]).length,24);
 assert.equal((html.match(/<button class="tile">/g)||[]).length,48);
});

test('Exported sheet toggles, enlargement and overlay opacity work together',{skip},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 const controls={},state={};
 const button={querySelector:k=>k==='.pair'?{cloneNode:()=>({})}:{textContent:'Rear right'}};
 const document={getElementById:id=>controls[id]??={},querySelectorAll:()=>[button],
  body:{style:{setProperty:(k,v)=>state[k]=v},classList:{toggle:(k,v)=>state[k]=v}}};
 document.getElementById('opacity').value=50;
 runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document});
 assert.equal(controls.opacity.disabled,true);
 for(const key of ['plain','bare','mixed']){
  controls[key].checked=true;controls[key].oninput();assert.equal(state[key],true);
 }
 assert.equal(controls.opacity.disabled,false);
 for(const n of [0,50,100]){
  controls.opacity.value=n;controls.opacity.oninput();assert.equal(state['--mix'],n/100);
 }
 controls.focus={replaceChildren:()=>state.zoom=true};
 controls.zoom={showModal:()=>state.open=true,close:()=>state.open=false};
 button.onclick();assert.ok(state.open&&state.zoom);
 controls.close.onclick();assert.equal(state.open,false);
});
