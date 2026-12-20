// Registered patient 04 frame. Each row is (height, inner X, outer X,
// back Z, front Z). The returned cuff rises as it crosses the tongue.
import {patternRow} from './cast-pattern.mjs';
import {rounded} from './patient-skin.mjs';
const {sin,cos,PI,abs,min,max,pow}=Math;
const clamp=t=>min(1,max(0,t));
const fade=t=>clamp(t)**2*(3-2*clamp(t));
const bell=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
const legs=[
 [65,69,187,-149,43],[112,67,187,-145,37],[147,60,189,-151,18],
 [181,59,185,-156,12],[224,51,189,-155,5],[279,56,185,-145,14],
 [344,54,188,-143,18],[400,55,188,-142,34],[444,55,179,-135,49],
 [489,49,174,-123,64],[524,42,174,-114,78],[590,27,176,-108,87],
 [647,18,176,-104,96],[685,12,172,-102,98],[721,8,166,-101,102],
 [765,6,166,-104,105]
];
// Width, side Z, front and back. The final row overlaps the visible
// cotton front but remains inside the coat. The fly is stitched on.
const torso=[
 [765,166,15,105,-104],[800,166,15,108,-109],[833,165,14,113,-116],
 [860,164,13,115,-124],[890,162,12,116,-130],[925,159,11,118,-129],
 [950,156,10,119,-123],[985,151,10,120,-113],[1018,149,11,120,-106]
];
export function trouserPoint(s,t,h){
 const a=t*PI*.75;
 const [inside,outside,rear,front]=patternRow(legs,h);
 const tuck=bell(h,161,47),knee=bell(h,463,56);
 const w=sin(.063*h+1.7*sin(a*2+.017*h)+a*s);
 const crease=sin(.106*h+1.8*cos(2*a-.021*h)+.43*s);
 const drape=fade((h-99)/43)*fade((721-h)/62);
 const fold=drape*(tuck*(4.9*w+5.1*crease)+knee*(4.6*w+1.3*crease)+1.6*sin(.025*h+3*a+s)+
  1.55*cos(6*a+.019*h)+bell(h,412,59)*1.7+bell(h,697,63)*cos(.064*h+3*a+s));
 const xx=(inside+outside)/2+((outside-inside)/2+fold)*cos(a);
 const zz=(rear+front)/2-((front-rear)/2+fold)*sin(a);
 const yy=h+fade((158-h)/64)*(-20*sin(a)+2*cos(2*a+s));
 const ease=bell(h,705,76)*fade((xx-122)/37);
 if(h<683)return [s*(xx+4*ease),yy,zz+13*ease];
 // Both halves share the line at X=0. Below the fork each has a
 // complete inner arc. At its top that arc itself becomes one seam.
 const k=fade((h-683)/82);
 let x,z;
 if(t>1){
  x=0;z=-63+(t-1)*1.5*136;
 }else{
  const [width,side,f,b]=patternRow(torso,h);
  const p=t*PI*.5,r=cos(p);
  x=width*r;
  const curved=Math.sqrt(max(0,1-pow(r,2.77)));
  const valley=bell(x,0,49)*fade((872-h)/107);
  z=side+(p<0?f-side:b-side)*curved+(p<0?-32:41)*valley;
  z+=(p<0?-1:1)*bell(h,795,66)*bell(x,62,44)*3.3*sin(.079*h-.048*x);
  if(p>0)z+=5.5*bell(x,81,65)*bell(h,789,53)*sin(.103*h-.062*x+.3*s);
 }
 const sideFold=bell(h,791,117)*bell(x,145,35);
 const rise=t<0?13*sideFold*fade(-9*t)+4*bell(x,125,32)*fade((h-780)/112)+8*fade((h-969)/36)*bell(x,88,31):0;
 const extra=3*bell(h,773,69)*bell(x,159,31)*fade((z-5)/44);
 return [s*(xx+4*ease*(1-k)+(x-xx+extra)*k),yy,zz+13*ease*(1-k)+(z-zz+rise)*k];
}
export function patientTrousers(){
 const vertices=[],triangles=[],seam=new Map();
 const arc=72,inner=24,N=arc+inner;
 for(const s of [1,-1]){
  let prev=[];
  for(let row=0;row<=157;row++){
   const h=row<=112?94+(765-94)*row/112:765+(1018-765)*(row-112)/45;
   const cur=[];
   for(let j=0;j<(row>112?arc+1:N);j++){
    const t=2*j/arc-1,p=trouserPoint(s,t,h);
    const weld=row>=112&&(j===0||j>=arc);
    const key=row*N+j;
    if(weld&&s<0)cur.push(seam.get(key));
    else{
     const i=vertices.push(p)-1;
     if(weld){p[0]=0;seam.set(key,i)}
     cur.push(i);
    }
   }
   if(row)for(let j=0;j<(row>112?arc:N);j++){
    const next=(j+1)%N;
    const a=prev[j],b=prev[next],c=cur[next],d=cur[j];
    if(s>0)triangles.push([a,b,c],[a,c,d]);
    else triangles.push([a,c,b],[a,d,c]);
   }
   prev=cur;
  }
 }
 return rounded({name:'Work trousers',kind:'denim',layer:'trousers',vertices,triangles});
}
