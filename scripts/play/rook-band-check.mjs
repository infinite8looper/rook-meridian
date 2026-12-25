// Count piercing triangle pairs in rest space. This tests the open
// surfaces in both directions. Coplanar contact isn't a crossing.
import {modelPoint} from './studio-volume.mjs';
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

function triangles(draw){
 const out=[];
 for(let i=0;i<draw.obj.m.p.length;i+=9){
  const a=modelPoint(draw,i,[]),b=modelPoint(draw,i+3,[]),c=modelPoint(draw,i+6,[]);
  const e=sub(b,a),f=sub(c,a);
  out.push({p:[a,b,c],e,f,n:cross(e,f),
   min:a.map((x,j)=>Math.min(x,b[j],c[j])),
   max:a.map((x,j)=>Math.max(x,b[j],c[j]))});
 }
 return out;
}
function pierces(line,tri){
 for(let i=0;i<3;i++){
  const a=line.p[i],v=sub(line.p[(i+1)%3],a),den=dot(tri.n,v);
  if(Math.abs(den)<1e-8)continue;
  const u=sub(a,tri.p[0]),t=-dot(tri.n,u)/den;
  if(t<0||t>1)continue;
  const c=cross(u,v),x=-dot(c,tri.f)/den,y=dot(c,tri.e)/den;
  if(x>=0&&y>=0&&x+y<=1)return true;
 }
 return false;
}
export function bandCrossings(skin,band){
 const faces=triangles(band);
 let hits=0;
 for(const a of triangles(skin)){
  outer:for(const b of faces){
   for(let j=0;j<3;j++)if(a.max[j]<b.min[j]||b.max[j]<a.min[j])continue outer;
   if(pierces(a,b)||pierces(b,a))hits++;
  }
 }
 return hits;
}
