// Fitter 01. Heights in the 04 fitting frame, +X anatomical right.
// Cross sections from the zip, waist, sleeve and profile outlines.
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {skinSurface} from './tailor-surface.mjs';
const {sin,cos,min,max,abs,hypot,atan2,exp}=Math;
const bell=t=>exp(-t*t);
const step=(a,b,x)=>{const u=max(0,min(1,(x-a)/(b-a)));return u*u*(3-2*u)};

// y, half width, rear and front depth, section exponent
const bib=[
 [984,173,-153,149,2.32],[1023,165,-139,149,2.32],[1052,162,-130,150,2.26],
 [1075,162,-129,150,2.34],[1095,174,-139,156,2.39],[1132,177,-145,156,2.39],
 [1185,173,-150,155,2.47],[1236,176,-151,152,2.52],[1280,178,-153,146,2.54],
 [1320,182,-154,135,2.56],[1360,187,-147,122,2.56],[1400,189,-132,105,2.47],
 [1430,184,-115,94,2.48],[1450,170,-103,85,2.52],[1472,164,-92,78,2.5],
 [1492,146,-81,76,2.56],[1502,121,-75,76,2.53],[1515,87,-71,75,2.3],[1521,79,-70,76,2.15]
];
// Inner and outer sleeve edges, rear and front depth. The right cuff
// bottom lands near (106,363). The left is a little higher at x337.
const sleeves=[
 [825,242,319,4,115],[858,243,318,2,114],[905,240,322,-9,103],
 [926,231,325,-21,94],[980,219,323,-44,81],[1032,202,320,-65,68],
 [1090,186,313,-89,60],[1137,182,307,-102,59],[1190,170,300,-108,61],
 [1233,152,293,-116,68],[1278,128,284,-118,82],[1310,112,274,-120,94],
 [1340,106,264,-124,102],[1375,99,252,-121,99],[1401,91,240,-115,88],
 [1428,81,219,-98,69],[1446,76,190,-82,46],[1460,71,166,-68,25],
 [1476,70,121,-50,4],[1495,69,85,-35,-12]
];
export function fitterSleeve(y,s){
 const [lo,hi,rear,front]=patternRow(sleeves,y);
 const drape=s<0?4*step(865,1120,y):0;
 return [(lo+hi)/2+drape,(hi-lo)/2,(rear+front)/2,(front-rear)/2];
}

export function twillSection(y){
 const [rx,back,front,p]=patternRow(bib,y),cz=(back+front)/2,rz=(front-back)/2;
 const elbow=bell((y-1112)/75),gather=bell((y-942)/41);
 const waist=step(1038,1092,y);
 const arms=[fitterSleeve(y,-1),fitterSleeve(y,1)];
 return (x,z)=>{
  const a=abs(x),theta=atan2(x,z-cz);
  const body=rz*((abs(x/rx)**p+abs((z-cz)/rz)**p)**(1/p)-1);
  const ripple=1.5*sin(11*theta+.008*y)+1.02*sin(23*theta+.014*y+.62*sin(.033*y));
  const ruck=bell((y-1094)/51)*(2.84*sin(27*theta+.028*y)+1.96*cos(15*theta-.019*y));
  const chest=bell((y-1226)/126)*step(52,134,a);
  const bias=2.62*sin(.062*y+.063*x+.012*z)*chest+2.13*cos(.044*y-.021*x+.21*y/53)*chest;
  // Ease the bias across the short underarm gusset. Folds that
  // run through the junction pinch the inner sleeve to the rib cage.
  const drape=1-step(145,173,a)*step(218,185,a)*step(1000,1096,y)*step(1243,1187,y);
  const torso=body-drape*(ripple+ruck+bias)*waist*step(1495,1399,y)*(.28+.72*step(0,65,a));
  if(y>1490||a<47)return torso;
  const [cx,w,c,h]=arms[+(x>0)],u=(a-cx)/w,v=(z-c)/h,t=atan2(u,v);
  const wide=sin(4*t+.063*y+.38*sin(.037*y))+1.2*cos(.039*y-1.8*t+.042*z);
  const fold=sin(.097*y+1.61*sin(t)+.02*x)+.69*cos(.15*y-.83*t+.036*z);
  const pipe=sin(9*t+.024*y+.48*sin(.063*y))+.4*cos(13*t-.03*y);
  const slack=step(891,935,y)*step(1458,1329,y);
  const bend=(1.33*wide+(3.27*elbow+3.2*gather)*fold+1.9*pipe)*slack*drape;
  const sleeve=w*(hypot(u,v)-1)-bend;
  const join=2+12*step(1102,1167,y)+17*step(1167,1298,y);
  return min(torso,sleeve)-max(0,join-abs(torso-sleeve))**2/(4*join);
 };
}
export const cuffLevel=(x,z)=>859-.14*(abs(x)-282)+.057*(z-46)+(x<0?3:0);
export const waistLevel=(x,z)=>1023+2.5*cos(.018*x)+3*step(45,-103,z);
export const neckLevel=(x,z)=>1512-159*step(9,86,z)*step(75,0,abs(x));

export function fitterOverall(){
 const rows=new Map();
 const grid=skinSurface([[-351,351],[819,1530],[-180,180]],4.5,(x,y,z)=>{
  if(!rows.has(y))rows.set(y,twillSection(y));
  return max(828-y,y-1521,rows.get(y)(x,z));
 });
 const mesh=trimPanel(grid,(x,y,z)=>{
  const hem=abs(x)<187?waistLevel(x,z):cuffLevel(x,z);
  return min(y-hem,neckLevel(x,z)-y);
 });
 return {...mesh,name:'Fitter · joined sleeves and torso',kind:'drill',layer:'coat'};
}
