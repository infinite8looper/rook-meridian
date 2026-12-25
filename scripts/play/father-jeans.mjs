// Washed black denim. Horizontal sections read from body-1 and 4,
// profile depth from body-3 and 5, in father 04 coordinates.
import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {fatherRow} from './father-shirt.mjs';
import {pow} from './portable-pow.mjs';

const {max,min,abs,exp,sin,cos,atan2}=Math;
const blend=(a,b,t)=>a+t*(b-a);
const smooth=(x,a,b)=>{const k=min(1,max(0,(x-a)/(b-a)));return k*k*(3-2*k)};
const bell=x=>exp(-x*x);

// Height, inner and outer edge of right leg, back, front.
const leg=[
 [50,79,195,-99,83],[124,79,195,-99,83],[150,77,201,-97,70],
 [185,68,207,-96,55],[212,70,203,-95,40],[267,66,192,-99,36],
 [320,61,194,-102,44],[374,60,198,-105,49],[410,58,199,-104,59],
 [446,60,195,-98,72],[474,54,187,-96,89],[507,48,185,-93,103],
 [539,41,183,-84,101],[593,33,184,-81,105],[648,21,190,-77,118],
 [692,11,192,-77,127],[727,5,193,-80,132],[762,2,191,-87,135],
 [800,2,184,-96,133],[835,1,177,-103,129]
];
// The waistband slips behind the checked shirt. The seat closes at the
// lower fly and flattens towards the outer seam behind the pocket.
const seat=[
 [726,196,-78,133,2.6],[750,193,-89,136,2.65],[788,187,-96,135,2.72],
 [814,181,-99,131,2.86],[837,176,-106,127,2.87],
 [854,173,-109,125,2.92],[880,169,-113,122,2.93],[900,165,-114,120,2.85]
];
export const jeanHem=(x,z)=>99+27*(z+8)/91+1.6*sin(.045*x+.046*z);
export const waistHeight=(x,z)=>885+3*cos(x*.022)-2*sin(.032*z);

export function jeanRow(y){
 const [lo,hi,back,front]=patternRow(leg,y),cx=(lo+hi)*.5,rx=(hi-lo)*.5;
 const cz=(back+front)*.5,rz=(front-back)*.5;
 const [a,b,f,p]=patternRow(seat,y),h=(f-b)*.5,m=(f+b)*.5;
 const hem=smooth(y,171,125),fork=smooth(y,735,799);
 const cloth=y>=811?fatherRow(y,false):null;
 return (x,z)=>{
  const s=x>0?1:-1,ax=abs(x),v=(z-cz)/rz;
  const u=(ax-cx-hem*(5*v+(s<0?2:0)))/rx;
  const t=atan2(u,v);
  const d=rx*(pow(pow(abs(u),2.24)+pow(abs(v),2.24),1/2.24)-1);
  // A long diagonal break over the kneecap and a shorter opposing
  // crease beneath it. Keep the back of the joint comparatively quiet.
  const shift=y-492+.34*(ax-124)+5*s+2*sin(.044*x);
  const knee=(5.5*bell((shift+9)/14)-3.9*bell((shift-9)/7)+
   2.95*bell((shift+37+.36*(ax-119))/17))*smooth(v,-.35,.84);
  const calf=bell((y-423)/56)*smooth(-v,0,.75)*(1.74*sin(.118*y-.018*x)+1.22*cos(.181*y+.078*x));
  const ankle=bell((y-181)/41)*smooth(y,132,155);
  const pile=ankle*(4.34*sin(.109*y+.031*ax+2.65*sin(t+.17*s))+
   2.3*sin(.177*y+2.91*t+s)+1.56*sin(.191*y+5*t));
  const long=smooth(y,136,182)*smooth(y,758,620)*(1.12*cos(.017*y+9*t)+1.02*sin(5*t-.019*y));
  const crease=bell((y-747)/42)*sin(.129*y+.031*ax+1.35*sin(3*t)+s*.47);
  const legField=d-knee-calf-pile-long-1.89*crease;
  if(y<735)return legField;
  const hips=a*(pow(pow(abs(ax/a),p)+pow(abs((z-m)/h),p),1/p)-1);
  const seatField=hips-1.74*crease*smooth(y,818,769);
  const field=blend(legField,seatField,fork);
  // Reserve space for the independent checked layer over the belt.
  return cloth?max(field,cloth(x,z)+4.6-2.6*smooth(-z,36,94)-21*smooth(y,845,811)):field;
 };
}
export function fatherJeans(){
 const cache=new Map();
 const field=skinSurface([[-226,226],[40,912],[-135,158]],4,(x,y,z)=>{
  if(!cache.has(y))cache.set(y,jeanRow(y));
  return max(y-902,55-y,cache.get(y)(x,z));
 });
 const cut=trimPanel(field,(x,y,z)=>min(y-jeanHem(x,z),waistHeight(x,z)-y));
 return {...cut,kind:'denim',layer:'lower',name:'Black straight jeans'};
}
