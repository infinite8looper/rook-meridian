import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {porterBell as g,porterEase as s} from './porter-head.mjs';

export const tau=Math.PI*2;
export const mix=(a,b,t)=>a+(b-a)*t;
export const finishHem=(x,z)=>249+1.8*Math.sin(x*.046)+.053*(z+41);
export const belt=1043;

// Orthogonal traces from 01 body 1, 3, 4 and 5. The width across the
// bellows pockets includes the separate pocket relief, removed here.
// Height, medial and outer edges, posterior and anterior edges.
export const clothRows=[
 [222,74,197,-118,34],[253,78,193,-117,32],[279,71,198,-121,35],
 [306,72,195,-118,27],[347,68,198,-119,32],[405,64,195,-118,42],
 [450,60,190,-115,51],[493,55,184,-107,64],[535,48,178,-105,81],
 [570,40,178,-99,87],[621,32,178,-90,88],[679,25,179,-93,97],
 [730,17,181,-90,103],[769,10,182,-91,103],[791,1,182,-92,101],
 [811,-18,184,-95,101],[856,-58,184,-102,106],[915,-96,174,-106,103],
 [945,-118,171,-101,105],[971,-142,160,-84,111],[1008,-149,149,-64,106],[1064,-136,136,-53,100]
];
export function legAxis(y){
 const [i,o,b,f]=patternRow(clothRows,y);
 return [(i+o)/2,(b+f)/2];
}
function drape(y,u,z,sign){
 const a=Math.atan2(u,z),h=y+sign*(4+2*Math.cos(a));
 const pinch=(d,w)=>g(d/w)-.83*g((d-w)/(w*.71));
 const gather=9.3*pinch(h-271+.21*u+7*Math.sin(a*3),12)
  +10.5*pinch(h-303-.28*u+5*Math.sin(2*a+sign),14)
  +3.6*pinch(h-333+.52*u-11*Math.cos(a),17);
 const front=s((z+11)/52);
 const bias=front*(6*pinch(h-397-.72*u,13)+6.4*pinch(h-442+.38*u,13));
 const bend=(1-front)*(8.2*pinch(h-521-.36*u+4*Math.cos(a),17)
  +6.1*pinch(h-555+.53*u,13)-5*pinch(h-607+.25*z-.37*u,18));
 const tension=4.4*pinch(h-706+.72*u,16)-4.1*pinch(h-749-.35*u,13);
 return gather*s((y-251)/22)+bias+bend+tension+1.7*Math.cos(3*a+.014*h);
}
const axes=Array.from({length:48},(_,k)=>[Math.cos(k*tau/48),Math.sin(k*tau/48)]);
function section(y,samples,sign){
 const [i,o,b,f]=patternRow(clothRows,y),cx=(o+i)/2,cz=(f+b)/2;
 const workingRoom=6.6-2.5*s((y-690)/121)+.74*s((y-941)/54);
 const planes=axes.map(([nx,nz])=>{
  const desired=nx*cx+nz*cz+Math.hypot(nx*(o-i)/2,nz*(f-b)/2);
  let anatomical=-1e3;
  for(const [x,z,loss] of samples)anatomical=Math.max(anatomical,nx*x+nz*z-loss);
  return [nx,nz,desired,anatomical+workingRoom];
 });
 return (x,z)=>{
  let cut=-1e3,guard=-1e3;
  for(const [nx,nz,w,a] of planes){
   const d=nx*x+nz*z;
   cut=Math.max(cut,d-w);guard=Math.max(guard,d-a);
   if(cut>37&&guard>37)return 37;
  }
  const relief=y<802?drape(y,x-cx,z-cz,sign)*s((802-y)/48):0;
  return Math.min(cut-relief,guard);
 };
}

export function porterTrousers(skin){
 const stations=new Map();
 for(let y=212;y<=1072;y+=4)stations.set(y,[[],[]]);
 skin.vertices.forEach(([x,y,z],i)=>{
  if(y<189||y>1097||skin.areas[i].endsWith('arm'))return;
  for(let h=Math.ceil((y-22)/4)*4;h<=y+22;h+=4){
   const line=stations.get(h);
   if(!line)continue;
   line[x>0?0:1].push([Math.abs(x),z,(.009+.035*s((h-732)/133))*(y-h)**2]);
  }
 });
 const fields=new Map([...stations].map(([y,[r,l]])=>[y,[section(y,r,1),section(y,l,-1)]]));
 const mesh=skinSurface([[-232,232],[212,1072],[-160,156]],4,(x,y,z)=>{
  const pair=fields.get(y),q=x>0?0:1,a=Math.abs(x);
  let v=pair[q](a,z);
  if(y>701&&a<86){
   const other=pair[1-q](-a,z),smooth=4+20*s((y-741)/83);
   v=Math.min(v,other)-Math.max(0,smooth-Math.abs(v-other))**2/(4*smooth);
  }
  return Math.max(v,219-y,y-1063);
 });
 const near=mesh.vertices.map(()=>[]);
 for(const [a,b,c] of mesh.triangles){near[a].push(b);near[b].push(c);near[c].push(a)}
 for(let k=0;k<3;k++)mesh.vertices=mesh.vertices.map((p,i)=>p.map((v,j)=>
  .41*v+.59*near[i].reduce((sum,m)=>sum+mesh.vertices[m][j],0)/near[i].length));
 return {name:'Medical cargo trousers',kind:'sage',layer:'trousers',
  ...trimPanel(mesh,(x,y,z)=>Math.min(y-finishHem(x,z),belt-y))};
}
