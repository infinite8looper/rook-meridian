'use strict';
// Shared exact transforms and procedural seeds for flight and station workers.
const V = {
 add:(a,b)=>a.map((v,i)=>v+b[i]), sub:(a,b)=>a.map((v,i)=>v-b[i]), mul:(a,s)=>a.map(v=>v*s),
 dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len:a=>Math.hypot(...a),
 unit(a){const n=Math.hypot(...a)||1;return a.map(v=>v/n)},
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 mix:(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),
 basis(yaw=0,pitch=0,roll=0){
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
  const r=[cy,0,-sy],u=[-sy*sp,cp,-cy*sp];
  return [V.add(V.mul(r,cr),V.mul(u,sr)),V.add(V.mul(r,-sr),V.mul(u,cr)),[sy*cp,sp,cy*cp]]
 }
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function hash(s){let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0}
function seeded(s){let n=hash(s);return ()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296)}
const smoothStep=t=>t*t*(3-2*t);
function lookAt(eye,at,fov=1.02,upHint){let forward=V.unit(V.sub(at,eye));if(V.len(forward)<.001)forward=[0,0,1];const reference=upHint&&Math.abs(V.dot(upHint,forward))<.99999?upHint:Math.abs(forward[1])>.999?[0,0,1]:[0,1,0],right=V.unit(V.cross(reference,forward)),up=V.cross(forward,right);return {eye,basis:[right,up,forward],fov}}
function mountToWorld(local,pos,basis,scale){
 // Equipment, formation slots and projected contours all use this same
 // rigid transform. Preserve the sum order without five temporary vectors.
 const x=local[0]*scale,y=local[1]*scale,z=local[2]*scale;
 const a=basis[0],b=basis[1],c=basis[2];
 return [pos[0]+(a[0]*x+(b[0]*y+c[0]*z)),
         pos[1]+(a[1]*x+(b[1]*y+c[1]*z)),
         pos[2]+(a[2]*x+(b[2]*y+c[2]*z))];
}
