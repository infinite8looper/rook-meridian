// Motor pool jacket in the clerk's standing working frame. Front and
// rear widths, both profile depths, with allowance under the gussets.
import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {clerkBell as g,clerkEase as s} from './clerk-head.mjs';

export const waist=[
 [950,171,-137,109],[970,176,-141,114],[1014,170,-139,113],[1044,162,-136,116],
 [1104,157,-138,118],[1156,156,-142,120],[1209,165,-145,118],[1261,172,-148,115],
 [1312,179,-151,117],[1355,184,-148,104],[1390,186,-139,89],[1410,181,-135,76],
 [1430,165,-126,68],[1450,149,-115,63],[1470,130,-103,63],[1490,100,-89,63],
 [1510,81,-73,63],[1532,69,-67,63],[1565,66,-63,61]
];
export const sleeves=[
 [842,201,279,-2,89],[894,206,278,-8,79],[910,204,281,-15,74],[931,201,286,-20,65],
 [972,195,287,-36,57],[1026,186,286,-57,49],[1080,178,282,-74,38],[1130,171,278,-87,35],
 [1170,166,268,-93,30],[1195,162,265,-97,28],[1232,153,261,-101,30],[1269,148,255,-105,34],
 [1320,133,249,-110,44],[1356,127,245,-111,48],[1383,119,236,-108,50],[1416,111,222,-98,44],
 [1442,97,201,-87,42],[1468,89,143,-78,37],[1492,76,90,-50,19]
];
export function armCentre(y,side){
 const [l,r,b,f]=patternRow(sleeves,y);
 return [(l+r)/2-(side<0?3:0),(b+f)/2+(side<0?5.1-10.8*s((1138-y)/175):0)];
}
export const hem=(x,z)=>969.6-3.3*s((-z+26)/86)+.65*Math.cos(.033*x);
export const cuff=(x,z)=>862-3*s((x+124)/208)+.247*(z-34)+.042*(Math.abs(x)-247);
export const collar=(x,z)=>1489+67*s((82-z)/148)-31*s((22-Math.abs(x))/18)*s((z-25)/31);
export const frontRows=[1026,1081,1142,1205,1257,1311,1365,1407];
export const backRows=[1026,1080,1138,1191,1247,1303,1356,1421];
export function channel(y,x,z){
 const a=Math.abs(x),front=z>0;
 const end=front?135:122+(y-1030)*.048;
 const mask=s((end-a)/14)*(front?s((a-15)/11):1)*s((Math.abs(z)-41)/30);
 let distance=200;
 for(const h of front?frontRows:backRows){
  const sag=.00023*x*x*Math.sin(h/62)+1.4*Math.sin(.034*x+.008*h);
  distance=Math.min(distance,Math.abs(y-h+sag));
 }
 return {distance,mask};
}
const planes=Array.from({length:56},(_,i)=>[Math.cos(i*Math.PI/28),Math.sin(i*Math.PI/28)]);
// Intersect the pattern and skin support half spaces in each section.
function support(samples,x,z,w,d,exponent){
 const offsets=planes.map(([u,v])=>{
  const radius=(Math.abs(w*u)**exponent+Math.abs(d*v)**exponent)**(1/exponent);
  let bound=x*u+z*v+radius;
  for(const [i,j,margin] of samples)bound=Math.max(bound,i*u+j*v+margin);
  return bound;
 });
 return (u,v)=>{
  let d=-Infinity;
  for(let k=0;k<planes.length&&d<31;k++)d=Math.max(d,planes[k][0]*u+planes[k][1]*v-offsets[k]);
  return d;
 };
}
function section(y,[core,right,left]){
 const [w,b,f]=patternRow(waist,y),main=support(core,0,(b+f)/2,w,(f-b)/2,1.695);
 const [i,j,r,t]=patternRow(sleeves,y);
 const arms=[right,left].map((samples,k)=>{
  const [cx,cz]=armCentre(y,k?-1:1);
  return {cx,cz,distance:support(samples,cx,cz,(j-i)/2,(t-r)/2,1.97)};
 });
 const bridge=s((y-1178)/77),smooth=5+22*bridge;
 const seam=192-32*s((y-954)/254);
 const taper=s((1436-y)/109)*s((y-997)/34);
 return (x,z)=>{
  const a=Math.abs(x),{cx,cz,distance}=arms[x>0?0:1];
  let trunk=y<948||a>227?60:main(x,z),arm=y>1495||a<39?60:distance(a,z);
  if(Math.min(arm,trunk)>28)return 28;
  const theta=Math.atan2(z-cz,a-cx);
  const bend=y+.305*(a-cx)+.294*(z-cz)+6*Math.sin(.061*x+.039*z);
  const crease=4.3*g((bend-1093)/16)-3.6*g((bend-1112)/10)+5.45*g((bend-1138)/16)
   -3.7*g((bend-1156)/10)+3.8*g((bend-1172)/16);
  const gathers=(1+Math.sin(11*theta+.043*y))*(2.6*g((y-932)/23)+1.53*g((y-986)/41));
  arm-=crease*s((z-cz+55)/69)+gathers+s((y-916)/46)*s((1414-y)/63)*
   (1.61*Math.sin(.025*y+3*theta)+1.09*Math.cos(.059*y-5*theta));
  const {distance:d,mask}=channel(y,x,z);
  const stress=y-.66*a-5*Math.sin(.034*z+.018*x);
  trunk-=taper*(mask*(3.25-6.3*g(d/5.9))+.85*Math.sin(.075*x+.047*y)+
   (1-.75*mask)*(3.3*g((stress-1010)/18)-3.4*g((stress-1036)/12)+1.83*Math.sin(.077*y-.03*z)));
  trunk=Math.max(trunk,948-y,a-seam+4.8-115*bridge);
  arm=Math.max(arm,seam-a+4.8-115*bridge,y-1489);
  const q=Math.max(0,smooth-Math.abs(arm-trunk));
  return Math.min(arm,trunk)-q*q/(4*smooth);
 };
}
export function clerkShell(skin){
 const rows=new Map(),step=4;
 for(let h=820;h<=1576;h+=step)rows.set(h,[[],[],[]]);
 skin.vertices.forEach(([x,y,z],k)=>{
  if(y<816||y>1572||y>1532&&z>63)return;
  const arm=skin.areas[k].endsWith('arm');
  for(let h=Math.ceil((y-15)/step)*step;h<=y+15;h+=step){
   const row=rows.get(h);if(!row)continue;
   const room=6.88+7.2*g((y-1138)/72)+5.2*g((y-1385)/84)+3.8*g((y-936)/46)-.062*(y-h)**2;
   if(!arm||y>1409)row[0].push([x,z,room-(arm?19*s((1472-y)/62):0)]);
   if(arm)row[x>0?1:2].push([Math.abs(x),z,room]);
  }
 });
 const fields=new Map([...rows].map(([y,row])=>[y,section(y,row)]));
 const shell=skinSurface([[-312,312],[820,1576],[-180,168]],step,
  (x,y,z)=>Math.max(826-y,y-1568,fields.get(y)(x,z)));
 const adj=shell.vertices.map(()=>[]);
 for(const [a,b,c] of shell.triangles){adj[a].push(b);adj[b].push(c);adj[c].push(a)}
 for(let k=0;k<4;k++)shell.vertices=shell.vertices.map((p,i)=>p.map((v,j)=>
  v*.47+adj[i].reduce((x,k)=>x+shell.vertices[k][j]*.53/adj[i].length,0)));
 const fitted=trimPanel(shell,(x,y,z)=>Math.min(collar(x,z)-y,y-(Math.abs(x)>192?cuff:hem)(x,z)));
 return {name:'Quilted deck jacket',layer:'coat',kind:'quilt',...fitted};
}
