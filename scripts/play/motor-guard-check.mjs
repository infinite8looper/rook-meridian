// Test the deformed triangles in the actor's local frame. Index ceramic
// by occupied cells, then discard disjoint AABBs before testing edges.
import {readFileSync} from 'node:fs';
import {cuts} from './cast-crossings.mjs';

export function guardCheck(model,file){
 const bytes=readFileSync(file),start=8+bytes.readUInt32LE(4);
 const {meta,mesh:{p,castIndex},xyz}=model;
 const ceramic=[],fabric=[];
 const group=meta.labels.map(label=>label==='pauldron'?ceramic:
  /^(jacket|equipment|sleeve)$/.test(label)?fabric:null);
 for(let j=0;j<castIndex.length;j+=3){
  const i=castIndex[j],list=group[bytes[start+10*i+9]];
  if(!list)continue;
  const a=3*i,b=3*castIndex[j+1],c=3*castIndex[j+2];
  if(list===fabric&&Math.max(xyz[a+1],xyz[b+1],xyz[c+1])<1.19)continue;
  list.push({a,b,c});
 }
 if(!ceramic.length||!fabric.length)throw Error('Missing upper garment or ceramic');
 function bounds(t){
  const {a,b,c}=t;
  t.x0=Math.min(p[a],p[b],p[c]);t.x1=Math.max(p[a],p[b],p[c]);
  t.y0=Math.min(p[a+1],p[b+1],p[c+1]);t.y1=Math.max(p[a+1],p[b+1],p[c+1]);
  t.z0=Math.min(p[a+2],p[b+2],p[c+2]);t.z1=Math.max(p[a+2],p[b+2],p[c+2]);
 }
 const points=t=>[t.a,t.b,t.c].map(i=>[p[i],p[i+1],p[i+2]]);
 const cell=x=>Math.floor(x*80);
 const grid=new Map();
 return function crossed(){
  grid.clear();
  for(const t of ceramic){
   bounds(t);
   for(let x=cell(t.x0);x<=cell(t.x1);x++)
    for(let y=cell(t.y0);y<=cell(t.y1);y++)
     for(let z=cell(t.z0);z<=cell(t.z1);z++){
      const key=(x*512+y)*512+z;
      if(!grid.has(key))grid.set(key,[]);
      grid.get(key).push(t);
     }
  }
  for(const a of fabric){
   bounds(a);
   for(let x=cell(a.x0);x<=cell(a.x1);x++)
    for(let y=cell(a.y0);y<=cell(a.y1);y++)
     for(let z=cell(a.z0);z<=cell(a.z1);z++){
      const list=grid.get((x*512+y)*512+z);
      if(!list)continue;
      for(const b of list){
       if(a.x0>b.x1||a.x1<b.x0||a.y0>b.y1||a.y1<b.y0||a.z0>b.z1||a.z1<b.z0)continue;
       const coat=points(a),plate=points(b);
       if(cuts(coat,plate)||cuts(plate,coat))return true;
      }
     }
  }
  return false;
 };
}
