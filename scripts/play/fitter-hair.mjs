import {radialField,depthField,strand} from './cast-strands.mjs';
import {patternRow} from './cast-pattern.mjs';

const {sin,cos,PI,min,max,hypot,abs,atan2,acos}=Math;
const d=PI/180,origin=[0,1622,15],radii=[74,107,96];
const clip=t=>min(1,max(0,t)),ease=t=>clip(t)**2*(3-2*clip(t));
const bell=t=>Math.exp(-t*t);
const az=a=>a-360*Math.floor((a+180)/360);
const ray=(a,b)=>[sin(a*d)*sin(b*d),cos(b*d),cos(a*d)*sin(b*d)];
const follow=(p,v,k)=>p.map((x,i)=>x+k*v[i]);
const unit=v=>v.map(x=>x/hypot(...v));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];

// Fitter 01. Front-facing hairline at rows 64–82, silver breaks at
// x166 and 361, swept left part near x333. Follow the arc above both
// ears in face-3 and face-5, and descend to row 312 on the nape.
const border=[
 [0,49,49],[13,49,49],[26,51,49],[35,53,47],[42,57,51],[49,64,59],
 [54,71,69],[58,78,78],[64,83,83],[73,87,85],[81,85,84],[92,84,84],
 [104,86,88],[110,97,100],[115,114,114],[120,124,124],[127,130,130],
 [137,133,133],[156,135,135],[180,136,136]
];
function rim(a){
 const x=az(a),t=patternRow(border,abs(x));
 return t[x>0?0:1]+(.21*sin(.55*x)+.115*sin(1.7*x))*ease((180-abs(x))/5);
}
// Along the part the two banks turn away from a narrow band of scalp.
// Face-5 traces it from (166,74) back to (307,50).
function part([x,y,z]){
 return x+42-.089*(z-58)+.079*(y-1700);
}
function shell(skin){
 const depth=radialField(skin,origin,radii);
 function at(a,b,e=0,seat=false){
  const u=ray(a,b),v=u.map((q,k)=>q*radii[k]),t=depth(u);
  const p=follow(origin,v,t),[x,y,z]=p;
  const rear=ease((12-z)/68),side=ease((abs(x)-31)/32);
  const left=ease((-x-19)/19)*ease((z-14)/40);
  const turn=ease(b/15);
  const swell=1.2*sin(.32*a+.53*b)+1.15*cos(.21*a-.36*b)+.62*cos(.8*b+.36*a);
  const crest=bell((b-42)/15)*ease((z-41)/27)*ease((x+42)/24);
  const bank=bell(part(p)/2.5)*ease((y-1685)/17)*ease((z+27)/30);
  const thick=6.16+2.85*side+.72*rear+3.18*rear*ease((b-95)/33)+6.75*crest-2.21*left+turn*swell;
  const edge=ease((rim(a)-b)/11);
  const lift=seat?-1.07:-.89+edge*(.89+max(2,thick)*(1-.21*bank));
  const point=follow(p,v,(lift+e)/hypot(...v));
  if(!seat&&point[1]>1686&&point[2]>43){
   // Face-3 has a rounded front at (370,57), then retreats into
   // the rolled crown rather than rising in a vertical wall.
   const high=ease((point[1]-1695)/12)*ease((point[2]-43)/35);
   point[2]+=high*(4.01*bell((point[1]-1707)/10.15)
     -.52*max(0,point[2]-55)*ease((point[1]-1710)/21));
  }
  return point;
 }
 const vertices=[at(0,0)],triangles=[],N=360;
 for(let k=1;k<=84;k++)for(let i=0;i<N;i++){
  const a=i-180,v=k/84,b=v*(47+(rim(a)-47)*v);
  const j=vertices.push(at(a,b))-1,next=i===N-1?j+1-N:j+1;
  if(k===1)triangles.push([0,j,next]);
  else triangles.push([j-N,j,next],[j-N,next,next-N]);
 }
 const cap={kind:'roots',name:'Motor pool · cropped waves',control:'mass',layer:'hair',vertices,triangles};
 return {cap,at};
}

export function fitterHair(skin){
 let seed=9172326;
 const random=()=>((seed=(Math.imul(seed,1103515245)+12345)>>>0)/4294967296);
 const range=()=>2*random()-1;
 const {at,cap}=shell(skin),result=[cap];
 function fibre(label,points,radius,tone,silver,loose=false,burn=false){
  const m=strand('Fitter · '+label,'wave',points,radius,tone);
  result.push({...m,control:loose?'ends':'hair',silver,burn});
 }
 // Each root grows independently. Short undulating banks follow the
 // side part and become small broken coils behind both temples.
 function cluster(a,b,number,quiff=false){
  const start=at(a,b),[x,y,z]=start;
  const split=part(start),crest=quiff||y>1687&&z>35;
  const gain=crest?1:ease((y-1660)/42)*ease((z-7)/61);
  const back=ease((25-z)/38),sweep=split>0?1:-1;
  const dir=ray(a,b);
  const bias=[sweep*(.4+gain)+.64*range(),.23+.58*gain-.8*back+.61*range(),-1.23+.58*range()];
  const side=unit(cross(dir,bias)),long=unit(cross(side,dir));
  const length=(13+12*random()+gain*10)/96;
  const width=(3+5*random())/96;
  const pitch=range()*PI,period=crest?4+2*random():6.3+4.4*random();
  const kink=range()*7;
  const ash=ease((abs(x)-35)/29)*ease((1688-y)/44)*ease((z+28)/70);
  const grey=clip(.08+.77*ash+.14*random()+.19*gain+.08*range());
  for(let i=0;i<number;i++){
   const loose=i===number-1&&random()<.65;
   const phase=pitch+.48*range(),span=length*(1+range()*.24);
   const offset=range()*.054,tint=random(),spread=range()*.034;
   const rise=(loose?4.6:1.59)+random()*2.41;
   const path=[];
   for(let j=0;j<=20;j++){
    const t=j/20,angle=t*period+phase;
    const run=t*span+spread+.026*sin(angle)*(.9-.54*gain);
    const wave=offset+width*cos(angle)*(.93-.47*gain)+.012*sin(angle*2.1);
    const p=unit(follow(follow(dir,long,run),side,wave));
    const u=atan2(p[0],p[2])/d;
    let v=min(acos(p[1])/d,rim(u)-(loose?2:4));
    if(gain>.3&&u<0&&u>-110){
     const point=at(u,v),delta=part(point);
     if(delta*sweep<.9&&point[1]>1688&&point[2]>-23){
      const q=unit([p[0]+(.94*sweep-delta)/71,p[1],p[2]]);
      const theta=atan2(q[0],q[2])/d;
      v=min(acos(q[1])/d,rim(theta)-3);
      const lift=rise*sin(t*2.94)+.73*sin(1.06*angle)+.3*cos(13*t+kink);
      path.push(at(theta,v,j?lift:-.2,!j));
      continue;
     }
    }
    const lift=rise*sin(t*2.94)+.73*sin(1.06*angle)+.3*cos(13*t+kink);
    path.push(at(u,v,j?lift:-.2,!j));
   }
   const tone=.08+.65*tint+.24*random();
   fibre(crest?'swept lock':'coil',path,loose?.11+.14*random():i===0?1.25:.17+.46*random(),tone,grey,loose);
  }
 }
 for(let i=0;i<950;i++){
  const a=range()*180,b=acos(1-random()*(1-cos((rim(a)-2)*d)))/d;
  cluster(a,b,7);
 }
 for(let i=0;i<92;i++){
  const a=-42+random()*91;
  cluster(a,rim(a)-2-6.5*random(),8,true);
 }
 // Fine short growth breaks the edge of the quiff. Place the roots
 // just inside the actual skin at the peaks and at both recessions.
 for(let i=0;i<960;i++){
  const a=-70+140*random(),b=rim(a)+.68-random()*4.7;
  const way=a<-34?-1:1;
  const k=way*(5+10*random()),span=5+19*random();
  const radius=.067+.166*random(),lift=1.2+random()*2.62;
  const path=[];
  for(let j=0;j<=14;j++){
   const t=j/14,u=a+k*t+1.16*sin(4*t+.1*i);
   const v=min(rim(u)+1.75,b-span*t+.81*sin(6.33*t));
   path.push(at(u,v,j?lift*sin(t*2.68)+.69:-.24,!j));
  }
  fibre('hairline',path,radius,random(),abs(a)>51?.61:.31,true);
 }
 // A few longer light strands make the combed ridges turn
 // across his forehead, then disappear into the shorter curls.
 for(let i=0;i<183;i++){
  const accent=i%13===0;
  const a=-33+random()*67,span=random()*10+17,offset=random()*8;
  const size=.118+.139*random(),h=1.7+random()*3.16;
  const path=[];
  for(let j=0;j<=24;j++){
   const t=j/24;
   const u=a+16*sin(3.3*t)+3.2*sin(7.85*t+.021*i)-1.6*t;
   const v=rim(a)-offset-span*t+.62*cos(7*t);
   path.push(at(u,v,j?1.25+h*sin(t*2.83):-.18,!j));
  }
  fibre('pomade',path,size,accent?.95:.28+.62*random(),.47,true);
 }
 // Smaller curved strays leave a flecked transition across the
 // hairline. Limit projection to the high forehead.
 const skinZ=depthField(skin,([,y,z])=>z>52&&y>1672);
 const capZ=depthField(cap,([,y,z])=>z>52&&y>1672);
 for(let i=0;i<270;i++){
  const x0=-39+range()*2+82*random(),path=[];
  const y0=1695.6-2.55*sin(x0*.054)+2.75*range(),lift=8+11*random(),swing=6+6*random();
  for(let j=0;j<=13;j++){
   const t=j/13,x=x0+swing*((.25+.23*cos(i))*sin(5*t)+.42*t),y=y0+t*lift;
   const foundation=skinZ(x,y),crest=capZ(x,y);
   if(!Number.isFinite(foundation))break;
   const z= j?max(foundation,crest)+.12+1.56*sin(t*3.12):foundation-.91;
   path.push([x,y,z]);
  }
  if(path.length===14){
   fibre('forelock',path,.076+.117*random(),random(),.45,true);
   result.at(-1).forehead=true;
  }
 }
 // Short, disordered edge growth at the nape keeps the line from
 // ending in a single dark rounded cap.
 for(let i=0;i<375;i++){
  const a=116+random()*128;
  const sprig=range()*4,path=[];
  const spin=range()*2;
  for(let j=0;j<=14;j++){
   const t=j/14,u=a+sprig*t+1.55*sin(t*7+spin),v=min(rim(u)-.45,rim(a)-8+8.1*t+1.16*sin(9*t+.062*i));
   path.push(at(u,v,j?1.17+2.7*sin(t*2.1):-.56,!j));
  }
  fibre('nape',path,.1+.17*random(),random(),.33,true);
 }
 // Face-3 has the straighter sideburn. The other flares towards the
 // anterior edge, with a dark notch near the lobe in face-5.
 for(const s of [-1,1]){
  const field=depthField({vertices:skin.vertices.map(([x,y,z])=>[z,y,s*x]),triangles:skin.triangles},
   ([z,y,x])=>x>39&&y>1553&&y<1720&&z<103);
  const top=depthField({vertices:cap.vertices.map(([x,y,z])=>[z,y,s*x]),triangles:cap.triangles});
  // The temple wave changes direction twice between the grey
  // point at z64 and the darker whorl above and behind the ear.
  for(let i=0;i<575;i++){
   const y0=1627+random()*48,phase=range()*.95;
   const z0=(s>0?61:59)+range()*4+ease((y0-1640)/25)*10;
   const run=23+random()*40,reach=10+13*random(),path=[];
   for(let j=0;j<=20;j++){
    const t=j/20,z=z0-t*run,y=y0+reach*t+3.9*sin(8.58*t+phase)+1.94*sin(12*t);
    const x=field(z,y);
    if(!Number.isFinite(x))break;
    const cover=top(z,y);
    const height=1.5+1.7*sin(2.68*t)+.53*sin(15*t+phase);
    path.push([s*(j?max(x,cover)+height:x-.85),y,z]);
   }
   if(path.length===21)fibre('temple wave',path,.11+.27*random(),random(),.9,true);
  }
  function line(u,y){
   const v=clip((y-1583)/68);
   const back=(s>0?41:38)-v*23-6.1*ease((v-.43)*2.3)+2.31*sin(4.2*v);
   const edge=(s>0?66:65)-7.23*sin(4.08*v)+v*5;
   return back+u*(edge-back);
  }
  for(let i=0;i<1260;i++){
   const u=random(),y0=1586+random()*74,phase=random()*6;
   const height=min(y0-1580-(s<0?u*3:0)+1.8*range(),7+random()*13);
   const tilt=.81+3.63*range(),radius=.123+.28*random(),path=[];
   for(let j=0;j<=12;j++){
    const t=j/12,y=y0-height*t;
    const z=line(u,y)-2*ease((y-1625)/13)*u+(1.8+.74*cos(i))*sin((10+3.81*sin(i))*t+phase)+t*tilt+.89*t*t+1.4*sin(phase);
    const x=field(z,y);
    if(!Number.isFinite(x))throw Error('Missing sideburn depth');
    path.push([s*(x+(j?.42+2.8*sin(2.42*t):-.85)),y,z]);
   }
   fibre('silver whisker',path,radius,random(),.95,i%8===0,true);
  }
 }
 return result;
}
