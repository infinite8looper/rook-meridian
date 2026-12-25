// Patient 01. Crown thinning at the part, waves behind both ears, a
// fine fall over the right temple, and a separate irregular grey beard.
import {radialField,depthField,strand} from './cast-strands.mjs';
import {rounded} from './patient-skin.mjs';

const {abs,sin,cos,min,max,PI,exp}=Math;
const smooth=(v,a,b)=>{const t=min(1,max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
const bell=t=>exp(-t*t);
const centre=[-1,1627,13],dimensions=[68,88,88];
function boundary(a){
 const r=abs(Math.atan2(sin(a),cos(a)));
 return .686+.28*smooth(r,.13,.84)+.91*smooth(r,.77,1.13)
  -.27*smooth(r,1.13,1.36)+.89*smooth(r,1.64,2.14)+.063*smooth(r,2.19,PI)
  +.029*sin(13*a+.21)+.012*sin(29*a);
}

function cap(skin){
 const ray=radialField(skin,centre,dimensions);
 function profile(a,phi){
  const dir=[sin(a)*sin(phi),cos(phi),cos(a)*sin(phi)];
  const r=ray(dir),rim=boundary(a);
  const fade=smooth(rim-phi,0,.22);
  const part=bell((sin(a)*sin(phi)+.088)/.11)*smooth(phi,.92,.11);
  const lateral=abs(sin(a))*smooth(phi,.14,1.45);
  const wave=1.23*sin(14*a+3*sin(5*phi+a))+.92*sin(27*a-7*phi)+.61*sin(37*a+13*phi);
  const fullness=5.1+7.7*lateral+6.8*smooth(phi,.62,2.16)+wave-3.7*part;
  const height=fade*fullness-(1-fade)*1.7;
  const point=offset=>dir.map((u,j)=>centre[j]+u*(r*dimensions[j]+offset));
  return {point,rim,height};
 }
 const n=100,h=44,vertices=[[centre[0],1718,centre[2]]],triangles=[];
 const ix=(i,j)=>j===0?0:1+(j-1)*n+(i%n);
 for(let j=1;j<=h;j++)for(let i=0;i<n;i++){
  const a=2*PI*i/n,m=profile(a,boundary(a)*j/h);
  vertices.push(m.point(m.height));
  const p=ix(i,j-1),q=ix(i+1,j-1),r=ix(i,j),s=ix(i+1,j);
  triangles.push([p,r,s]);if(j>1)triangles.push([p,s,q]);
 }
 return {profile,mesh:{name:'Thinning dark crown',layer:'hair',kind:'hair',control:'mass',vertices,triangles}};
}

export function patientHair(skin){
 let seed=0x6c61321;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const signed=()=>2*random()-1;
 const {profile,mesh}=cap(skin),out=[mesh];
 const front=depthField(skin,p=>p[2]>12);
 const sides=[-1,1].map(side=>depthField({vertices:skin.vertices.map(([x,y,z])=>[z,y,x*side]),triangles:skin.triangles}));
 const add=(name,control,path,r,tone)=>{
  const m=strand(name,'hair',path,r,Math.round(tone));
  m.control=control;
  out.push(m);
 };
 // Each guide starts on the fitted dome and sweeps out towards one
 // ear or down to the nape. Children split before reaching the ends.
 for(let i=0;i<426;i++){
  const sign=random()<.51?1:-1;
  const angle=sign*(.08+random()*3.05);
  const start=.04+random()**1.29*max(.08,boundary(angle)-.24);
  const sweep=(.24+.7*random())*smooth(abs(angle),3.05,.78)*smooth(start,1.86,.08);
  const end=min(boundary(angle+sign*sweep)+.084,start+.46+random()*.95);
  const wave=random()*6.28,frizz=random()*5.5;
  const colour=32+random()**1.7*54;
  for(let j=0;j<13;j++){
   const loose=j===12,offset=.045*signed(),stretch=1+.066*signed();
   const curl=.047+.076*random(),phase=wave+.52*signed(),lift=frizz+signed()*(loose?5.8:2.8);
   const path=[];
   for(let k=0;k<=22;k++){
    const t=k/22,f=smooth(t,0,.27),phi=start+(end-start)*t*stretch;
    const a=angle+offset+sign*sweep*smooth(t,0,.94)+curl*sin(phase+9*t)*f+.029*sin(15*t+phase);
    const rim=boundary(a),extra=max(0,phi-rim);
    const g=profile(a,min(phi,rim));
    const hint=max(0,g.height)+lift+2.5*cos(phase+9*t)+2.8*t;
    const q=g.point(-1.35+f*(hint+1.35)+(loose?7*sin(t*PI):0));
    q[1]-=f*extra*79;
    q[0]+=f*sign*extra*17*sin(phase+12*t);
    const hook=f*smooth(abs(a),1.86,2.54)*smooth(phi,2.18,2.57);
    q[0]+=hook*8.5*sin(phase+17*t);
    q[1]+=hook*6.7*cos(phase+16*t);
    q[2]-=hook*(4.3+3.1*cos(phase+15*t));
    path.push(q);
   }
   const grey=random()<.081;
   add('Loose wave','hair',path,loose?.22:.30+random()*.55,grey?93+40*random():colour+signed()*14);
  }
 }
 // Narrow asymmetric forelock visible in the front and right profile.
 for(let guide=0;guide<4;guide++){
  const phase=random()*4.3,origin=23+guide*3.8,len=54+random()*24;
  for(let n=0;n<5;n++){
   const path=[],drift=signed()*1.6;
   for(let i=0;i<=25;i++){
    const t=i/25,y=1699-t*len;
    const x=origin+drift+16*t**.71+3*sin(phase+9*t)+2.1*sin(t*5+drift)+4*smooth(t,.52,1);
    const face=front(x,y);
    if(Number.isFinite(face))path.push([x,y,face-1+smooth(t,0,.17)*(2+6.1*sin(3*t)+.58*drift)]);
   }
   if(path.length>8)add('Temple wisp','hair',path,.118+.208*random(),32+28*random());
  }
 }
 for(const side of [-1,1]){
  for(let i=0;i<157;i++){
   const offset=random(),x0=side*(13+offset*29)-.8,y0=1632.1+2.6*sin(PI*offset)+signed()*2.3;
   const length=4+random()*7,path=[];
   for(let j=0;j<=7;j++){
    const t=j/7,x=x0+side*length*t,y=y0+2.6*sin(2.8*t)-3.1*t*offset;
    path.push([x,y,front(x,y)-.74+smooth(t,0,.53)*1.48]);
   }
   add('Eyebrow','brows',path,.12+.18*random(),random()<.32?110+random()*53:72+random()*38);
  }
  // Longer silver moustache strands curve around the mouth. Keep
  // roots below the nostrils and expose the line between the lips.
  for(let i=0;i<546;i++){
   const p=random(),x0=side*(.34+21*p)-1.6;
   const y0=1581-5.2*p-12*random()+2.7*signed()+1.3*cos(11*p+side);
   const split=sin(p*14+side*1.4);
   const edge=1558.9-7*smooth(p,.34,.99)+5.1*signed()+1.85*split;
   const drop=max(3,y0-edge-3.4*random()),bend=(3.6+7.9*p)*(.5+random()*.72),path=[];
   const wave=6*random(),root=front(x0,y0);
   for(let j=0;j<=12;j++){
    const t=j/12,x=x0+side*(bend*t+1.67*sin(6*t+wave)*t+.69*sin(11*t+wave)+1.35*split*sin(PI*t)),y=y0-drop*t;
    const surface=front(x,y);
    const depth=surface>75?surface:root-3;
    path.push([x,y,depth-1.04+smooth(t,0,.32)*(2.5+2.9*sin(PI*t)+.38*wave)]);
   }
   add('Moustache','ends',path,.102+.155*random(),random()<.29?104+random()*73:43+random()*45);
  }
  // Chin tufts and jaw stubble have shorter, irregular curved tips.
  for(let i=0;i<558;i++){
   const p=random(),x0=side*34*p-1,y0=1547-26*random()+p*7+3*signed(),z0=front(x0,y0);
   if(z0<70)continue;
   const path=[],drift=3*signed(),length=3+random()*10,phase=6*random();
   for(let j=0;j<=14;j++){
    const t=j/14,x=x0+t*drift+t*1.33*sin(phase+6*t),y=y0-length*t;
    const z=max(front(x,y)-.3,z0-4*t*t)-1.08+smooth(t,0,.42)*3.14+1.7*t*sin(7*t+phase);
    path.push([x,y,z]);
   }
   add('Chin whisker','ends',path,.106+random()*.198,random()<.56?100+random()*72:54+random()*45);
  }
  const outward=sides[side>0?1:0];
  for(let i=0;i<650;i++){
   const p=random(),z0=37+p*68,limit=1608-44*smooth(p,.08,.63)+signed()*7;
   const y0=1543+random()*(limit-1543),x0=outward(z0,y0);
   if(x0<25)continue;
   const phase=PI*2*random(),length=5+random()*10,path=[];
   for(let j=0;j<=14;j++){
    const t=j/14,z=z0+4*t+t*1.1*sin(phase+8*t),y=y0-length*t;
    const x=max(outward(z,y)-.5,x0-5*t)-1+smooth(t,0,.4)*2.5+t*sin(phase+7*t);
    path.push([x*side,y,z]);
   }
   add('Cheek stubble','ends',path,.107+.158*random(),random()<.40?109+random()*64:57+random()*47);
  }
 }
 // Fill the irregular hairline with rooted, parting-directed arc
 // guides before adding sparse fibres under the lower lip.
 for(const side of [-1,1]){
  for(let i=0;i<480;i++){
   const a=side*random()*.99,span=(.17+random()*.54),phase=random()*6.28;
   const path=[],start=boundary(a)-random()*.14,offset=5*random();
   for(let j=0;j<=15;j++){
    const t=j/15,u=a+side*span*t;
    const phi=start-t*(.11+.28*(1-abs(a)))+.04*sin(phase+8*t)*t;
    const g=profile(u,phi);
    path.push(g.point(-1.34+smooth(t,0,.29)*(g.height+3+offset+2*sin(phase+5*t))));
   }
   add('Parting','hair',path,.145+random()*.33,random()<.115?94+random()*44:32+random()*42);
  }
  for(let i=0;i<238;i++){
   const x0=side*(1+15*random())-1,y0=1552-6*random(),d=4+9*random(),k=4*signed();
   const path=[];
   for(let j=0;j<8;j++){
    const t=j/7,x=x0+k*t+.5*sin(t*7),y=y0-d*t;
    path.push([x,y,front(x,y)-.91+3.2*smooth(t,0,.6)]);
   }
   add('Lip tuft','ends',path,.119+.15*random(),41+random()*61);
  }
 }
 for(const side of [-1,1]){
  // Sweep small locks across the hairline and part, lifting a few
  // pale flyaways into the light. Keep their roots below the skin.
  for(let i=0;i<660;i++){
   const a=side*(random()**1.28*1.18-.18),angle=(.23+random()*.41)*side;
   const start=boundary(a)+random()*.169-.06,arc=.23+random()*.34;
   const phase=PI*2*random(),path=[],fly=random()<.049;
   for(let j=0;j<=15;j++){
    const t=j/15,d=a+angle*t+.042*sin(phase+t*6.3)*t;
    const g=profile(d,start-arc*t+.055*sin(t*5+phase)*t);
    const q=g.point(-1.36+smooth(t,0,.41)*(max(1,g.height)+1.5+3.6*sin(t*PI)+2.1*cos(phase+2.7*t)));
    if(fly)q[1]+=sin(t*PI)*6.1;
    path.push(q);
   }
   add('Hairline','hair',path,.123+random()*.20,fly?104+random()*44:38+random()*43);
  }
  // Heavy upper lids have short, sparse lashes.
  for(let i=0;i<50;i++){
   const x0=side*(20+random()*20)-.5;
   const y0=1624.2-.017*(abs(x0)-29)**2+.26*signed(),z0=front(x0,y0);
   if(z0<82)continue;
   const length=1+random()*1.8,path=[];
   for(let j=0;j<=4;j++){
    const t=j/4;
    path.push([x0+side*t*length*.54,y0-.92*t+.82*t*t,z0-.42+length*t]);
   }
   add('Lash','brows',path,.08+.105*random(),42+random()*21);
  }
 }
 // A loose wave crosses the break, then falls over his right side.
 // The less populated left temple sweeps out behind its ear.
 for(const sign of [-1,1])for(let j=0;j<47;j++){
  const phase=random()*6.28;
  const base=.1+random()*.94,span=.47+random()*.68;
  const turn=(sign===1?.95:.6)+random()*.27;
  const height=2+random()*6,shape=sin(phase);
  for(let c=0;c<10;c++){
   const path=[],drift=signed()*.055,lift=signed()*2.7;
   const grey=random()<.098;
   for(let k=0;k<=23;k++){
    const t=k/23,f=smooth(t,0,.24);
    const a=sign*(base+turn*t+drift+.10*sin(phase+7*t)*f)-.23;
    const phi=.43+t*span+.114*sin(phase+6*t)*f+drift;
    const g=profile(a,phi);
    const h=height+lift+4.5*sin(8*t+phase)+(c===9?6:0);
    const point=g.point(-1.18+f*(max(g.height,3)+h+1.18));
    point[0]+=f*(4.8*shape*sin(11*t+phase)+2.2*cos(13*t));
    point[1]+=f*(6.3*cos(phase+9*t)-5*t*t);
    path.push(point);
   }
   add('Swept fringe','hair',path,.15+random()*.23,grey?97+random()*41:28+random()*45);
  }
 }
 // Small curls break up the rim behind the ears. Swing the tips
 // across the back of the neck and let a few finish out of silhouette.
 for(const sign of [-1,1])for(let k=0;k<19;k++){
  const a=sign*(2.01+random()*1.08),phase=random()*6.28;
  const h=4+random()*5,fall=38+random()*20;
  for(let j=0;j<7;j++){
   const g=profile(a+.045*signed(),2.03+.11*signed());
   const drift=1.6*signed(),path=[];
   for(let i=0;i<=19;i++){
    const t=i/19,ease=smooth(t,0,.36);
    const p=g.point(-1.33+ease*(g.height+1.4+drift));
    p[0]+=ease*(h*cos(phase+10*t)-sign*13*t+drift);
    p[1]-=fall*t+ease*h*.65*sin(phase+10*t);
    p[2]+=ease*(.62*h*sin(phase+10*t)+8*t);
    path.push(p);
   }
   add('Nape curl','hair',path,.104+.163*random(),31+random()*45);
  }
 }
 for(const sign of [-1,1])for(let j=0;j<118;j++){
  const start=1.17+.041*signed(),phase=random()*6.28;
  const path=[];
  for(let i=0;i<=12;i++){
   const t=i/12,a=sign*(start+.09*sin(phase+3*t)+.26*t),phi=1.2+.1*sin(phase)+.57*t;
   const g=profile(a,phi);
   const p=g.point(-1.09+smooth(t,0,.35)*(4.4+max(0,g.height)+2*sin(phase+6*t)));
   p[1]-=t*11;
   path.push(p);
  }
  add('Above ear','hair',path,.148+.14*random(),37+random()*57);
 }
 // A few short pale roots soften the crescent above the forehead.
 for(let i=0;i<188;i++){
  const a=signed()*.91,span=(a>0?1:-1)*(.038+.21*random());
  const phase=random()*6.28,path=[],start=boundary(a)+random()*.103;
  for(let k=0;k<=11;k++){
   const t=k/11,g=profile(a+span*t,start-.117*t+.024*t*cos(phase+6*t));
   path.push(g.point(-.93+smooth(t,0,.48)*(max(0,g.height)+2.8+sin(phase+3*t))));
  }
  add('Hairline','hair',path,.117+.19*random(),58+random()*48);
 }
 // A few short central hairs arch across the philtrum.
 for(let i=0;i<124;i++){
  const x0=4*signed()-1.8,y0=1579-9*random(),drift=4*signed();
  const phase=6.28*random(),length=5+9*random(),path=[];
  for(let k=0;k<=11;k++){
   const t=k/11,x=x0+drift*t+1.38*sin(phase+t*5.8)*t,y=y0-length*t;
   path.push([x,y,front(x,y)-1.1+smooth(t,0,.48)*(4.6+2*sin(t*PI))]);
  }
  add('Moustache','ends',path,.118+.112*random(),52+random()*67);
 }
 return out.map(m=>rounded({...m,vertices:m.vertices.map(([x,y,z])=>[x,y-9.1*smooth(y,1706,1733),z])}));
}
