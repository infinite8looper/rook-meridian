import {grid} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {bell,ramp} from './daughter-knit.mjs';

export const pocketLow=x=>777+Math.abs(x-99)*.39;
function button(face){
 const vertices=[],triangles=[],n=22;
 for(const [r,h] of [[7,2.1],[7.7,3.4],[6.8,4.3],[4.8,4],[3.8,4.5]])for(let i=0;i<n;i++){
  const a=i*2*Math.PI/n,x=4+r*Math.cos(a),y=900+r*Math.sin(a);
  const k=vertices.push([x,y,face(x,y)+h])-1;
  if(k<n)continue;
  const j=i+1===n?k+1-n:k+1;
  triangles.push([k-n,j-n,j],[k-n,j,k]);
 }
 const k=vertices.push([4,900,face(4,900)+4.2])-1;
 for(let i=0;i<n;i++)triangles.push([k-n+i,k-n+(i+1)%n,k]);
 return {name:'Waist tack',kind:'brass',layer:'jeans',vertices,triangles};
}
export function jeanDetails(jeans){
 const front=depthField(jeans);
 const back=depthField({...jeans,vertices:jeans.vertices.map(([x,y,z])=>[x,y,-z])});
 const fly=grid('Fly shield','fly','jeans',16,58,(u,v)=>{
  const x=13-27*u,y=793+125*v+15*u*u*(1-v);
  return [x,y,front(x,y)+.69+1.13*Math.sin(Math.PI*u)**.65];
 },true);
 const details=[fly,button(front)];
 for(const s of [-1,1]){
  const rear=grid('Rear pocket '+s,'pocket','jeans',42,44,(u,v)=>{
   const a=51+95*u+4*v*(2*u-1),x=s*a;
   const y=pocketLow(a)*(1-v)+(881+3*u)*v;
   const d=.89+2.6*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
   return [x,y,-back(x,y)-d];
  },s>0);
  const hip=grid('Front scoop '+s,'scoop','jeans',29,26,(u,v)=>{
   const x=s*(81+66*u);
   const y=904-67*(u**.78)-15*v;
   return [x,y,front(x,y)+.85+1.32*Math.sin(Math.PI*v)];
  },s>0);
  const loop=grid('Belt loop '+s,'loop','jeans',10,25,(u,v)=>{
   const x=s*(52+14*u),y=873+42*v;
   return [x,y,front(x,y)+1+1.34*bell((y-895)/12)];
  },s<0);
  details.push(rear,hip,loop);
 }
 if(details.some(m=>m.vertices.some(p=>!p.every(Number.isFinite))))throw Error('Check denim feature bounds');
 return details;
}
