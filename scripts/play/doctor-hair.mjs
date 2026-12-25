// Arrivals doctor, 01 sheets, eye frame 1607. The dark knot occupies
// rows 144–327 in profile 3. Its lower edge is a little lower in 5.
// The part at x=280 in front lies left of the anatomical midline.
import {radialField,strand} from './cast-strands.mjs';
const {sin,cos,abs,exp,PI,max,min}=Math;
const degree=PI/180;
const soft=x=>{const a=min(1,max(0,x));return a*a*(3-2*a)};
const lerp=(a,b,t)=>a+t*(b-a);
const bell=x=>exp(-x*x);
const origin=[0,1615,20],radii=[88,107,97];
const tie=[-2,1577,-67],bunRadii=[58,58,43];
const edge=[
 // Longitude, right and left elevations through forehead, temple,
 // sideburn, exposed ears and the nape. Profile ears span z=-10..30.
 [0,28,28],[8,29,31],[20,29,28],[28,28,27],[37,23,23],
 [47,14,16],[53,7,9],[59,1,2],[62,-7,-9],[67,-19,-20],[70,-23,-23],
 [75,-24,-23],[81,-22,-21],[87,-18,-18],[102,-15,-16],[110,-13,-13],
 [115,-23,-20],[121,-36,-34],[134,-43,-42],[160,-51,-50],[180,-53,-53]
];
function hairline(a){
 const h=abs(a),k=a<0?2:1;
 const j=edge.findIndex(p=>p[0]>=h);
 if(j<1)return edge[j?edge.length-1:0][k];
 const p=edge[j-1],q=edge[j];
 const fringe=soft((64-h)/18)*(.92*sin(a*.54)+.72*sin(a*.31)+.42*sin(a*.139));
 return lerp(p[k],q[k],(h-p[0])/(q[0]-p[0]))+fringe;
}
function sphere(a,b){
 a*=degree;b*=degree;
 return [cos(b)*sin(a),sin(b),cos(b)*cos(a)];
}
function at(center,r,dir,dist){
 return center.map((c,j)=>c+dir[j]*r[j]*dist);
}
function bed(skin,revised){
 const skull=radialField(skin,origin,radii);
 return (a,b,lift=0)=>{
  const dir=sphere(a,b),[x,y,z]=dir,base=skull(dir);
  const distance=b-hairline(a);
  const crest=(revised?.057-.041*y*y+.132*x*x:.066-.029*y*y+.188*x*x)+.029*bell((y+.08)/.23)+.12*max(0,-z)*max(0,-y);
  const ridges=(.029*sin(14*x+10*z+3*y)+.017*sin(17*y-11*z+2*x)+.013*cos(28*x-6*y+2*z));
  const fullness=max(.007,crest+(revised?1.24:.68)*ridges-(revised?.057:.041)*bell((x+.1)/.077)*max(0,z));
  const crestFade=!revised?1:(1-.47*soft((y-.66)/.24))*(1-.35*bell((abs(x)-.56)/.19)*soft((y-.43)/.29));
  return at(origin,radii,dir,base+lerp(-.014,fullness*crestFade,soft(distance/16))+(lift>0?lift*crestFade:lift)/95);
 };
}
function knot(a,b,lift=0){
 const d=sphere(a,b),[x,y,z]=d;
 const folds=.052*cos(11*x-4*y+5*z)+.036*cos(7*x+13*y-4*z)+.049*sin(9*z+7*y+4*x);
 return at(tie,bunRadii,d,1+folds+lift/54);
}
// Shared vertices on the seam and poles. The lower scalp edge turns
// into the head. Only the low tie has a second pole.
function shell(name,point,closed,tone){
 const vertices=[],triangles=[],n=144,m=56;
 for(let j=0;j<=m;j++){
  const pole=j===m||closed&&j===0;
  const start=vertices.length;
  for(let i=0;i<(pole?1:n);i++){
   const a=360*i/n-180,b=lerp(closed?-90:hairline(a),90,j/m);
   vertices.push(point(a,b));
  }
  if(!j)continue;
  for(let i=0;i<n;i++){
   const next=(i+1)%n,u=start+i,v=start+next;
   if(j===m)triangles.push([u-n,v-n,start]);
   else if(j===1&&closed)triangles.push([0,v,u]);
   else triangles.push([u-n,v-n,u],[u,v-n,v]);
  }
 }
 return {name:'Doctor • '+name,kind:'hair',layer:'hair',control:'mass',vertices,triangles,tone};
}
function seeded(id){
 let s=id;
 return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
}
function tuft(list,title,index,path,size,tone,control='hair'){
 // A sharp turn at the sideburn would otherwise become a straight
 // chord across the ear. Smooth the curves while keeping both ends.
 for(let pass=0;pass<2;pass++)path=path.map((p,i)=>!i||i===path.length-1?p:
  p.map((x,j)=>(path[i-1][j]+2*x+path[i+1][j])/4));
 const smooth=[path[0]];
 for(let i=1;i<path.length;i++){
  const p=path[i-1],q=path[i],n=Math.ceil(Math.hypot(...p.map((x,j)=>q[j]-x))/8);
  for(let k=1;k<=n;k++)smooth.push(p.map((x,j)=>lerp(x,q[j],k/n)));
 }
 const m=strand('Doctor • '+title+' '+index,'hair',smooth,size,tone);
 m.control=control;
 list.push(m);
}
const steps=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const wrap=a=>a>180?a-360:a< -180?a+360:a;

// The part first runs backward from the doctor's left temple. Both
// sides then fan down over the ear, gathering into the lower knot.
function comb(meshes,cap,revised){
 for(const side of [-1,1])for(let group=0;group<55;group++){
  const random=seeded(746*group+side+6102);
  const s=group/54,top=group<25,temple=group>=25&&group<46;
  const root=top?-7:side*lerp(10,137,(group-25)/29);
  const altitude=top?lerp(32,87,group/24):hairline(root)+1;
  const reach=top?lerp(110,159,group/24):min(168,abs(root)+66+random()*42);
  const phase=random()*2*PI,fluff=revised?1.37+random()*7.8:.45+random()*2.9;
  const pale=temple?bell((abs(root)-67)/17):.23*bell((group-2)/2);
  const length=top?43:27;
  for(let i=0;i<19;i++){
   const a0=root+random()*4-2,b0=altitude+random()*4-2;
   const end=side*(reach+random()*13-6),loft=fluff+2*random()-1;
   const sway=phase+random()*.6;
   const path=steps(length,t=>{
    const a=lerp(a0,end,t)+1.8*sin(8*t+sway);
    const arc=top?lerp(b0,-19+20*s,t**1.55)+6*sin(PI*t):
     lerp(b0,-18-14*s,t)+(temple?9:3)*sin(PI*t);
    const wave=2.8*sin(9*t+sway)+1.2*sin(20*t+phase);
    const b=min(89.4,max(hairline(a)+2.1,arc+wave));
    const lift=t===0?-2.1:!revised?loft+1.1*cos(13*t+phase)-4.4*t**11:loft*(.75+.29*sin(PI*t))+2.8*cos(13*t+phase)-7.4*t**11;
    return cap(a,b,lift);
   });
   let tone=.73+.73*random();
   if(random()<.085+pale*.65)tone=1.65+random()*1.56;
   tuft(meshes,side>0?'right sweep':'left sweep',group*19+i,path,.14+.39*random(),tone);
  }
 }
}
// Several overlapping swirls in the rear view. Wander in latitude as
// well as longitude so the loops remain broad from each side.
function tuck(meshes,revised){
 for(let group=0;group<41;group++){
  const random=seeded(27645+group*771),phase=random()*PI*2;
  const start=2*PI*(group%13)/13,arc=1.1+random()*2;
  const span=group<14?1.72:group<28?1.13:.65;
  for(let i=0;i<18;i++){
   const shift=(random()-.5)*.25,radius=span+.22*(random()-.5),height=random()*(revised?6:3);
   const path=steps(30,t=>{
    const angle=start+shift+t*arc;
    const r=!revised?radius-.57*t+.13*sin(3*PI*t+phase):radius-.55*t+.21*sin(3*PI*t+phase);
    const x=sin(r)*cos(angle),y=sin(r)*sin(angle),z=-cos(r);
    return knot(Math.atan2(x,z)/degree,Math.asin(y)/degree,
     t===0?-2.8:height+1.5*sin(9*t+phase)-3*t**10);
   });
   tuft(meshes,'tucked wave',18*group+i,path,.15+.43*random(),.65+random()**2*1.15);
  }
 }
}
// Rear painting: the crown flows diagonally into a point above the bun.
// Each group has a different arch and a shared bend.
function crown(meshes,cap){
 // Loose bands rising from behind each ear meet the crown sweeps.
 for(const side of [-1,1])for(let g=0;g<16;g++){
  const random=seeded(1512*g+334+side),phase=2*PI*random(),b0=5*g+1;
  for(let i=0;i<10;i++){
   const a0=53+random()*9,b1=b0+random()*5,level=1.15+random()*3;
   const path=steps(33,t=>{
    const a=side*lerp(a0,168,t);
    const b=lerp(b1,-16,t*t)+4*sin(8*t+phase);
    return cap(a,min(87,max(hairline(a)+2,b)),t===0?-2:level+.85*sin(17*t+phase)-3*t**8);
   });
   tuft(meshes,side>0?'right band':'left band',10*g+i,path,.25+random()*.29,.74+random()**3*1.18);
  }
 }
 for(let g=0;g<73;g++){
  const random=seeded(4723*g+16);
  const start=91+179*g/72,phase=2*PI*random(),arch=8*random()-4;
  for(let k=0;k<12;k++){
   const theta=start+6*random()-3,offset=3*random()-.7;
   const path=steps(30,t=>{
    const a=wrap(lerp(theta,180,t**3.4)+5*sin(10*t+phase)+arch*sin(PI*t));
    const b=87-94*t+3*sin(9*t+phase);
    return cap(a,b,t===0?-1.8:1.8+offset+1.3*sin(17*t+phase)-5*t**8);
   });
   tuft(meshes,'crown',12*g+k,path,.2+.37*random(),.65+1.37*random()**3);
  }
 }
}
function silver(meshes,cap,revised){
 // Salt and pepper hairs at the part sweep away from the forehead.
 if(revised)for(const side of [-1,1])for(let group=0;group<13;group++){
  const rand=seeded(91*group+side+1981),phase=6.28*rand();
  for(let k=0;k<12;k++){
   const u=rand(),a0=-7+side*(1+rand()*6),height=group*.57+2*rand(),end=50+24*rand();
   const path=steps(36,t=>{
    const a=a0+side*end*t;
    const b=hairline(a)+sin(PI*t)*(3.4+height*.9)+height*(1-t)+1.7*sin(12*t+phase)+1.4*t;
    return cap(a,b,t===0?-5.4:2+rand()*.8+4*sin(PI*t)+1.4*sin(8*t+phase)-2*t**8);
   });
   tuft(meshes,side>0?'right part':'left part',12*group+k,path,.18+rand()*.19,u<(side<0?.44:.17)&&group<9?2+rand()*1.7:.79+.55*rand());
  }
 }
 // Sideburns curl back over the upper third of the pinna. Follow the
 // steep local hairline from above and continue behind the ear.
 for(const side of [-1,1])for(let g=0;g<18;g++){
  const random=seeded(8834*g+53+side),phase=2*PI*random();
  for(let k=0;k<11;k++){
   const offset=g*.94+random(),lift=revised?1.1+random()*6.9:.7+random()*3.9;
   const path=steps(22,t=>{
    const a=side*((revised?65+48*t:68+35*t)+1.9*cos(phase)-.31*offset);
    const b=hairline(a)+offset+(revised?-2.8:.7)+4.1*sin(8*t+phase);
    return cap(a,b,t===0?-6.4:lift+sin(14*t+phase)-4*t**8);
   });
   tuft(meshes,side>0?'right temple':'left temple',11*g+k,path,.19+.29*random(),revised?.72+2.42*random()**1.35:.78+1.85*random()**2);
  }
 }
 for(const side of [-1,1])for(let g=0;g<15;g++){
  const random=seeded(12841*g+742+side),h=g/14;
  const phase=2*PI*random();
  const a0=revised?lerp(70,49,h):lerp(69,43,h);
  const b0=hairline(side*a0);
  for(let k=0;k<12;k++){
   const angle=a0+random()*4-2,height=b0+random()*3-1,spread=random()*(revised?6:3);
   const path=steps(28,t=>{
    const a=side*lerp(angle,134+7*cos(phase),t);
    const b=max(hairline(a)+.6,height*(1-t)-(revised?20:23)*t
      +sin(PI*t)*(8+6*h)+3.5*sin(10*t+phase)+spread+1.5*cos(21*t+phase));
    return cap(a,b,t===0?-4.6:(revised?4:2)+spread+(revised?2.5:1)*sin(7*t+phase)-3*t**6);
   });
   const tone=random()<(revised?.53:.44)*bell((h-.49)/.46)?1.67+1.68*random():.71+.62*random();
   tuft(meshes,side>0?'right silver':'left silver',12*g+k,path,.13+.28*random(),tone);
  }
 }
}
// Fine ends break the smooth perimeter. Three longer waves emerge
// separately in front of the ears, curling below the lobe.
function wisps(meshes,cap,revised){
 for(const side of [-1,1]){
  const random=seeded(493224+side);
  for(let i=0;i<10;i++){
   const phase=random()*2*PI,x=71+random()*10,drop=i<3?95+random()*29:12+random()*28;
   const root=cap(side*(71+random()*4),-10+random()*8,-2.6);
   const path=steps(32,t=>{
    const s=soft(t*4);
    return [lerp(root[0],side*(x+7*sin(t*(10+i*.56)+phase)),s),root[1]-drop*t,
      lerp(root[2],lerp(49,11,t)+7*sin(9*t+phase),s)];
   });
   tuft(meshes,side>0?'right wisp':'left wisp',i,path,.16+random()*.28,.69+random()*.73,'ends');
  }
  // Short, loosely gathered wisps on the rear edge of the ear.
  if(revised)for(let k=0;k<88;k++){
   const rand=seeded(241*side+731*k+7835),phase=rand()*2*PI;
   const a0=94+25*rand(),rear=a0+26*rand()+3;
   const drop=15+34*rand(),lift=4+4*rand();
   const path=steps(20,t=>{
    const a=side*lerp(a0,rear,t);
    const b=max(-44,hairline(a)+5-drop*t*.29+3*sin(9*t+phase));
    return cap(a,b,t===0?-6:1.7+(lift+2*sin(11*t+phase))*sin(PI*t));
   });
   tuft(meshes,side>0?'right nape':'left nape',k,path,.17+.24*rand(),.62+rand()*.99,'ends');
  }
  for(let i=0;i<(revised?182:94);i++){
   const a=side*(random()*140),phase=random()*2*PI;
   const b=lerp(hairline(a)+1,84,random());
   const path=steps(18,t=>{
    const lon=a+side*33*t,lat=max(hairline(lon)+.4,b-11*t+6*sin(5*t+phase));
    return cap(lon,lat,-2+(revised?9+6*sin(phase):5.5+5*sin(phase))*sin(PI*t));
   });
   tuft(meshes,side>0?'right loose':'left loose',i,path,.14+random()*.2,.92+random()*1.24,'ends');
  }
 }
}
// Short hairs cross the boundary onto the temples and the part. Begin
// inside the scalp, then emerge at a shallow angle along the surface.
function feather(meshes,cap,revised){
 for(const side of [-1,1]){
  const random=seeded(97854+side);
  for(let i=0;i<220;i++){
   const temple=i<124;
   const a=temple?side*(53+23*random()):side*53*random()-7;
   const shift=side*(temple?10*random()-1:3+11*random());
   const b=hairline(a),drop=(temple?7:2.3)*random(),height=random()*(revised?6:3);
   const path=steps(12,t=>{
    const lon=a+shift*t;
    const lat=temple?b+4-(drop+5)*t:hairline(lon)+4-drop-2.2*sin(PI*t);
    return cap(lon,lat,t===0?-5.6:1.5+height*sin(PI*t)+1.3*t);
   });
   tuft(meshes,side>0?'right fine edge':'left fine edge',i,path,.12+.19*random(),.79+random()*1.47,'ends');
  }
 }
}
export function doctorHair(skin,revised=false){
 const cap=bed(skin,revised);
 const meshes=[shell('swept roots',cap,false,.88),shell('low knot',knot,true,.79)];
 comb(meshes,cap,revised);
 crown(meshes,cap);
 silver(meshes,cap,revised);
 tuck(meshes,revised);
 wisps(meshes,cap,revised);
 feather(meshes,cap,revised);
 return meshes;
}
