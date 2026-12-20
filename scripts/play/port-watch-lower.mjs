// Watch 01. Measure standing waist and cargo seams on front and rear,
// subtract bags and straps before fitting the lateral sections.
import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {bell as g,ease as s} from './port-watch-shirt.mjs';

export const tau=2*Math.PI;
export const mix=(a,b,t)=>a+(b-a)*t;
export const belt=997;
export const finishHem=(x,z)=>215.1+1.67*Math.sin(.063*x+.034*z)-.062*(z+47);
export const clothRows=[
 [192,100,206,-124,23],[215,98,210,-126,25],[239,88,211,-130,24],
 [261,79,204,-126,24],[285,76,206,-130,25],[315,73,211,-137,28],
 [354,66,213,-140,30],[396,67,210,-138,37],[445,69,203,-132,49],
 [503,61,193,-119,69],[548,51,191,-123,78],[587,43,196,-108,88],
 [624,36,194,-109,92],[657,27,191,-111,96],[696,15,190,-112,99],
 [743,3,187,-109,111],[773,-4,186,-110,118],[800,-15,188,-111,119],
 [831,-55,187,-117,121],[871,-105,184,-126,126],[909,-143,176,-134,127],
 [941,-150,167,-130,130],[962,-147,159,-112,123],[978,-142,151,-101,119],
 [1000,-138,148,-94,118],[1020,-133,144,-90,116]
];
export function legAxis(y){
 const [a,b,c,d]=patternRow(clothRows,y);
 return [.5*(a+b),.5*(c+d)];
}
function pleat(y,x,z,side){
 const front=s((z+29)/47),a=Math.atan2(x,z),h=y+side*(4+4*Math.cos(2*a+.034*y));
 const crease=(u,w)=>g(u/w)-.72*g((u-w)/(w*.77));
 const folds=6.9*crease(h-233+.18*x+7*Math.sin(a*3),10)+
   7.6*crease(h-265-.46*x+12*Math.sin(2*a),14)-6.1*crease(h-311+.42*x-.17*z,15)
   +4*crease(h-354-.54*x,18);
 const knee=front*(5.6*crease(h-376+.36*x,15)-4*crease(h-415-.49*x,14))+
  (1-front)*(5.9*crease(h-455+.5*x,17)-6.6*crease(h-534-.64*x,16)+3*crease(h-567+.49*x,10));
 const thigh=3*crease(h-619+.48*x,19)+3.6*crease(h-750+.57*x-.06*z,12)-3*crease(h-785-.52*x,17);
 return s((y-216)/13)*folds+knee+thigh+.83*Math.sin(2*a+.025*y);
}
const normals=Array.from({length:56},(_,i)=>[Math.sin(i*tau/56),Math.cos(i*tau/56)]);
function station(y,points,side){
 const [i,o,b,f]=patternRow(clothRows,y);
 const cx=(i+o)/2,cz=(f+b)/2;
 const guard=4.92+1.24*s((389-y)/118)-1.39*s((y-808)/132);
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
  return Math.min(cloth-pleat(y,x-cx,z-cz,side)*s((814-y)/64),limit);
 };
}
export function watchTrousers(skin){
 const rows=new Map();
 for(let y=192;y<=1024;y+=4)rows.set(y,[[],[]]);
 for(const [j,[x,y,z]] of skin.vertices.entries()){
  if(y<164||y>1065||skin.areas[j].endsWith('arm'))continue;
  for(let h=4*Math.ceil((y-24)/4);h<=y+24;h+=4){
   const line=rows.get(h);
   if(line)line[x<0?1:0].push([Math.abs(x),z,(.008+.032*s((h-756)/114))*(y-h)**2]);
  }
 }
 const field=new Map([...rows].map(([h,[r,l]])=>[h,[station(h,r,1),station(h,l,-1)]]));
 const mesh=skinSurface([[-236,236],[192,1024],[-168,148]],4,(x,y,z)=>{
  const pair=field.get(y),k=x<0?1:0,a=Math.abs(x);
  let primary=pair[k](a,z);
  if(a<96&&y>703){
   const other=pair[1-k](-a,z),soft=4+17*s((y-764)/83);
   primary=Math.min(primary,other)-Math.max(0,soft-Math.abs(primary-other))**2/(4*soft);
  }
  return Math.max(primary,200-y,y-1014);
 });
 const adj=mesh.vertices.map(()=>[]);
 for(const [a,b,c] of mesh.triangles){adj[a].push(b);adj[b].push(c);adj[c].push(a)}
 for(let k=0;k<3;k++)mesh.vertices=mesh.vertices.map((p,i)=>p.map((a,d)=>
  a*.44+adj[i].reduce((v,j)=>v+.56*mesh.vertices[j][d]/adj[i].length,0)));
 return {name:'Bloused fatigue trousers',kind:'ripstop',layer:'trousers',
  ...trimPanel(mesh,(x,y,z)=>Math.min(y-finishHem(x,z),belt-y))};
}
