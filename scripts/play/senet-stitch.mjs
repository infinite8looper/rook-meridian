import {grid,cord} from './tailor-coat.mjs';
const {hypot,sin,cos,PI}=Math;
const minus=(a,b)=>a.map((x,i)=>x-b[i]);
// Weld the cut line of every closed strip, including the face of a
// fastener. Coplanar, separately indexed ends split the normal at the cut.
export function strip(name,kind,layer,w,h,fn,flip=false,pole=false){
 const mesh=grid(name,kind,layer,w,h,fn,flip);
 const vertices=[],triangles=[],index=[];
 for(const [i,p] of mesh.vertices.entries()){
  if(i%(w+1)===w)index.push(index[i-w]);
  else if(pole&&i>h*(w+1))index.push(index[h*(w+1)]);
  else index.push(vertices.push(p)-1);
 }
 for(const face of mesh.triangles){
  const t=face.map(i=>index[i]);
  if(new Set(t).size===3)triangles.push(t);
 }
 return {...mesh,vertices,triangles};
}

export function binding(name,kind,layer,points,r){
 const mesh=cord(name,kind,layer,points,r);
 if(hypot(...minus(points[0],points.at(-1)))>.001)return mesh;
 // A transported frame can return rotated. Join to the closest
 // orientation on the first ring, sharing its actual vertices.
 const n=mesh.vertices.length/points.length,end=mesh.vertices.length-n;
 const cost=Array.from({length:n},(_,i)=>hypot(...minus(mesh.vertices[i],mesh.vertices[end])));
 const turn=cost.indexOf(Math.min(...cost));
 mesh.triangles=mesh.triangles.map(t=>t.map(i=>i<end?i:(i-end+turn)%n));
 mesh.vertices.length=end;
 return mesh;
}
export function seam(name,kind,layer,n,fn,r){
 return binding(name,kind,layer,Array.from({length:n+1},(_,i)=>fn(i/n)),r);
}

export function rigidRing(origin,right,up,r){
 const unit=p=>p.map(x=>x/Math.hypot(...p));
 const tangent=p=>unit(p.map((x,i)=>x-origin[i]));
 const u=tangent(right),v=tangent(up);
 const dot=u.reduce((n,x,i)=>n+x*v[i],0);
 const w=unit(v.map((x,i)=>x-dot*u[i]));
 return t=>origin.map((x,i)=>x+r*(cos(t*2*PI)*u[i]+sin(t*2*PI)*w[i]));
}
