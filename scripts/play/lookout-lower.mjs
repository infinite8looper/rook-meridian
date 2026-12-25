// Lookout, fixed 04 millimetres. Both legs share the seat and waistband.
// Heights progress from the gathered edge over the boot to the waist.
import {patternRow} from './cast-pattern.mjs';
import {rounded} from './lookout-stance.mjs';
const {sin,cos,abs,PI,min,max}=Math;
export const clamp=t=>min(1,max(0,t));
export const ease=t=>clamp(t)**2*(3-2*clamp(t));
export const bell=(d,w)=>Math.exp(-((d/w)**2));

// Height, inner edge, outside, back and front in the two profiles.
// Narrow knee and dropped calf, with room for a gathered boot opening.
const leg=[
 [194,75,185,-123,20],[208,70,189,-126,21],[224,66,192,-129,22],
 [252,68,189,-126,19],[286,64,186,-122,17],[324,58,190,-128,22],
 [364,54,195,-131,33],[397,52,195,-128,47],[433,50,189,-123,59],
 [463,43,185,-117,68],[499,36,178,-111,77],[532,31,173,-101,80],
 [562,27,172,-95,88],[601,21,173,-92,92],[647,12,176,-90,95],[685,6,180,-89,104],[735,4,184,-96,110]
];
// Height, half span, turning depth, front, back. The last row runs
// 6–16 mm above the hem inside the flight jacket.
const waist=[
 [685,180,9,108,-94],[735,185,10,112,-100],[772,187,10,112,-106],
 [815,188,10,113,-111],[852,188,8,111,-118],[874,184,8,110,-119],
 [898,177,8,111,-119],[916,171.5,7,112,-118],[930,168,6,113,-114]
];
// t=-1 is the front rise and +1 the back. The arc beyond +1 turns
// along the inner leg before becoming a shared seam under the seat.
export function trouserPoint(s,t,y,pad=0){
 const a=t*PI*.75,j=sin(a),i=cos(a);
 const [l,r,b,f]=patternRow(leg,y);
 const ankle=bell(y-242,49),knee=bell(y-486,74);
 const tuck=sin(.139*(y-202)+1.74*sin(a*2+.014*y)+.56*s)+.28*cos(.21*y+4*a);
 const fold=sin(.084*(y-443)+1.86*sin(a*2-.015*y)+.7*s)+.48*sin(.143*y-3*a);
 const wrinkle=ease((y-202)/22)*ease((680-y)/79)*
  (8.4*ankle*tuck+4.82*knee*fold+2.15*knee+1.54*sin(y*.027+4*a+s)+1.15*cos(y*.018-7*a));
 const X=(l+r)/2+((r-l)/2+wrinkle)*i;
 const Z=(b+f)/2-((f-b)/2+wrinkle)*j;
 const hem=ease((274-y)/80)*(-15*j+2.5*cos(3*a+s));
 const u=ease((y-639)/96);
 let x=X,z=Z;
 if(u>0){
  let x1,z1;
  if(t>1){
   x1=0;z1=-60+(t-1)*1.5*133;
  }else{
   const [width,mid,front,rear]=patternRow(waist,y);
   const c=max(0,cos(PI*.5*t));
   x1=width*c;
   const side=Math.sqrt(max(0,1-c**2.94));
   const fall=bell(x1,44)*ease((862-y)/127);
   const gather=bell(x1-76,47)*bell(y-794,63)*sin(y*.092-.054*x1+.53*s);
   z1=mid+side*((t<0?front:rear)-mid)+(t<0?-33:31)*fall+(t<0?3.2:6.7)*gather;
   x1+=bell(y-745,73)*bell(x1-157,38)*1.15*sin(.088*y+1.2*s);
  }
  x+=u*(x1-X);z+=u*(z1-Z);
 }
 const angle=a+(t*PI*.5-a)*u;
 return [s*(x+pad*cos(angle)),y+hem,z-pad*sin(angle)];
}

export function lookoutTrousers(){
 const vertices=[],triangles=[],joint=new Map();
 const arc=84,n=112;
 for(const s of [1,-1]){
  let prev=[];
  for(let j=0;j<=151;j++){
   const y=j<=100?194+541*(j/100):735+195*((j-100)/51);
   const cur=[];
   for(let i=0;i<(j>100?arc+1:n);i++){
    const p=trouserPoint(s,2*i/arc-1,y);
    const share=j>=100&&(i===0||i>=arc),k=j*n+i;
    if(share&&s<0)cur.push(joint.get(k));
    else{
     const index=vertices.push(p)-1;
     if(share){p[0]=0;joint.set(k,index)}
     cur.push(index);
    }
   }
   if(j)for(let i=0;i<(j>100?arc:n);i++){
    const next=(i+1)%n,a=prev[i],b=prev[next],c=cur[next],d=cur[i];
    if(s>0)triangles.push([a,b,c],[a,c,d]);
    else triangles.push([a,c,b],[a,d,c]);
   }
   prev=cur;
  }
 }
 return rounded({name:'Cargo trousers',kind:'canvas',layer:'trousers',vertices,triangles});
}
