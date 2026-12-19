// Short left part and swept fringe, shaped against Kade's front, right
// profile, nape and left profile. Retain the uncovered head underneath.
import {grid,cord} from './tailor-coat.mjs';

export function portrait({body}){
 const {sin,cos,PI,abs}=Math,T=2*PI;
 const bell=t=>Math.exp(-t*t),clamp=t=>Math.max(0,Math.min(1,t));
 const parts=[];
 for(const [x,y,z] of body.eyes){
  const side=x>0?'Right':'Left';
  parts.push(grid(side+' globe','eye','base',36,26,(u,v)=>{
   const a=T*u,b=PI*v;
   return [x+14.95*cos(a)*sin(b),y+14.2*sin(a)*sin(b),z+16.12*cos(b)];
  },true));
  const s=Math.sign(x);
  parts.push({...grid(side+' silver stud','hardware','band',16,12,(u,v)=>{
   const a=T*u,b=PI*v;
   return [1.68+s*73+2.28*cos(a)*sin(b),1569+2.28*cos(b),36+2.45*sin(a)*sin(b)];
  }),finish:'rivet'});
 }
 // Keep the mandible slim and shorten the projecting lower lip. The
 // lateral cheek and the ears move together only at the jaw hinge.
 body.vertices=body.vertices.map(([x,y,z])=>{
  if(y<1495||y>1650)return [x,y,z];
  const u=x-1.687,a=abs(u),j=bell((y-1540)/25),ear=bell((y-1584)/31)*clamp((a-58)/19);
  const jaw=clamp((z-12)/54)*bell((y-1512)/15);
  return [x-u*(.025*j+.091*ear),y+1.6*j-3*jaw,z-2.3*j*clamp((z-56)/45)-ear*4+2*jaw];
 });
 function crown(a,t,lift=0){
  const x=cos(a),z=sin(a);
  const rim=1619+Math.min(z,0)*87+Math.max(z,0)*(38-25*x)-12*bell((x+.74)/.25)*clamp(z*5)
   -18*bell((x-.78)/.27)*clamp(z*4)+2*sin(6*a)+1.3*sin(13*a);
  const b=t*Math.acos((rim-1609)/126),height=1609+126*cos(b);
  const top=Math.min(1,b*1.15),r=sin(b),back=clamp((1590-height)/55);
  const ripple=sin(21*a+5*b+sin(4*b))*1.7+sin(38*a-6*b)*1.2+.74*sin(57*a+7*b);
  const bulk=(lift+ripple)*top;
  const tuck=clamp((t-.95)/.05)**2;
  return [1.7+1.6*top+((96+2*x+bulk+5*bell((height-1681)/32)*clamp(-x*3))*r-5*tuck-11*back)*x,
   height+bulk*cos(b)+2*sin(4*a)*top,
   18+z*((106+bulk+5*bell((height-1681)/35)*clamp(-x*3))*r-4*tuck-18*back)+Math.max(0,z)*14*r];
 }
 parts.push(grid('Swept crop','hair','hair',152,64,(u,v)=>crown(T*u,v)));
 parts.push(grid('Tapered roots','hair','hair',152,5,(u,v)=>{
  const [x,y,z]=crown(T*u,1);
  return [x*(1-.35*v),y+v*(y>1600?-4:17),z*(1-.38*v)];
 }));
 // Individual curved, tapered ribbons. The part is above the left pupil
 // and the longer fringe crosses toward the opposite temple.
 for(let j=0;j<142;j++){
  const phase=2.4*j,fringe=j<49;
  const start=fringe?1.83+.24*sin(phase):T*(j*.618034%1);
  const seed=fringe?.23+.48*(j/49):.14+.46*(j%7)/7;
  const end=fringe?.95+.055*cos(phase):.92+.115*sin(phase);
  const bend=fringe?-.69-.27*sin(phase*.35):.22*cos(phase*.66);
  const lock=(t,u)=>{
   const a=start+bend*t+.063*sin(phase+8*t)+u*.061*sin(t*PI);
   const v=seed+(end-seed)*t+.05*sin(phase+4*t)*sin(t*PI);
   return crown(a,v,(fringe?9:6)*sin(PI*t)*(1-u*u)+1.6*sin(phase+t*10)-1);
  };
  parts.push(grid('Kade lock '+j,'hair','hair',4,20,(u,t)=>lock(t,u*2-1)));
  if(j%2===0)parts.push(cord('Loose strand '+j,'hair','hair',Array.from({length:23},(_,i)=>{
   const p=lock(i/22,0);
   return p.map((v,k)=>k===1?v+sin(i*.21)*2.8:v*(1+.047*sin(PI*i/22)));
  }),.37));
 }
 // Fine flyaways break the clean outline at the part, temples and nape.
 for(let i=0;i<112;i++){
  const q=sin(i*2.7),side=i%3===0;
  const start=side?2.65+.42*q:1.84+.25*q;
  const tip=side?2.92+.46*q:.51+.54*q;
  const f=i*.618034%1;
  const points=Array.from({length:28},(_,j)=>{
   const t=j/27;
   const a=start+(tip-start)*t+.032*sin(t*11+i);
   const v=.31+.46*f+t*(.66-.42*f)+.04*sin(t*6+i);
   const p=crown(a,v,2+7*sin(t*PI)+1.4*sin(12*t+i));
   return [p[0]+t*2*q,p[1]-t*t*(4+8*f),p[2]+3*t];
  });
  parts.push({...cord('Wisp '+i,'hair','hair',points,.33+.41*f),finish:'wisp'});
 }
 return parts;
}
