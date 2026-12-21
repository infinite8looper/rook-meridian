// Sweep the actual rounded triangles along Y. Test strict crossings on
// both sets of edges. Shared vertices and coplanar contact do not count.
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
export function cuts(tri,other){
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
export function crossings(skin,select,pair,onHit){
 const region=skin.triangles.map(t=>{
  const pts=t.map(i=>skin.vertices[i]);
  const ranges=[0,1,2].map(i=>pts.map(p=>p[i]));
  return {pts,t,lo:ranges.map(x=>Math.min(...x)),hi:ranges.map(x=>Math.max(...x))};
 }).filter(select).sort((a,b)=>a.lo[1]-b.lo[1]);
 const hits=[];
 for(const [i,a] of region.entries())for(let j=i+1;j<region.length;j++){
  const b=region[j];if(b.lo[1]>a.hi[1])break;
  if(a.lo[0]>b.hi[0]||a.hi[0]<b.lo[0]||a.lo[2]>b.hi[2]||a.hi[2]<b.lo[2]||a.t.some(k=>b.t.includes(k)))continue;
  if(pair&&!pair(a,b))continue;
  const hit=cuts(a.pts,b.pts)||cuts(b.pts,a.pts);
  if(hit){
   onHit?.(a,b,hit);
   hits.push(hit.map(Math.round));
  }
 }
 return {count:region.length,hits};
}
