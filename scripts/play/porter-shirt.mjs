// Medical porter. All distances here are in the fixed 04 working frame.
// Half breadth from body 1/4 and rear/front depth from 3/5. The profile
// collar rises 36 mm from front to nape. Cuff rows have a forward rake.
import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {porterBell as g,porterEase as s} from './porter-head.mjs';

export const waist=[
 [969,171,-113,119],[1000,164,-106,121],[1030,158,-91,124],[1055,151,-83,124],
 [1113,136,-78,123],[1161,128,-83,122],[1210,132,-85,124],[1248,140,-87,126],
 [1286,145,-89,125],[1320,154,-94,115],[1350,160,-106,103],[1392,158,-109,79],
 [1420,149,-103,69],[1448,131,-92,65],[1472,102,-80,64],[1490,75,-68,65],
 [1516,64,-56,67],[1540,60,-54,68]
];
// Sleeve inside/outside and sagittal edges. Tuck the extra material
// above the 46 mm turn and gather across the flexion plane at y1143.
export const sleeves=[
 [886,201,269,5,80],[915,201,267,4,75],[949,202,265,-7,66],
 [976,192,272,-18,56],[1004,189,267,-27,47],[1050,179,263,-45,38],
 [1092,168,258,-62,32],[1143,159,253,-76,24],[1182,154,247,-79,26],
 [1220,145,243,-84,31],[1250,138,236,-88,35],[1300,131,228,-90,43],
 [1350,119,216,-98,57],[1390,102,204,-97,55],[1414,97,194,-92,46],
 [1439,94,175,-84,35],[1466,78,132,-67,26],[1485,61,89,-44,20]
];
export function armCentre(y,side){
 const [l,r,b,f]=patternRow(sleeves,y),sag=side<0?15*s((1210-y)/168):0;
 return [(l+r)*.5,(f+b)*.5-sag];
}
export const hem=(x,z)=>1008+10*s((60-z)/145)-3.7*g(x/61);
export const collar=(x,z)=>1493+34*s((55-z)/88)+1.7*Math.sin(.04*x);
export const cuff=(x,z)=>906+.189*(z-(x>0?41:26))-.05*(Math.abs(x)-236);
const angles=Array.from({length:48},(_,i)=>[Math.cos(i*Math.PI/24),Math.sin(i*Math.PI/24)]);
function station(samples,cx,cz,w,d,power){
 const bounds=angles.map(([u,v])=>{
  let max=u*cx+v*cz+Math.hypot(Math.abs(w*u)**(power/2),Math.abs(d*v)**(power/2))**(2/power);
  for(const [x,z,r] of samples)max=Math.max(max,x*u+z*v+r);
  return max;
 });
 return (x,z)=>{
  let e=-1000;
  for(let k=0;k<48&&e<28;k++)e=Math.max(e,x*angles[k][0]+z*angles[k][1]-bounds[k]);
  return e;
 };
}
function section(y,[core,r,l]){
 const [w,b,f]=patternRow(waist,y),trunk=station(core,0,(b+f)/2,w,(f-b)/2,1.78);
 const [a,d,m,n]=patternRow(sleeves,y);
 const arm=[1,-1].map((q,i)=>{
  const [u,v]=armCentre(y,q);
  return {u,v,field:station(i?l:r,u,v,(d-a)/2,(n-m)/2,2)};
 });
 const joined=s((y-1204)/83),soft=6+24*joined;
 const seam=188-46*s((y-946)/299);
 const ease=s((y-947)/37)*s((1390-y)/109);
 const tuck=s((y-1047)/36)*s((1420-y)/124);
 return (x,z)=>{
  const right=x>0,h=Math.abs(x),{u,v,field}=arm[right?0:1];
  let main=y<978||h>205?50:trunk(x,z);
  let tube=h<46||y>1494?50:field(h,z);
  if(Math.min(main,tube)>28)return 28;
  const t=Math.atan2(z-v,h-u),side=right?1:-1;
  const phase=y+.36*(z-v)-.19*(h-u)+4*Math.sin(t*3+side);
  const pressure=phase+10*Math.cos(t*1.8+.022*y);
  const pulled=7*g((pressure-1094)/14)-4*g((pressure-1119)/10)+6.5*g((pressure-1148)/13)
   -5.8*g((pressure-1161)/10)+6*g((pressure-1179)/13);
  tube-=ease*(pulled+2.4*Math.sin(.033*y+3*t)+2.8*Math.sin(.018*phase-2*t));
  tube-=2.36*g((y-970)/17)*(1.4+Math.cos(13*t+.049*y));
  const bend=y-.56*h+2*Math.sin(.017*z+.04*x);
  const pull=y+.65*h+4.5*Math.sin(.031*z-.025*y);
  const fold=2.8*g((bend-1068)/21)-2.1*g((bend-1084)/9)+3.5*g((bend-1187)/15)
   +3.7*g((pull-1245)/24)-3*g((pull-1230)/12)-2.1*g((pull-1338)/9);
  main-=tuck*(fold+1.94*Math.sin(.061*x+.009*y)*Math.sin(.031*y-.012*z)+1.2*Math.sin(.098*z+.034*y));
  main-=2.2*g((y-1067)/19)*Math.cos(.145*x+.08*z+.027*y);
  main+=1.8*g((y-1502)/28)*Math.cos(.082*x+.04*z+.23*y);
  main=Math.max(main,980-y,h-seam+6-88*joined);
  tube=Math.max(tube,seam-h+6-88*joined,y-1490);
  const k=Math.max(0,soft-Math.abs(main-tube));
  return Math.min(main,tube)-k*k/(4*soft);
 };
}

export function porterShell(skin){
 const samples=new Map(),step=4;
 for(let y=876;y<=1548;y+=step)samples.set(y,[[],[],[]]);
 skin.vertices.forEach(([x,y,z],i)=>{
  if(y<864||y>1531||y>1506&&z>69)return;
  const arm=skin.areas[i].endsWith('arm');
  for(let h=Math.ceil((y-14)/step)*step;h<=y+14;h+=step){
   const row=samples.get(h);
   if(!row)continue;
   const ease=6.3+6.3*g((y-1148)/75)+4.9*g((y-1020)/95)+3.5*g((y-1400)/97)-.068*(y-h)**2;
   if(!arm||y>1419)row[0].push([x,z,ease-(arm?29*s((1475-y)/62):0)]);
   if(arm)row[x>0?1:2].push([Math.abs(x),z,ease]);
  }
 });
 const fields=new Map([...samples].map(([h,row])=>[h,section(h,row)]));
 const shell=skinSurface([[-304,304],[876,1548],[-152,164]],step,
  (x,y,z)=>Math.max(884-y,y-1538,fields.get(y)(x,z)));
 const star=shell.vertices.map(()=>[]);
 for(const [u,v,w] of shell.triangles){star[u].push(v);star[v].push(w);star[w].push(u)}
 for(let k=0;k<4;k++)shell.vertices=shell.vertices.map((p,i)=>p.map((x,j)=>
  x*.42+star[i].reduce((a,b)=>a+.58*shell.vertices[b][j]/star[i].length,0)));
 const panel=trimPanel(shell,(x,y,z)=>Math.min(collar(x,z)-y,y-(Math.abs(x)>179?cuff:hem)(x,z)));
 return {name:'Porter jacket',layer:'coat',kind:'drill',...panel};
}
