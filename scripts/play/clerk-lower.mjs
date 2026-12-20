// Pressed charcoal trousers. The high-waist rows disappear under the
// jacket. Trace outer and inner seams in 1 and 4, depths in 3 and 5.
import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {clerkBell as g,clerkEase as s} from './clerk-head.mjs';

export const tau=2*Math.PI;
export const mix=(a,b,t)=>a+(b-a)*t;
export const belt=1009;
export const finishHem=(x,z)=>133.8+.047*(z+53)+1.06*Math.sin(.092*x-.022*z);
export const clothRows=[
 [107,92,199,-142,13],[134,93,196,-140,16],[169,91,195,-138,14],[202,83,193,-135,12],
 [253,78,196,-141,8],[298,76,198,-141,8],[353,73,198,-138,15],[398,68,194,-135,24],
 [446,65,189,-133,36],[493,60,186,-128,48],[544,50,181,-122,57],[590,39,181,-116,64],
 [622,32,184,-112,72],[660,26,187,-115,78],[702,19,185,-116,85],[744,11,183,-118,94],
 [776,4,183,-119,102],[796,-7,182,-122,108],[823,-34,182,-128,108],[862,-90,181,-131,107],
 [902,-120,178,-133,108],[933,-143,175,-129,107],[965,-148,163,-113,104],
 [984,-144,155,-104,101],[1012,-140,148,-98,96],[1034,-136,143,-91,95]
];
export function legAxis(y){
 const [a,b,c,d]=patternRow(clothRows,y);
 return [.5*(a+b),.5*(c+d)];
}
function pleat(y,x,z,side){
 const front=s((z+23)/50),theta=Math.atan2(x,z);
 const h=y+side*(7+2.6*Math.sin(.013*y+theta));
 const pinch=(t,w)=>g(t/w)-.77*g((t-w)/(w*.71));
 const instep=6.2*pinch(h-179+.35*x-.2*z,11)-4.2*pinch(h-202-.18*x+7*Math.cos(theta),16)
  +5.6*pinch(h-217+.57*x-8*Math.sin(3*theta),13)+3.1*pinch(h-275+.63*x,15);
 const knee=front*(3.83*pinch(h-443+.69*x,19)+4.3*pinch(h-498-.71*x,14))+
  (1-front)*(6.4*pinch(h-432-.45*x+3*Math.sin(theta),17)-3.76*pinch(h-466+.41*x,17));
 const tension=3.42*pinch(h-698+.62*x,22)-5.2*pinch(h-759-.46*x,14);
 const pressed=front*(2.8*g((x-4)/5)-1.34*g((x+2)/8))+.68*g(x/7)*(1-front);
 return s((y-140)/31)*instep+knee+tension+pressed+.92*Math.sin(.017*y+3*theta);
}
const normals=Array.from({length:56},(_,i)=>[Math.sin(i*tau/56),Math.cos(i*tau/56)]);
function station(y,points,side){
 const [i,o,b,f]=patternRow(clothRows,y);
 const cx=(i+o)/2,cz=(f+b)/2;
 const guard=5.5+1.2*s((356-y)/78)-1.6*s((y-764)/108);
 const limits=normals.map(([u,v])=>{
  const fit=cx*u+cz*v+Math.hypot(.5*(o-i)*u,.5*(f-b)*v);
  let skin=-Infinity;
  for(const [x,z,loss] of points)skin=Math.max(skin,x*u+z*v-loss);
  return [u,v,fit,skin+guard];
 });
 return (x,z)=>{
  let cloth=-Infinity,limit=-Infinity;
  for(const [u,v,m,n] of limits){
   const p=u*x+v*z;
   cloth=Math.max(cloth,p-m);limit=Math.max(limit,p-n);
   if(cloth>30&&limit>30)return 30;
  }
  return Math.min(cloth-pleat(y,x-cx,z-cz,side)*s((823-y)/64),limit);
 };
}
export function clerkTrousers(skin){
 const rows=new Map();
 for(let y=104;y<=1040;y+=4)rows.set(y,[[],[]]);
 for(const [j,[x,y,z]] of skin.vertices.entries()){
  if(y<80||y>1065||skin.areas[j].endsWith('arm'))continue;
  for(let h=4*Math.ceil((y-24)/4);h<=y+24;h+=4){
   const line=rows.get(h);
   if(line)line[x<0?1:0].push([Math.abs(x),z,(.008+.032*s((h-756)/114))*(y-h)**2]);
  }
 }
 const field=new Map([...rows].map(([h,[r,l]])=>[h,[station(h,r,1),station(h,l,-1)]]));
 const mesh=skinSurface([[-224,224],[104,1040],[-168,144]],4,(x,y,z)=>{
  const pair=field.get(y),k=x<0?1:0,a=Math.abs(x);
  let primary=pair[k](a,z);
  if(a<96&&y>703){
   const other=pair[1-k](-a,z),soft=4+17*s((y-764)/83);
   primary=Math.min(primary,other)-Math.max(0,soft-Math.abs(primary-other))**2/(4*soft);
  }
  return Math.max(primary,115-y,y-1027);
 });
 const adj=mesh.vertices.map(()=>[]);
 for(const [a,b,c] of mesh.triangles){adj[a].push(b);adj[b].push(c);adj[c].push(a)}
 for(let k=0;k<3;k++)mesh.vertices=mesh.vertices.map((p,i)=>p.map((a,d)=>
  a*.44+adj[i].reduce((v,j)=>v+.56*mesh.vertices[j][d]/adj[i].length,0)));
 return {name:'Pressed trousers',kind:'wool',layer:'trousers',
  ...trimPanel(mesh,(x,y,z)=>Math.min(y-finishHem(x,z),belt-y))};
}
