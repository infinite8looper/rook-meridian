// Orderly 01. Work in the 04 standing frame (+X = his right, +Z = front).
import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {rounded} from './orderly-stance.mjs';

const {abs,max,min,cos,sin,pow}=Math;
const clamp=t=>max(0,min(1,t));
const bell=(v,w)=>Math.exp(-((v/w)**2));

// Level, half width, back, front. Front row 321 and rear 323 mark
// the elastic edge. Hold space for trouser seams under the gathered band.
const torso=[
 [909,182,-130,137],[961,176,-130,137],[1002,176,-128,136],
 [1021,174,-130,139],[1060,163,-121,138],[1108,161,-117,137],
 [1156,162,-119,139],[1201,164,-129,139],[1243,167,-135,136],
 [1274,169,-136,135],[1318,172,-134,125],[1358,175,-133,112],
 [1403,177,-125,90],[1425,176,-118,80],[1446,163,-111,68],
 [1465,148,-102,59],[1481,124,-93,62],[1492,100,-84,65],
 [1505,81,-77,67],[1516,74,-72,70],[1528,71,-68,74],
 [1546,66,-63,75],[1569,64,-61,76]
];
// Inner edge, outside, back, front. A forward wrist and the bunching
// just above it are particularly visible from the rear. Leave the small
// space between the elastic waistband and the inside of each forearm.
const arm=[
 [875,211,282,-15,80],[903,213,280,-14,72],[939,208,280,-22,63],
 [949,198,287,-29,66],[970,189,292,-36,68],[997,188,289,-47,65],
 [1042,178,286,-58,57],[1071,172,281,-67,54],[1107,161,277,-79,48],
 [1148,156,272,-86,42],[1193,154,264,-92,44],[1231,150,257,-94,52],
 [1276,143,249,-95,60],[1317,131,238,-95,67],[1350,116,235,-98,80],
 [1386,103,228,-101,84],[1415,99,219,-99,75],[1431,97,212,-95,67],
 [1445,93,198,-91,48],[1458,85,174,-85,33],[1472,69,142,-75,20],
 [1485,56,115,-60,8],[1500,33,74,-43,1],[1516,22,38,-32,-3]
];
export const armRow=y=>{
 const [l,r,b,f]=patternRow(arm,y);
 const drop=bell(y-1160,183)*clamp((y-972)/61)*clamp((1390-y)/87);
 return [l,r-drop*3.6,b+drop*6,f-drop*9];
};
export const trunkRow=y=>patternRow(torso,y);
export const hem=(x,z)=>963+2.8*sin(.024*x+.88)+1.7*cos(.043*z-.011*x);
export const wrist=(x,z)=>902-.14*(abs(x)-246)+.13*(z-32);
export const neck=(x,z)=>1537-.32*z-26*bell(x,31)*clamp(z/47);
export const collarLine=(x,z)=>neck(x,z)-49-5*clamp(z/52);
export const yoke=(x,z)=>z<0?1414-39*(abs(x)/190)**2:1458-69*(abs(x)/173)**.93;
export const sideLine=(y,z)=>109+49*clamp((y-1145)/158)**1.38+11*bell(y-1020,71)+8*clamp(-z/70);
export const dart=y=>94+16*bell(y-1036,60)+10*bell(y-1410,69);

function field(y){
 const [r,b,f]=trunkRow(y),[l,h,rear,fore]=armRow(y);
 const blend=clamp((y-1059)/104)*35*clamp((1506-y)/38);
 const waist=bell(y-1041,62),elbow=bell(y-1124,74),gather=bell(y-969,48);
 return (x,z)=>{
  const a=abs(x),u=a/r,v=(2*z-b-f)/(f-b);
  const fall=2.22*sin(.058*x+.016*y+1.3*sin(.026*z))+1.12*sin(.103*x-.024*y);
  const relief=sin(.101*y+.042*x+1.82*sin(x*.043))+sin(.057*y-.071*x+.9*cos(x*.062));
  const pinch=sin(.087*y-.085*a+1.32*sin(.014*z+.016*y));
  const fold=bell(y-1110,100)*bell(a-107,60)*pinch+1.1*bell(y-1343,73)*bell(a-126,48)*sin(.082*y+.04*a);
  const ease=clamp((y-1000)/20)*clamp((1470-y)/55)*(1-clamp((u-.72)*4)*clamp((1115-y)/70));
  const n=2.08+.59*clamp((1464-y)/50);
  const scrunch=bell(y-1014,19)*(sin(.216*x+.06*y)+.66*sin(.344*x+.044*y));
  const ridge=fall+fold*4.27+waist*(z<0?5.88:4.54)*relief+4.7*scrunch;
  const stand=clamp((y-1499)/30)*1.85*sin(.204*y+.074*z+.031*x);
  const body=(pow(pow(u,n)+pow(abs(v),n),1/n)-1)*r-ridge*ease*(1-.74*bell(a-140,15)*bell(y-1103,96)*clamp(z/60))-stand;
  const i=(2*a-l-h)/(h-l),j=(2*z-rear-fore)/(fore-rear);
  const pleat=elbow*(4.25*sin(.095*y+.032*x+.055*z+1.29*sin(.051*z-.038*a))+
   1.65*sin(.175*y-.093*z+.059*a));
  const squeeze=gather*(3.69*sin(.123*y-.095*z+.038*a)+2.18*sin(.162*a+.17*z+.074*y));
  const weight=clamp((y-942)/12)*clamp((1468-y)/76)*(1-clamp(-i*1.52)*clamp((1142-y)/89));
  const sleeve=(Math.hypot(i,j)-1)*(h-l)/2-weight*(pleat+squeeze+2.39*cos(.087*z-.032*y+.064*x));
  return min(body,sleeve)-(blend?max(0,blend-abs(body-sleeve))**2/(4*blend):0);
 };
}
function jacketNet(){
 const rows=new Map();
 const surface=skinSurface([[-310,310],[870,1575],[-160,160]],5,(x,y,z)=>{
  if(!rows.has(y))rows.set(y,field(y));
  return max(879-y,y-1568,rows.get(y)(x,z));
 });
 return {name:'Uniform',kind:'linen',layer:'jacket',...surface};
}

export function orderlyJacket(){
 let base=trimPanel(jacketNet(),(x,y,z)=>y-(abs(x)>185?wrist(x,z):hem(x,z)));
 base=trimPanel(base,(x,y,z)=>neck(x,z)-y);
 return rounded(base);
}

// Sample the actual rounded shell, including its folds, when attaching
// a pocket or a seam. The returned coordinate is on the nearest triangle.
export function draper(shell){
 const charts=[1,2].map(axis=>{
  const u=(axis+1)%3,v=(axis+2)%3;
  const key=(x,y)=>Math.floor(x/12)+512*Math.floor(y/12),groups=new Map();
  for(const tri of shell.triangles){
   const pts=tri.map(i=>shell.vertices[i]),[p,q,r]=pts;
   const a=q[u]-p[u],b=q[v]-p[v],c=r[u]-p[u],d=r[v]-p[v],den=a*d-c*b;
   if(abs(den)<1e-9)continue;
   const sample=(x,y)=>{
    const s=((x-p[u])*d-(y-p[v])*c)/den,t=((y-p[v])*a-(x-p[u])*b)/den;
    if(s>=-1e-7&&t>=-1e-7&&s+t<1.0000001)return p[axis]+s*(q[axis]-p[axis])+t*(r[axis]-p[axis]);
   };
   const low=k=>Math.floor(min(...pts.map(p=>p[k]))/12),high=k=>Math.floor(max(...pts.map(p=>p[k]))/12);
   for(let x=low(u);x<=high(u);x++)for(let y=low(v);y<=high(v);y++){
    const i=x+512*y;
    if(!groups.has(i))groups.set(i,[]);
    groups.get(i).push(sample);
   }
  }
  return (x,y,side=1)=>{
   let best=-Infinity;
   for(const fn of groups.get(key(x,y))??[]){
    const z=fn(x,y);
    if(z!=null)best=max(best,z*side);
   }
   if(!Number.isFinite(best))throw Error('Outside jacket at '+[axis,x,y,side]);
   return best*side;
  };
 });
 const [top,depth]=charts;
 const front=(x,y,h=0)=>[x,y,depth(x,y)+h];
 const back=(x,y,h=0)=>[x,y,depth(x,y,-1)-h];
 const shoulder=(x,z,h=0)=>[x,top(z,x)+h,z];
 const arm=(s,y,t,h=0)=>{
  const [l,r,b,f]=armRow(y);
  const x=(l+r)/2,z=(b+f)/2;
  const c=cos(t),d=sin(t);
  let lo=0,hi=104;
  const test=field(y);
  for(let i=0;i<16;i++){
   const m=(lo+hi)/2;
   if(test(s*(x+c*m),z+d*m)>0)hi=m;else lo=m;
  }
  return [s*(x+c*(lo+h)),y,z+d*(lo+h)];
 };
 return {front,back,shoulder,arm};
}
export function splitJacket(shell){
 const collar=(x,y,z)=>y-collarLine(x,z),arms=(x,y,z)=>abs(x)>185?wrist(x,z)+42-y:-1;
 const panels=[
  trimPanel(trimPanel(shell,(...p)=>-collar(...p)),(...p)=>-arms(...p)),
  {...trimPanel(shell,collar),name:'Turned collar',kind:'stand'},
  ...[-1,1].map(s=>({...trimPanel(shell,(x,y,z)=>s*x>185?arms(x,y,z):-1),name:'Rib cuff '+s,kind:'rib'}))
 ];
 // A cut can round onto an adjacent boundary point. Coalesce it
 // before binding and remove any collapsed triangle at that edge.
 return panels.map(m=>{
  const vertices=[],unique=new Map();
  const map=rounded(m).vertices.map(p=>{
   const key=p.join(',');
   if(!unique.has(key))unique.set(key,vertices.push(p)-1);
   return unique.get(key);
  });
  const triangles=m.triangles.map(t=>t.map(i=>map[i])).filter(t=>new Set(t).size===3);
  return {...m,vertices,triangles};
 });
}
