// Cut the charcoal trousers around Tobin 04. The knees sit behind
// the apron hem, and gathered turn-ups rest outside the boot shafts.
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {skinSurface} from './tailor-surface.mjs';
const {sin,cos,hypot,abs,exp,min,max,atan2}=Math;
const bell=v=>exp(-v*v);
const smooth=x=>{const t=max(0,min(1,x));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+t*(b-a);
const blend=(a,b,r)=>{
 const k=max(0,min(1,.5+.5*(b-a)/r));
 return mix(b,a,k)-r*k*(1-k);
};

// Height, centre from midline, lateral radius, back, front, exponent.
// Both ankles are more forward than the rear sheet implies.
const leg=[
 [103,122,50,-129,13,2.38],[135,122,50,-130,16,2.31],
 [156,122,53,-130,12,2.28],[184,123,55,-132,9,2.29],
 [201,124,60,-138,8,2.3],[218,123,68,-143,8,2.33],
 [248,123,62,-141,11,2.29],[287,122,64,-139,21,2.42],
 [350,120,69,-138,32,2.46],[403,119,70,-141,44,2.5],
 [446,117,70,-137,58,2.52],[490,114,74,-133,68,2.53],
 [535,112,77,-125,76,2.49],[585,108,80,-117,87,2.43],
 [639,104,85,-114,97,2.4],[686,102,90,-111,107,2.31],
 [729,98,94,-105,112,2.27],[761,96,94,-104,111,2.13],
 [800,92,93,-104,108,2.2],[830,88,89,-104,108,2.3],
 [865,85,84,-106,107,2.35],[904,80,76,-103,99,2.42],
 [947,78,71,-101,97,2.39]
];
// The inner rise and waist bridge the two thigh sections. The rear
// edge remains under the yoke of the shirt even in profile.
const seat=[
 [658,74,-42,42,2.1],[695,115,-82,84,2.28],
 [737,162,-102,104,2.48],[780,181,-106,109,2.55],
 [820,179,-108,111,2.55],[860,173,-116,111,2.59],
 [898,164,-121,110,2.62],[921,158,-121,108,2.58],
 [950,155,-118,108,2.65]
];
export function tobinCuff(s,x,z){
 return (s>0?135:131)+s*.063*(x-s*122)-.046*(z+65);
}
function row(y){
 const [cx,w,rear,front,k]=patternRow(leg,y);
 const [sw,back,bib,sk]=patternRow(seat,y);
 const hip=smooth((y-685)/115);
 const fold=smooth((y-181)/20)*(1-smooth((y-243)/52));
 const thigh=smooth((y-437)/102)*(1-smooth((y-690)/85));
 const body=smooth((y-168)/39)*(1-smooth((y-654)/99));
 const crotch=722-y;
 return (x,z)=>{
  const s=x>0?1:-1,u=abs(x),left=x<0?1:0;
  const dd=(1-hip)*left;
  const axis=cx-4*dd,cz=.5*(front+rear)-dd*5.7,r=.5*(front-rear);
  const a=atan2(u-axis,z-cz),facing=cos(a);
  const xl=(u-axis)/w,zl=(z-cz)/r;
  const side=bell((a-1.59)/.105);
  const crinkle=y+left*5+7*sin(3*a+s)+6*cos(2*a-.65*s)+3*sin(a*5+.064*y)+4.5*sin(a-.039*y);
  const stack=5.9*bell((crinkle-218)/9)-5.1*bell((crinkle-204)/6)
    +3.5*bell((crinkle-194)/7)+5.2*bell((crinkle-233)/10)-4.8*bell((crinkle-227)/5);
  const crease=2.17*cos(6*a+.013*y+.44*s)+1.26*sin(11*a-.037*y+.64*s);
  const ridge=sin(a*2-y*.016)+.69*sin(a*4+y*.026+.63*s);
  const knee=bell((y-496)/77);
  const line=y+26*sin(2*a+.4*s)-16*facing+21*cos(3*a-.014*y+s)+11*sin(a+.037*y);
  const press=bell((y-467)/80)*sin(4*a-.092*y+1.33*sin(3*a+y*.05));
  const diagonal=2*bell((y-359)/112)*cos(7*a+.087*y+.8*cos(.047*y+3*a));
  const sideKnee=1.4*bell((y-445)/71)*sin(.155*y+a*3+sin(.09*y));
  const darts=bell((line-503)/13)-.82*bell((line-523)/8)+.8*bell((line-559)/13);
  const sculpt=fold*stack+body*(crease+ridge+1.44*side+.84*knee*sin(.095*line)+thigh*4.1*darts+2.11*press+diagonal+sideKnee);
  const tube=w*((abs(xl)**k+abs(zl)**k)**(1/k)-1)-sculpt;
  if(y<641)return tube;
  const h=(bib-back)/2,off=(bib+back)/2;
  const shape=h*((abs(x/sw)**sk+abs((z-off)/h)**sk)**(1/sk)-1);
  const rise=max(shape,crotch+.0018*z*z);
  return blend(tube,rise,7+7*smooth((y-704)/48));
 };
}

export function tobinTrousers(){
 const cache=new Map();
 const surface=skinSurface([[-225,225],[88,976],[-185,146]],3.5,(x,y,z)=>{
  if(!cache.has(y))cache.set(y,row(y));
  return max(100-y,y-946,cache.get(y)(x,z));
 });
 const cut=trimPanel(surface,(x,y,z)=>min(925-y,y-tobinCuff(x>0?1:-1,x,z)));
 return {...cut,name:'Tobin • work trousers',layer:'lower',kind:'drill'};
}

// Return the radial point on one lower leg. Use the same sections
// that were cut for the trousers, including the creases at the ankle.
function end(s,a,v,out){
 const dx=sin(a),dz=cos(a);
 let x=122*s,z=-67,y;
 for(let j=0;j<4;j++){
  y=tobinCuff(s,x,z)+v;
  const [c,,b,f]=patternRow(leg,y),check=row(y);
  const cx=c-(s<0?4:0),cz=.5*(b+f)-(s<0?5.7:0);
  let lo=0,hi=101;
  for(let k=0;k<13;k++){
   const r=(lo+hi)*.5;
   if(check(s*(cx+dx*r),cz+dz*r)<0)lo=r;
   else hi=r;
  }
  x=s*(cx+dx*(hi+out));z=cz+dz*(hi+out);
 }
 return [x,tobinCuff(s,x,z)+v,z];
}
export function tobinTurnUp(s,u,v,lift=0){
 const a=2*Math.PI*u;
 const [along,out]=patternRow([
  [0,.4,0],[.065,-.7,2.4],[.16,2.1,4.15],[.34,12,4.8],
  [.61,32,3.8],[.83,45,5.12],[.92,47,4.33],[1,47,1.3]
 ],v);
 const seam=1.38*bell((a-1.65)/.078),ripple=sin(a*5+.056*along+s)*.92+.7*cos(a*3-.04*along);
 return end(s,a,along+v*1.37*sin(3*a+s),out+sin(v*Math.PI)*(ripple+seam)+lift);
}
