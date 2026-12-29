import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {prepareClerkStance} from '../scripts/play/clerk-stance.mjs';
import {clerkHeadCut,auditClerkStance,exportClerkStance} from '../scripts/play/clerk-stance-review.mjs';
import {stanceControls} from '../scripts/play/cast-stance-page.mjs';
import {stanceServer} from '../scripts/play/cast-stance-review.mjs';

const read=id=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/clerk-'+id+'.json',import.meta.url)));
const report=read('stance-04');
const {ROOK_DONOR:donor,CLERK_03:portrait,CLERK_04:site}=process.env;

test('Clerk 04 preserves the 03 cut and reports both camera and body effects',()=>{
 assert.equal(report.head.page,read('portrait-03').page);
 assert.equal(report.head.fibres,read('portrait-03').fibres);
 assert.equal(report.head.vertices,66233);
 assert.equal(report.head.cutMm,1523);
 assert.deepEqual(report.order,['initial','camerasOnly','stanceOnly','current']);
 assert.equal(report.surface.initial.crossings,673);
 assert.equal(report.surface.current.crossings,0);
 for(const side of ['l','r']){
  assert.ok(report.surface.current.handThighVertexGapMm[side]>32);
  for(const y of Object.values(report.feet[side]))assert.ok(y>29&&y<31);
 }
 const {body,rear}=report.sheets;
 assert.equal(body.current.fingers.n,200);
 assert.equal(rear.current.fingers.n,60);
 for(const group of [body,rear]){
  for(const k of ['tips','fingers','thumbs'])assert.ok(group.current[k].mean<group.initial[k].mean,k);
 }
 assert.ok(body.current.wrists.mean<body.initial.wrists.mean);
 assert.ok(body.current.tips.mean<4);
 assert.ok(rear.current.wrists.mean>rear.initial.wrists.mean);
});

test('Clerk near heels, both far toes and differing turn angles stay visible in the audit',()=>{
 const views=report.views;
 assert.deepEqual(views['rear-1'].missing,['left hand']);
 for(const [id,side] of [['body-3','r'],['body-5','l']]){
  assert.equal(views[id].legs[side].maxOutsideX.heel,0);
  assert.equal(views[id].legs[side].maxOutsideX.toe,0);
 }
 for(const [id,near,far] of [['rear-1','r','l'],['rear-2','l','r']]){
  const {legs,spill,nearHand}=views[id];
  assert.ok(legs[near].maxOutsideX.heel<25);
  assert.ok(legs[far].maxOutsideX.toe>15);
  assert.ok(spill.current.feet<spill.initial.feet);
  assert.ok(nearHand.current.bottomError>0&&nearHand.current.bottomError<20);
 }
});

test('The standing donor remains a single closed surface and retains all thirty measured phalanx lengths',
 {skip:!donor||!portrait},()=>{
 const fit=prepareClerkStance(donor);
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
 assert.ok(!Object.keys(fit.marks['rear-1']).some(k=>k.startsWith('left-hand-')));
 const raw=JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/clerk-01/detections.json',import.meta.url)));
 assert.equal(raw.views['rear-1'].hands.left,undefined);
 for(const [i,p] of vertices.entries())if(p[1]>=1475&&Math.abs(p[0])<=59)
  assert.deepEqual(p,fit.baseline.vertices[i],'central neck');
 for(const side of ['lleg','rleg']){
  const depth=vertices.filter((p,i)=>p[1]<100&&fit.skin.areas[i]===side).map(p=>p[2]);
  const length=Math.max(...depth)-Math.min(...depth);
  assert.ok(length>225&&length<245);
 }
 const {proof,model}=clerkHeadCut(fit,portrait);
 assert.equal(model.filter(m=>m.fibre).length,31175);
 const expected=structuredClone(report);
 delete expected.page;
 for(const v of Object.values(expected.views))delete v.spill;
 assert.deepEqual(auditClerkStance(fit,proof),expected);
});

test('Clerk 04 serves the verified blue overlays and rejects writes and asset requests',{skip:!site},async()=>{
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
 assert.throws(()=>exportClerkStance(null,null,site,null),/fresh/);
 const server=stanceServer(site,report);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const origin='http://127.0.0.1:'+server.address().port;
  assert.equal((await fetch(origin,{method:'HEAD'})).status,200);
  assert.equal((await fetch(origin,{method:'POST'})).status,403);
  assert.equal((await fetch(origin+'/body.obj')).status,404);
 }finally{server.close()}
});

test('Clerk standing page switches body and cameras independently and restores card crops',{skip:!site},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 const elements=Object.fromEntries(['opacity','points','prior','raw','amount','enlarged','zoom','close','caption']
  .map(k=>[k,{checked:false}]));
 const rows=report.order.map(summary=>({dataset:{summary}}));
 for(const mode of report.order)elements['body-2-'+mode]={dataset:{label:mode}};
 const use={setAttribute(key,v){this[key]=v}},label={};
 const control={dataset:{cell:'body-2'},textContent:'Right oblique',
  querySelector(key){return key==='small'?label:key==='svg'?{cloneNode:()=>use.href}:use}};
 const doc={getElementById:id=>elements[id],querySelectorAll:q=>q==='[data-cell]'?[control]:rows,
  body:{style:{setProperty(k,v){this[k]=v}},classList:{toggle(k,v){this[k]=v}}}};
 const el=elements;
 el.opacity.value=63;
 el.enlarged.showModal=()=>el.enlarged.open=true;
 el.enlarged.close=()=>el.enlarged.open=false;
 el.zoom.replaceChildren=c=>el.zoom.clip=c;
 assert.ok(html.includes('<script>('+stanceControls+')(document)</script>'));
 stanceControls(doc);
 for(const [i,mode] of report.order.entries()){
  el.raw.checked=i<2;el.prior.checked=i%2===0;
  el.prior.oninput();
  assert.equal(use.href,'#body-2-'+mode);
  assert.equal(label.textContent,mode);
  assert.deepEqual(rows.map(r=>r.hidden),report.order.map(k=>k!==mode));
  control.onclick();
  assert.ok(el.enlarged.open);
  assert.equal(el.zoom.clip,use.href);
  el.close.onclick();
  assert.ok(!el.enlarged.open);
 }
 el.points.checked=true;el.points.oninput();
 assert.equal(doc.body.style['--mix'],.63);
 assert.equal(doc.body.classList.show,true);
});
