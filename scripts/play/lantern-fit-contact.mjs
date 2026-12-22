import {crossings} from './cast-crossings.mjs';
import {readFileSync} from 'node:fs';

// Compare posed triangle surfaces, in millimetres. A minimum distance
// alone cannot detect two crossing edges between sampled vertices.
export function contact(){
 const skin={vertices:[],triangles:[]},counts=[0,0],keys=new Map();
 function insert(key,ids,world,side){
  const tri=ids.map(id=>{
   const name=key+id;
   if(!keys.has(name))keys.set(name,skin.vertices.push(world(id).map(v=>v*1000))-1);
   return keys.get(name);
  });
  tri.side=side;
  skin.triangles.push(tri);
  counts[side]++;
 }
 function staticPart(p,world,near){
  for(let j=0;j<p.length;j+=9){
   const pt=k=>world([p[k],p[k+1],p[k+2]]);
   if(!near(pt(j)))continue;
   insert('prop',[j,j+3,j+6],pt,0);
  }
 }
 function result(){
  if(counts.some(c=>!c))throw Error('Missing comparison surface');
  const {hits}=crossings(skin,()=>true,(a,b)=>a.t.side!==b.t.side);
  // Sample skin vertices against the opposing triangle planes, including
  // edges. Report only clearances below the 10 mm search radius.
  let shortest=100;
  const points=[...new Set(skin.triangles.filter(t=>t.side).flat())].map(i=>skin.vertices[i]).sort((a,b)=>a[0]-b[0]);
  const diff=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  if(counts[0]<7000)for(const t of skin.triangles)if(!t.side){
   const tri=t.map(i=>skin.vertices[i]),[a,b,c]=tri;
   const lo=[0,1,2].map(i=>Math.min(a[i],b[i],c[i])-10);
   const hi=[0,1,2].map(i=>Math.max(a[i],b[i],c[i])+10);
   if(hi[0]<points[0][0]||lo[0]>points.at(-1)[0])continue;
   const u=diff(b,a),v=diff(c,a),U=dot(u,u),V=dot(v,v),M=dot(u,v),det=U*V-M*M;
   let l=0,r=points.length;
   while(l<r){const mid=(l+r)>>1;if(points[mid][0]<lo[0])l=mid+1;else r=mid}
   for(let i=l;i<points.length&&points[i][0]<=hi[0];i++){
    const p=points[i];
    if(p[1]<lo[1]||p[1]>hi[1]||p[2]<lo[2]||p[2]>hi[2])continue;
    const w=diff(p,a),du=dot(w,u),dv=dot(w,v);
    const q=(du*V-dv*M)/det,s=(dv*U-du*M)/det;
    if(q>=0&&s>=0&&q+s<=1){
     shortest=Math.min(shortest,dot(w,w)-du*q-dv*s);
    }else for(let k=0;k<3;k++){
     const x=diff(p,tri[k]),d=diff(tri[(k+1)%3],tri[k]);
     const h=Math.max(0,Math.min(1,dot(x,d)/(dot(d,d)||1)));
     shortest=Math.min(shortest,dot(x,x)+h*h*dot(d,d)-2*h*dot(x,d));
    }
   }
  }
  return {triangles:counts,intersections:hits.length,example:hits[0],
   nearestMm:shortest<100?Math.sqrt(Math.max(0,shortest)):null};
 }
 return {insert,staticPart,result};
}
export function supports(model,world,file,shop){
 const bytes=readFileSync(file),start=8+bytes.readUInt32LE(4);
 const {mesh:{castIndex:idx,p},xyz,role,meta}=model;
 const point=i=>world([p[3*i],p[3*i+1],p[3*i+2]]);
 const check=contact(),rook=role==='rook';
 if(!rook)check.staticPart(shop,q=>q,([x,y,z])=>Math.abs(x-.252)<.076&&y>.963&&Math.abs(z+.086)<.119);
 for(let j=0;j<idx.length;j+=3){
  const i=idx[j],kind=meta.labels[bytes[start+10*i+9]];
  if(xyz[i*3]<0)continue;
  const side=kind==='trousers'?0:1;
  if(rook){
   if(!['trousers','sleeve','arm','hand','band'].includes(kind))continue;
   if(!side&&xyz[i*3+1]<.26||side&&xyz[i*3+1]>1.31)continue;
   const [x,y,z]=point(i);
   if(x<.388||y<.81||y>1.04||z<.024||z>.54)continue;
  }else if(kind!=='hand')continue;
  check.insert('actor',[i,idx[j+1],idx[j+2]],point,side);
 }
 return check.result();
}

export function folded(model,world,file,positive){
 const bytes=readFileSync(file),start=8+bytes.readUInt32LE(4);
 const {mesh:{castIndex:idx,p},xyz,meta}=model;
 const point=i=>world([p[3*i],p[3*i+1],p[3*i+2]]);
 const check=contact();
 for(let j=0;j<idx.length;j+=3){
  const i=idx[j],kind=meta.labels[bytes[start+10*i+9]],side=xyz[i*3]>0;
  const [x,y,z]=point(i);
  if(y<.824||y>1.12||x<.33||x>.89||z<-.18||z>.30)continue;
  let group;
  if(kind==='hand'&&side===positive)group=1;
  else if(kind==='jacket'||kind==='shirt'||side!==positive&&['sleeve','arm','band','hand'].includes(kind))group=0;
  else continue;
  check.insert('actor',[i,idx[j+1],idx[j+2]],point,group);
 }
 return check.result();
}
