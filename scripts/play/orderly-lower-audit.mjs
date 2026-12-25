import {crossings} from './cast-crossings.mjs';
import {panelGap,topology as garmentTopology} from './orderly-shirt-audit.mjs';
const lower=m=>m.layer==='trousers'||m.layer==='boots';
function record(points,name,group){
 const bounds=[0,1,2].map(j=>points.map(p=>p[j]));
 return {points,name,group,lo:bounds.map(a=>Math.min(...a)),hi:bounds.map(a=>Math.max(...a))};
}
function buckets({lo,hi},gap,each){
 const l=lo.map(v=>Math.floor((v-gap)/14)),h=hi.map(v=>Math.floor((v+gap)/14));
 for(let x=l[0];x<=h[0];x++)for(let y=l[1];y<=h[1];y++)for(let z=l[2];z<=h[2];z++)each(x+256*y+65536*z);
}
function nearest(base,target,classify){
 const map=new Map(),results={};
 for(const m of base)for(const t of m.triangles){
  const points=t.map(i=>m.vertices[i]);
  if(points.every(p=>p[1]>1010))continue;
  const group=m.areas?t.some(i=>m.areas[i].endsWith('arm'))?'hands':'body':m.layer;
  const r=record(points,m.name,group);
  buckets(r,0,key=>{if(!map.has(key))map.set(key,[]);map.get(key).push(r)});
 }
 for(const m of target)for(const t of m.triangles){
  const r=record(t.map(i=>m.vertices[i]),m.name,m.layer);
  buckets(r,10,key=>{
   for(const b of map.get(key)??[]){
    if(b.last===r)continue;
    b.last=r;
    const id=classify(b,r);
    const row=results[id]??={mm:10};
    if(r.lo.some((v,k)=>v>b.hi[k]+row.mm||r.hi[k]<b.lo[k]-row.mm))continue;
    const gap=panelGap(r.points,b.points);
    if(gap<row.mm){row.mm=gap;row.parts=[b.name,m.name];row.nearMm=r.points[0].map(Math.round)}
   }
  });
 }
 for(const row of Object.values(results)){
  row.capped=row.mm===10;row.mm=+row.mm.toFixed(3);
 }
 return results;
}
// A separate collar of stitches could cross its own button yet float
// above the cloth. Follow every attachment all the way back to a shell.
export function lowerGroups(topology,joins){
 const all=new Set(Object.keys(topology)),roots=['Cargo trousers','Leather boot -1','Leather boot 1'];
 const links=Object.fromEntries([...all].map(k=>[k,[]]));
 for(const key of Object.keys(joins)){
  const [a,b]=key.split(' / ');
  links[a].push(b);
  links[b].push(a);
 }
 const groups={};
 for(const root of roots){
  const group=new Set([root]);
  for(const name of group){
   if(!all.delete(name))throw Error('Unexpected connection '+name);
   for(const next of links[name])group.add(next);
  }
  groups[root]=group.size;
 }
 if(all.size)throw Error('Detached '+[...all].join(', '));
 return groups;
}
export function lowerAudit(skin,upper,parts){
 const trousers=parts.filter(m=>m.layer==='trousers'),boots=parts.filter(m=>m.layer==='boots');
 const topology=Object.fromEntries(parts.map(m=>[m.name,garmentTopology(m)]));
 const closed={};
 for(const m of parts)if(!topology[m.name].loops.length){
  const value=volume(m);
  if(value<=0)throw Error('Reversed trim '+m.name);
  closed[m.name]=value;
 }
 const vertices=[],triangles=[],source=[];
 for(const m of [skin,...upper,...parts]){
  const base=vertices.length;
  for(const p of m.vertices){vertices.push(p);source.push(m)}
  for(const t of m.triangles)triangles.push(t.map(i=>base+i));
 }
 const mesh=t=>source[t.t[0]];
 const counts={body:0,upper:0,self:0,between:0,sewn:0},joins={};
 const tests=crossings({vertices,triangles},t=>t.lo[1]<1010,(a,b)=>lower(mesh(a))||lower(mesh(b)),(a,b)=>{
  const m=mesh(a),n=mesh(b);
  if(n===m)counts.self++;
  else if(n===skin||m===skin)counts.body++;
  else if(!lower(m)||!lower(n))counts.upper++;
  else if(m.layer!==n.layer)counts.between++;
  else{
   counts.sewn++;
   const k=[m.name,n.name].sort().join(' / ');
   joins[k]=(joins[k]??0)+1;
  }
 });
 const gaps=nearest([skin,...upper],parts,(base,t)=>{
  if(base.group==='hands')return 'hands';
  if(base.group!=='body')return base.group;
  if(t.group==='boots')return t.hi[1]<35?'footbed':t.hi[2]<-88?'heel':'upperBoot';
  return t.lo[1]<222?'ankle':t.lo[1]>817?'seat':'legs';
 });
 Object.assign(gaps,nearest(boots,trousers,(_,r)=>r.lo[0]>0?'rightHem':'leftHem'));
 return {topology,closed,counts,joins,gaps,groups:lowerGroups(topology,joins),trianglesChecked:tests.count};
}

// Closed trim such as a lug has no boundary whose direction we can
// compare to the shell. Its signed volume catches inward-facing halves.
export function volume(m){
 let sum=0;
 for(const t of m.triangles){
  const [[a,b,c],[d,e,f],[g,h,i]]=t.map(j=>m.vertices[j]);
  sum+=a*(e*i-f*h)+b*(f*g-d*i)+c*(d*h-e*g);
 }
 return +(sum/6).toFixed(4);
}
