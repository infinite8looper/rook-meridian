// Guard-01 · rear-1 near boot and body-3. Measure the shaft and
// separate cap, counter, edge, heel and sole lugs on a splayed last.
import {patternRow} from './cast-pattern.mjs';
import {grid,cord} from './tailor-coat.mjs';
const {PI,cos,sin,abs,sign,max,min,exp,hypot}=Math;
const TAU=PI*2,C=cos(.196),S=sin(.196);
const g=t=>exp(-t*t);
const step=(l,h,x)=>{const v=min(1,max(0,(x-l)/(h-l)));return v*v*(3-2*v)};
const place=(s,x,y,z)=>[s*(164+C*x+S*z),y,-54+C*z-S*x];

// y, back, tip, width multiplier and superellipse power.
const profile=[
 [20,-68,215,1,2.63],[38,-68,213,1,2.64],[49,-69,211,1,2.65],
 [57,-69,209,.996,2.88],[65,-68,204,.976,2.97],[72,-67,190,.951,3.1],
 [77,-66,170,.93,3.18],[83,-65,144,.919,3.33],[92,-64,124,.92,3.34],
 [107,-63,105,.924,3.08],[121,-61,90,.919,2.72],[134,-60,79,.91,2.48],
 [146,-60,71,.898,2.39],[157,-60,64,.902,2.47],[173,-61,57,.9,2.34],
 [184,-61,55,.875,2.39],[198,-60,54,.883,2.43],[226,-59,54,.866,2.39]
];
const width=[[-72,-2,45],[-50,-4,48],[-26,-1,48],[1,1,49],
 [28,1,51],[57,2,55],[85,3,60],[117,2,62],[139,1,61],[174,-5,57],[216,-9,51]];

function leather(t,y,d=0){
 const [lo,hi,k,p]=patternRow(profile,y);
 const v=cos(t),r=(hi-lo)*.5;
 const z=lo+r*(1+v);
 const [centre,span]=patternRow(width,z);
 const w=sign(sin(t))*max(0,1-abs(v)**p)**(1/p);
 const shine=g((y-138)/32);
 const fold=shine*(2.15*sin(.193*y+.78*sin(4*t))+1.81*cos(.154*y-.063*z+3*t));
 const rumple=1.01*g((y-149)/31)*sin(6*t+.06*y)+.87*g((y-68)/17)*cos(7*t-.3*y);
 const h=d+fold+rumple;
 return [centre+(span*k+h)*w,z+h*v];
}
function upper(s,t,y,d=0){
 const [x,z]=leather(t,y,d);
 return place(s,x,y,z);
}
function cycle(name,kind,rows,steps,at,flip=false,cap=false){
 const vertices=[],triangles=[];
 for(let j=0;j<=rows;j++)for(let i=0;i<steps;i++){
  const k=vertices.push(at(i*TAU/steps,j/rows))-1;
  const q=i===steps-1?k-steps+1:k+1;
  if(j)triangles.push([k-steps,q-steps,k],[k,q-steps,q]);
 }
 if(cap){
  // Span opposing samples at the same depth. This preserves the
  // raised waist under the arch between heel and ball.
  triangles.push([1,0,steps-1]);
  for(let i=1;i<steps/2;i++){
   triangles.push([i+1,i,steps-i]);
   if(i+1<steps/2)triangles.push([steps-i,steps-i-1,i+1]);
  }
 }
 if(flip)for(const t of triangles)t.reverse();
 return {name,kind,layer:'lower',vertices,triangles};
}
const floor=z=>7.9+8.24*step(154,219,z)+9.3*step(84,17,z);
const welt=z=>21.9+6.4*step(98,-18,z)+4.59*step(148,219,z);
function course(s,t,u,d){
 const [x,z]=leather(t,25,d);
 return place(s,x,floor(z)*(1-u)+welt(z)*u,z);
}
// Rubber tread islands share the curvature of the underside.
function contact(parts,label,s){
 function rubber(name,z0,z1,lo,hi,bottom,top){
  const rows=8,n=32;
  function pt(t,u){
   const along=sign(cos(t))*abs(cos(t))**.48;
   const cross=sign(sin(t))*abs(sin(t))**.53;
   const z=z0+(z1-z0)*(.5+.5*along),v=(z-73.5)/146.17;
   const [c,w]=patternRow(width,z);
   const x=c+(w+4.33)*(1-abs(v)**2.63)**(1/2.63)*(.5*(lo+hi)+.5*cross*(hi-lo)*(1-.04*cos(u*PI*2)));
   return place(s,x,bottom(z)*(1-u)+top(z)*u,z);
  }
  const m=cycle(label+name,'bootTread',rows,n,pt,s<0,true);
  const j=n*rows;
  for(let i=1;i<n-1;i++)m.triangles.push(s>0?[j,j+i,j+i+1]:[j,j+i+1,j+i]);
  parts.push(m);
 }
 // Segmented rear brake block and split tread. Leave the arch free.
 rubber('heel block',-70,22,-.992,.992,()=>5.9,()=>18.41);
 for(let i=0;i<4;i++)rubber('heel lug '+i,-68+i*22,-50+i*22,-.99,.99,()=>0,()=>7.68);
 for(let i=0;i<6;i++)for(const side of [-1,1]){
  const start=68+i*22.47+2.07*side;
  rubber('sole lug '+side+' '+i,start,start+18.6,side>0?.064:-.986,side>0?.986:-.064,
   z=>step(153,216,z)*8.09,z=>floor(z)+1.62);
 }
}

const unit=p=>p.map(v=>v/hypot(...p));
const vec=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];

function finishBoot(parts,label,s){
 const knots=[84,92,102,114,128,144,162,183];
 const angle=y=>.285+.19*step(89,128,y);
 function tape(key,kind,n,k,at,flip=false){
  const m=grid(label+key,kind,'lower',n,k,at,flip);
  parts.push(m,{...m,inner:true,name:m.name+' underside',kind:'bootTongue',triangles:m.triangles.map(([a,b,c])=>[a,c,b])});
 }
 function thread(key,n,point,r,kind='bootSeam'){
  const path=Array.from({length:n+1},(_,i)=>point(i/n));
  const m=cord(label+key,kind,'lower',path,r);
  const last=m.vertices.length-7;
  for(let j=1;j<6;j++)m.triangles.push([0,j+1,j],[last,last+j,last+j+1]);
  parts.push(m);
 }
 // Rounded toe and two rows wrapping the heel counter.
 for(const j of [0,1]){
  thread('toe line '+j,69,t=>upper(s,1.63*(t-.5),35+(42.9+j*2.29)*(1-(2*t-1)**2),.67),j?.65:1.26);
  thread('counter line '+j,68,t=>{
   const a=2*t-1;
   return upper(s,PI+1.18*a,36+68*(1-a*a)+3.9*j,.68);
  },j?.69:1.27);
 }
 const heelTape=(u,v)=>upper(s,PI+.52*(u-.5),95+106*v,1.55-1.84*cos(TAU*u));
 tape('back seam','bootFacing',12,32,heelTape,s<0);
 for(const u of [.07,.93])thread('back stitch '+u,33,v=>heelTape(u,v),.71);
 // High, padded ankle rim and the two locking stitches on the tab.
 const collar=(u,v)=>upper(s,.56+u*(TAU-1.12),174+27*v+1.27*sin(TAU*u),
  2.09+1.55*sin(v*PI)-3.46*abs(2*u-1)**42);
 tape('padded cuff','bootFacing',85,12,collar,s<0);
 for(const j of [0,1])thread('cuff edge '+j,87,u=>collar(u,j),1.58,'bootRim');
 tape('tongue','bootTongue',24,63,(u,v)=>{
  const y=75+121*v,t=angle(y)*(u-.5)*2.59;
  return upper(s,t,y,1.41+1.8*sin(u*PI)+.82*sin(29*v)*sin(PI*u));
 },s<0);
 for(const side of [1,-1]){
  const stay=(u,v)=>{
   const y=76+119*v,k=angle(y),t=side*(k-.151+u*.587);
   return upper(s,t,y,1.64-1.98*cos(u*TAU));
  };
  tape('eyelet panel '+side,'bootFacing',9,62,stay,s*side<0);
  thread('bound rim '+side,65,t=>stay(.006,t),1.27,'bootRim');
  thread('topstitch '+side,65,t=>stay(.93,t),.69);
  const counter=(u,v)=>{
   const y=34+v*62;
   const a=.67+u*1.66+.037*sin(.18*y);
   return upper(s,side*a,y,.79);
  };
  for(const f of [0,1])thread('quarter seam '+side+' '+f,56,u=>
   counter(u,.69-.44*u-.38*sin(PI*1.56*u)+.058*f),f?.62:1.14);
  // Darkened metal eyelets lie in the local tangent plane of the stay.
  for(const [i,y] of knots.entries()){
   const t=side*angle(y),center=upper(s,t,y,3.73);
   const tangent=unit(vec(upper(s,t+.01,y),upper(s,t-.01,y)));
   const slope=vec(upper(s,t,y+.41),upper(s,t,y-.41));
   const normal=unit(cross(tangent,slope)).map(x=>x*s),up=unit(cross(normal,tangent));
   const eye=cycle(label+'eyelet '+side+' '+i,'bootBrass',8,18,(a,v)=>{
    const r=4.01+1.3*cos(v*TAU);
    return center.map((q,k)=>q+r*(cos(a)*tangent[k]+sin(a)*up[k])+1.51*sin(v*TAU)*normal[k]);
   });
   const end=eye.vertices.length-18;
   eye.vertices.length=end;
   eye.triangles=eye.triangles.map(tri=>tri.map(i=>i%end));
   parts.push(eye);
  }
  // Each pass rises through one ring and falls through the next.
  for(let j=0;j<knots.length-1;j++){
   thread('lace '+side+' '+j,30,u=>{
    const w=u*u*(3-2*u),y=knots[j]+(knots[j+1]-knots[j])*w;
    const t=side*(1-2*w)*angle(y);
    const crown=sin(PI*u);
    const lift=5.53+2.65*step(116,89,y)+(side>0?3.34:0);
    return upper(s,t,y,.74+lift*(1-(1-crown)**3.2));
   },1.49,'bootLace');
  }
  // Loose bow at the last pair, hanging outside the upper.
  thread('bow '+side,48,u=>{
   const a=PI*(.17+1.66*u),v=.5*(1-cos(a)),b=sin(a);
   const root=upper(s,side*.49,183,.04);
   return [root[0]+side*s*(24*v+6.7*b),root[1]-26*v+5.76*b,root[2]+9*v];
  },1.57,'bootLace');
  thread('tail '+side,31,u=>{
   const y=185-(side===1?47:36)*u;
   return upper(s,side*(.43+.28*u+.138*sin(u*PI)),y,.82+9.68*step(0,.26,u)+1.6*sin(7*u));
  },1.58,'bootLace');
 }
 thread('base lace',33,u=>{
  const v=u*u*(3-2*u);
  return upper(s,angle(84)*(2*v-1),84-2.61*sin(u*PI),.7+9.3*sin(u*PI));
 },1.63,'bootLace');
}

export function guardBoots(){
 const parts=[];
 for(const s of [1,-1]){
  const label=s>0?'Right boot ':'Left boot ';
  parts.push(cycle(label+'sole','bootSole',6,104,(t,u)=>course(s,t,u,4.33+.68*sin(PI*u)),s<0,true));
  parts.push(cycle(label+'welt','bootWelt',5,104,(t,u)=>{
   const [x,z]=leather(t,25,4.33*(1-u)+1.8*sin(PI*u));
   const [x0,centre]=leather(t,25);
   const anchor=upper(s,t,welt(centre)+6),a=place(s,x,welt(z)+6*u,z);
   return a.map((v,i)=>v+u**3*(anchor[i]-place(s,x0,welt(centre)+6,centre)[i]));
  },s<0));
  parts.push(cycle(label+'leather','bootHide',76,104,(t,u)=>{
   const [,z]=leather(t,25),base=welt(z)+6;
   return upper(s,t,base+u*(219-base));
  },s<0));
  contact(parts,label,s);
  finishBoot(parts,label,s);
 }
 return parts;
}
