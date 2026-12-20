import {fitterTopology} from './fitter-shirt-audit.mjs';
import {crossings} from './cast-crossings.mjs';
import {project} from './reference-tailor.mjs';

const round=x=>+x.toFixed(3);

// Only join exact shared course boundaries on each boot. Never weld an
// accessory, the body or the trouser to the object it is tested against.
function last(parts){
 const vertices=[],triangles=[],index=new Map();
 for(const m of parts){
  const ids=m.vertices.map(p=>{
   const key=p.join();
   if(!index.has(key))index.set(key,vertices.push(p)-1);
   return index.get(key);
  });
  for(const tri of m.triangles)triangles.push(tri.map(k=>ids[k]));
 }
 return {vertices,triangles};
}
export function fitterLowerAudit(skin,coat,parts){
 const visible=parts.filter(m=>!m.inner);
 const n=visible.length;
 const meshes=[...visible,skin,...coat.filter(m=>!m.inner)];
 const vertices=[],triangles=[],labels=[];
 let degenerate=0,bottom=Infinity;
 const high=visible.reduce((h,m)=>m.vertices.reduce((u,v)=>Math.max(u,v[1]),h),0);
 for(const [i,m] of meshes.entries()){
  if(i>=n&&!m.vertices.some(p=>p[1]<=high+.001))continue;
  const offset=vertices.length;
  for(const p of m.vertices){
   if(!p.every(Number.isFinite))throw Error('Non-finite '+m.name);
   vertices.push(p.map(round));labels.push(i);
   if(i<n)bottom=Math.min(bottom,round(p[1]));
  }
  for(const t of m.triangles){
   if(i>=n&&!t.some(k=>m.vertices[k][1]<=high+.001))continue;
   const tri=t.map(k=>k+offset);
   if(i<n){
    const [a,b,c]=tri.map(k=>vertices[k]);
    const [x,y,z]=b.map((p,j)=>Math.round(1000*(p-a[j])));
    const [u,v,w]=c.map((p,j)=>Math.round(1000*(p-a[j])));
    if(x*v===y*u&&y*w===z*v&&z*u===x*w)degenerate++;
   }
   triangles.push(tri);
  }
 }
 const hits={body:0,upper:0,self:0,between:0},contacts={tread:0,hardware:0,bootTrim:0,sewn:0,rag:0};
 const issues={},graph=visible.map(()=>new Set());
 const boot=i=>meshes[i].kind.startsWith('boot'),id=a=>labels[a.t[0]];
 const {count}=crossings({vertices,triangles},()=>true,(a,b)=>id(a)<n||id(b)<n,(a,b,point)=>{
  const i=Math.min(id(a),id(b)),j=Math.max(id(a),id(b));
  const kind=j===n?'body':j>n?'upper':i===j?'self':boot(i)!==boot(j)?'between':null;
  if(kind){
   hits[kind]++;
   const name=meshes[i].name+' / '+meshes[j].name;
   const issue=issues[name]??={count:0,first:point.map(round)};
   issue.count++;
  }else{
   graph[i].add(j);graph[j].add(i);
   const either=k=>meshes[i].kind===k||meshes[j].kind===k;
   const type=either('bootTread')?'tread':either('bootBrass')?'hardware':boot(i)?'bootTrim':
    either('wiping')||either('clothHem')?'rag':'sewn';
   contacts[type]++;
  }
 });
 const rounded=m=>({...m,vertices:m.vertices.map(p=>p.map(round))});
 const trousers=fitterTopology(rounded(visible[0]));
 const reached=new Set([0]);
 const boots=['Right','Left'].map(side=>{
  const group=visible.filter(m=>m.name.startsWith(side+' boot '));
  const shell=['bootSole','bootWelt','bootHide'].map(k=>group.find(p=>p.kind===k));
  for(const m of shell)reached.add(visible.indexOf(m));
  const topology=fitterTopology(last(shell.map(rounded)));
  const points=group.flatMap(m=>m.vertices.filter(p=>round(p[1])===0));
  return {side,topology,heel:points.filter(p=>p[2]<-32).length,ball:points.filter(p=>p[2]>34).length,
   eyelets:group.filter(p=>p.kind==='bootBrass').length,laces:group.filter(p=>p.kind==='bootLace').length};
 });
 for(const i of reached)for(const j of graph[i])reached.add(j);
 const detached=visible.filter((m,i)=>!reached.has(i)).map(m=>m.name);
 return {checked:count,degenerate,bottom,hits,issues,contacts,detached,trousers,boots};
}

// Sole rows measured separately for the anatomical right and left.
// Profile paintings do not resolve the second sole behind the first.
export function fitterFloor(views,parts){
 const marked={'body-1':[715,715],'body-2':[716,712],'body-3':[715,null],
  'body-4':[715,715],'body-5':[null,715],'body-6':[713,716],
  'rear-1':[1378,1374],'rear-2':[1374,1379]};
 const tread=parts.filter(m=>m.kind==='bootTread');
 return Object.fromEntries(Object.entries(marked).map(([id,marks])=>{
  const v=views[id],painted=Math.max(...marks);
  const rows=['Right','Left'].map(side=>round(tread.filter(m=>m.name.startsWith(side))
   .reduce((a,m)=>m.vertices.reduce((b,p)=>Math.max(b,project(v,p)[1]),a),0)));
  const errors=marks.map((y,i)=>y===null?null:round(rows[i]-y));
  return [id,{painted,marks,rows,errors,offsetPx:round(Math.max(...rows)-painted),
   belowCellPx:round(Math.max(0,...rows.map(y=>y-v.height)))}];
 }));
}
