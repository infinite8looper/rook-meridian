// Fit the hairline to Tobin in his own eye and crown frame. The same
// swept groups must fit through the gap above each ear in profile.
import {depthField,radialField,strand} from './cast-strands.mjs';
const {sin,cos,abs,exp,PI,acos,sign}=Math;
const unit=PI/180,tau=PI*2;
const bell=t=>exp(-t*t);
const mix=(a,b,t)=>a+(b-a)*t;
function stream(seed){
 return ()=>((seed=(Math.imul(22695477,seed)+1)>>>0)/4294967296);
}
const centre=[-1.34,1611,13],radii=[73,103,93];
// Azimuth and inclination in degrees. The double peak falls at the
// centre of the forehead. The grey temples end in separate short points.
const cuts=[[0,49,49],[11,44,46],[24,41,39],[33,44,42],[42,51,46],
 [48,59,54],[55,69,64],[61,81,75],[67,88,86],[73,99,97],[79,99,97],
 [84,94,93],[88,85,86],[96,80,81],[104,79,79],[111,83,82],
 [116,94,88],[120,107,100],[126,122,118],[138,123,124],
 [151,126,126],[164,124,129],[176,130,132],[180,131,131]];
function edge(a){
 const t=abs(a)/unit;
 let j=1;
 while(j+1<cuts.length&&cuts[j][0]<t)j++;
 const u=cuts[j-1],v=cuts[j],k=a>0?1:2;
 return unit*mix(u[k],v[k],(t-u[0])/(v[0]-u[0]));
}
function lift(a,b){
 const nape=bell((abs(a)-PI)/.89),front=bell(a/.88);
 const thickness=10.7+1.8*nape-4.6*front-4.5*bell((abs(a)-1.33)/.47)*bell((b-1.45)/.39);
 const wave=sin(b)*(1.46*sin(11*a+4*b)+1.84*sin(7*a-8*b)+.83*cos(21*a+12*b));
 return thickness+wave;
}

function cap(sample){
 const n=176,rings=46,vertices=[sample(0,0,10.7)],triangles=[];
 for(let i=0;i<n;i++){
  const a=tau*i/n-PI;
  const line=edge(a)+.014*sin(23*a)+.018*cos(13*a);
  for(let j=1;j<=rings;j++){
   const t=j/rings,b=line*t;
   const h=mix(lift(a,b),-1.85,Math.max(0,(t-.86)/.14));
   vertices.push(sample(a,b,h));
   const p=i*rings+j,q=((i+1)%n)*rings+j;
   if(j===1)triangles.push([0,p,q]);
   else triangles.push([p-1,p,q],[q-1,p-1,q]);
  }
 }
 return {name:'Tobin • thinning crown',layer:'hair',control:'mass',kind:'roots',vertices,triangles};
}

function curls(sample){
 const random=stream(2714943),out=[];
 for(let i=0;i<282;i++){
  const a=tau*((i+.5)/282-.5),line=edge(a);
  const b=acos(1-(1-cos(line))*(i%3===0?.9+.08*random():.07+.82*random()));
  const temple=bell((abs(a)-1.32)/.53)*bell((b-1.42)/.64);
  const fore=bell(a/.97),low=b>line*.78;
  const dir=b>1.84?-.16:low?-1:random()>.42?1:-1;
  const sweep=sign(a)*(.86+.71*random())*(1-.58*temple),rise=dir*(.38+.86*random())-temple*1.71;
  const side=[cos(a),0,-sin(a)],along=[sin(a)*cos(b),-sin(b),cos(a)*cos(b)];
  const normal=[sin(a)*sin(b),cos(b),cos(a)*sin(b)];
  const angle=random()*tau,rate=(.92+random()*1.41)*tau*(random()>.5?1:-1);
  const roll=.1+random()*.78;
  const length=(31+random()*30)*(1-.52*temple)*(1-.22*bell(b/.8));
  const width=(5.9+random()*8.6)*(1-.36*temple);
  const h=lift(a,b)+5.47+3.4*random()-2.86*bell(b/.77);
  const tone=.07+.76*random();
  for(let j=0;j<9;j++){
   const loose=j===8;
   const start=sample(a+(random()-.5)*.058,b+(random()-.5)*.047,-1.32);
   const span=length*(.9+.23*random()),r=width*(.83+.29*random());
   const phase=angle+.69*random(),fly=loose?6.4*random():1.3*random();
   const path=[];
   for(let k=0;k<=38;k++){
    const t=k/38,q=phase+t*rate+.36*sin(8*t+phase);
    const arch=sin(PI*.91*t),run=span*t;
    const wave=r*arch**.8;
    const u=run*sweep*.61+wave*sin(q);
    const v=run*rise*.61+wave*cos(q)*roll;
    const w=(h+fly)*Math.min(1,t*4.1)*(.54+.61*arch)+wave*(1.12-roll)*cos(q)-(u*u+v*v)/184;
    const drop=(1-fore)*3.25*t*t;
    path.push(start.map((v0,k)=>v0+u*side[k]+v*along[k]+w*normal[k]-(k===1?drop:0)));
   }
   const part=strand('Tobin • curl '+i+' / '+j,'curl',path,
    (loose?.089:j===0?.39:.174)+random()*.149,Math.min(1,tone+.155*random()));
   part.control=loose?'ends':'hair';
   part.silver=Math.min(1,temple*.6+(random()>.87?.45:0));
   out.push(part);
  }
 }
 return out;
}

// The eyebrow's basal edge arches over the outer half of the eye.
// Shorter, more upright hairs grow at the inner corner.
function brows(skin){
 const depth=depthField(skin,([x,y,z])=>y>1585&&y<1646&&abs(x)<65&&z>49);
 const out=[],rand=stream(346189);
 for(const s of [-1,1]){
  for(let i=0;i<269;i++){
   const u=14+rand()*34,root=bell((u-13)/9);
   const v=rand(),len=(3.9+5.6*rand())*(1-.61*root),phase=tau*rand();
   const path=[];
   for(let j=0;j<8;j++){
    const t=j/7,a=u+t*len;
    const x=-1.34+s*a;
    const y=1611.1+5.04*bell((a-39)/15)+s*.5+
     (v-.41)*(6.26+2*root)+t*(root*5.14+1.65)+.65*sin(t*5+phase);
    const z=depth(x,y);
    if(!Number.isFinite(z))throw Error('Brow anchor left forehead');
    path.push([x,y,z-.58+sin(t*2.34)*(1.23+1.45*v)]);
   }
   const m=strand('Tobin • brow '+s+' / '+i,'brow',path,.094+rand()*.118,rand());
   m.control='brows';m.silver=rand()>.63?.64:.25;out.push(m);
  }
 }
 return out;
}
export function tobinHair(skin){
 const radius=radialField(skin,centre,radii);
 function sample(a,b,h){
  const v=[sin(a)*sin(b),cos(b),cos(a)*sin(b)];
  const r=radius(v);
  return centre.map((p,i)=>p+(r*radii[i]+h)*v[i]);
 }
 return [cap(sample),...curls(sample),...forelock(sample),...ringlets(sample),...breaks(sample),...brows(skin),...lashes(skin),...stubble(skin)];
}
// The first few centimetres of growth follow the scalp almost parallel
// to it. Trace wisps crossing the hairline back into the denser curls.
// Avoid horizontal tangents over the helix by sweeping up first.
function breaks(sample){
 const rand=stream(92703),out=[];
 for(let i=0;i<200;i++){
  const s=i%2?1:-1;
  const a=s*(i<110?.77+.68*rand():i<154?.86*rand():1.6+1.52*rand());
  const side=i<110,back=i>=154;
  const base=edge(a),tail=side?.05+.09*rand():back?.02+.115*rand():.03+.107*rand();
  const phase=tau*rand(),height=.14+.34*rand(),rate=6.9+rand()*5.3;
  const arc=side?.087+.24*rand():back?-.17+.4*rand():-.23+.58*rand();
  const tone=rand()*.66+.22;
  for(let j=0;j<7;j++){
   const angle=a+.038*(rand()-.5);
   const b=Math.min(base+tail*(.14+.94*rand()),edge(angle)+.107-.13*bell((abs(angle)-1.75)/.29));
   const off=phase+.51*rand(),alt=j===6?3.8:1.47*rand();
   const path=[];
   for(let k=0;k<=24;k++){
    const t=k/24,flex=sin(t*PI),wiggle=sin(t*rate+off);
    const u=angle+s*arc*t*t+.046*wiggle*flex;
    const helix=bell((abs(u)-1.69)/.28);
    const v=b-height*t-.044*flex*cos(t*rate+off)-.27*helix*flex;
    const r=lift(u,v);
    const h=mix(-.74,r*(side?.71:.97)+alt+1.35*wiggle,Math.min(1,2.91*t))+.67*flex;
    path.push(sample(u,v,h));
   }
   // The radial field jumps at the ear rim. Round that change of
   // direction without moving either endpoint or the buried root.
   for(let pass=0;pass<4;pass++){
    const prev=path.slice();
    for(let k=1;k<path.length-1;k++)path[k]=prev[k].map((x,c)=>.5*x+.25*(prev[k-1][c]+prev[k+1][c]));
   }
   const part=strand('Tobin • hairline '+i+' / '+j,'curl',path,
    .102+rand()*.158,tone+.12*rand());
   part.control='ends';
   part.silver=side?.24+.56*rand():.22*rand();
   out.push(part);
  }
 }
 return out;
}

function stubble(skin){
 const depth=depthField(skin,([x,y,z])=>y>1485&&y<1574&&abs(x)<63&&z>19);
 const out=[],random=stream(78965);
 for(let i=0;i<2310;i++){
  const s=i%2?1:-1;
  const a=50*random(),x=-1.34+s*a;
  const top=1517+.014*a*a,bottom=1494+.011*a*a;
  const y=mix(bottom,top,random()),z=depth(x,y);
  if(!Number.isFinite(z)||z<50||y<1496+.012*a*a)continue;
  const length=.81+random()*.96,growth=random()-.31;
  const q=random()*.75+.35;
  const path=[];
  for(let j=0;j<4;j++){
   const t=j/3;
   path.push([x+s*growth*t,y-t*length,z-.35+t*q+.5*t*(1-t)]);
  }
  const part=strand('Tobin • chin '+i,'stubble',path,.062+random()*.051,random());
  part.control='brows';part.silver=.59+.34*random();out.push(part);
 }
 return out;
}

// The fringe twists back above the brow, then outward into a fan.
// Curves rooted at the front of the head need depth as well as lift.
function forelock(sample){
 const rand=stream(20635),out=[];
 for(let i=0;i<62;i++){
  const s=i%2?1:-1,a=s*(.08+.91*rand());
  const b=edge(a)-rand()*.24;
  const q=rand()*tau,spin=(.86+.92*rand())*tau,tilt=rand()*2-1;
  const length=30+37*rand(),shape=.66+.63*rand();
  const copper=rand()*.51+.36;
  for(let j=0;j<7;j++){
   const fly=j===6,stretch=.87+rand()*.37;
   const phase=q+.49*rand();
   const r=shape*(7+rand()*2.06+Number(fly)*3.8);
   const base=sample(a+.032*rand(),b-.024*rand(),-.91),path=[];
   for(let k=0;k<=40;k++){
    const t=k/40,arch=sin(t*2.91),u=phase+t*spin+.29*sin(phase+t*7);
    const lateral=r*arch*sin(u),rise=r*arch*cos(u);
    const x=base[0]+s*(lateral+.49*length*t*stretch);
    const y=base[1]+(16+7*tilt)*arch+rise+8*t*(1-abs(a));
    const z=base[2]+(13+4*tilt)*arch-.65*length*t+rise*.65-lateral*.44;
    path.push([x,y,z]);
   }
   const part=strand('Tobin • front wave '+i+' / '+j,'curl',path,
    (fly?.115:.172)+rand()*.14,copper+.1*rand());
   part.silver=.09+rand()*.29;part.control=fly?'ends':'hair';out.push(part);
  }
 }
 return out;
}

// Find where the upper lid first covers the eye on each vertical
// meridian. The first ring sits inside that lid, behind the margin.
function lashes(skin){
 const depth=depthField(skin,([,y,z])=>y>1595&&y<1618&&z>56);
 const rand=stream(86480),out=[];
 for(const [cx,cy,cz] of skin.eyes){
  const s=sign(cx);
  for(let i=0;i<79;i++){
   const u=-8.7+(i+rand())*19.8/79,x=cx+s*u;
   let y=cy-1;
   for(;y<cy+8;y+=.08){
    const cornea=cz+16*Math.sqrt(Math.max(0,1-(u/14.8)**2-((y-cy)/14.2)**2));
    if(depth(x,y)>cornea)break;
   }
   if(y<cy||y>=cy+8)continue;
   y+=.29+.32*rand();
   const z=depth(x,y),length=1.7+1.72*rand(),path=[];
   const spread=s*(u*.084+.46+.5*rand());
   for(let j=0;j<=6;j++){
    const t=j/6;
    path.push([x+t*spread,y+length*t*(t-.93),z-.34+t*length]);
   }
   const m=strand('Tobin • lash '+s+' / '+i,'lash',path,.056+.055*rand(),rand()*.52);
   m.control='brows';m.silver=.12;out.push(m);
  }
 }
 return out;
}

// Larger soft spirals above the faded fringe and over the back of
// the head. Angle, inclination, sweep, roll radius and fall in mm.
function ringlets(sample){
 const groups=[
  [4,46,23,11,4],[-3,44,14,15,10],[-19,38,35,13,-3],[24,39,24,12,4],
  [36,38,27,16,1],[-38,34,33,12,-6],[55,52,33,11,6],[-53,49,29,13,8],
  [67,54,33,14,8],[-69,61,36,11,5],[87,47,25,14,2],[-77,36,23,12,-9],
  [101,38,30,12,-5],[-104,57,32,14,-5],[138,33,37,15,9],[-150,29,28,16,8],
  [142,92,34,12,19],[-141,101,35,10,17],[165,103,21,14,22],[-170,106,36,16,22],
  [171,72,38,17,14],[168,40,32,12,6],[-160,54,42,13,12],[123,56,33,13,9]
 ];
 const out=[],rand=stream(74133);
 for(const [i,[angle,incline,travel,radius,fall]] of groups.entries()){
  const a=angle*unit,b=incline*unit,s=sign(a);
  const turns=1.02+.49*rand(),phase=rand()*tau;
  for(let j=0;j<17;j++){
   const loose=j>13,da=.05*(rand()-.5),db=.05*(rand()-.5);
   const root=sample(a+da,b+db,-1.05);
   const off=phase+.7*rand(),r=radius*(.71+.51*rand()+(loose?.27:0));
   const path=[],length=travel*(.8+.46*rand()),height=15+5*rand();
   for(let k=0;k<=44;k++){
    const t=k/44,q=off+turns*tau*t,arch=sin(2.93*t);
    const u=s*(length*t+r*arch*sin(q));
    const v=fall*t+arch*(r*cos(q)-height*.65);
    const w=height*arch+.76*r*arch*cos(q+.59)-(u*u+v*v)/212;
    const z=w*sin(b)+v*cos(b);
    path.push([root[0]+z*sin(a)+u*cos(a),root[1]+w*cos(b)-v*sin(b),root[2]+z*cos(a)-u*sin(a)]);
   }
   const m=strand('Tobin • spiral '+i+' / '+j,'curl',path,(loose?.069:.127)+.079*rand(),.45+.52*rand());
   m.control=loose?'ends':'hair';m.silver=rand()*.27;out.push(m);
  }
 }
 return out;
}
