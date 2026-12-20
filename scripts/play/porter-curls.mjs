import {depthField,radialField,strand} from './cast-strands.mjs';
import {grid} from './tailor-coat.mjs';
import {porterBell,porterEase} from './porter-head.mjs';

const rad=Math.PI/180,s=porterEase,g=porterBell;
function noise(seed){
 return ()=>((seed=Math.imul(seed,22695477)+1|0)>>>0)/4294967296;
}
// Polar angles at the widow's peak, temples, ear notches and neck.
export function hairEdge(degree){
 const s=porterEase,g=porterBell;
 const a=Math.abs(degree),rise=s((a-20)/56);
 return 55.68-.61*g((a-13)/10)+30.9*rise+2.22*g((a-71)/7)-3.5*g((a-51)/16)-5.45*g((a-91)/10)
   +41*s((a-95)/24)+15*s((a-117)/38)+.63*Math.cos(.29*degree);
}
export function scalp(skin){
 const center=[0,1626,11],radii=[73,109,99],field=radialField(skin,center,radii);
 const vector=(a,b)=>[Math.sin(b*rad)*Math.sin(a*rad),Math.cos(b*rad),Math.sin(b*rad)*Math.cos(a*rad)];
 return (a,b,offset=0)=>{
  b=Math.min(b,hairEdge(a)+5,137);
  const d=vector(a,b),an=Math.abs(a),rear=s((an-91)/41);
  const shell=field(d);
  const nearEar=g((an-88)/13)*g((b-87)/18);
  const low=s((b-68)/58);
  const ripple=.81*Math.sin(a*.19+b*.23)+1.21*Math.sin(.43*a-.16*b);
  const width=.995-.027*rear-.028*low;
  const edge=s((hairEdge(a)-b)/10);
  const gap=Math.max(-.7,91*(width-shell));
  const lift=Math.max(4.15,gap+4.31+ripple-3.3*nearEar);
  const p=center.map((x,i)=>x+d[i]*(shell*radii[i]-2.1+edge*lift+offset));
  // In the narrow angular range containing the helix, take the root
  // inside the ear rim. Individual wisps must not span its open fold.
  const notch=s((an-73)/11)*s((111-an)/10)*s((b-75)/12);
  p[0]*=1-.18*notch;
  p[1]+=notch*5.8;
  return p;
 };
}

export function porterGroom(skin){
 const parts=[],r=noise(74719),at=scalp(skin);
 const base=grid('Close coiled underlayer','hair','hair',180,78,(u,v)=>{
  const a=(u===1?0:u)*360-180;
  return at(a,.018+v*(hairEdge(a)+.55*Math.sin(a*.47)));
 },true);
 // Close the azimuth seam in the actual export, including normals.
 for(const tri of base.triangles)for(let k=0;k<3;k++){
  if(tri[k]%181===180)tri[k]-=180;
 }
 parts.push({...base,control:'mass',tone:.82});
 function yarn(name,points,w,tone,control='hair'){
  parts.push({...strand(name,control==='brows'?'brow':'hair',points,w,tone),control});
 }
 // Curl groups travel upward from each temple, then gather into a
 // cluster of shorter turns behind the ears and across the occiput.
 function ringlet(name,start,arc,size,n,phase){
  const turn=2*Math.PI*(.8+r()*.55),swell=.85+.53*r();
  for(let f=0;f<n;f++){
   const fly=f%13===0,phi=2*Math.PI*r(),a0=.35+r()*.85;
   const amplitude=size*a0*(fly?1.48:1),drift=2*r()-1;
   const path=Array.from({length:22},(_,k)=>{
    const t=k/21,[x,y]=arc(t),pulse=turn*t+phase,w=phi+4.6*t;
    const angle=x+amplitude*(.55*Math.sin(w)+.33*drift)+swell*2.1*Math.sin(pulse);
    const b=y+amplitude*(.75*Math.cos(w)+.35*drift)+size*.86*Math.cos(pulse);
    const twist=s(Math.sin(Math.PI*t)*1.55);
    return at(start*angle,b,-6+twist*(6.5+amplitude*.63*Math.cos(phi+.95*t)+1.33*Math.sin(pulse+.82)+.93*Math.cos(t*12)+1.2*fly));
   });
   yarn(name,path,(fly?.115:.235)+r()*.21,.76+r()*.96,fly?'ends':'hair');
  }
 }
 for(const side of [-1,1]){
  for(let row=0;row<9;row++){
   const a0=2.6+row*8.83,b0=hairEdge(side*a0)-4.3;
   for(let j=0;j<3;j++){
    const phase=r()*6.28;
    ringlet('Temple twist',side,t=>{
     const u=(t*.44+j*.314);
     const a=a0+(140-a0)*u**.82;
     return [a,b0-27*Math.sin(2.71*u)+14*u+2*Math.sin(6*u+row*.91)];
    },4.2,42,phase);
   }
  }
  for(let row=0;row<8;row++)for(let j=0;j<4;j++){
   const a=78+row*13,b=47+j*19+6*r();
   ringlet('Rolled curl',side,t=>[a+12*Math.sin(2.78*t)-8*t,b+32*t-11*Math.sin(4*t)],5.2,40,6.28*r());
  }
 }
 for(let k=0;k<22;k++){
  const a=k*360/22-180;
  ringlet('Crown coil',1,t=>[a+43*t,3+46*t+6*Math.cos(k*1.1+t*4)],4.2,37,r()*6.28);
 }
 // Taper the hairline in both directions. Use a short curved free end
 // on the forehead and a separate field of fine nape tendrils.
 for(let i=0;i<1150;i++){
  const side=i%2?1:-1,a=r()*180,b=hairEdge(side*a),phase=r()*6.28;
  const edge=a>110,reach=(edge?15:5.9)*r()+.55;
  if(a>76&&a<106)continue;
  const points=Array.from({length:14},(_,j)=>{
   const t=j/13;
   return at(side*(a+13*(1-t)+3.5*Math.sin(5*t+phase)),b-10+(10+reach)*t+1.5*Math.sin(7*t+phase),
    -3*s((.4-t)/.4)+4.65*s((t-.2)/.38)+.75*Math.cos(7*t+phase));
  });
  yarn('Hairline',points,.1+.13*r(),.96+.68*r(),'ends');
 }
 // Short fan-shaped arcs comb back around the edge of each temple.
 for(const side of [-1,1])for(let k=0;k<17;k++){
  const a0=side*(k*4.98+r()*1.6),b0=hairEdge(a0)-2+r()*1.9;
  const phase=k*3.72;
  for(let n=0;n<55;n++){
   const q=r()-.5,jitter=r(),speed=1.3*r();
   const p=Array.from({length:17},(_,i)=>{
    const t=i/16,w=Math.sin(t*8+phase+jitter);
    const a=a0+side*(4*q+22*t+2.8*w+speed);
    const b=b0+3.9*q-17.8*t+1.65*Math.cos(9*t+phase*.51+jitter)-3.21*g(a0/8);
    return at(a,b,-1.4+4.8*Math.sin(t*Math.PI)+w*1.8+jitter*1.4);
   });
   yarn('Comb back',p,.125+.13*r(),.79+.94*r(),n%8?'hair':'ends');
  }
 }
 for(const side of [-1,1])for(let i=0;i<220;i++){
  const t=r(),a=104+74*t,phase=r()*6.28;
  const base=109+16*s((a-107)/27)+7*r();
  const path=Array.from({length:17},(_,j)=>{
   const f=j/16;
   return at(side*(a+7*f+3.4*Math.sin(phase+f*6)),base-11+18*f+2*Math.cos(phase+f*9),
    -3+7*f+2.1*Math.sin(f*8+phase));
  });
  yarn('Loose nape',path,.144+.172*r(),.9+.52*r(),'ends');
 }
 // Trace the curl above the helix in the side plane. The two
 // profiles show uninterrupted swept strands down to its attachment.
 for(const side of [-1,1]){
  for(let k=0;k<8;k++)for(let i=0;i<104;i++){
   const q=i/104,phi=r()*6.283,d=r(),span=27+r()*11;
   const points=Array.from({length:18},(_,j)=>{
    const t=j/17,phase=phi+4.7*t;
    const z=39-6.6*k-t*span+3*Math.sin(phase);
    const line=1640.7-20*s((z-9)/29)-10*s((-z-5)/20);
    const y=line+q*22+2.1*Math.cos(phase)+2.51*Math.sin(8*t+q*4);
    const lift=-2.4+6.14*Math.sin(t*Math.PI)+2.5*d+1.65*Math.cos(phase);
    const x=71.4+lift-7.15*s((z-16)/24)-8*s((-z-18)/20);
    return [x*side,y,z];
   });
   yarn('Helix wave',points,.178+.203*r(),.71+.75*r(),i%15?'hair':'ends');
  }
 }
 for(const side of [-1,1])for(let n=0;n<53;n++){
  const p=r(),phase=r()*6.28;
  const tendril=Array.from({length:17},(_,k)=>{
   const t=k/16,w=phase+t*8;
   return [side*(67+5*Math.sin(t*Math.PI)-4*t+2.1*Math.cos(w)),1640-16*p-t*(17+4*p)+2.91*Math.sin(w),43-9*p-4*t+5.5*Math.cos(w)];
  });
  yarn('Temple curl',tendril,.085+.094*r(),.92+.42*r(),'ends');
 }
 for(const side of [-1,1]){
  // Draw small overlapping S shapes from the temple toward the crown.
  for(let i=0;i<380;i++){
   const a=r()*69,phase=r()*6.28,height=5*r(),span=7+14*r();
   const points=Array.from({length:15},(_,j)=>{
    const t=j/14,b=hairEdge(side*a)+height-t*20+1.85*Math.cos(phase+6.5*t);
    return at(side*(a+span*t+1.7*Math.sin(phase+t*9)),b,2.25+2.5*Math.sin(Math.PI*t)-4.2*t**4);
   });
   yarn('Fine roots',points,.082+.069*r(),1.11+.78*r(),'ends');
  }
  for(let k=0;k<8;k++)for(let n=0;n<34;n++){
   const q=r(),x0=k*6.4+r()*7,y0=1567+q*11,phase=3.18*q+k*1.79;
   const points=Array.from({length:18},(_,i)=>{
    const t=i/17,theta=t*8.6+phase;
    const x=x0+3.12*Math.sin(theta)+1.73*Math.sin(2*theta)+2*t;
    const z=-46-17*Math.sin(Math.PI*t)+.007*x*x+4*Math.cos(theta);
    return [side*x,y0-t*(25+4*Math.cos(k*2.7))-5*Math.cos(theta)+t*.007*x*x,z];
   });
   yarn('Neck wisp',points,.115+.129*r(),.85+.86*r(),'ends');
  }
 }
 for(let i=0;i<280;i++){
  const a=r()*29-14.5,phase=r()*6.28;
  const path=Array.from({length:21},(_,j)=>{
   const t=j/20;
   return at(a+4*Math.sin(t*6.91+phase)-11*t,53+1.95*Math.sin(phase)-24*t+3*Math.sin(t*8+phase),
    2.8+2.8*Math.sin(t*3.44)-3*t**5);
  });
  yarn('Parting curl',path,.126+.115*r(),.8+.67*r(),'hair');
 }
 const face=depthField(skin,([,y,z])=>z>57&&y>1602);
 for(const side of [-1,1]){
  for(let i=0;i<389;i++){
   const t=r(),x=13+36*t,p=r(),arch=(u)=>1635.9+6.86*Math.sin(u*2.73)-3.95*s((u-.65)/.44);
   const points=Array.from({length:8},(_,j)=>{
    const u=j/7,a=x+(3.45+r()*.21)*u,y=arch(t+.072*u)+(p-.5)*(6.6-4.65*t)+u*(2.18-2.43*t);
    return [side*a,y,face(side*a,y)+.3+Math.sin(u*Math.PI)*.7];
   });
   yarn('Brow',points,(.158+.13*r())*(1-.46*s((t-.68)/.32)),.81+.59*r(),'brows');
  }
  for(let i=0;i<91;i++){
   const t=(i+r())/91,x=side*(19+26*t),p=r();
   let y=1636;
   while(y>1623&&face(x,y)>80)y-=.14;
   if(y<1623.2)continue;
   y+=.19;
   const z=face(x,y),points=Array.from({length:6},(_,j)=>{
    const u=j/5;
    return [x+side*(.2+2.23*t)*u,y+u*(1.41*p+.58*t)-.86*Math.sin(u*Math.PI),z+u*(2.75+3.08*p)];
   });
   yarn('Upper lash',points,.124+r()*.093,.39+.29*r(),'brows');
  }
 }
 // The rear portrait has several overlapping C- and S-shaped waves,
 // with a shorter row turning under the gathered hair at the nape.
 for(let row=0;row<5;row++)for(let i=0;i<7;i++){
  const a0=180+(i-3)*(row===4?15:18)+4*Math.sin(i*1.7+3*row);
  const b0=42+18*row+4*Math.cos(i*4.33+row);
  const theta=r()*6.28,hand=r()>.45?1:-1,diameter=7+3*r();
  for(let n=0;n<60;n++){
   const ph=r()*6.28,scatter=(n<8?5:2.9)*r(),w=n<6?.15:.275+r()*.226;
   const path=Array.from({length:30},(_,k)=>{
    const t=k/29,angle=hand*t*6.75+theta+.12*Math.sin(ph);
    const swing=diameter+scatter*Math.cos(ph+t*5.5);
    const a=a0+swing*Math.cos(angle)+8*t;
    const lat=b0+27*(t-.5)+swing*.85*Math.sin(angle)+2*Math.sin(ph+3*t);
    const lift=-4.5+Math.sin(Math.PI*t)**.58*(9.2+1.5*Math.cos(angle)+scatter*Math.sin(ph+4*t)+(row===4?1.7:0));
    return at(a>180?a-360:a,lat,lift);
   });
   yarn('Gathered ringlet',path,w,1.04+.84*r(),n<6?'ends':'hair');
  }
 }
 // Loose arcs pull away from the silhouette before curling inward.
 for(let k=0;k<300;k++){
  const a0=113+130*r(),b0=33+76*r(),phase=r()*6.28;
  const points=Array.from({length:21},(_,i)=>{
   const t=i/20,a=a0+7*Math.sin(phase+6*t)+7*t;
   return at(a>180?a-360:a,b0+19*t+5*Math.cos(phase+8*t),-4+13.5*Math.sin(t*Math.PI)+1.5*Math.cos(9*t+phase));
  });
  yarn('Free coil',points,.116+.072*r(),1.11+.6*r(),'ends');
 }
 return parts;
}
