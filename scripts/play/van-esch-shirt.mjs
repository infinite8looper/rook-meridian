// Van Esch 05. Measurements in stance millimetres, taken at the same
// scan heights through the two profiles, straight on and from behind.
// Half width, centre back, centre front. The placket adds 4 mm forward.
import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';

export const waist=[
 [760,187,-132,155],[818,187,-139,153],[911,181,-142,150],
 [972,175,-137,148],[1044,165,-125,144],[1086,163,-125,140],
 [1140,163,-132,135],[1205,169,-139,130],[1256,175,-141,123],
 [1320,172,-140,111],[1362,153,-130,100],[1390,141,-124,87],
 [1420,115,-107,71],[1440,100,-85,59],[1468,85,-74,56],[1490,78,-63,59]
];
// Inside, outside and sagittal limits. The left arm hangs further back.
export const sleeves=[
 [826,208,290,3,92],[874,208,291,-3,88],[903,207,294,-14,83],
 [951,200,294,-32,70],[1018,191,292,-58,50],[1064,183,284,-65,42],
 [1122,170,278,-82,39],[1164,157,270,-93,35],[1213,141,259,-107,33],
 [1268,127,250,-113,38],[1321,112,235,-118,52],[1379,96,218,-109,63],
 [1409,83,193,-100,53],[1434,74,149,-80,34],[1453,72,101,-55,14]
];
export const bell=t=>Math.exp(-t*t);
export const rise=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
export function armLine(y,s){
 const [a,b,c,d]=patternRow(sleeves,y),k=s<0?-15*rise((1310-y)/345):0;
 return [(a+b)/2,(b-a)/2,(c+d)/2+k,(d-c)/2];
}
export const cuff=(x,z)=>850+.22*(z-(x<0?27:42))+.045*(Math.abs(x)-246);
export const hem=(x,z)=>788+4.5*Math.cos(.031*x-.004*z)+.015*z;
const angles=Array.from({length:48},(_,i)=>[Math.cos(i*Math.PI/24),Math.sin(i*Math.PI/24)]);
function support(rows,cx,r,cz,d,exponent){
 const planes=angles.map(([a,b])=>{
  let h=a*cx+b*cz+(Math.abs(a*r)**exponent+Math.abs(b*d)**exponent)**(1/exponent);
  for(const [x,z,m] of rows)h=Math.max(h,a*x+b*z+m);
  return h;
 });
 return (x,z)=>{
  let edge=-1e5;
  for(let i=0;i<planes.length;i++){
   const e=x*angles[i][0]+z*angles[i][1]-planes[i];
   if(e>edge)edge=e;
   if(edge>36)break;
  }
  return edge;
 };
}
function cutRow(rows,y){
 const [w,b,f]=patternRow(waist,y);
 const coat=support(rows[0],0,w,(b+f)/2,(f-b)/2,1.74);
 const arms=[1,-1].map((s,i)=>{
  const section=armLine(y,s);
  return {section,bound:support(rows[i+1],...section,1.98)};
 });
 const underarm=rise((1175-y)/76),join=10+23*rise((y-1110)/140);
 const elbow=rise((y-879)/58)*rise((1224-y)/126);
 const mid=rise((y-799)/60)*rise((1450-y)/106)*(1-.76*bell((y-1070)/27));
 return (x,z)=>{
  const a=Math.abs(x),{section:[u,,v],bound}=arms[x>0?0:1];
  let body=a>225?50:coat(x,z),sleeve=a<56||y<800||y>1460?50:bound(a,z);
  if(Math.min(body,sleeve)>30)return 30;
  const t=Math.atan2(z-v,a-u),q=x<0?-1:1;
  const fold=.094*y+1.04*Math.sin(t*2+y*.028)+.026*(z-v)+.021*x;
  const pressure=bell((y-1139-.38*(z-v))/20);
  sleeve-=elbow*(3.8*Math.sin(fold)+2.3*Math.sin(1.7*fold+2.3*t+q)-2.7*pressure);
  sleeve-=1.6*Math.sin(3*t+.015*y)*rise((y-876)/59);
  const r=.04*x+.009*z;
  const crease=.058*y+3*Math.cos(.019*x+.006*y)+.011*z;
  body-=mid*(2.6*Math.sin(r-.008*y)+2.2*Math.sin(crease)+1.9*Math.cos(crease*1.4+.02*x));
  body=Math.max(body,752-y);
  sleeve=Math.max(sleeve,817-y,y-1452);
  const divider=199-27*rise((y-889)/232);
  body=Math.max(body,a-divider+5*underarm-50*(1-underarm));
  sleeve=Math.max(sleeve,divider-a+5*underarm-50*(1-underarm));
  const blend=Math.max(0,join-Math.abs(body-sleeve));
  return Math.min(body,sleeve)-blend*blend/(4*join);
 };
}

export function fieldCoat(skin){
 const planes=new Map(),step=4;
 for(let y=740;y<=1504;y+=step)planes.set(y,[[],[],[]]);
 // The upper sleeve and shoulder share a foundation. Add each measured
 // station's ease to the tangent support, decaying across nearby planes.
 skin.vertices.forEach(([x,h,z],i)=>{
  if(h<732||h>1489)return;
  const arm=skin.areas[i].endsWith('arm');
  for(let y=Math.ceil((h-16)/step)*step;y<=h+16;y+=step){
   const row=planes.get(y);
   if(!row)continue;
   const pad=8+3*bell((h-1070)/135)+4*rise((h-1350)/60)-.064*(y-h)**2;
   if(!arm||h>1365)row[0].push([x,z,pad-(arm?42*rise((1410-h)/45):0)]);
   if(arm)row[x>0?1:2].push([Math.abs(x),z,pad]);
  }
 });
 const slices=new Map();
 for(const [y,row] of planes)slices.set(y,cutRow(row,y));
 const mesh=skinSurface([[-324,324],[740,1504],[-188,196]],step,
  (x,y,z)=>Math.max(y-1495,slices.get(y)(x,z)));
 const neighbors=mesh.vertices.map(()=>[]);
 for(const [a,b,c] of mesh.triangles){
  neighbors[a].push(b);neighbors[b].push(c);neighbors[c].push(a);
 }
 for(let j=0;j<4;j++)mesh.vertices=mesh.vertices.map((p,i)=>p.map((x,k)=>{
  const v=neighbors[i];
  return .32*x+.68*v.reduce((s,b)=>s+mesh.vertices[b][k],0)/v.length;
 }));
 const cut=trimPanel(mesh,(x,y,z)=>Math.min(
  y-(Math.abs(x)>199?cuff(x,z):hem(x,z)),1483-y-111*rise(z/49)*bell(x/60)));
 return {name:'Waxed survey coat',kind:'canvas',layer:'coat',...cut};
}
