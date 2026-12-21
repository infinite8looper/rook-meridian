// Test the deformed triangles in the actor's local frame. Index one garment
// by occupied cells, then discard disjoint AABBs before testing edges.
import {readFileSync} from 'node:fs';
import {crossings,cuts} from './cast-crossings.mjs';

export function guardCheck(model,file){
 return garmentCheck(model,file,/^pauldron(-rivet)?$/,/^(jacket|equipment|sleeve)$/,
  (base,x,y)=>base||y>=1.19);
}

// The soft layers overlap at the sewn joins. Losing either overlap
// would let a guard float even if it never pierced the jacket.
export function shoulderContact(model,file,side){
 const here=(_,x,y)=>side*x>0&&y>1.19;
 const roll=/^pauldron-twill$/;
 const meetsHarness=garmentCheck(model,file,roll,/^equipment$/,here);
 const meetsSleeve=garmentCheck(model,file,roll,/^sleeve$/,here);
 return ()=>meetsHarness()&&meetsSleeve();
}

// Test the reaching sleeve below the armhole against the lower jacket
// through the movement. Exclude the seam where they are stitched.
export function sleeveCheck(model,file){
 return garmentCheck(model,file,/^sleeve$/,/^(jacket|equipment|shirt|body)$/,
  (base,x,y)=>!base||x>0,1.12);
}

// The returned edge of the right cuff must wrap around the exposed
// forearm, including its shared seam with the hand.
export function cuffCheck(model,file){
 return garmentCheck(model,file,/^sleeve$/,/^(arm|hand)$/,
  (_,x,y)=>x>0&&y>=.84);
}

// The covered upper arm shares a material with the rest of the
// flight underlayer. Check the right elbow below the sewn armhole,
// including the cuff, pocket and piping as well as the main panel.
export function liningCheck(model,file){
 return garmentCheck(model,file,/^liner$/,/^sleeve$/,
  (liner,x,y)=>liner?x>.08&&y>.95&&y<1.26:x>0);
}

function garmentCheck(model,file,first,second,include,ceiling=Infinity){
 const bytes=readFileSync(file),start=8+bytes.readUInt32LE(4);
 const {meta,mesh:{p,castIndex},xyz}=model;
 const base=[],fabric=[];
 const group=meta.labels.map(label=>first.test(label)?base:
  second.test(label)?fabric:null);
 for(let j=0;j<castIndex.length;j+=3){
  const i=castIndex[j],list=group[bytes[start+10*i+9]];
  if(!list)continue;
  const a=3*i,b=3*castIndex[j+1],c=3*castIndex[j+2];
  if(!include(list===base,xyz[a],Math.max(xyz[a+1],xyz[b+1],xyz[c+1])))continue;
  list.push({a,b,c});
 }
 if(!base.length||!fabric.length)throw Error('Missing garment triangles');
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
  for(const t of base){
   bounds(t);
   if(t.y0>=ceiling)continue;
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
   if(a.y0>=ceiling)continue;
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

// A hidden fold can cross itself even when every triangle faces out.
// Test non-adjacent triangles in the full main panel separately from
// the local orientation constraint on the mobile part of the elbow.
export function elbowCheck({mesh:{p},elbowPanel:{triangles,patch}}){
 const ids=[...new Set(triangles)],index=new Map(ids.map((id,i)=>[id,i]));
 const faces=[];
 for(let i=0;i<triangles.length;i+=3)
  faces.push([index.get(triangles[i]),index.get(triangles[i+1]),index.get(triangles[i+2])]);
 return ()=>{
  let minimum=Infinity;
  for(const [a,b,c,,,,area,A,B,C] of patch){
   const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
   const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
   minimum=Math.min(minimum,((y*w-z*v)*A+(z*u-x*w)*B+(x*v-y*u)*C)/area);
  }
  const vertices=ids.map(i=>[p[3*i],p[3*i+1],p[3*i+2]]);
  const {hits}=crossings({vertices,triangles:faces},()=>true);
  return {panel:ids.length,crossings:hits.length,minimum};
 };
}
