import {grid,cord} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {panelEdges,trimPanel} from './cast-pattern.mjs';
import {clerkShell,cuff,hem,collar,armCentre} from './clerk-shirt.mjs';
import {clerkBell as g,clerkEase as s} from './clerk-head.mjs';
const layer='coat';
const samples=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
function radial(x,y,z,r,cx=0,cz=0){
 const t=r/Math.hypot(x-cx,z-cz);
 return [x+t*(x-cx),y,z+t*(z-cz)];
}
function jacketTools(parts,shell){
 const depth=depthField(shell);
 const face=(x,y,e)=>[x,y,depth(x,y)+e];
 function line(name,kind,n,path,r){
  const m=cord(name,kind,layer,samples(n,path),r);
  for(let i=1;i<6;i++)m.triangles.push([0,i+1,i],[7*n,7*n+i,7*n+i+1]);
  parts.push(m);
 }
 // Fold the four free edges into the support to cover grazing angles.
 function plate(name,kind,w,h,at,flip=false){
  parts.push(grid(name,kind,layer,w,h,(u,v)=>at(u,v,1),flip));
  for(const t of [0,1]){
   parts.push(grid(name+' end '+t,'welt',layer,h,1,(v,d)=>at(t,v,d),!!t===flip));
   parts.push(grid(name+' turn '+t,'welt',layer,w,1,(u,d)=>at(u,t,d),!!t!==flip));
  }
 }
 function badge(name,p,r,dir){
  const [a,b,c]=p,[u,v]=dir;
  const at=(t,R,z)=>[a+r*v*R*Math.cos(t)+z*u,b+r*R*Math.sin(t),c-r*u*R*Math.cos(t)+z*v];
  const geometry=(tag,kind,q,inner,outer,back,front)=>{
   const m=grid(name+' '+tag,kind,layer,24,q,(t,h)=>at(t*2*Math.PI,inner+h*(outer-inner),back+(front-back)*h),outer>inner);
   const ring=i=>Math.floor(i/25)*24+(i%25)%24;
   m.triangles=m.triangles.map(t=>t.map(ring));
   m.vertices=m.vertices.filter((_,i)=>i%25!==24);
   parts.push(m);
  };
  geometry('base','patina',1,.97,1,-2.16,.58);
  geometry('lip','metal',3,1,.76,.58,1.43);
  geometry('face','snap',4,.76,.004,1.43,1.86);
  line(name+' centre','patina',2,t=>at(0,.01,1.35+t*.71),.13*r);
 }
 function applique(name,kind,where,lift){
  const m=trimPanel(shell,where);
  const rings=panelEdges(m);
  const raised=m.vertices.map(p=>lift(...p));
  parts.push({name,kind,layer,vertices:raised,triangles:m.triangles});
  for(const [i,ring] of rings.entries()){
   const vertices=[],triangles=[];
   for(const [j,p] of ring.entries()){
    const a=2*j,b=(a+2)%(ring.length*2);
    vertices.push(p,lift(...p));triangles.push([a,b,b+1],[a,b+1,a+1]);
   }
   parts.push({name:name+' fold '+i,kind:'welt',layer,vertices,triangles});
  }
 }
 return {face,line,plate,badge,applique};
}

export function panels({applique}){
 const neck=(x,y,z)=>y-collar(x,z);
 const neckLift=(x,y,z,r)=>{
  const p=radial(x,y,z,r,0,-3);
  p[1]+=r*.84;return p;
 };
 applique('Standing collar','collar',(x,y,z)=>Math.min(neck(x,y,z)+38,Math.abs(x)+120*s((-z+31)/17)-13),
  (x,y,z)=>neckLift(x,y,z,2.3+.55*g((neck(x,y,z)+4)/4.7)));
 applique('Cream collar stripe','stripe',(x,y,z)=>{
  const q=neck(x,y,z)+16.7;
  return Math.min(q+5.5,5.5-q,Math.abs(x)+150*s((-z+30)/17)-19);
 },(x,y,z)=>neckLift(x,y,z,4.12));
 applique('Hem facing','band',(x,y,z)=>Math.min(186-Math.abs(x),hem(x,z)+54-y),
  (x,y,z)=>radial(x,y,z,3.3+.58*Math.cos(.087*y),0,-11));
 for(const side of [1,-1]){
  const label=side>0?'Right ':'Left ';
  const offset=(x,y,z,h)=>{
   const [u,v]=armCentre(y,side);
   return radial(x,y,z,h,u*side,v);
  };
  applique(label+'button cuff','cuff',(x,y,z)=>Math.min(side*x-192,cuff(x,z)+56-y),
   (x,y,z)=>offset(x,y,z,3.72+.7*g((y-cuff(x,z)-4)/3.1)));
  applique(label+'elbow shield','guard',(x,y,z)=>{
   const [u,v]=armCentre(y,side);
   const w=(Math.atan2(z-v,x*side-u)+.694)/1.05;
   return 77*(1-w*w-((y-1109-11*w)/88)**2);
  },(x,y,z)=>offset(x,y,z,2.41));
  for(const sign of [1,-1]){
   const tag=label+(sign>0?'front':'back');
   applique(tag+' waist tab','tab',(x,y,z)=>{
    const theta=side*x,t=sign*(z+12),dy=Math.abs(y-995);
    return Math.min(1008-y+7,y-976,theta-116,184-theta,t+1,92-t-.54*dy);
   },(x,y,z)=>radial(x,y,z,6,0,-12));
  }
  applique(label+'shoulder inset','yoke',(x,y,z)=>{
   const a=side*x;
   return Math.min(a-61,198-a,y-(1500-.51*a),z+29,70-z,collar(x,z)-y-41);
  },(x,y,z)=>[x+side*.55,y+1.4,z+.87*Math.tanh((z+23)/19)]);
 }
}

function fasteners({face,plate,line,badge},shell){
 // Front tapes and teeth terminate at the small cut below the throat.
 plate('Inset zipper tape','tape',16,180,(u,v,h)=>face((u-.5)*28,970.8+484*v,3.1*h-.62));
 for(const side of [-1,1]){
  const label=side>0?'Right ':'Left ';
  line(label+'zip welting','welt',160,t=>face(side*13.3,974+478*t,2.97),1.18);
  line(label+'zip seam','seam',150,t=>face(side*17.24,974+478*t,1.06),.65);
  for(let k=0;k<95;k++){
   const y=974+4.82*k+side*1.14;
   line(label+'tooth '+k,'alloy',3,t=>face(side*(-.16+4.12*t),y+.78*t,3.61),1.44);
  }
 }
 plate('Stop','metal',6,6,(u,v,h)=>face((u-.5)*12,971+10*v,6*h));
 plate('Slider','alloy',9,8,(u,v,h)=>face((u-.5)*(16-4*v),1431+22*v,9.29*h));
 for(const sign of [-1,1])line('Pull wire','alloy',12,t=>face(5.25*sign,1417+t*26,13.6-6*t),1.72);
 line('Pull curve','alloy',12,t=>face(5.25*Math.cos(t*Math.PI),1417-6*Math.sin(t*Math.PI),13.6),1.72);
 const sideDepth=side=>depthField({vertices:shell.vertices.map(([x,y,z])=>[z,y,x*side]),triangles:shell.triangles});
 for(const side of [1,-1]){
  const label=side>0?'Right ':'Left ';
  const flank=sideDepth(side);
  const bottom=889;
  badge(label+'sleeve button',[side*(flank(10,bottom)+4.7),bottom,10],7.43,[side,0]);
  const belt=depthField({vertices:shell.vertices.map(([x,y,z])=>[z,y,x*side]),triangles:shell.triangles},
    ([z,y,a])=>a>95&&a<181&&y>966&&y<1027);
  for(const sign of [1,-1]){
   const z=-12+65*sign;
   badge(label+(sign>0?'front':'back')+' adjuster',[side*(belt(z,995)+6.2),995,z],7.82,[side*.925,sign*.38]);
  }
 }
}

function pockets({face,line,badge,plate}){
 for(const side of [1,-1]){
  const label=side>0?'Right ':'Left ';
  const width=119,centre=98;
  const bag=(u,v,h)=>{
   const x=centre+(u-.5)*(width-17*g(v/.05));
   const y=1227+133*v+4*(u-.5)**2;
   const z=face(side*x,y,0)[2];
   let top=z;
   for(let j=-3;j<=3;j++)top=Math.max(top,face(side*x,y+10*j,0)[2]-j*j*.33);
   return [side*x,y,z-.63+h*(top-z+5.32+2.77*Math.sin(u*Math.PI)*Math.sin(v*Math.PI))];
  };
  plate(label+'chest pouch','pocket',41,44,bag,side<0);
  const flap=(u,v,h)=>{
   const x=centre+(u-.5)*122;
   const y=1313+51*v+13*(1-v)*Math.abs(u-.5)*2;
   return face(side*x,y,3.31+(7.95-3.22*v)*h);
  };
  plate(label+'pointed flap','flap',44,19,flap,side<0);
  for(const t of [.04,.96])line(label+'pouch welt','seam',42,q=>bag(t,q,1),.92);
  line(label+'pouch hem','seam',42,q=>bag(q,.035,1),.74);
  for(const t of [.092,.91])line(label+'flap hem','seam',42,q=>flap(q,t,1),.88);
  badge(label+'snap',flap(.5,.32,1),8,[side*.21,.978]);
  for(const end of [.041,.959])badge(label+'rivet',flap(end,.92,1),2.38,[side*.27,.963]);
  // The hip slit angles towards the centre below the pouch.
  const welt=(u,v,h)=>{
   const x=side*(125+10*v+18*(u-.5)),y=1042+153*v+3*u;
   const z=face(x,y,0)[2];
   let envelope=z;
   for(let j=-3;j<=3;j++)envelope=Math.max(envelope,face(x,y+12*j,0)[2]-j*j*.58);
   return [x,y,z-.47+h*(envelope-z+3.03)];
  };
  plate(label+'slanted welt','binding',10,48,welt,side<0);
  for(const u of [.16,.87])line(label+'welt hem','seam',42,t=>welt(u,t,1),.92);
 }
}
export function clerkJacket(skin){
 const shell=clerkShell(skin),parts=[shell],tools=jacketTools(parts,shell);
 panels(tools);fasteners(tools,shell);pockets(tools);
 for(const m of parts){
  if(!m.vertices.length)throw Error('Empty '+m.name);
  for(const p of m.vertices)for(let k=0;k<3;k++){
   if(!Number.isFinite(p[k]))throw Error('Outside '+m.name+' '+p);
   p[k]=+p[k].toFixed(4);
  }
 }
 // The underlying quilt is lined. The turned facings need an inner
 // wall as well, visible along the shoulder, collar and cuff rims.
 for(const piece of parts.slice())if(['quilt','cuff','band','stripe','collar','yoke','guard','tab','welt','metal','snap','alloy','patina'].includes(piece.kind))
  parts.push({...piece,name:piece===shell?'Lining':piece.name+' underside',kind:'lining',triangles:piece.triangles.map(([i,j,k])=>[j,i,k])});
 return parts;
}
