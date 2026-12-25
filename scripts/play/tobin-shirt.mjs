// Tobin's indigo work shirt, fitted on the 04 stance in millimetres.
// The apron covers the buttons below the first two and the lower front.
// Use the exposed back and side slits to determine the hanging length.
import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';

const {abs,sin,cos,exp,min,max,atan2,hypot}=Math;
const mix=(x,y,u)=>x+(y-x)*u;
const clamp=x=>max(0,min(1,x));
const smooth=x=>{const u=clamp(x);return u*u*(3-2*u)};
const bell=x=>exp(-x*x);

// Height, half span, rear edge, front edge and section exponent.
// The long folds below the yoke gather at the belt about y=1035.
const panels=[
 [711,196,-122,127,2.85],[775,193,-126,125,2.78],[834,188,-130,123,2.73],
 [890,177,-133,122,2.69],[942,164,-126,119,2.54],[1008,151,-110,116,2.56],
 [1041,146,-103,110,2.51],[1090,146,-115,116,2.53],[1157,152,-128,119,2.48],
 [1204,158,-138,114,2.41],[1255,157,-141,109,2.46],[1300,157,-146,98,2.58],
 [1332,169,-146,85,2.7],[1360,176,-139,73,2.78],[1387,176,-130,69,2.66],
 [1411,158,-115,61,2.51],[1433,134,-100,60,2.66],[1454,122,-79,62,2.6],
 [1473,104,-64,65,2.47],[1497,74,-62,73,2.06]
];
// Right upper arm, lateral and sagittal centre and radii. The left
// elbow is slightly farther forward, independent of cuff orientation.
const sleeve=[
 [1015,229,51,-24,58],[1060,225,51,-28,58],[1100,221,52,-36,57],
 [1145,215,53,-46,66],[1195,205,51,-52,70],[1250,193,51,-59,64],
 [1280,186,52,-59,65],[1312,182,52,-49,77],[1348,168,58,-37,86],
 [1370,159,60,-35,85],[1392,149,60,-34,75],[1410,139,46,-29,63],
 [1425,117,37,-28,51],[1440,98,23,-32,32],[1458,90,7,-32,11]
];
function armAt(s,y){
 const [axis,r,centre,h]=patternRow(sleeve,y),bias=s<0?smooth((1300-y)/162):0;
 return [axis+3*bias,r,centre+10*bias,h];
}

// A cubic transition at the armhole joins the field above the axilla.
// No cylinder or end cap passes through the side of the shirt.
function row(y){
 const [a,rear,front,p]=patternRow(panels,y),b=(front-rear)/2,z0=(rear+front)/2;
 const waist=bell((y-1038)/36),lower=bell((y-840)/170);
 const loose=smooth((1415-y)/95)*(1-.81*waist);
 const arms=[armAt(-1,y),armAt(1,y)];
 const bend=bell((y-1143)/88),gather=bell((y-1261)/87);
 // Ease across the axilla before the two undulating panels approach
 // within a single cell. Otherwise folds can create isolated diagonal
 // contacts between the sleeve and the side of the chest.
 const join=1.8+22*smooth((y-1230)/111)+20*smooth((y-1158)/27)*smooth((1250-y)/48);
 return (x,z)=>{
  const u=abs(x),angle=atan2(x,z-z0),back=smooth((z0-z)/85);
  const phase=.013*y+1.24*sin(3*angle-.016*y);
  const rolls=sin(13*angle+phase)+1.24*cos(9*angle-.019*y)+.6*sin(25*angle-.51*phase);
  const t=y-1050;
  const pinch=bell((u-92-.16*t)/11)*bell((t-71)/105);
  const fan=.88*sin(20*angle+.031*y)+1.45*sin(14*angle+.042*y+.04*z);
  const pleat=bell((u-94-.06*t)/6.3)*smooth((1377-y)/25);
  const shift=loose*(rolls+fan*(.78*lower+.6*back)+2.4*pinch-2.35*pleat*back);
  const blade=bell((u-161)/52)*bell((y-1305)/70)*back;
  const shoulder=bell((u-111)/30)*bell((y-1451)/25)*back;
  const core=b*((abs(x/a)**p+abs((z-z0)/b)**p)**(1/p)-1)-shift-29*blade-2.65*bell((u-100)/30)*bell((y-1252)/40)*back-7*shoulder;
  if(u<72||y>1457)return core;
  const [cx,r,cz,h]=arms[Number(x>0)];
  const v=(u-cx)/r,w=(z-cz)/h;
  const q=atan2(v,w);
  const crimp=sin(.085*y+2.67*cos(q)+.024*x)+.71*cos(.134*y+2*q+.016*x);
  const diagonal=sin(q*6-.019*y-.85*sin(.056*y+x*.009));
  const folds=1.07*sin(q*9+.024*y)+gather*(1.75*diagonal+.94*cos(q*14-.037*y))
   +bend*(crimp*2.56+sin(.173*y+q*4));
  const arm=max(1004-y,r*(hypot(v,w)-1)-smooth((1402-y)/58)*folds);
  const k=clamp(.5+.5*(arm-core)/join);
  const joinLine=u-(148+.04*(y-1260)+.04*z+max(0,(1270-y)*.186));
  const ridge=(1.75*bell(joinLine/6)-.54*bell((joinLine-8)/2))*smooth((y-1215)/54);
  const longSeam=.83*bell((z-cz)/4)*smooth((u-cx)/24)*smooth((1402-y)/20);
  return mix(arm,core,k)-join*k*(1-k)-ridge-longSeam;
 };
}

export function tobinHem(x,z){
 return 735+8*smooth((z+65)/132)+58*(abs(x)/190)**2.6+34*bell(z/48)*smooth((abs(x)-117)/65);
}
export function tobinRoll(x,z){
 return 1067+.34*(abs(x)-221)-.14*(z+28)+(x<0?-3:3);
}
export function tobinNeck(x,z){
 return 1486-110*smooth((z+5)/59)*smooth((57-abs(x))/55);
}

export function tobinShirt(){
 const rows=new Map();
 const shell=skinSurface([[-322,322],[688,1514],[-178,156]],4,(x,y,z)=>{
  if(!rows.has(y))rows.set(y,row(y));
  return max(703-y,y-1495,rows.get(y)(x,z));
 });
 const cloth=trimPanel(shell,(x,y,z)=>{
  if(y>=1280)return tobinNeck(x,z)-y;
  if(abs(x)>161&&y>991)return y-tobinRoll(x,z);
  return y-tobinHem(x,z);
 });
 return {...cloth,name:'Tobin • chambray shell',kind:'denim',layer:'shirt'};
}

// The edge of the rolled sleeve is sloped in both the front and side
// cameras. Resolve the offset along the same sleeve field as the shell.
export function sleeveRoll(s,theta,along,extra){
 const dx=sin(theta),dz=cos(theta);
 let y=1067+along,x,z;
 for(let j=0;j<4;j++){
  const [axis,,centre]=armAt(s,y),field=row(y);
  let a=0,b=83;
  for(let k=0;k<14;k++){
   const r=(a+b)*.5;
   if(field(s*(axis+dx*r),centre+dz*r)<0)a=r;else b=r;
  }
  x=s*(axis+dx*(a+extra));z=centre+dz*(a+extra);
  y=tobinRoll(x,z)+along;
 }
 return [x,y,z];
}
