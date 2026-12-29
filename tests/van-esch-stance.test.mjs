import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {prepareVanStance} from '../scripts/play/van-esch-stance.mjs';
import {vanHead,auditVanStance,exportVanStance} from '../scripts/play/van-esch-stance-review.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';

const read=id=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/van-esch-'+id+'.json',import.meta.url)));
const report=read('stance-04');
const {ROOK_DONOR:donor,VAN_ESCH_03:portrait,VAN_ESCH_04:site}=process.env;

test('Van Esch 04 preserves the 03 cut and reports both camera and body effects',()=>{
 assert.equal(report.head.page,read('portrait-03').page);
 assert.equal(report.head.fibres,read('portrait-03').fibres);
 assert.equal(report.head.vertices,65018);
 assert.equal(report.head.cutMm,1475);
 assert.deepEqual(report.order,['initial','camerasOnly','stanceOnly','current']);
 assert.equal(report.surface.initial.crossings,494);
 assert.equal(report.surface.current.crossings,0);
 for(const side of ['l','r']){
  assert.ok(report.surface.current.handThighVertexGapMm[side]>22);
  for(const y of Object.values(report.feet[side]))assert.ok(y>=36&&y<38);
 }
 const {body,rear}=report.sheets;
 assert.equal(body.current.fingers.n,200);
 assert.equal(rear.current.fingers.n,56);
 for(const group of [body,rear]){
  for(const k of ['pose','tips','shoulders','fingers','thumbs'])assert.ok(group.current[k].mean<group.initial[k].mean,k);
 }
 assert.ok(body.current.wrists.mean>body.initial.wrists.mean);
 assert.ok(body.current.tips.mean<3);
});

test('Van Esch rear near heels and calves fit, with a remaining discrepancy at the far toes',()=>{
 const views=report.views;
 for(const id of ['body-3','body-5'])assert.equal(views[id].spill.current.feet,0);
 for(const [id,near,edge,painted] of [['rear-1','r',0,277],['rear-2','l',1,261]]){
  const {legs,spill,nearHand}=views[id];
  assert.ok(Math.abs(legs[near].heelX[edge]-painted)<1.2);
  assert.ok(spill.current.feet<spill.initial.feet*.26);
  for(const leg of Object.values(legs))assert.ok(leg.maxOutsideX.calf<3.5);
  assert.ok(legs[near==='l'?'r':'l'].maxOutsideX.toe>19);
  assert.ok(nearHand.current.bottomError>0&&nearHand.current.bottomError<nearHand.initial.bottomError);
 }
 assert.ok(views['rear-1'].spill.current.wrists>views['rear-1'].spill.initial.wrists);
});

test('The standing donor remains a single closed surface and retains all thirty measured phalanx lengths',
 {skip:!donor||!portrait},()=>{
 const fit=prepareVanStance(donor);
 const {vertices,triangles}=fit.skin,n=vertices.length;
 const edges=new Map(),parent=Array.from({length:n},(_,i)=>i);
 function root(i){
  while(i!==parent[i]){parent[i]=parent[parent[i]];i=parent[i]}
  return i;
 }
 for(const t of triangles)for(let k=0;k<3;k++){
  const a=t[k],b=t[(k+1)%3],key=Math.min(a,b)*n+Math.max(a,b);
  assert.ok(a!==b&&vertices[a]&&vertices[b]);
  edges.set(key,(edges.get(key)||0)+1);
  parent[root(b)]=root(a);
 }
 assert.ok([...edges.values()].every(c=>c===2));
 assert.equal(n-edges.size+triangles.length,2);
 assert.equal(new Set(parent.map(root)).size,1);
 for(const side of ['left','right'])assert.deepEqual(fit.joints[side+'-wrist'].rest,fit.joints[side+'-hand-0'].rest);
 const length=(chain,i)=>Math.hypot(...chain[i].map((x,k)=>x-chain[i-1][k]));
 assert.equal(Object.keys(fit.skin.digits).length,10);
 for(const [name,chain] of Object.entries(fit.skin.digits))for(let i=1;i<=3;i++)
  assert.ok(Math.abs(length(chain,i)-length(fit.baseline.digits[name],i))<1e-8,name);
 for(const [id,side] of [['body-3','right'],['body-5','left']])
  assert.ok(Object.keys(fit.marks[id]).every(k=>k.startsWith(side)));
 for(let i=1;i<=4;i++)assert.ok(!fit.marks['rear-1']['right-hand-'+i]);
 assert.ok(!Object.keys(fit.marks['rear-2']).some(k=>k.startsWith('right-hand-')));
 const {proof,model}=vanHead(fit,portrait);
 assert.ok(!model.some(m=>m.layer==='scarf'));
 const expected=structuredClone(report);
 delete expected.page;
 for(const v of Object.values(expected.views))delete v.spill;
 assert.deepEqual(auditVanStance(fit,proof),expected);
});

test('Van Esch 04 serves the verified blue overlays and rejects writes and asset requests',{skip:!site},async()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.doesNotMatch(html,/"vertices"|"triangles"|fetch\(|\.obj|data:image\/svg/);
 assert.equal((html.match(/<button data-cell=/g)||[]).length,37);
 const frames=[...html.matchAll(/<image class="blue" width="(\d+)" height="(\d+)" href="data:image\/png;base64,([^"]+)"/g)];
 assert.equal(frames.length,32);
 for(const [,w,h,data] of frames){
  const size=pngInfo(Buffer.from(data,'base64')),scale=h==='724'?2:1;
  assert.deepEqual([size.width,size.height],[+w*scale,+h*scale]);
 }
 assert.throws(()=>exportVanStance(null,null,site,null),/fresh/);
 const server=stanceServer(site,report);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const origin='http://127.0.0.1:'+server.address().port;
  assert.equal((await fetch(origin,{method:'HEAD'})).status,200);
  assert.equal((await fetch(origin,{method:'POST'})).status,403);
  assert.equal((await fetch(origin+'/body.obj')).status,404);
 }finally{server.close()}
});
