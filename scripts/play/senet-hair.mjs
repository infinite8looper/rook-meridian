import {depthField,strand,radialField} from './cast-strands.mjs';
const {sin,cos,PI,exp,abs}=Math;
const bell=t=>exp(-t*t);
const blend=(a,b,t)=>a+(b-a)*t;
function sequence(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

// Horizontal distance from the midline, lower boundary and thickness,
// traced on the front portrait of Senet. Confirm the arch in both turns.
const arch=[[10,1589.6,2],[14,1588,5.5],[19,1589,5.9],[27,1591,6.1],
 [36,1594,5.6],[43,1595,4.3],[50,1594,2.7],[56,1591,1.25]];
function section(u){
 let i=1;
 while(i+1<arch.length&&arch[i][0]<u)i++;
 const a=arch[i-1],b=arch[i],t=(u-a[0])/(b[0]-a[0]);
 return [blend(a[1],b[1],t),blend(a[2],b[2],t)];
}
export function senetBrows(skin){
 const depth=depthField(skin,([x,y,z])=>y>=1560&&y<1610&&abs(x)<66&&z>56);
 const random=sequence(168773),hair=[];
 for(const side of [1,-1]){
  const label='Senet • '+(side>0?'right ':'left ');
  const eye=skin.eyes[side>0?0:1];
  for(let i=0;i<336;i++){
   const start=10.5+42*random(),rise=random(),inner=bell((start-10)/8);
   const length=(3.7+3.8*random())*(1-.62*inner);
   const kink=.14+1.06*random(),fuzz=1.38*(random()-.5);
   const path=[];
   for(let k=0;k<7;k++){
    const t=k/6,u=start+length*t,[row,height]=section(u);
    const x=-1.37+side*u,y=row+height*rise+fuzz+.31*side-.73+(inner*4.4+(.36-rise)*2.8)*t+kink*sin(PI*t);
    const z=depth(x,y);
    if(!Number.isFinite(z))throw Error('Brow left Senet skin');
    path.push([x,y,z-.23+1.08*sin(1.97*t)+.5*rise*t]);
   }
   hair.push(strand(label+'brow '+i,'brow',path,.092+.093*random(),random()));
  }
  for(const lower of [true,false])for(let i=0;i<(lower?52:113);i++){
   const q=(i+.92*random())/(lower?52:113),u=-10.2+23.9*q,x=eye[0]+side*u;
   // Step from the eye out until the lid surface occludes the sclera.
   let y,z;
   for(let d=.05;d<9;d+=.10){
    y=eye[1]+(lower?-d:d);
    z=depth(x,y);
    const f=1-(u/14.8)**2-(d/14.2)**2;
    if(z>eye[2]+16*Math.sqrt(Math.max(f,0)))break;
   }
   if(!Number.isFinite(z)||z<eye[2])throw Error('Unseated lash');
   y+=lower?-.22:.24;
   z=depth(x,y);
   const length=(lower?.48:1)*(.7+.42*random())*(3.46+3.04*q);
   const path=[];
   for(let k=0;k<6;k++){
    const t=k/5;
    path.push([x+side*t*(q-.32)*length*.95,y+(lower?-1:1)*t*length*(.04+.48*t),
     z-.24+length*t*(1.22-.41*t)]);
   }
   hair.push(strand(label+(lower?'lower':'upper')+' lash '+i,'brow',path,(lower?.082:.145)+.048*random(),random()));
  }
 }
 return hair;
}

export function senetHair(skin){
 const onSkin=field(skin);
 return [...senetBrows(skin),skullCap(onSkin),tiedBase(),...swept(onSkin),...ringlets(),...looseEnds(skin),...earLocks(skin),...fineLoops(onSkin),...edging(onSkin),...ribbons(onSkin)];
}

const rad=PI/180;
const capBase=[-1.37,1592,22],capRadii=[72,103,96];
// Azimuth around the head, then inclination from the crown for the
// right and left traces. The notch passes just above the visible helix.
const boundary=[[0,54,54],[16,56,57],[33,62,61],[45,69,66],[53,80,78],
 [65,90,89],[74,96,97],[78,97,98],[82,96,96],[87,93,93],[98,91,91],
 [104,94,95],[109,97,97],[114,110,109],[126,132,132],[145,141,141],[180,144,144]];
function line(angle){
 const a=abs(angle)/rad;
 let i=1;
 while(i+1<boundary.length&&boundary[i][0]<a)i++;
 const x=boundary[i-1],y=boundary[i],j=angle>0?1:2;
 return rad*blend(x[j],y[j],(a-x[0])/(y[0]-x[0]));
}
const vector=(angle,phi)=>[sin(angle)*sin(phi),cos(phi),cos(angle)*sin(phi)];
function field(skin){
 const depth=radialField(skin,capBase,capRadii);
 return (angle,phi,offset=0)=>{
  const dir=vector(angle,phi);
  // Deep back-facing rays can also hit the shoulder. Keep the
  // swept section on the nape when the collar is absent.
  const r=Math.min(depth(dir),dir[1]<0?92/(-dir[1]*capRadii[1]):Infinity);
  return capBase.map((x,j)=>x+(capRadii[j]*r+offset)*dir[j]);
 };
}
function capLift(a,b){
 const crown=bell((b-.34)/.48);
 const face=bell(a/.91);
 const nape=bell((abs(a)-PI)/.87);
 const side=bell((abs(a)-1.48)/.47);
 const height=8.4+7.56*side*bell((b-1.13)/.45)+5.3*crown+5.4*face*bell((b-.63)/.27)+6*nape-4*side*bell((b-1.57)/.23);
 const ridges=(.93*sin(23*a+6*b+.61*cos(7*a-5*b))+1.29*sin(13*a-3*b)+2.41*sin(8*a+2*b))*sin(b);
 return height+ridges;
}
function skullCap(onSkin){
 const vertices=[],triangles=[],n=160,rows=43;
 for(let i=0;i<n;i++){
  const a=-PI+2*PI*i/n;
  const edge=line(a)+.021*sin(a*16)+.009*cos(a*27);
  for(let j=0;j<rows;j++){
   const t=j/rows,b=edge*(1-t);
   const lift=blend(-2.4,capLift(a,b),Math.min(1,t*9));
   vertices.push(onSkin(a,b,lift));
   const l=i*rows+j,r=(i+1)%n*rows+j;
   if(j)triangles.push([l-1,r-1,l],[l,r-1,r]);
   if(j===rows-1)triangles.push([l,r,n*rows]);
  }
 }
 vertices.push(onSkin(0,0,14.1));
 return {name:'Senet • swept foundation',kind:'hair',layer:'hair',vertices,triangles,section:'cap'};
}

function tiedPoint(a,b,extra=0){
 const w=sin(b),x=w*sin(a),y=cos(b),z=w*cos(a);
 const r=1+.047*sin(6*a+2*b+.8*sin(4*b))*w+.062*sin(5*b-3*a)*w-.036*cos(8*b)*sin(9*a)*w;
 return [3+7*y+x*(81*r+extra),1623+7*x+7*z+y*(90*r+extra),-76+7*y+z*(61*r+extra)];
}
function tiedBase(){
 const vertices=[tiedPoint(0,PI)],triangles=[],n=100,rows=54;
 for(let i=0;i<n;i++){
  const a=-PI+2*PI*i/n;
  for(let j=0;j<rows;j++){
   const b=PI*(1-(j+1)/(rows+1));
   vertices.push(tiedPoint(a,b));
   const l=1+i*rows+j,r=1+(i+1)%n*rows+j;
   if(!j)triangles.push([0,r,l]);
   else triangles.push([l-1,r-1,l],[l,r-1,r]);
   if(j===rows-1)triangles.push([l,r,n*rows+1]);
  }
 }
 vertices.push(tiedPoint(0,0));
 return {name:'Senet • high tie',kind:'hair',layer:'hair',section:'tie',vertices,triangles};
}

const unit=d=>{
 const len=Math.hypot(...d);
 return d.map(v=>v/len);
};

// Guides leave Senet's own hairline and gather behind the crown.
// Bend the comb direction gradually from the root toward the tie.
function swept(onSkin){
 const random=sequence(85931),parts=[];
 const groups=111;
 for(let i=0;i<groups;i++){
  const angle=2*PI*((i+.5)/groups-.5);
  const phase=random()*2*PI,turn=random()-.5;
  const rise=2+6*random(),tight=1.2+.86*random();
  const near=bell(angle/1.23),sway=turn*near*.55;
  const copper=random()>.88;
  for(let k=0;k<10;k++){
   const a=angle+.052*(random()-.5),loose=k===9;
   const temple=bell((abs(a)-1.46)/.2);
   const b=line(a)+.022*sin(16*a)+.01*cos(27*a)+(random()-.53)*.063-.065*temple;
   const from=vector(a,b),to=unit([sway,.57,-1]);
   const seed=phase+.53*random(),lift=(loose?7.2:1.2)*random();
   const path=[];
   // The path from the forehead crosses the crown more quickly
   // than the short sweeps at the back of the head.
   const steps=abs(a)<1.18?42:27;
   for(let j=0;j<=steps;j++){
    const t=j/steps,flex=sin(t*PI),wave=sin(t*tight*2*PI+seed);
    const d=unit(from.map((v,r)=>blend(v,to[r],t)));
    const q=Math.atan2(d[0],d[2])+.128*flex*wave-.13*near*sin(PI*t);
    const g=Math.acos(d[1])+.053*flex*sin(phase+t*13)
     -.20*temple*sin(PI*Math.min(1,t*2.45));
    const arch=capLift(q,g)+lift+(rise+4.2*wave)*flex;
    const root=blend(-1.9,arch,Math.min(1,t*9));
    path.push(onSkin(q,g,root));
   }
   const size=(loose?.17:.26)+.19*random();
   parts.push(strand('Senet • sweep '+i+' / '+k,'hair',path,size,(copper?.54:.12)+.36*random()));
  }
 }
 return parts;
}

// Curled ends spiral in local planes on the tied mass. Keep the
// outer loops open and pull the tips down past the nape.
function ringlets(){
 const random=sequence(73682),parts=[];
 for(let i=0;i<154;i++){
  const a=2*PI*random()-PI,b=Math.acos(1.93*random()-.964);
  const x=sin(a),z=cos(a),cb=cos(b),sb=sin(b);
  const across=[z,0,-x],down=[x*cb,-sb,z*cb],out=[x*sb,cb,z*sb];
  const direction=random()<.46?-1:1,turn=direction*(.9+1.01*random());
  const phase=2*PI*random(),length=19+22*random(),radius=6.1+8.5*random();
  const height=5.2+random()*10,brightness=random();
  const origin=tiedPoint(a,b,-3);
  for(let k=0;k<8;k++){
   const loose=k===7||k===6&&brightness>.73;
   const width=(loose?.16:.24)+.18*random();
   const jitter=loose?4:2;
   const angle=phase+jitter*.13*(random()-.5);
   const r=radius+jitter*random(),h=height+(loose?9:3)*random();
   const path=[],n=36;
   for(let j=0;j<=n;j++){
    const t=j/n,spin=angle+turn*2*PI*t;
    const rise=sin(PI*.87*t);
    const body=r*rise**.65;
    const l=body*sin(spin)+sin(phase+2*t)*t*7;
    const v=body*cos(spin)+length*t;
    const f=h*rise+body*.52*sin(spin+phase);
    path.push(origin.map((p,d)=>p+l*across[d]+v*down[d]+f*out[d]));
   }
   parts.push(strand('Senet • tied curl '+i+' / '+k,'hair',path,width,.65*brightness+.34*random()));
  }
 }
 return parts;
}

function spline(path,t){
 const n=path.length-1,v=t*n,i=Math.min(n-1,Math.floor(v)),f=v-i;
 const a=path[Math.max(i-1,0)],b=path[i],c=path[i+1],d=path[Math.min(n,i+2)];
 return b.map((x,k)=>x+.5*f*((c[k]-a[k])+f*((2*a[k]-5*x+4*c[k]-d[k])+f*(3*(x-c[k])+d[k]-a[k]))));
}

// Loose ends from the two temples. Depth comes from the ear and brow
// in profile. In the front view the longer right curl turns at her jaw
// while the left one reaches the collar.
const locks=[
 [[28,1662,85],[35,1643,110],[43,1625,105],[47,1607,111],[44,1582,114],[45,1566,103],[54,1550,96],[52,1536,91],[46,1522,92],[50,1508,92],[65,1489,79],[67,1473,69]],
 [[36,1655,83],[44,1641,106],[52,1620,99],[54,1601,93],[64,1572,87],[62,1554,77],[57,1536,76],[63,1510,58]],
 [[61,1613,50],[68,1590,57],[72,1568,56],[64,1543,54],[68,1527,48],[79,1515,43],[80,1490,31],[72,1472,22],[67,1452,16],[77,1451,5]],
 [[-25,1664,92],[-37,1640,109],[-39,1618,108],[-49,1598,109],[-55,1576,96],[-51,1557,94],[-56,1538,85],[-65,1520,73],[-67,1501,65],[-58,1487,57],[-58,1460,49]],
 [[-32,1660,86],[-47,1633,105],[-55,1612,96],[-60,1586,85],[-67,1565,78],[-69,1541,72]],
 [[-64,1617,45],[-71,1599,57],[-76,1570,46],[-73,1552,40],[-78,1535,35],[-91,1516,20],[-87,1493,6],[-75,1474,10],[-77,1459,6]],
 [[-37,1659,81],[-49,1644,104],[-56,1625,101],[-71,1604,85],[-70,1587,72],[-69,1568,69],[-76,1551,54]],
 [[-3,1664,90],[-19,1657,110],[-29,1647,115],[-19,1632,118],[-24,1623,115]],
 [[35,1655,87],[31,1643,116],[32,1622,117],[45,1603,106],[47,1591,102]]
];

function looseEnds(skin){
 const out=[],rand=sequence(62133),depth=depthField(skin,([,y,z])=>y>1380&&z>0);
 for(const [i,guide] of locks.entries()){
  for(let j=0;j<9;j++){
   const n=47,d=rand()*.5+.59,f=.61+.39*rand();
   const phase=rand()*2*PI,r=.41+j*.39,spread=rand()-.5;
   const path=[];
   for(let k=0;k<=n;k++){
    const t=k/n,u=(j===0?1:f)*t,cur=spline(guide,u);
    const step=phase+8.4*d*u;
    const x=cur[0]+r*(sin(step)+spread*t),y=cur[1]+r*.48*cos(step);
    const z=cur[2]+.64*r*cos(step)+1.7*sin(20*u+phase);
    const skinZ=depth(x,y);
    const clearance=1.05+1.4*sin(t*6.6+phase)**2;
    path.push([x,y,Math.max(z,skinZ+clearance)]);
   }
   // Smooth the change of depth beside the jaw while keeping the
   // loose ends in front of the measured surface.
   for(let k=path.length-2;k>0;k--)path[k][2]=Math.max(path[k][2],path[k+1][2]-4.1);
   for(let k=2;k<path.length;k++)path[k][2]=Math.max(path[k][2],path[k-1][2]-4.1);
   // Seat the first section below skin, then emerge gradually.
   const [x,y]=path[0],start=depth(x,y);
   if(!Number.isFinite(start))throw Error('Detached temple curl '+i);
   path[0][2]=start-1.1;
   for(let k=1;k<6;k++){
    const p=path[k];p[2]=Math.max(depth(p[0],p[1])+.46,blend(start,p[2],k/6));
   }
   // Constrained relaxation rounds the abrupt turn at a cheek
   // silhouette. Keep the root, the loose tip and skin clearance.
   for(let pass=0;pass<10;pass++){
    const q=path.map(p=>p[2]);
    for(let k=1;k<n;k++){
     const p=path[k];
     p[2]=Math.max(depth(p[0],p[1])+.46,(q[k-1]+2*q[k]+q[k+1])/4);
    }
   }
   out.push(strand('Senet • cheek tendril '+i+' / '+j,'hair',path,j===0?.77:.173+rand()*.124,.14+.48*rand()));
  }
 }
 return out;
}

// Small locks soften the swept edge. The outer spring of each curve
// starts inside the volume and turns out again toward its loose end.
function fineLoops(onSkin){
 const parts=[],rand=sequence(8154);
 for(let i=0;i<184;i++){
  const sign=i%2===0?1:-1,crown=i<68,temple=i>=68&&i<118,low=i>=118;
  const a=sign*(crown?rand()*1.68:temple?1.04+.61*rand():1.94+1.1*rand());
  const phase=rand()*PI*2,spin=(rand()*.79+.86)*2*PI;
  const b=crown?.67*rand()+.135:temple?line(a)-.19-rand()*.29:line(a)-.11*rand();
  const base=onSkin(a,b,low?-1.28:crown?4:1);
  const length=low?24+46*rand():crown?23+29*rand():29+35*rand();
  const width=low?4+5*rand():6+9*rand();
  const height=crown?15+21*rand():temple?7+13*rand():6+9*rand();
  for(let j=0;j<(low?3:4);j++){
   const path=[],shift=rand()*1.2,loosen=rand()*2.8;
   for(let k=0;k<=33;k++){
    const t=k/33,u=t*spin+phase+.24*shift,motion=sin(PI*t);
    const lateral=(width+shift)*motion*sin(u);
    const axial=(width+shift)*motion*cos(u);
    let x,y,z;
    if(low){
     x=sign*(height*sin(.82*PI*t)+lateral);
     y=-length*t+axial;
     z=-.64*height*sin(2.6*t)+.92*lateral+6.9*sin(phase+6*t)*t;
    }else if(crown){
     x=sign*(lateral+length*.49*t);
     y=(height*.87+loosen)*motion+axial;
     // Twist the curl plane so a profile does not collapse the
     // loops into a row of upright strokes.
     z=-length*t+.85*lateral+.51*axial*cos(phase);
    }else{
     x=sign*((height+loosen)*motion+lateral);
     y=.14*height*t+axial;
     z=-length*t+sin(phase+4*t)*t*9;
    }
    path.push([base[0]+x,base[1]+y,base[2]+z]);
   }
   parts.push(strand('Senet • fine loop '+i+' / '+j,'hair',path,.138+.14*rand(),.11+.86*rand()));
  }
 }
 return parts;
}

// Short, irregular wisps emerge at the forehead. In profile, carry the
// longer temple hairs up and over the front of the ear before turning.
function edging(onSkin){
 const random=sequence(135219),out=[];
 for(let i=0;i<108;i++){
  const side=i%2?1:-1,temple=i>=40;
  const angle=side*(temple?1.05+.45*random():.03+1.17*random());
  const phase=2*PI*random(),drift=side*(.02+random()*.27);
  const length=temple?.14+random()*.33:.13+random()*.24;
  for(let j=0;j<5;j++){
   const a=angle+random()*.041;
   const b=line(a)+random()*(temple?.112:.109);
   const path=[],offset=phase+.59*random();
   for(let r=0;r<=14;r++){
    const t=r/14;
    const u=a+drift*t+.037*sin(t*6.2+offset)*sin(t*PI);
    const v=b-length*t+.022*sin(7*t+offset);
    const lift=blend(-.9,capLift(u,v)+1.81,Math.min(1,t*1.56))+.93*sin(5*t);
    path.push(onSkin(u,v,lift));
   }
   out.push(strand('Senet • hairline '+i+' / '+j,'hair',path,.12+.108*random(),random()*.71));
  }
 }
 return out;
}

// Softer, longer coils flare at the temples. The front sheet shows more
// spread on her right. Fit the flight of these ends separately from the
// opaque volume, which stays narrow enough for the two profile views.
function ribbons(onSkin){
 const parts=[],random=sequence(62419);
 for(let i=0;i<60;i++){
  const s=i%2===0?1:-1;
  const a=s*(1.45+.73*random()),b=.45+.78*random();
  const length=37+69*random(),phase=2*PI*random();
  const count=1.53+1.12*random(),r=7+8*random();
  const anchor=onSkin(a,b,1.17);
  const reach=(s>0?97:89)+11*random();
  const brightness=.64*random();
  for(let k=0;k<4;k++){
   const path=[],offset=phase+.38*random();
   const size=r+random()*3,f=1+.15*random();
   for(let j=0;j<=44;j++){
    const t=j/44,u=t*count*2*PI+offset;
    const flare=sin(PI*t)**.76;
    const x=blend(anchor[0],s*reach,sin(2.34*t))+
     s*size*(cos(u)+.23*sin(1.8*u))*flare;
    const y=anchor[1]-length*t*f+size*sin(u)*1.27*flare;
    const z=anchor[2]-(54+37*sin(a)**2)*t+size*sin(u+.78)*flare;
    path.push([x,y,z]);
   }
   parts.push(strand('Senet • temple curl '+i+' / '+k,'hair',path,.156+random()*.19,brightness+.32*random()));
  }
 }
 return parts;
}

// Hair passing over each ear follows a different path in the two
// portraits. Work from the visible side of the helix in profile.
// Pairs are depth and height, with lateral clearance solved below.
function earLocks(skin){
 const out=[],rand=sequence(92269);
 for(const [sign,guides] of [
  [1,[
   [[43,1617],[45,1600],[39,1578],[26,1570],[24,1562],[31,1556],[39,1556]],
   [[31,1611],[23,1593],[20,1583],[22,1575],[31,1569],[43,1569],[51,1563]],
   [[49,1624],[39,1603],[37,1589],[46,1577],[45,1561],[36,1544],[38,1535]]
  ]],
  [-1,[
   [[-18,1613],[-3,1596],[9,1591],[17,1581],[18,1568],[15,1559],[6,1553]],
   [[24,1615],[17,1596],[21,1586],[32,1577],[36,1568],[31,1558],[18,1552],[16,1542]],
   [[43,1620],[36,1602],[27,1585],[27,1576],[39,1564],[48,1559],[50,1547]]
  ]]
 ]){
  const outer=depthField({triangles:skin.triangles,vertices:skin.vertices.map(([x,y,z])=>[z,y,sign*x])},p=>p[2]>40&&p[1]>1510);
  for(const [i,guide] of guides.entries())for(let j=0;j<13;j++){
   const path=[],phase=rand()*PI*2,r=rand()*2.8+.6,f=j===0?1:.64+.35*rand();
   for(let k=0;k<=36;k++){
    const t=f*k/36,[a,b]=spline(guide,t),z=a+r*sin(6*t+phase),y=b+r*cos(8*t+phase);
    const x=outer(z,y);
    if(!Number.isFinite(x))throw Error('Detached ear lock');
    path.push([x+(k?1.1+.44*r+1.6*sin(8*t+phase)**2:-1.35),y,z]);
   }
   for(let round=0;round<12;round++){
    for(let k=1;k<36;k++)path[k][0]=Math.max(path[k][0],.5*(path[k-1][0]+path[k+1][0]));
   }
   for(const p of path)p[0]*=sign;
   out.push(strand('Senet • '+(sign>0?'right':'left')+' ear curl '+i+' / '+j,'hair',path,j===0?.485:.13+.174*rand(),rand()*.61));
  }
 }
 return out;
}

// Standing sheets 3, 4 and 5 show air between longer loops outside the
// short, tightly gathered hair. Root these in the existing tie, leaving
// the hairline, ears and sweep of portrait 03 alone. Give each bundle
// one bend plane, with smaller offsets along it for individual filaments.
export function senetOuterCurls(){
 const rand=sequence(379462),out=[];
 for(let i=0;i<48;i++){
  const side=i%2?1:-1,crown=i<28;
  const a=side*(crown?.73+2.36*rand():2.04+1.13*rand());
  const b=crown?.28+.55*rand():.73+1.25*rand();
  const base=tiedPoint(a,b,-6),tilt=side*(.29+.88*rand());
  const x=sin(a),z=cos(a),cb=cos(b),sb=sin(b);
  const direction=[x*sb,cb,z*sb],tangent=[z,0,-x],down=[x*cb,-sb,z*cb];
  const phase=rand()*2*PI,spin=(rand()<.5?-1:1)*(1.27+rand()*1.64)*2*PI;
  const distance=crown?19+rand()*23:37+rand()*28;
  const width=9+rand()*8,height=crown?15+rand()*10:21+rand()*10;
  const copper=.34+.53*rand(),kink=rand()*PI;
  for(let j=0;j<(crown?3:1);j++){
   const path=[],offset=phase+.33*rand(),slip=.94+.13*rand();
   const r=width*(.85+.26*rand()),reach=height+2*rand();
   for(let k=0;k<=48;k++){
    const t=k/48,u=offset+spin*t+.28*sin(t*9+kink);
    const rise=sin(PI*t*.89),radius=r*rise**.64;
    const l=radius*(sin(u)+.16*sin(2.2*u+kink)),v=radius*cos(u);
    const bend=reach*rise+l*.47,drift=distance*t*slip;
    path.push(base.map((q,d)=>q+bend*direction[d]+(l+drift*sin(tilt))*tangent[d]+(v+drift*cos(tilt))*down[d]));
   }
   const part=strand('Senet • tied curl coil '+i+' / '+j,'hair',path,
    (crown&&j===0?.36:.178)+rand()*.1,copper+.115*rand());
   part.control='coils';
   out.push(part);
  }
 }
 return out;
}
