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
   return [1.68+s*66+2.28*cos(a)*sin(b),1574+2.28*cos(b),22+2.45*sin(a)*sin(b)];
  }),finish:'rivet'});
 }
 // Keep the mandible slim and shorten the projecting lower lip. The
 // lateral cheek and the ears move together only at the jaw hinge.
 body.vertices=body.vertices.map(([x,y,z])=>{
  if(y<1432)return [x,y,z];
  // The front contour narrows by 6–8 mm between mouth and jaw.
  // Combine both profiles for depth. Protect the orbit and fade the
  // hinge adjustment before the lip corners and nasal bridge.
  const u=x-1.687,a=abs(u),skull=clamp((y-1626)/47);
  const hinge=bell((y-1548)/25)*clamp((a-23)/29);
  const cheek=bell((y-1577)/26)*clamp((a-38)/23);
  const ear=clamp((a-56)/18)*clamp((65-z)/22)*bell((y-1585)/31);
  const lobe=clamp((a-50)/24)*clamp((54-z)/24)*bell((y-1561)/19);
  const centre=clamp((z-58)/43);
  const chin=bell((y-1522)/21)*centre;
  const lip=bell((y-1538)/10)*bell(u/27)*centre;
  const nose=bell((y-1569)/9)*bell(u/16)*centre;
  const neck=bell((y-1494)/36)*clamp((83-z)/32);
  const rounded=bell((y-1534)/11)*clamp((a-24)/21);
  const width=u*(1-.099*skull)-Math.sign(u)*(4.6*hinge+1.1*cheek+7.2*ear+5.4*lobe+4*neck+rounded*3);
  return [1.687+width,y+1.5*hinge+3*ear+9*lobe-1.15*chin,
   z+3.1*chin+1.9*lip-4.7*nose-16*ear+7*neck-skull*(8+z*.062)];
 });
 function crown(a,t,lift=0){
  const x=cos(a),z=sin(a);
  const rim=1617+Math.min(z,0)*82+Math.max(z,0)*(44-15*x)-12*bell((x+.74)/.25)*clamp(z*5)
   -16*bell((x-.78)/.23)*clamp(z*4)+2*sin(6*a)+1.3*sin(13*a);
  const b=t*Math.acos((rim-1609)/126),height=1609+126*cos(b);
  const top=Math.min(1,b*1.15),r=sin(b),back=clamp((1590-height)/55);
  const ripple=sin(21*a+5*b+sin(4*b))*1.7+sin(38*a-6*b)*1.2+.74*sin(57*a+7*b);
  const bulk=(lift+ripple)*top;
  const lateral=bell((height-1631)/116);
  const tuck=clamp((t-.95)/.05)**2;
  return [1.7-5*top+((85+4*x+10*bell((height-1622)/29)*clamp(x*2)+bulk+4*bell((height-1681)/32)*clamp(-x*3))*r-4*tuck-17*back)*x,
   height+bulk*cos(b)+2*sin(4*a)*top,
   18-13*clamp((height-1630)/69)+z*((100+bulk+5*bell((height-1681)/35)*clamp(-x*3))*r-4*tuck-29*back)+Math.max(0,z)*(11+6*lateral)*r];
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
  const end=fringe?.96+.043*cos(phase):.91+.095*sin(phase);
  const bend=fringe?-.61-.26*sin(phase*.35):.22*cos(phase*.66);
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
  const start=side?2.82+.29*q:1.84+.25*q;
  const tip=side?3.13+.25*q:.51+.54*q;
  const f=i*.618034%1;
  const points=Array.from({length:28},(_,j)=>{
   const t=j/27;
   const a=start+(tip-start)*t+.032*sin(t*11+i);
   const v=.31+.46*f+t*(.65-.43*f)+.04*sin(t*6+i);
   const p=crown(a,v,2+7*sin(t*PI)+1.4*sin(12*t+i));
   return [p[0]+t*2*q,p[1]-t*t*(4+5*f),p[2]+3*t];
  });
  parts.push({...cord('Wisp '+i,'hair','hair',points,.22+.32*f),finish:'wisp'});
 }
 // Sweep the longer parting over the right temple. Each edge curls
 // out from the cap and tucks back just above the rim of the ear.
 for(let j=0;j<14;j++){
  const f=j/13;
  const ribbon=(u,v)=>{
   const a=1.82-1.5*v+.115*sin(7*v+f*6)+.13*f+u*.072*sin(PI*v);
   const t=.31+.29*f+.42*v+.056*sin(v*9+8*f);
   const p=crown(a,t,(5+7*f+3.4*(1-u*u))*sin(PI*v));
   p[0]+=v*v*(3+7*sin(PI*f));
   p[1]+=v*v*6;
   return p;
  };
  parts.push({...grid('Fringe '+j,'hair','hair',4,22,(u,v)=>ribbon(2*u-1,v)),finish:'fringe'});
  parts.push({...cord('Fringe edge '+j,'hair','hair',Array.from({length:23},(_,i)=>ribbon(0,i/22)),.21),finish:'wisp'});
 }
 // Short tapered temple locks end in front of the ear, separately
 // from the skin beneath, following the actual sweep on each side.
 for(const s of [1,-1])for(let j=0;j<19;j++){
  const u=j/18,f=Math.sin(2.4*j);
  const strand=t=>[1.7+s*(81-19*t+3*cos(t*5+u*2)),1637+u*7-t*(49+6*f),
   51+u*13+14*(1-t)+2.4*sin(t*8+u*2+f)];
  parts.push({...cord('Temple strand '+s+' '+j,'hair','hair',Array.from({length:14},(_,i)=>strand(i/13)),.34+.23*(1-u)),finish:'wisp'});
 }
 return parts;
}
