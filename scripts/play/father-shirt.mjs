// Father 05. Positive X is his right, positive Z is forward, dimensions in mm.
// Horizontal sections measured on body-1/3/4/5 and checked over the fitted 04.
// Shirt and waterproof have independent fields, cuts, folds and armholes.
import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
const {exp,sin,cos,min,max,abs,hypot,atan2}=Math;
const ease=(v,a,b)=>{const t=max(0,min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
const bell=x=>exp(-x*x);

// Height, half-width, centre back and front, rounded section exponent.
const check=[
 [831,181,-112,141,2.68],[875,171,-115,139,2.66],[925,166,-121,134,2.65],
 [992,156,-114,128,2.57],[1065,149,-101,123,2.52],[1135,149,-107,120,2.56],
 [1198,153,-118,119,2.54],[1250,159,-125,121,2.49],[1302,163,-135,115,2.55],
 [1352,167,-131,100,2.62],[1398,154,-121,83,2.57],[1430,145,-105,77,2.54],
 [1465,122,-86,80,2.49],[1488,104,-74,78,2.43],[1515,80,-64,75,2.18]
];
const coat=[
 [790,184,-133,203,2.77],[852,183,-132,201,2.8],[905,181,-137,200,2.73],
 [980,170,-142,192,2.6],[1060,168,-143,185,2.55],[1130,166,-142,178,2.56],
 [1200,171,-141,171,2.59],[1250,175,-145,165,2.67],[1300,178,-147,154,2.7],
 [1350,180,-146,137,2.81],[1395,174,-136,117,2.8],[1430,159,-123,100,2.7],
 [1465,139,-98,96,2.6],[1492,119,-85,96,2.6],[1520,94,-79,96,2.35],[1548,81,-71,90,2.32]
];

// Height, inner/outer edge, rear/front of the near sleeve. Infer a short
// sleeve on the checked layer. The painted wrist only shows the waterproof.
const inner=[
 [1080,182,286,-44,69],[1140,169,278,-58,62],[1200,157,266,-70,59],
 [1250,136,255,-76,56],[1300,124,246,-89,59],[1330,117,240,-99,81],
 [1360,102,235,-102,84],[1385,87,224,-103,81],[1410,78,206,-98,71],
 [1440,70,176,-91,63],[1475,70,139,-65,40],[1490,76,118,-51,26],[1500,80,107,-35,5]
];
const outer=[
 [782,201,285,5,152],[838,198,293,0,145],[882,198,296,-3,128],
 [934,195,301,-15,111],[1000,188,301,-34,98],[1068,181,299,-58,90],
 [1136,162,292,-78,84],[1200,145,281,-87,79],[1250,127,268,-98,76],
 [1300,109,261,-107,87],[1360,90,250,-118,103],[1390,74,239,-116,98],
 [1420,60,215,-112,89],[1452,59,183,-101,76],[1482,61,148,-86,67],
 [1500,67,125,-69,46],[1513,78,109,-43,22],[1520,85,99,-26,2]
];

const gap=[[800,38,39],[855,36,37],[930,32,29],[1040,27,26],[1160,24,23],
 [1214,24,23],[1250,27,28],[1290,34,38],[1338,44,51],[1385,59,66],[1410,66,74],
 [1450,76,81],[1490,80,81],[1545,77,78]];
export const opening=(s,y)=>patternRow(gap,y)[s>0?0:1];

export function sleeveAxis(s,y,shell=true){
 const [lo,edge,rear,front]=patternRow(shell?outer:inner,y);
 const hi=edge-(shell?4+5*ease(y,871,970)*ease(y,1394,1320):0);
 const lean=s<0?ease(y,1100,843):0;
 return [(lo+hi)/2-lean*6,(hi-lo)/2,(rear+front)/2-lean*4,(front-rear)/2];
}

export function fatherRow(y,shell){
 const [half,back,front,p]=patternRow(shell?coat:check,y);
 const z0=(front+back)*.5,rz=(front-back)*.5;
 const arms=[sleeveAxis(-1,y,shell),sleeveAxis(1,y,shell)];
 const join=3+25*ease(y,1160,1300)+(shell?9*ease(y,1060,1125):0);
 const lower=ease(y,1340,938);
 const elbow=bell((y-1109)/83),gather=bell((y-915)/46);
 const width=shell?1:.43;
 return (x,z)=>{
  const a=abs(x),t=atan2(x,z-z0);
  const edge=rz*((abs(x/half)**p+abs((z-z0)/rz)**p)**(1/p)-1);
  const sway=sin(.013*y+4*t)*.87;
  const long=1.7*sin(12*t+.009*y+sway)+1.4*sin(22*t-sway)+.7*sin(31*t-.02*y);
  const under=bell((a-116+.12*(y-1170))/14)*bell((y-1200)/129);
  const crinkle=bell((y-915)/74)*sin(.085*y+3*sin(5*t)+.033*x);
  const underarm=shell?ease(y,1020,1074)*ease(y,1180,1125)*ease(a,116,167)*ease(a,233,182):0;
  const waist=bell((y-860)/58)*ease(a,136,170);
  const core=edge-width*(1-underarm)*(1-waist)*(long*(.65+.5*lower)-4*under+2.1*crinkle);
  if(a<59||y>(shell?1519:1499)||!shell&&y<1085)return core;
  const [cx,rx,cz,h]=arms[Number(x>0)],u=(a-cx)/rx,v=(z-cz)/h;
  const angle=atan2(u,v);
  const ripple=sin(.092*y+2.32*sin(angle+.22*x/70))+.58*sin(.154*y-3*angle);
  const bias=1.44*sin(.043*y+.03*z+angle);
  const bend=sin(.038*y+4*angle+.016*z+bias)+.73*cos(.069*y+3*angle+.019*x);
  const drops=sin(7*angle+.017*y)+.53*sin(14*angle-.012*y+sin(2*angle));
  const fold=(1.35*drops+(3.15*elbow+3.95*gather)*ripple+(1.3+1.5*gather)*bend);
  const arm=max((shell?795:1090)-y,rx*(hypot(u,v)-1)-fold*width*(1-underarm)*(1-.77*waist)*ease(y,1432,1350)*ease(y,835,885));
  const seam=1.6*bell((a-161-.05*z+.14*(y-1350))/5.5)*ease(y,1220,1345);
  return min(arm,core)-max(0,join-abs(arm-core))**2/(4*join)-seam;
 };
}

export function fatherHem(x,z){
 return 833+1.7*cos(.056*x+.021*z)+2.3*sin(.029*x)+4*ease(z,0,-110);
}
export function cuffLine(x,z){
 return 838-.19*(abs(x)-239)+.06*(z-69)+(x<0?4:0);
}

export function fatherCloth(shell){
 const rows=new Map();
 const surface=skinSurface([[-326,326],[774,1564],[-174,230]],5,(x,y,z)=>{
  if(!rows.has(y))rows.set(y,fatherRow(y,shell));
  return max((shell?790:834)-y,y-(shell?1545:1511),rows.get(y)(x,z));
 });
 const cut=trimPanel(surface,(x,y,z)=>{
  const a=abs(x);
  if(shell){
   const edge=opening(x>0?1:-1,y);
   const front=max(a-edge,22-z);
   const collar=1524-y-27*ease(z,-30,70);
   const cuff=ease(a,180,193)*ease(z,0,40);
   return min(collar,front,y-fatherHem(x,z)-cuff*(cuffLine(x,z)-fatherHem(x,z)));
  }
  const throat=1496-y-119*ease(z,5,84)*ease(a,78,0);
  const sleeve=a>165&&y>1040?y-1138-.09*(a-222)+.13*z:Infinity;
  return min(throat,sleeve,y-858-4*sin(.031*x)-6*ease(z,18,-108));
 });
 return {...cut,name:shell?'Open navy waterproof':'Checked shirt',kind:shell?'navy':'check',layer:shell?'coat':'shirt'};
}
