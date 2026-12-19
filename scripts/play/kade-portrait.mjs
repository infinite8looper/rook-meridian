// Short left part and swept fringe, shaped against Kade's front, right
// profile, nape and left profile. Retain the uncovered head underneath.
import {grid,cord} from './tailor-coat.mjs';

// Corrections in millimetres measured in Kade's neutral reference frame.
// Move both eyelids, sockets and globes together. Preserve the bridge,
// keep the two sides symmetric, and let the mandible taper into the neck.
// Also serialized for the review shader where the inverse follows the UVs.
export function kadeLandmarks([x,y,z],inverse=false){
 if(y<1470||y>1690||z<18)return [x,y,z];
 const bell=t=>Math.exp(-t*t),unit=t=>Math.min(1,Math.max(0,t));
 function delta(x,y,z){
  const u=x-1.687,a=Math.abs(u),s=Math.sign(u);
  const front=unit((z-45)/49)*unit((y-1470)/32)*unit((1690-y)/28);
  const orbit=bell((a-30)/26)*bell((y-1609)/20);
  const brow=bell((a-32)/30)*bell((y-1621)/18);
  const lower=bell((y-1544)/21)*bell(a/34);
  const mouth=bell((y-1546)/13)*bell((a-19)/16);
  const chin=bell((y-1514)/18)*bell(a/39);
  const cheek=bell((y-1580)/27)*bell((a-48)/19);
  const jaw=bell((y-1538)/23)*bell((a-42)/22);
  const alar=bell((y-1574)/10)*bell((a-10)/10);
  const glabella=bell((y-1608)/15)*bell(a/15);
  const philtrum=bell((y-1561)/7)*bell(a/15);
  // Triangulating the painted and rendered portraits separately shows
  // a depth bias that grows below the orbits. Carry the lip seal with
  // the mandible. Round its underside without lowering the jaw hinge.
  const pitch=unit((1636-y)/124)*unit((z-25)/55)*unit((y-1470)/36);
  const underside=bell((z-90)/18)*bell((y-1508)/14)*bell(a/32)*unit((z-35)/28);
  const mid=bell((y-1569)/16)*bell(a/22);
  const seal=bell((y-1545)/8)*unit((29-a)/9);
  return [
   front*s*unit(a/17)*(2.36*orbit+.69*brow+1.59*mouth+.16*cheek+1.74*jaw-1.27*chin+.86*alar),
   front*(1.05*orbit+3.54*brow-2.29*lower+.14*chin-.92*alar+1.25*mid+1.42*seal)-3.06*underside,
   front*(-3.21*orbit-9.4*bell((a-53)/15)*bell((y-1606)/20)-1.05*brow-1.87*glabella+1.16*cheek-3.04*lower-1.16*mouth-2.1*chin+.76*philtrum-1.43*jaw)-5.85*pitch
  ];
 }
 if(!inverse){
  const [i,j,k]=delta(x,y,z);
  return [x+i,y+j,z+k];
 }
 // Solve q + delta(q) = p. Sampling p directly would paint the original
 // irises over the newly widened sockets and double the lower lip.
 let a=x,b=y,c=z;
 for(let n=0;n<8;n++){
  const [i,j,k]=delta(a,b,c);
  a=x-i;b=y-j;c=z-k;
 }
 return [a,b,c];
}

export function portrait({body}){
 const {sin,cos,PI,abs}=Math,T=2*PI;
 const bell=t=>Math.exp(-t*t),clamp=t=>Math.max(0,Math.min(1,t));
 const parts=[];
 // A shallow oral vestibule sits behind the vermilion border. Without
 // this surface the very small gap between the closed lips exposes
 // the distant back wall of the head in front and oblique views.
 parts.push({...grid('Oral vestibule','body','base',42,22,(u,v)=>{
  const a=T*u,b=PI*v;
  return kadeLandmarks([1.687+27*cos(a)*sin(b),1545+10*cos(b),95+12*sin(a)*sin(b)]);
 }),finish:'oral'});
 for(const [x,y,z] of body.eyes){
  const side=x>0?'Right':'Left';
  parts.push(grid(side+' globe','eye','base',36,26,(u,v)=>{
   const a=T*u,b=PI*v;
   return kadeLandmarks([x+14.95*cos(a)*sin(b),y+14.2*sin(a)*sin(b),z+16.12*cos(b)]);
  },true));
  const s=Math.sign(x);
  // The ear is a rolled surface around the concha. Folds vary with
  // radial distance and angle. The last ring returns into the scalp.
  const shell=(u,v)=>{
   const t=T*u,c=cos(t),h=sin(t);
   const outer=clamp((v-.72)/.28),r=sin(v*PI*.65)*(1-.37*outer**2);
   const back=clamp(-c),upper=clamp(h);
   const height=1593+28*r*h+3*outer;
   const depth=1+6*outer+r*(c*(16.4+2.5*h)-.5*h);
   const hollow=bell((depth-3)/5.2)*bell((height-1586)/8);
   const rim=bell((v-.68)/.127)*(3+1.5*upper);
   const inner=bell((v-.36-.071*sin(3*t))/.10)*(3.2+upper);
   const tragus=bell((depth-9)/4)*bell((height-1583)/6);
   const radius=66.1+3*h*r+2.8*back*r-.22*depth+rim+inner+tragus*4-3.5*hollow
    -1.3*clamp(c)*r-26*outer**2;
   return [1.687+s*radius,height,depth];
  };
  parts.push({...grid(side+' auricle','body','base',64,35,shell,s<0),finish:'ear'});
  const lobe=shell(.806,.575);
  parts.push({...grid(side+' silver stud','hardware','band',16,12,(u,v)=>{
   const a=T*u,b=PI*v;
   return [lobe[0]+s*(1.52+2.12*cos(a)*sin(b)),lobe[1]+2.12*cos(b),lobe[2]+2.24*sin(a)*sin(b)];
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
  // Recess the old donor relief under the measured ear and blend
  // its attachment into the temple and the underside of the jaw.
  const recess=clamp((a-53)/17)*clamp((57-z)/28)*bell((y-1586)/39);
  const concha=clamp((a-51)/14)*bell((z-9)/14)*bell((y-1586)/22);
  return kadeLandmarks([1.687+width-Math.sign(u)*(recess*9.2+concha*10.7),y+1.5*hinge+ear+4*lobe-1.15*chin,
   z+3.1*chin+1.9*lip-4.7*nose-9*ear+7*neck-skull*(8+z*.062)]);
 });
 function crown(a,t,lift=0){
  const x=cos(a),z=sin(a);
  const rim=1616+8*bell((z+.14)/.25)-13*bell((z-.29)/.21)-28*bell((z+.63)/.28)-8*bell((x-.62)/.27)*clamp(z*3)+Math.min(z,0)*82+Math.max(z,0)*(44-15*x)-12*bell((x+.74)/.25)*clamp(z*5)
   -16*bell((x-.78)/.23)*clamp(z*4)+2*sin(6*a)+1.3*sin(13*a);
  const b=t*Math.acos((rim-1609)/126),height=1609+126*cos(b);
  const top=Math.min(1,b*1.15),r=sin(b),back=clamp((1590-height)/55);
  const ripple=sin(21*a+5*b+sin(4*b))*1.7+sin(38*a-6*b)*1.2+.74*sin(57*a+7*b);
  const bulk=(lift+ripple)*top;
  const lateral=bell((height-1631)/116);
  const tuck=clamp((t-.92)/.08)**2;
  return [1.7-5*top+((85+4*x+10*bell((height-1622)/29)*clamp(x*2)+bulk+4*bell((height-1681)/32)*clamp(-x*3))*r-4*tuck-17*back)*x,
   height+bulk*cos(b)+2*sin(4*a)*top,
   18-13*clamp((height-1630)/69)+z*((100+bulk+5*bell((height-1681)/35)*clamp(-x*3))*r-4*tuck-29*back)+Math.max(0,z)*(11+6*lateral)*r];
 }
 parts.push(grid('Swept crop','hair','hair',152,64,(u,v)=>crown(T*u,v)));
 parts.push(grid('Tapered roots','hair','hair',152,5,(u,v)=>{
  const [x,y,z]=crown(T*u,1);
  return [x*(1-.35*v),y+v*(y>1600?4:17),z*(1-.38*v)];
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
   const v=.31+.42*f+t*(.60-.36*f)+.04*sin(t*6+i);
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
   const a=1.89-1.54*v+.06*sin(7*v+f*6)+.15*f+u*.081*sin(PI*v);
   const t=.21+.43*f+.46*v+.036*sin(v*9+8*f);
   const p=crown(a,t,(5+7*f+3.4*(1-u*u))*sin(PI*v));
   p[0]+=v*v*(3+7*sin(PI*f));
   p[1]+=v*v*(5-18*f)-13*f*sin(PI*v);
   p[2]-=6*f*sin(PI*v);
   return p;
  };
  parts.push({...grid('Fringe '+j,'hair','hair',4,22,(u,v)=>ribbon(2*u-1,v)),finish:'fringe'});
  parts.push({...cord('Fringe edge '+j,'hair','hair',Array.from({length:23},(_,i)=>ribbon(0,i/22)),.21),finish:'wisp'});
 }
 // Short tapered temple locks end in front of the ear, separately
 // from the skin beneath, following the actual sweep on each side.
 for(const s of [1,-1])for(let j=0;j<19;j++){
  const u=j/18,f=Math.sin(2.4*j);
  const strand=t=>{
   const spread=(u-.5)*(1-.42*t);
   const arc=3.6*sin(t*PI+2*u);
   return [1.7+s*(77-17*t+arc+spread*7+f*3.7),
    1635+u*7-t*(40+7*f+8*u),27+spread*23+17*(1-t)+arc+5*f-9*sin(t*PI)];
  };
  parts.push({...cord('Temple strand '+s+' '+j,'hair','hair',Array.from({length:14},(_,i)=>strand(i/13)),.17+.14*(1-u)),finish:'wisp'});
 }
 // Comb a fan of separate tapered locks across the brow. The ends
 // follow the ear instead of pointing into it from the outer cap.
 for(let j=0;j<56;j++){
  const f=(j*.618034)%1,q=sin(j*7.1);
  const path=(t,u)=>{
   const a=1.88+.11*f-1.41*t+.047*sin(j+7*t)+u*.036*sin(PI*t);
   const p=crown(a,.42+.38*f+t*(.51-.35*f),3+7*sin(PI*t)+q*2);
   p[0]+=t*t*(6+5*q);
   p[1]-=f*(21*sin(PI*t)+15*t*t)+2.5*sin(j+6*t);
   p[2]+=f*(-4*sin(PI*t)+3*t);
   return p;
  };
  parts.push({...grid('Side sweep '+j,'hair','hair',2,28,(u,t)=>path(t,2*u-1)),finish:j%5?'fringe':'wisp'});
 }
 // Curls wrap the back of the ear and feather into the nape.
 for(const s of [1,-1])for(let j=0;j<43;j++){
  const f=j*.618034%1,noise=sin(2.42*j);
  const lock=(u,t)=>{
   const a=-.55-.29*f+.21*sin(PI*t)+.044*noise+u*.037*sin(PI*t);
   const p=crown(s>0?a:PI-a,.59+.38*t+.09*f,5+4*noise+5*sin(t*PI));
   p[0]=1.687+(p[0]-1.687)*(1-.23*t-.096*t*t);
   p[1]-=t*t*(2+6*f);
   p[2]+=t*(6*noise-2);
   return p;
  };
  parts.push({...grid('Nape '+s+' '+j,'hair','hair',2,22,(u,t)=>lock(2*u-1,t)),finish:j%6?'fringe':'wisp'});
 }
 // Fine strands turn from the part over the temples. Anchor each
 // root under an existing ribbon and lift the middle along the scalp.
 for(const s of [-1,1])for(let j=0;j<59;j++){
  const f=j*.618034%1,seed=sin(2.399*j),tip=.17+.24*f+.08*seed;
  const strand=t=>{
   const a=(s>0?1.86:1.91)*(1-t)+(s>0?tip:PI-tip)*t+.06*sin(9*t+j);
   const w=sin(t*PI),q=s>0?f:.82*f;
   const v=.16+.51*q+t*(.68-.35*q)+.036*sin(10*t+j);
   const p=crown(a,v,-3+w*(10+seed*5));
   p[1]+=w*(seed*4+4*sin(6*t+1)-7*q);
   p[0]+=s*4*w;
   return p;
  };
  parts.push({...cord('Combed strand '+s+' '+j,'hair','hair',
   Array.from({length:28},(_,i)=>strand(i/27)),.19+.21*f),finish:j%4?'silk':'wisp'});
 }
 for(const m of parts)if(m.layer==='hair')for(const p of m.vertices){
  const [x,y,z]=p;
  // Follow the cheekbone and tuck the ends at the temple. Keep
  // the sweep attached to the cap as it turns around the brow.
  // Corrections measured on the internal hairline. The painted
  // part is higher to her left and the front fringe dips on the
  // other side. Restrict this to the lower edge of the front locks.
  // A short tuck around the pinna leaves the upper rim visible.
  // Retain the far ends of the wisps across the other temple.
  const tuck=bell((y-1600)/30)*bell((z+4)/21)*clamp((abs(x)-52)/18);
  p[0]-=Math.sign(x)*tuck*(x<0?16:10);
  p[1]+=tuck*(x<0?10:6);
  const roots=clamp((z-61)/32)*clamp((1712-y)/36)*clamp((y-1578)/28);
  const change=16.9*bell((x+31)/31)-13.3*bell((x-18)/22)-2.35*bell((x-34)/11)+12.8*bell((x-68)/15)+3.2*bell((x+47)/12)-3.4*bell((x+63)/8);
  p[1]+=roots*change;
  if(m.name.startsWith('Fringe edge')||m.name.startsWith('Loose strand'))
   p[1]-=roots*(3.1+1.2*sin(x*.25));
  // Let the front strands settle against the forehead at the part.
  p[2]-=roots*clamp((1684-y)/31)*bell(x/47)*3.5;
  if(x<10||z<55||y>1682)continue;
  const arc=clamp((1682-y)/66)*clamp((x-10)/40)*clamp((z-55)/46);
  p[2]-=arc*18;
  p[0]+=arc*3;
 }
 // Measured guide curves from the part to the temples. Each row
 // starts inside the crop, follows the outer sweep and tapers into
 // separate fibres. These points already include the hairline tuck.
 const comb=[
  [[-28,1683,99],[-11,1677,112],[8,1650,118],[22,1639,115],[44,1630,108],[58,1623,97],[66,1614,77]],
  [[-31,1689,94],[-13,1680,116],[15,1651,120],[33,1642,114],[57,1632,105],[71,1623,84],[76,1604,50]],
  [[-36,1696,86],[-7,1689,112],[32,1668,115],[53,1646,104],[83,1637,83],[95,1626,50],[88,1609,18]],
  [[-35,1700,76],[-5,1702,102],[28,1691,110],[52,1667,103],[75,1647,97],[96,1638,59],[90,1625,19]],
  [[-40,1699,71],[-13,1711,92],[33,1696,96],[61,1677,90],[81,1653,81],[95,1649,45],[85,1636,18]],
  [[-19,1678,96],[-35,1676,104],[-49,1656,97],[-58,1644,91],[-66,1636,79],[-73,1617,54],[-71,1611,29]],
  [[-23,1685,98],[-42,1681,103],[-58,1662,94],[-64,1649,89],[-77,1638,70],[-81,1628,54],[-74,1611,21]]
 ];
 for(const [i,path] of comb.entries()){
  function sample(t){
   const k=t*(path.length-1),j=Math.min(path.length-2,Math.floor(k)),u=k-j;
   const a=path[Math.max(0,j-1)],b=path[j],c=path[j+1],d=path[Math.min(path.length-1,j+2)];
   return b.map((x,q)=>x+(c[q]-x)*u*u*(3-2*u)+.5*u*(1-u)*((1-u)*(c[q]-a[q])-u*(d[q]-x)));
  }
  for(let j=0;j<18;j++){
   const phase=j*2.39996+3*i,spread=sin(phase),f=cos(phase);
   const points=Array.from({length:37},(_,n)=>{
    const t=n/36,p=sample(t),wave=sin(PI*t);
    const fan=wave*(.78+1.24*t),lift=(2.1*f+1.2*sin(11*t+phase))*wave;
    const drift=fan*(3.4*spread+1.15*sin(t*5+phase))+t*t*spread*7;
    return [p[0]+drift*(i<5?.78:-.78),p[1]+drift+lift+sin(2*PI*t+phase)*wave*2.5,p[2]+lift+wave*2*f];
   });
   const strand=cord('Part sweep '+i+' '+j,'hair','hair',points,.17+.084*(j%3));
   for(let h=0;h<strand.vertices.length;h++){
    const n=Math.floor(h/7),shrink=clamp((n-25)/12)**2;
    strand.vertices[h]=strand.vertices[h].map((x,q)=>x+(points[n][q]-x)*shrink);
   }
   parts.push({...strand,finish:j%7===0?'glint':j%3===0?'silk':'shade'});
  }
 }
 return parts;
}
