import {crossings} from './cast-crossings.mjs';
import {panelEdges} from './cast-pattern.mjs';
import {project} from './reference-tailor.mjs';

const round=x=>+x.toFixed(3);

// Join coincident material rings on the lower costume at export precision.
// Do not weld them to the earlier body or coat, even at shared coordinates.
function combine(lower,others=[]){
 const vertices=[],triangles=[],index=new Map(),owners=new Map();
 const boundary=lower.length;
 let degenerate=0;
 const meshes=[...lower,...others];
 const highest=lower.reduce((h,m)=>m.vertices.reduce((t,p)=>Math.max(t,p[1]),h),0);
 for(const [meshId,m] of meshes.entries()){
  const own=meshId<boundary;
  if(!own&&!m.vertices.some(p=>p[1]<=highest+.001))continue;
  const remap=m.vertices.map(point=>{
   const p=point.map(round);
   if(!own)return vertices.push(p)-1;
   const key=p.join();
   if(!index.has(key))index.set(key,vertices.push(p)-1);
   return index.get(key);
  });
  for(const t of m.triangles){
   if(!own&&!t.some(i=>m.vertices[i][1]<=highest+.001))continue;
   const tri=t.map(i=>remap[i]);
   if(own){
    const [a,b,c]=tri.map(i=>vertices[i]);
    const [x,y,z]=b.map((v,k)=>Math.round(1000*(v-a[k])));
    const [u,v,w]=c.map((v,k)=>Math.round(1000*(v-a[k])));
    if(y*w===z*v&&z*u===x*w&&x*v===y*u)degenerate++;
   }
   triangles.push(tri);
   owners.set(tri,meshId);
  }
 }
 return {vertices,triangles,degenerate,owners,meshes,boundary};
}

export function mairLowerAudit(skin,coat,parts){
 const merged=combine(parts,[skin,...coat]);
 const {owners,meshes,degenerate,boundary}=merged;
 const hits={body:0,coat:0,self:0,between:0},first={};
 const id=q=>owners.get(q.t);
 const {count}=crossings(merged,()=>true,(a,b)=>id(a)<boundary||id(b)<boundary,(a,b,p)=>{
  const i=id(a),j=id(b);
  const type=Math.max(i,j)>boundary?'coat':Math.max(i,j)===boundary?'body':i===j?'self':'between';
  hits[type]++;
  first[type]??={parts:[meshes[i].name,meshes[j].name],point:p.map(round)};
 });
 const trouser=parts.find(p=>p.kind==='trouser');
 const openings=panelEdges(combine([trouser])).map(r=>r.length).sort((a,b)=>a-b);
 const boots=['Right','Left'].map(side=>{
  const base=['work boot','welt','heel stack','tread'].map(label=>parts.find(p=>p.name===side+' '+label));
  const rings=panelEdges(combine(base));
  const points=base[3].vertices.filter(p=>round(p[1])===0);
  return {side,openings:rings.map(r=>r.length),collar:rings.every(r=>r.every(p=>p[1]===163)),
   heel:points.filter(p=>p[2]<-25).length,ball:points.filter(p=>p[2]>40).length,
   eyelets:parts.filter(m=>m.name.startsWith(side)&&m.kind==='bootBrass').length,
   laces:parts.filter(m=>m.name.startsWith(side)&&m.kind==='bootLace').length};
 });
 let bottom=Infinity;
 for(const m of parts)for(const p of m.vertices)bottom=Math.min(bottom,round(p[1]));
 return {checked:count,hits,first,degenerate,openings,boots,bottom};
}

// Lowest visible boot rather than floor shadow. The oblique paintings
// place the two heels at different apparent heights in the same cell.
export function mairFloor(views,parts){
 const marked={'body-1':715,'body-2':717,'body-3':715,'body-4':714,
  'body-5':715,'body-6':717,'rear-1':1385,'rear-2':1385};
 const soles=parts.filter(m=>m.kind==='bootSole');
 return Object.fromEntries(Object.keys(marked).map(id=>{
  const v=views[id],painted=marked[id];
  const rows=soles.map(m=>round(m.vertices.reduce((low,p)=>Math.max(low,project(v,p)[1]),0)));
  return [id,{painted,rows,offsetPx:round(Math.max(...rows)-painted),
   belowCellPx:round(Math.max(0,...rows.map(y=>y-v.height)))}];
 }));
}
