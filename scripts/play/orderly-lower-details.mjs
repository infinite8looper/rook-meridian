import {grid} from './tailor-coat.mjs';
import {rounded} from './orderly-stance.mjs';
import {orderlyTrousers,trouserPoint,clamp} from './orderly-lower.mjs';
import {orderlyBoots,seam,band} from './orderly-lower-boots.mjs';
const {PI,sin,cos,abs,min}=Math;
const layer='trousers';

export function cargoDetails(){
 const out=[],add=m=>out.push(rounded(m));
 const stitch=(name,n,fn,r=1.26,kind='thread')=>add(seam(name,kind,layer,n,fn,r));
 for(const s of [1,-1]){
  const cloth=(name,kind,w,h,fn)=>add(grid(name+' '+s,kind,layer,w,h,fn,s<0));
  const at=(t,y,d)=>trouserPoint(s,t,y,d);
  // body-3 shows the flap almost at his fingertips. It covers a
  // bellowed pouch. Only the corners are rounded and no snap is visible.
  const body=(u,v,h=0)=>{
   const t=(u-.5)*(.88-.08*(2*v-1)**8);
   const y=598+184*v-5*sin(u*PI)+3*s;
   const depth=min(1,12*v,15*(1-v),17*u,17*(1-u));
   return at(t,y,h-.81+depth*(9.36+2.1*cos(6.4*u+2*v)));
  };
  const flap=(u,v,h=0)=>{
   const t=(u-.5)*(.936-.121*(1-v)**3);
   const y=729+63*v+8*(2*u-1)**4-5*sin(u*PI)+3*s;
   const fall=clamp((y-770)/21);
   return at(t,y,h+10.93-12*fall+1.42*sin(PI*v));
  };
  cloth('Cargo','pouch',37,42,body);
  cloth('Cargo flap','flap',40,16,flap);
  for(const [i,v] of [.035,.965].entries()){
   stitch('Cargo lip '+[s,i],38,u=>body(u,v,.69),1.67,'edge');
   stitch('Cargo hem '+[s,i],39,u=>body(v,u,.45),1.58,'edge');
   stitch('Flap side '+[s,i],18,t=>flap(v,t,.21),1.53,'edge');
   stitch('Flap stitch '+[s,i],20,t=>flap(i?.922:.078,t,.48),.91);
  }
  stitch('Flap fold '+s,46,t=>flap(t,0,.26),2.5,'edge');
  stitch('Flap thread '+s,42,t=>flap(t,.106,.29),1.14);
  stitch('Pouch pleat '+s,44,t=>body(.33+.012*sin(5*t),.723*t+.033,.49),1.75,'edge');

  // Twin rear pockets have pointed lower joins and no flaps.
  const seat=(u,v,d=0)=>at(.37+.473*u,824+128*v+30*abs(2*u-1)**1.47*(1-v)+2*s,
   d-.42+min(1,15*u,15*(1-u),14*v,17*(1-v))*(3.37+1.66*sin(u*PI)));
  cloth('Rear pocket','pouch',34,34,seat);
  for(const [i,v] of [.025,.975].entries()){
   stitch('Seat welt '+[s,i],35,u=>seat(u,v,.24),2.02,'edge');
   stitch('Seat side '+[s,i],36,u=>seat(v,u,.31),1.78,'edge');
   const line=i?.91:.09;
   stitch('Seat thread '+[s,i],36,u=>seat(line,u,.25),1.03);
   stitch('Seat hem '+[s,i],36,u=>seat(u,line,.25),1.03);
  }
  const side=t=>at(-.224-.073*t,831+120*t,.71);
  stitch('Hip slit '+s,35,side,2.09,'edge');
  stitch('Hip thread '+s,35,t=>at(-.202-.073*t,831+120*t,.3));
  for(const [i,[a,b]] of [[211,596],[791,953]].entries()){
   stitch('Outseam '+[s,i],73,t=>at(0,a+(b-a)*t,.73),1.89,'edge');
   stitch('Outseam thread '+[s,i],64,t=>at(.03,a+(b-a)*t,.24));
  }
  for(const y of [388,395,568]){
   stitch('Knee '+[s,y],49,u=>at(-1.29+1.26*u,y+8*cos(2*u*PI+s*.2),.44),1.51,y===395?'thread':'edge');
  }
  for(const y of [173,204]){
   add(band('Hem '+[s,y],'edge',layer,104,4,(a,t)=>at(a/(.75*PI),y+6*t,-.67+2.28*sin(t*PI)),'',s<0));
  }
 }
 stitch('Fly fold',56,t=>trouserPoint(1,-.995,784+168*t,.44),2.24,'edge');
 stitch('Fly thread',56,t=>trouserPoint(-1,-.991,785+167*t,.59),1.36);
 stitch('Fly return',54,t=>trouserPoint(-1,-.996+.096*clamp(t*3)**.62,838+111*t,.23),1.21);
 stitch('Seat fold',49,t=>trouserPoint(1,.996,782+169*t,.42),2.02,'edge');
 stitch('Seat thread',49,t=>trouserPoint(-1,.991,782+169*t,.41),1.33);
 return out;
}

export const orderlyLower=()=>[orderlyTrousers(),...cargoDetails(),...orderlyBoots()];
export const lowerLining=parts=>parts.filter(m=>!['lug','heel','weltSole','lace','shoeThread','shoeEdge','thread','edge'].includes(m.kind)||m.name.startsWith('Hem '))
 .map(m=>({...m,name:m.name+' inside',kind:'reverse',triangles:m.triangles.map(([a,b,c])=>[a,c,b])}));
