import {crossings} from './cast-crossings.mjs';
import {panelEdges} from './cast-pattern.mjs';

// Trace the four openings and verify each incident fan. A valid edge
// count does not detect two patches sewn to just one common vertex.
export function fitterTopology(mesh){
 const {triangles,vertices}=mesh,rings=panelEdges(mesh);
 const neighbours=vertices.map(()=>new Map());
 let flat=0;
 for(const tri of triangles){
  const [a,b,c]=tri.map(j=>vertices[j]);
  const u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]);
  if(!Math.hypot(u[1]*v[2]-u[2]*v[1],u[0]*v[2]-u[2]*v[0],u[0]*v[1]-u[1]*v[0]))flat++;
  for(let i=0;i<3;i++){
   const p=tri[i],q=tri[(i+1)%3],r=tri[(i+2)%3],map=neighbours[p];
   if(!map.has(q))map.set(q,new Set());
   if(!map.has(r))map.set(r,new Set());
   map.get(q).add(r);map.get(r).add(q);
  }
 }
 let badFans=0,components=0,doubleEdges=0;
 const seen=new Set();
 for(const [i,fan] of neighbours.entries()){
  doubleEdges+=fan.size;
  const local=new Set();
  let ends=0;
  for(const [p,arcs] of fan){
   if(arcs.size===1)ends++;
   if(!local.size){
    local.add(p);
    for(const q of local)for(const r of fan.get(q))local.add(r);
   }
  }
  if(!fan.size||fan.size!==local.size||!(ends===0||ends===2))badFans++;
  if(seen.has(i))continue;
  components++;
  const pending=[i];seen.add(i);
  for(const p of pending)for(const q of neighbours[p].keys())if(!seen.has(q)){
   pending.push(q);seen.add(q);
  }
 }
 return {components,flat,badFans,openings:rings.map(r=>r.length),euler:vertices.length-doubleEdges/2+triangles.length};
}

// The casing, zip teeth and stitched bindings meet their support.
// Inner faces reverse a copy of the same geometry for rendering only.
export function fitterClothAudit(skin,parts){
 const labels=[],vertices=[],triangles=[],names=['body'],issues={};
 const topology=fitterTopology(parts[0]);
 const totals={body:0,self:0,sewn:0,hardware:0};
 const pairs=new Set(),attached=new Set();
 for(const [i,m] of [skin,...parts].entries()){
  if(i)names.push(m.name);
  if(m.inner)continue;
  const offset=vertices.length;
  for(const v of m.vertices){
   if(!v.every(Number.isFinite))throw Error('Invalid '+m.name);
   vertices.push(v);labels.push(i);
  }
  for(const t of m.triangles)triangles.push(t.map(k=>k+offset));
 }
 const id=a=>labels[a.t[0]];
 const metal=i=>['tooth','steel','antique'].includes(parts[i-1].kind);
 const result=crossings({vertices,triangles},a=>a.hi[1]>830&&a.lo[1]<1560,
  (a,b)=>id(a)||id(b),(a,b,p)=>{
   const i=Math.min(id(a),id(b)),j=Math.max(id(a),id(b));
   const kind=i===0?'body':i===j?'self':metal(i)||metal(j)?'hardware':'sewn';
   totals[kind]++;
   if(kind==='body'||kind==='self'){
    const label=names[i]+' / '+names[j];
    const issue=issues[label]??={hits:0,first:p.map(Math.round)};
    issue.hits++;
   }else{
    attached.add(i);attached.add(j);pairs.add(i+','+j);
   }
  });
 const graph=names.map(()=>new Set());
 for(const pair of pairs){
  const [i,j]=pair.split(',').map(Number);
  graph[i].add(j);graph[j].add(i);
 }
 const connected=new Set([1]);
 for(const i of connected)for(const j of graph[i])connected.add(j);
 const detached=parts.filter((m,i)=>!m.inner&&!connected.has(i+1)).map(m=>m.name);
 const noCrossing=parts.filter((m,i)=>!m.inner&&!attached.has(i+1)).map(m=>m.name);
 return {topology,checked:result.count,...totals,issues,attachedPairs:pairs.size,noCrossing,detached};
}
