// Measurements on the 04 body and her own 01 turnarounds. Positive X
// is the medic's right. The wide neck base is fixed by the archived cut.
import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {rounded} from './medic-stance.mjs';

const {abs,max,min,sin,cos,hypot}=Math;
const clamp=t=>max(0,min(1,t));
const bell=(v,w)=>Math.exp(-((v/w)**2));
// Front edge around row 314, back edge about 309. Fitted sections
// for the elastic waistband, narrow waist, bust and raised collar.
const trunk=[
 [913,177,-126,139],[979,172,-107,147],[1007,170,-98,149],
 [1033,167,-91,149],[1053,158,-82,152],[1094,149,-69,150],
 [1144,147,-67,149],[1185,150,-73,151],[1231,154,-82,152],
 [1266,157,-84,155],[1291,158,-90,152],[1321,168,-92,146],
 [1354,168,-95,123],[1382,157,-93,104],[1418,155,-94,90],
 [1449,148,-89,77],[1471,137,-82,68],[1484,99,-78,67],
 [1497,79,-67,63],[1511,69,-61,68],[1532,65,-56,74],
 [1554,59,-55,74]
];
// Inner and outer sleeve, then back and front of the sleeve. The
// gathered cloth above the buttoned cuff projects farther forward.
const arms=[
 [864,208,274,-4,85],[892,209,272,-3,80],[931,204,271,-12,69],
 [943,196,277,-17,75],[971,188,277,-23,70],[1004,179,269,-33,62],
 [1041,175,265,-45,53],[1082,168,266,-54,46],[1111,161,261,-60,43],
 [1142,152,248,-62,39],[1179,146,240,-68,42],[1211,145,236,-70,44],
 [1262,137,222,-72,46],[1293,124,214,-78,51],[1321,111,211,-83,68],
 [1351,107,204,-86,72],[1376,98,196,-85,71],[1400,89,183,-84,70],
 [1419,87,171,-82,61],[1437,83,158,-80,51],[1458,78,146,-73,38],
 [1474,65,127,-65,19],[1484,39,92,-54,11],[1497,21,48,-41,-6],
 [1516,14,28,-27,-12]
];
export const armRow=y=>patternRow(arms,y);
export const trunkRow=y=>patternRow(trunk,y);
export const hem=(x,z)=>981-4.3*cos(.018*x)+1.83*sin(.043*z+.02*x);
export const wrist=(x,z)=>892-.132*(abs(x)-241)+.167*(z-36);
export const neck=(x,z)=>1522-.33*z-27*clamp(z/49)*bell(x,23);
export const collarLine=(x,z)=>neck(x,z)-38-7*clamp(-z/31);
export const yoke=(x,z)=>z<0?1383-29*(x/169)**2:1460-86*(abs(x)/166)**.96;
export const sideLine=(y,z)=>101+35*clamp((y-1175)/141)**1.45+6*bell(y-1030,62)+15*clamp((37-z)/51);
export const dart=y=>85+12*bell(y-1063,53)+23*bell(y-1395,107);

function field(y){
 const [a,back,front]=trunkRow(y),[l,r,b,f]=armRow(y);
 const blend=28*clamp((y-1115)/98)*clamp((1501-y)/25);
 const waist=bell(y-1084,68),gather=bell(y-1033,32),elbow=bell(y-1101,68);
 return (x,z)=>{
  const q=abs(x),u=q/a,v=(2*z-front-back)/(front-back);
  const n=2.22+.55*clamp((1470-y)/86);
  const cut=clamp((y-1022)/19)*clamp((1443-y)/78)*(1-.8*clamp((u-.76)*4)*clamp((1113-y)/56));
  const fold=sin(.121*y+.068*q+1.03*cos(.039*z-.036*x))+.41*cos(.192*y-.039*x);
  const waistline=waist*(z>35?3.95:5.44)*fold+gather*(3.1*sin(.219*x+.03*y)+1.94*cos(.101*x-.03*z));
  const drape=1.78*cos(.097*x+.041*y+.036*z)+1.69*sin(.031*x-.063*y);
  const dart=bell(q-94,32)*bell(y-1215,110)*sin(.101*y-.026*x+.061*z)*2.14;
  const collar=clamp((y-1489)/26)*(1.05*sin(.069*x-.258*y+.036*z)+.44*cos(.19*x+.079*z));
  const body=((u**n+abs(v)**n)**(1/n)-1)*a-cut*(waistline+dart+drape)-collar;
  const i=(2*q-r-l)/(r-l),j=(2*z-f-b)/(f-b);
  const crush=sin(.179*y+.087*z+.09*x)+.45*cos(.204*y+.152*z+.034*q);
  const tension=elbow*(3.43*sin(.116*y-.057*q+.066*z+sin(.047*z))+2.18*cos(.066*y+.017*x+.021*z));
  const pleat=bell(y-964,41)*3.1*crush+tension+1.4*sin(.107*z+.057*x-.023*y);
  const shade=clamp((y-932)/18)*clamp((1422-y)/57)*(1-clamp(-i*1.67)*clamp((1156-y)/70));
  const arm=(hypot(i,j)-1)*(r-l)/2-shade*pleat+
   2.11*clamp(i)*bell(y-1119,99)+3.24*clamp(j)*bell(y-969,51);
  return min(body,arm)-(blend>0?max(0,blend-abs(body-arm))**2/(4*blend):0);
 };
}
export function medicJacket(){
 const rows=new Map();
 const surface=skinSurface([[-295,295],[850,1565],[-155,180]],5,(x,y,z)=>{
  if(!rows.has(y))rows.set(y,field(y));
  return max(858-y,y-1558,rows.get(y)(x,z));
 });
 let shell={name:'Slate medic uniform',kind:'linen',layer:'jacket',...surface};
 shell=trimPanel(shell,(x,y,z)=>y-(abs(x)>178?wrist(x,z):hem(x,z)));
 return rounded(trimPanel(shell,(x,y,z)=>neck(x,z)-y));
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
  let lo=0,hi=103;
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
 const collar=(x,y,z)=>y-collarLine(x,z),arms=(x,y,z)=>abs(x)>178?wrist(x,z)+43-y:-1;
 const panels=[
  trimPanel(trimPanel(shell,(...p)=>-collar(...p)),(...p)=>-arms(...p)),
  {...trimPanel(shell,collar),name:'Turned collar',kind:'stand'},
  ...[-1,1].map(s=>({...trimPanel(shell,(x,y,z)=>s*x>178?arms(x,y,z):-1),name:'Folded cuff '+s,kind:'rib'}))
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
