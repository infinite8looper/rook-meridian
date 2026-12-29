import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {prepareKezStance} from '../scripts/play/kez-stance.mjs';
import {skinCharts,patches} from '../scripts/play/kez-hands-pigment.mjs';
import {plateAt} from '../scripts/play/kez-hands.mjs';
import {nailAudit,handResidual,colourCheck,fixedGeometry} from '../scripts/play/kez-hands-audit.mjs';
import {prepareHands,renderHands} from '../scripts/play/kez-hands-render.mjs';
import {angleView,exportHands} from '../scripts/play/kez-hands-review.mjs';

const read=k=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/kez-'+k+'.json',import.meta.url)));
const report=read('hands-08');
const {ROOK_DONOR:donor,KEZ_DETAIL:portrait,KEZ_HANDS:site}=process.env;
const needs={skip:!donor||!portrait?'Set ROOK_DONOR and KEZ_DETAIL':false};
let cache;
const ready=()=>cache??=prepareHands(prepareKezStance(donor),portrait);

test('Kez 08 samples only his own body, rear and face sheets',()=>{
 const {mean,source,maps}=skinCharts(),base=read('01/reference');
 assert.deepEqual({mean,source,patches},report.pigment);
 for(const [k,hash] of Object.entries(source))assert.equal(base.hashes[k],hash);
 for(const [name,map] of Object.entries(maps)){
  assert.equal(map.count,map.w*map.h);
  const [r,g,b]=mean[name];
  assert.ok(r>g&&g>b);
 }
 assert.ok(mean.chest[0]>mean.throat[0]+15);
 assert.ok(mean.rightNail[1]>mean.rightWrist[1]+25);
});

test('Kez retains his 04 head, 05 stance, 06 jacket and 07 lower garment geometry',needs,()=>{
 const s=ready(),fixed=fixedGeometry(s);
 assert.deepEqual(fixed,report.fixed);
 assert.equal(fixed.head.page,read('portrait-04').page);
 assert.equal(fixed.stance,read('stance-05').page);
 assert.equal(fixed.jacket,read('shirt-06').mesh);
 assert.equal(fixed.lowerPage,read('lower-07').page);
 assert.equal(fixed.shirtToSkin+fixed.lowerToHands,0);
});

test('Each of ten recessed nail plates forms a connected mask and stays on its own digit',needs,()=>{
 const s=ready(),audit=nailAudit(s);
 assert.deepEqual(audit,report.plates);
 const all=Object.values(s.frames).flat();
 assert.equal(all.length,10);
 const {vertices}=s.fit.skin;
 for(const f of all){
  const p=vertices[f.id+10],q=plateAt(f,...p);
  assert.ok(q&&q.edge<.5);
  assert.equal(all.filter(a=>plateAt(a,...p)?.edge<1).length,1);
  assert.equal(plateAt(f,...f.joints[0].p),undefined);
  assert.ok(f.length>6&&f.width>7);
  assert.ok(audit[f.side+'-'+f.finger].vertices>=20);
 }
});

test('Twelve camera and hand pairs reproduce the 240 original finger measurements and colour samples',needs,()=>{
 const s=ready(),{fit}=s;
 assert.equal(Object.keys(report.hands).length,12);
 for(const v of Object.values(fit.views))for(const side of Object.keys(fit.data.detections[v.name].hands)){
  const tile=renderHands(s,v,side);
  const markers=handResidual(fit,v.name,side);
  const colour=colourCheck(s,v,tile,2);
  assert.equal(markers.n,20);
  assert.deepEqual({camera:v.camera,...tile.stats,markers,colour},report.hands[v.name+'-'+side]);
  assert.equal(tile.stats.offRegion,0);
  assert.ok(colour.overlap>100&&colour.overlap<=colour.painted&&colour.overlap<=colour.rendered);
  if(v.name.startsWith('rear'))assert.ok(markers.mean>20&&markers.relative<markers.mean);
 }
});

test('Standing and portrait collar crops use the chest below the unchanged cut',needs,()=>{
 const s=ready();
 assert.equal(Object.keys(report.neck).length,11);
 for(const name of ['body-1','body-3','face-1']){
  const v=s.fit.views[name]??s.fit.data.views[name];
  const {stats}=renderHands(s,v,'neck');
  assert.deepEqual({camera:v.camera,...stats},report.neck[name]);
  if(name==='body-3')assert.equal(stats.pixels,0);
  else assert.ok(stats.pixels>9000&&stats.range[1]<=1464);
 }
});

test('The inside of the far cuff hides the loose-looking back stitch without changing the hand geometry',needs,()=>{
 const s=ready(),v=s.fit.views['body-6'];
 const filled=renderHands(s,v,'left');
 const oneSide=renderHands({...s,hand:s.hand.filter(m=>!m.inside)},v,'left');
 assert.ok(filled.stats.inside>1400);
 assert.equal(oneSide.stats.inside,0);
 assert.notEqual(filled.image,oneSide.image);
 assert.deepEqual(filled.cover,oneSide.cover);
});

test('The near-hand rotation shows each plate and the arm skin only inside the intended crops',needs,()=>{
 const s=ready(),used=new Set();
 assert.equal(report.turns.length,24);
 for(let yaw=0;yaw<360;yaw+=15){
  const side=yaw<180?'right':'left';
  const {stats}=renderHands(s,angleView(s.fit,yaw),side,true,1);
  assert.deepEqual({yaw,side,...stats},report.turns[yaw/15]);
  assert.equal(stats.offRegion,0);
  assert.ok(stats.pixels>15000);
  for(const [key,n] of Object.entries(stats.nails))if(n>5)used.add(key);
 }
 assert.deepEqual(used,new Set(Object.keys(report.plates)));
});

test('Frozen 08 shows reference, finish and construction with overlay, joint marks and enlargement',
 {skip:!site?'Set KEZ_HANDS':false},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.throws(()=>exportHands(donor,portrait,site,'unused'),/fresh/);
 assert.doesNotMatch(html,/\.obj|"vertices"|"triangles"|fetch\(/);
 const imgs=[...html.matchAll(/data:image\/png;base64,([^"]+)/g)].map(m=>pngInfo(Buffer.from(m[1],'base64')));
 assert.equal(imgs.length,73);
 assert.equal(imgs.filter(p=>p.height===487&&p.width===366).length,24);
 assert.equal(imgs.filter(p=>p.height===370&&p.width===526).length,22);
 assert.equal(imgs.filter(p=>p.height===391&&p.width===283).length,24);
 assert.equal((html.match(/<button class="tile">/g)||[]).length,47);
 assert.equal((html.match(/<circle /g)||[]).length,504);
 const controls={},state={};
 const button={querySelector:key=>key==='.pair'?{cloneNode:()=>({})}:{textContent:'Right hand'}};
 const document={getElementById:k=>controls[k]??={},querySelectorAll:()=>[button],
  body:{style:{setProperty:(k,v)=>state[k]=v},classList:{toggle:(k,v)=>state[k]=v}}};
 document.getElementById('opacity').value=50;
 runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document});
 assert.equal(controls.opacity.disabled,true);
 for(const id of ['mixed','plain','bare']){
  controls[id].checked=true;controls[id].oninput();assert.equal(state[id],true);
 }
 for(const n of [0,50,100]){
  controls.opacity.value=n;controls.opacity.oninput();assert.equal(state['--mix'],n/100);
 }
 controls.focus={replaceChildren:()=>state.zoom=true};
 controls.zoom={showModal:()=>state.open=true,close:()=>state.open=false};
 button.onclick();assert.ok(state.open&&state.zoom);
 controls.close.onclick();assert.equal(state.open,false);
});
