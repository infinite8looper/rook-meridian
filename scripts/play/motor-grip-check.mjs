// Measure the working hand in the moving key frame, in millimetres.
import {readFileSync} from 'node:fs';
import {crossings} from './cast-crossings.mjs';

const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]];
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
function segment(p,a,b){
 const u=sub(p,a),v=sub(b,a),t=Math.min(1,Math.max(0,dot(u,v)/(dot(v,v)||1)));
 return (u[0]-t*v[0])**2+(u[1]-t*v[1])**2+(u[2]-t*v[2])**2;
}
export function triangleGapSquared(p,[a,b,c]){
 // Use the normal projection inside the face, or the nearest edge.
 const u=sub(b,a),v=sub(c,a),w=sub(p,a);
 const uu=dot(u,u),vv=dot(v,v),uv=dot(u,v),uw=dot(u,w),vw=dot(v,w);
 const det=uu*vv-uv*uv,s=vv*uw-uv*vw,t=uu*vw-uv*uw;
 if(det>0&&s>=0&&t>=0&&s+t<=det)return Math.max(0,dot(w,w)-(s*uw+t*vw)/det);
 return Math.min(segment(p,a,b),segment(p,b,c),segment(p,c,a));
}

export function gripCheck({mesh,meta,xyz},file,plate,turn){
 const bytes=readFileSync(file),offset=8+bytes.readUInt32LE(4);
 const hand=meta.labels.indexOf('hand'),ids=new Map(),tris=[];
 for(let j=0;j<mesh.castIndex.length;j+=3){
  const i=mesh.castIndex[j];
  if(xyz[3*i]<0||bytes[offset+10*i+9]!==hand)continue;
  tris.push([0,1,2].map(k=>{
   const v=3*mesh.castIndex[j+k];
   if(!ids.has(v))ids.set(v,ids.size);
   return ids.get(v);
  }));
 }
 const hardware=[];
 for(let j=0;j<plate.length;j+=9){
  const face=[0,3,6].map(i=>[0,1,2].map(k=>1000*(turn[0][k]*plate[j+i]+turn[1][k]*plate[j+i+1]+turn[2][k]*plate[j+i+2])));
  if(face.every(p=>p[1]<=9.15))continue;
  const bounds=[0,1,2].map(k=>face.map(p=>p[k]));
  hardware.push({face,lo:bounds.map(v=>Math.min(...v)),hi:bounds.map(v=>Math.max(...v))});
 }
 if(!tris.length||!hardware.length)throw Error('Missing hand or key hardware');
 return (point,thumb)=>{
  const vertices=Array.from(ids.keys(),j=>[point(j,0),point(j,1),point(j,2)]);
  const {hits}=crossings({vertices,triangles:tris},()=>true);
  // This samples the thumb vertices. Keep the independent two-way
  // triangle crossing test for the entire hand, including the webs.
  let gap=Infinity;
  for(const j of thumb){
   const p=vertices[ids.get(j)];
   for(const {lo,hi,face} of hardware){
    if(p[0]<lo[0]-gap||p[0]>hi[0]+gap||p[1]<lo[1]-gap||p[1]>hi[1]+gap||
       p[2]<lo[2]-gap||p[2]>hi[2]+gap)continue;
    gap=Math.min(gap,Math.sqrt(triangleGapSquared(p,face)));
   }
  }
  return {thumbGap:gap,handCrossings:hits.length};
 };
}
