// Keep contact data in millimetres. Test the actual posed triangles
// against the rolled steel handle, and the two crossed sleeves together.
import {crossings} from './cast-crossings.mjs';

export function boothContact(actor,model,world,label,bar,origin,cup){
 const rook=actor.role==='rook',skin={vertices:[],triangles:[]},index=new Map();
 const {mesh:{p,castIndex},xyz}=model;
 const bounds=rook?[cup.x-.15,cup.x+.15,.777,.932,cup.z-.15,cup.z+.15]:[-14.51,-13.946,.756,1.002,19.55,20.06];
 const near=pts=>bounds.every((n,i)=>pts.some(q=>i%2?q[i>>1]<=n:q[i>>1]>=n));
 function append(key,group,pts,kind){
  if(!near(pts))return;
  const t=pts.map((pt,j)=>{
   const id=key[j];
   if(!index.has(id)){
    index.set(id,skin.vertices.length);
    skin.vertices.push(pt.map(v=>v*1000));
   }
   return index.get(id);
  });
  t.side=group;t.kind=kind;
  skin.triangles.push(t);
 }
 if(rook)for(let i=0;i<bar.p.length;i+=9){
  const x=bar.p[i]+origin[0],y=bar.p[i+1]+origin[1],z=bar.p[i+2]+origin[2];
  if(Math.abs(x-cup.x)>.137||Math.abs(z-cup.z)>.137||y<.7799||y>.913)continue;
  const ids=[i,i+3,i+6];
  const pts=ids.map(j=>origin.map((a,k)=>a+bar.p[j+k]));
  if(pts.every(([x,y,z])=>Math.hypot(x-cup.x,z-cup.z)<.139&&y>.7798))
   append(ids.map(n=>-n-1),0,pts);
 }
 const materials=new Set(['hand','arm','band','sleeve']);
 if(rook)for(const kind of ['jacket','body','shirt'])materials.add(kind);
 for(let i=0;i<castIndex.length;i+=3){
  const a=castIndex[i];
  if(xyz[3*a+1]>1.35||!materials.has(label(a)))continue;
  const ids=[a,castIndex[i+1],castIndex[i+2]];
  append(ids,Math.sign(xyz[3*a])||1,ids.map(j=>world(p.subarray(j*3,j*3+3))),label(a));
 }
 const target=t=>rook?t.side===0:t.side===-1;
 const count=skin.triangles.filter(target).length;
 const reach=proximity(skin,target,rook,cup);
 if(!count||count===skin.triangles.length)throw Error('Missing contact surfaces for '+actor.role);
 // Broad phase must include both edges of a triangle that straddles
 // the opposing surface even when no vertex is inside its box.
 const boxes=[0,1].map(()=>({lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]}));
 for(const t of skin.triangles){
  const box=boxes[+target(t)];
  for(const id of t)for(let i=0;i<3;i++){
   box.lo[i]=Math.min(box.lo[i],skin.vertices[id][i]);
   box.hi[i]=Math.max(box.hi[i],skin.vertices[id][i]);
  }
 }
 skin.triangles=skin.triangles.filter(t=>{
  const box=boxes[+!target(t)];
  return box.lo.every((v,i)=>t.some(j=>skin.vertices[j][i]>=v)&&t.some(j=>skin.vertices[j][i]<=box.hi[i]));
 });
 const counts={};
 const {hits}=crossings(skin,()=>true,(a,b)=>target(a.t)!==target(b.t),(a,b,hit)=>{
  const [one,two]=target(a.t)?[a,b]:[b,a];
  const key=(one.t.kind||'mug')+'/'+two.t.kind;
  counts[key]??={count:0,lo:hit.slice(),hi:hit.slice()};
  const row=counts[key];row.count++;
  for(let k=0;k<3;k++){row.lo[k]=Math.min(row.lo[k],Math.round(hit[k]));row.hi[k]=Math.max(row.hi[k],Math.round(hit[k]))}
 });
 return {triangles:skin.triangles.length,target:skin.triangles.filter(target).length,crossings:hits.length,counts,reach};
}

// A separated hand also has zero intersections. Verify support
// independently. Sample only Rook's right hand and Kade's left hand.
function proximity({triangles,vertices},target,rook,cup){
 const hand=new Set(),contact=new Set();
 for(const t of triangles){
  if(rook?target(t):!target(t))for(const i of t)contact.add(i);
  else if(t.kind==='hand')for(const i of t)hand.add(i);
 }
 const bins=new Map(),cell=v=>Math.floor(v/6),key=(x,y,z)=>x+10000*(y+10000*z);
 for(const i of contact){
  const k=key(...vertices[i].map(cell));
  if(!bins.has(k))bins.set(k,[]);
  bins.get(k).push(vertices[i]);
 }
 let d2=36,through=0,near=0;
 for(const i of hand){
  const p=vertices[i],[x,y,z]=p.map(cell);
  if(rook){
   const dx=p[0]-1000*cup.x,dz=p[2]-1000*cup.z,c=Math.cos(cup.angle),s=Math.sin(cup.angle);
   const u=c*dx+s*dz,w=c*dz-s*dx;
   if(u>61&&u<97&&Math.abs(w)<10&&p[1]>804&&p[1]<889)through++;
   // Ignore the barrel and foot ring. Test the grip itself.
   if(u<85||u>118||Math.abs(w)>18)continue;
  }
  let closest=36;
  for(let a=x-1;a<=x+1;a++)for(let b=y-1;b<=y+1;b++)for(let c=z-1;c<=z+1;c++){
   for(const q of bins.get(key(a,b,c))||[]){
    closest=Math.min(closest,(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2);
   }
  }
  if(closest<9)near++;
  d2=Math.min(d2,closest);
 }
 return {through,near,nearestMm:d2<36?Math.round(100*Math.sqrt(d2))/100:null};
}
