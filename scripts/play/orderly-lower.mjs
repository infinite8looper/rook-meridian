// Orderly, in the same fitting frame as studies 03–05.
import {patternRow} from './cast-pattern.mjs';
import {rounded} from './orderly-stance.mjs';
const {abs,min,max,PI,sin,cos}=Math;
export const bell=(x,w)=>Math.exp(-((x/w)**2));
export const clamp=t=>min(1,max(0,t));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));

// Level, inner edge, outside, heel side and front. The trouser legs are
// loose through the knee. The lower elastic goes over the boot leather.
const leg=[
 [171,78,204,-126,29],[192,77,204,-125,30],[207,77,203,-125,28],
 [224,68,209,-130,34],[260,62,204,-125,23],[299,57,200,-119,23],
 [355,54,200,-120,29],[400,53,201,-121,37],[446,52,201,-120,45],
 [493,48,195,-109,62],[531,38,185,-100,78],[574,28,184,-94,89],
 [608,23,183,-92,97],[664,11,192,-90,111],[715,6,195,-90,122],
 [749,4,196,-89,125],[781,4,194,-89,126]
];
// Half width, side seam depth, front and seat. The overlapping waists
// are constrained by both the skin and the rolled edge of his jacket.
const belt=[
 [753,196,16,132,-90],[781,194,16,132,-94],[824,190,13,132,-102],
 [859,185,12,132,-109],[899,180,11,131,-113],[936,171,10,128,-113],
 [956,165,9,126,-112],[983,162,7,125,-110]
];

// t runs from the front join (-1), around the outseam (0) and across
// the back (+1). The remaining third turn folds beneath the seat.
export function trouserPoint(s,t,y,d=0){
 const a=.75*PI*t,u=cos(a),v=-sin(a),[inside,outside,b,f]=patternRow(leg,y);
 const pile=bell(y-245,49),knee=bell(y-511,65);
 const tuck=sin(.118*y+2.47*sin(a*2+.02*y)+.9*s)+.38*sin(.22*y+5*a+.16*s);
 const sweep=sin(.081*y+1.25*sin(a*3+.034*y)+s*.74)+.35*cos(.114*y-2.28*a-.76*s);
 const relief=smooth((y-204)/20)*smooth((765-y)/71)*
  (pile*(6.64*tuck+1.72)+knee*(4.02*sweep+2.65)+1.5*sin(y*.021+6*a+s)+1.59*cos(y*.035-4*a));
 const ease=smooth((y-695)/86);
 const hem=smooth((288-y)/117)*(10*v+2*sin(3*a+1.6*s));
 let x=(inside+outside)*.5+u*((outside-inside)*.5+relief);
 let z=(b+f)*.5+v*((f-b)*.5+relief);
 if(ease>0){
  let h,k;
  if(t>1){
   h=0;k=-48+132*(t-1)*1.5;
  }else{
   const [r,centre,front,seat]=patternRow(belt,y),C=max(0,cos(t*PI/2));
   h=r*C;
   const depth=Math.sqrt(max(0,1-C**(2.97+1.78*bell(y-793,52)+.43*bell(y-923,39))));
   const gather=bell(h-97,57)*bell(y-813,66)*sin(.077*y-.047*h+.8*s);
   const seam=bell(h,46)*smooth((899-y)/118);
   k=centre+depth*((t<0?front:seat)-centre)+(t<0?-48:46)*seam+(t<0?3.72:6.2)*gather;
   h+=1.26*bell(y-822,71)*bell(h-151,34)*sin(.062*y+s);
  }
  x+=(h-x)*ease;z+=(k-z)*ease;
 }
 const angle=t*PI*(.75-.25*ease);
 return [s*(x+d*cos(angle)),y+hem,z-d*sin(angle)];
}

export function orderlyTrousers(){
 const vertices=[],triangles=[],bridge=new Map();
 const n=120,span=90;
 for(const s of [1,-1]){
  let last=[];
  for(let j=0;j<=170;j++){
   const y=j<=122?171+j*5:781+(j-122)*202/48;
   const row=[],whole=j<=122;
   for(let i=0;i<(whole?n:span+1);i++){
    const p=trouserPoint(s,2*i/span-1,y);
    const shared=j>=122&&(!i||i>=span),key=n*j+i;
    if(shared&&s<0)row.push(bridge.get(key));
    else{
     if(shared){p[0]=0;bridge.set(key,vertices.length)}
     row.push(vertices.push(p)-1);
    }
   }
   if(j)for(let i=0;i<(whole?n:span);i++){
    const k=(i+1)%n,a=last[i],b=last[k],c=row[k],d=row[i];
    if(s<0)triangles.push([a,c,b],[a,d,c]);
    else triangles.push([a,b,c],[a,c,d]);
   }
   last=row;
  }
 }
 return rounded({name:'Cargo trousers',kind:'drill',layer:'trousers',vertices,triangles});
}
