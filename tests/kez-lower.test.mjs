import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {kezLower} from '../scripts/play/kez-lower-detail.mjs';
import {kezCanvas} from '../scripts/play/kez-shirt-pigment.mjs';
import {auditLower,shellCheck,lowerEdges} from '../scripts/play/kez-lower-audit.mjs';
import {prepareKezStance} from '../scripts/play/kez-stance.mjs';
import {assemble,renderLower,turn} from '../scripts/play/kez-lower-render.mjs';
import {exportLower,verifyLower} from '../scripts/play/kez-lower-review.mjs';

const proof=k=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/kez-'+k+'.json',import.meta.url)));
const data=proof('lower-07');
const {KEZ_LOWER:site,ROOK_DONOR:donor}=process.env;
const parts=kezLower();
const needDonor={skip:!donor?'Set ROOK_DONOR':false};
let ready;
function prepare(){
 if(!ready){
  const fit=prepareKezStance(donor);
  ready={fit,s:assemble(fit)};
 }
 return ready;
}

test('Trousers have three open edges, each leather boot one and each sole or block none',()=>{
 assert.equal(digest(JSON.stringify(parts)),data.mesh);
 const shells=parts.slice(0,9).map(shellCheck);
 assert.deepEqual(shells,data.geometry.shells);
 assert.deepEqual(shells.map(m=>m.loops.length),[3,1,0,0,0,1,0,0,0]);
 for(const m of shells){
  assert.equal(m.connected,true);
  assert.equal(m.euler,2-m.loops.length);
  assert.equal(m.split,0);
 }
 for(const [name,count] of [['Rear patch',2],['Knee repair',1],['Ankle band',2],['Toe cap',2],
  ['Heel counter',2],['Cross lace',16],['Eyelet',20],['Tread bar',26]]){
  assert.equal(parts.filter(p=>p.name.startsWith(name)).length,count,name);
 }
 assert.ok(parts.find(m=>m.name==='Knee repair').vertices.every(p=>p[0]>0));
});

test('05 body and cameras plus 06 coat stay fixed, with separate trouser and boot charts',needDonor,()=>{
 const {fit,s}=prepare();
 for(const [key,value] of Object.entries(verifyLower(fit,s)))assert.equal(data[key],value);
 const reference=proof('01/reference');
 assert.equal(reference.hashes.body,s.charts.body);
 assert.equal(reference.hashes.rear,s.charts.rear);
 const maps=s.charts.maps,upper=kezCanvas(fit.views);
 for(const [name,m] of Object.entries(maps))assert.equal(m.count,data.pigment.samples[name]);
 for(const [a,b,c] of [['front','toe','front'],['back','heel','rear'],['right','bootR','right'],['left','bootL','left']]){
  for(const cloth of [maps[b],upper[c]]){
   assert.equal(maps[a].distance.some((d,i)=>!d&&!cloth.distance[i]),false);
  }
 }
});

test('Hands, skin, shirt and boot shafts clear both the main surfaces and trim',needDonor,()=>{
 const {s}=prepare(),g=auditLower(s);
 assert.deepEqual(g,data.geometry);
 for(const key of ['skin','hands','jacket','ankle','self'])assert.equal(g.counts[key],0);
 assert.ok(g.counts.trouserJoins>0&&g.counts.bootJoins>0);
 assert.deepEqual(g.free,[]);
 for(const key of ['handLeft','handRight','waistToJacket','waist','seatAndThigh','knee','calf',
  'ankleLeft','ankleRight','hemToBootLeft','hemToBootRight','heelLeft','heelRight',
  'toeLeft','toeRight','instepLeft','instepRight'])assert.ok(g.clearance[key].mm>=3,key);
 for(const contact of Object.values(g.floor)){
  assert.equal(contact.y,0);
  assert.ok(contact.vertices>1);
 }
});

test('All eight fixed cameras reproduce native edge errors, including both rear boot offsets',needDonor,()=>{
 const {s,fit}=prepare();
 for(const [name,v] of Object.entries(fit.views)){
  const tile=renderLower(v,s);
  const edges=lowerEdges(v,fit.data.detections[name].contours,tile);
  assert.deepEqual({camera:v.camera,...edges,exposed:tile.leaks},data.views[name]);
  assert.equal(tile.leaks,0);
 }
 assert.ok(data.views['body-1'].leg.mean<2);
 assert.ok(data.views['rear-1'].boot.centre < -15);
 assert.ok(data.views['rear-2'].boot.centre > 20);
});

test('A full revolution shows neither exposed body nor missing reverse faces',needDonor,()=>{
 const {s}=prepare();
 assert.equal(data.turns.length,24);
 for(let yaw=0;yaw<360;yaw+=15){
  const {leaks,open}=renderLower(turn(yaw),s,true);
  assert.deepEqual(data.turns[yaw/15],{yaw,exposed:leaks,backFaceOnly:open});
  assert.equal(leaks+open,0,'Angle '+yaw);
 }
});

test('Read-only pairs, enlarged crops and independent switches reproduce in the archived page',
 {skip:!site?'Set KEZ_LOWER':false},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),data.page);
 assert.throws(()=>exportLower(donor,site,'unused'),/fresh/);
 assert.doesNotMatch(html,/\.obj|"vertices"|"triangles"|fetch\(/);
 const files=[...html.matchAll(/data:image\/png;base64,([^"]+)/g)].map(m=>pngInfo(Buffer.from(m[1],'base64')));
 assert.equal(files.length,58);
 assert.equal(files.filter(p=>p.height===808).length,32);
 assert.equal(files.filter(p=>p.width===330&&p.height===538).length,24);
 assert.equal((html.match(/<button class="tile">/g)||[]).length,48);
 const controls={},state={};
 const button={querySelector:key=>key==='.pair'?{cloneNode:()=>({})}:{textContent:'Front'}};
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
