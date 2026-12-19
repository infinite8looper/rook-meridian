import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {handError} from '../scripts/play/marr-audit.mjs';
import {marrDigitFrames} from '../scripts/play/marr-hands.mjs';
import {marrWardrobe} from '../scripts/play/marr-wardrobe.mjs';

const names=['thumb','index','middle','ring','pinky'];
test('Finger score separates translation, occlusion and local fit',()=>{
 const view={width:2,height:2,center:1,level:0,scale:1,sin:0,cos:1,rollCos:1,rollSin:0};
 const digits=Object.fromEntries(names.map(name=>['left-'+name,Array(4).fill([0,0,0])]));
 const marks=Array(21).fill([4,5]);
 const score=()=>handError(view,digits,'left',marks);
 assert.deepEqual(score(),{count:20,meanPx:5,centredPx:0});
 marks[5]=null;
 assert.deepEqual(score(),{count:19,meanPx:5,centredPx:null});
 marks.fill(null);
 assert.equal(score(),null);
});

test('Rolled cuffs retain the overlapping cloth and stitch when equipment is hidden',()=>{
 const build=rolled=>marrWardrobe({meta:{role:'marr'}},{vertices:[],areas:[],triangles:[]},true,rolled);
 const old=build(false),now=build(true);
 for(const side of ['Right','Left']){
  for(const name of ['overlap','return','welt','topstitch']){
   const id=side+' cuff '+name;
   assert.ok(!old.some(m=>m.name===id));
   assert.equal(now.find(m=>m.name===id).layer,'shirt');
  }
 }
});

const site=process.env.MARR_REVIEW;
const html=site&&readFileSync(join(site,'index.html'),'utf8');
const skip=!html?.includes('Olin Marr · Neutral study 06');
const study=skip?null:JSON.parse(html.match(/const \{model,views,detections,joints\}=(.+);\n/)[1]);

test('Exported hand surfaces are closed, joint chains follow the mesh and nail frames remain orthogonal',{skip},()=>{
 const {model,joints}=study,body=model[0],frames=marrDigitFrames(body.digits);
 const edges=new Map(),n=body.vertices.length;
 for(const t of body.triangles){
  const [a,b,c]=t.map(i=>body.vertices[i]);
  if(![a,b,c].some(([x,y])=>Math.abs(x)>181&&y>665&&y<1020))continue;
  const [x,y,z]=b.map((u,i)=>u-a[i]),[p,q,r]=c.map((u,i)=>u-a[i]);
  assert.ok(Math.hypot(y*r-z*q,z*p-x*r,x*q-y*p)>1e-6);
  for(let i=0;i<3;i++){
   const u=t[i],v=t[(i+1)%3];
   const [X,Y]=body.vertices[u];
   if(Math.abs(X)<190||Y<670||Y>960)continue;
   const key=Math.min(u,v)*n+Math.max(u,v);
   if(!edges.has(key))edges.set(key,0);
  }
 }
 for(const t of body.triangles)for(let i=0;i<3;i++){
  const a=t[i],b=t[(i+1)%3],k=Math.min(a,b)*n+Math.max(a,b);
  if(edges.has(k))edges.set(k,edges.get(k)+1);
 }
 assert.ok(edges.size>20000);
 assert.equal([...edges.values()].filter(n=>n!==2).length,0);
 for(const [i,side] of ['right','left'].entries())for(const [f,name] of names.entries()){
  const chain=body.digits[side+'-'+name];
  for(const [k,p] of chain.entries())assert.deepEqual(p,joints[side+'-hand-'+(1+4*f+k)].rest);
  for(const {t,u,n,length} of frames[i][f]){
   assert.ok(length>12&&length<55);
   for(const [a,b] of [[t,u],[u,n],[n,t]]){
    assert.ok(Math.abs(Math.hypot(...a)-1)<1e-8);
    assert.ok(Math.abs(a.reduce((d,v,k)=>d+v*b[k],0))<1e-8);
   }
  }
 }
});

// Bound entire triangles with boxes. Lower bounds on separation are
// conservative even when a garment has few vertices or very long edges.
test('Both hands clear the apron, trousers, ties and hardware in the frozen neutral',{skip},()=>{
 const [body,...clothes]=study.model;
 for(const sign of [1,-1]){
  function boxes(m){
   const result=[];
   for(const t of m.triangles){
    const pts=t.map(k=>m.vertices[k]);
    const lo=[0,1,2].map(i=>Math.min(...pts.map(p=>p[i]*(i?1:sign))));
    const hi=[0,1,2].map(i=>Math.max(...pts.map(p=>p[i]*(i?1:sign))));
    if(hi[0]>(m===body?184:166)&&hi[1]>665&&lo[1]<864)result.push({lo,hi,name:m.name});
   }
   return result;
  }
  const skin=boxes(body).filter(q=>q.hi[0]>190&&q.lo[1]<850);
  const fabric=clothes.flatMap(boxes);
  assert.ok(skin.length>8000&&fabric.some(m=>m.name==='Wrap apron'));
  for(const a of skin)for(const b of fabric){
   if(b.hi[0]+4<a.lo[0]||b.lo[1]>a.hi[1]+4||b.hi[1]+4<a.lo[1])continue;
   assert.ok(b.hi[2]+4<a.lo[2]||b.lo[2]>a.hi[2]+4,b.name+' near '+a.lo);
  }
 }
});

// Sweep the actual rounded triangles along Y. Test strict crossings on
// both sets of edges. Shared vertices and coplanar contact do not count.
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
function cuts(tri,other){
 const [a,b,c]=tri;
 const n=cross(sub(b,a),sub(c,a));
 const d=other.map(q=>dot(n,sub(q,a)));
 for(let i=0;i<3;i++){
  const j=(i+1)%3;
  if(d[i]*d[j]>=0)continue;
  const t=d[i]/(d[i]-d[j]),p=other[i].map((v,k)=>v+t*(other[j][k]-v));
  if(tri.every((q,r)=>dot(n,cross(sub(tri[(r+1)%3],q),sub(p,q)))>0))return p;
 }
}
test('No nonadjacent faces cut across the fingers or thumb web',{skip},()=>{
 const skin=study.model[0];
 const hand=skin.triangles.map(t=>{
  const pts=t.map(i=>skin.vertices[i]);
  const ranges=[0,1,2].map(i=>pts.map(p=>p[i]));
  return {pts,t,lo:ranges.map(x=>Math.min(...x)),hi:ranges.map(x=>Math.max(...x))};
 }).filter(({lo,hi})=>(hi[0]>184||lo[0]<-184)&&lo[1]<870&&hi[1]>665).sort((a,b)=>a.lo[1]-b.lo[1]);
 const hits=[];
 for(const [i,a] of hand.entries())for(let j=i+1;j<hand.length;j++){
  const b=hand[j];if(b.lo[1]>a.hi[1])break;
  if(a.lo[0]>b.hi[0]||a.hi[0]<b.lo[0]||a.lo[2]>b.hi[2]||a.hi[2]<b.lo[2]||a.t.some(k=>b.t.includes(k)))continue;
  const hit=cuts(a.pts,b.pts)||cuts(b.pts,a.pts);
  if(hit)hits.push(hit.map(Math.round));
 }
 assert.ok(hand.length>15000);
 assert.deepEqual(hits,[]);
});
