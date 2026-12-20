// Heavy work boots from the visible cap, heel and eyelet rows on
// Fitter body-3, body-5 and the two high resolution rear paintings.
import {patternRow} from './cast-pattern.mjs';
import {grid,cord} from './tailor-coat.mjs';
const {PI,cos,sin,abs,sign,max,min,exp,hypot}=Math;
const TAU=PI*2,C=cos(PI/15),S=sin(PI/15);
const g=t=>exp(-t*t);
const step=(l,h,x)=>{const v=min(1,max(0,(x-l)/(h-l)));return v*v*(3-2*v)};
const place=(s,x,y,z)=>[s*(152+C*x+S*z),y,-50+C*z-S*x];

// Local axes follow the outward angle of the 04 feet. Measure the
// last at the heel, arch, ball and narrow edge of the steel toe.
const profile=[
 [22,-74,196,1,2.89],[34,-75,195,1,2.89],[49,-75,194,1,2.96],
 [61,-75,189,.99,3.08],[70,-74,178,.98,3.22],[78,-73,151,.98,3.42],
 [86,-72,131,.97,3.25],[96,-71,113,.96,3.12],[106,-69,94,.935,2.86],
 [118,-67,78,.923,2.62],[130,-66,67,.908,2.51],[146,-65,59,.897,2.45],
 [164,-63,55,.876,2.41],[190,-64,53,.873,2.43],[220,-63,51,.866,2.38],
 [231,-62,51,.86,2.38]
];
const width=[[-75,-7,44],[-54,-7,47],[-22,-4,46],[0,-1,45],[30,3,50],
 [66,6,59],[95,7,63],[120,6,63],[151,3,62],[176,0,60],[198,-3,48]];

function leather(t,y,d=0){
 const [lo,hi,k,p]=patternRow(profile,y);
 const v=cos(t),r=(hi-lo)*.5;
 const z=lo+r*(1+v);
 const [centre,span]=patternRow(width,z);
 const w=sign(sin(t))*max(0,1-abs(v)**p)**(1/p);
 const shine=g((y-130)/22);
 const fold=shine*(1.91*sin(.243*y+.92*sin(3*t))+1.82*cos(.163*y-.026*z+3*t));
 const rumple=1.21*g((y-154)/29)*sin(6*t+.06*y)+.87*g((y-68)/17)*cos(7*t-.3*y);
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
const floor=z=>6.3+8.1*step(145,199,z)+11.5*step(72,22,z);
const welt=z=>25.3+6.4*step(88,-14,z)+3.4*step(148,199,z);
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
   const z=z0+(z1-z0)*(.5+.5*along),v=(z-60.5)/139.83;
   const [c,w]=patternRow(width,z);
   const x=c+(w+4.33)*(1-abs(v)**2.89)**(1/2.89)*(.5*(lo+hi)+.5*cross*(hi-lo)*(1-.04*cos(u*PI*2)));
   return place(s,x,bottom(z)*(1-u)+top(z)*u,z);
  }
  const m=cycle(label+name,'bootTread',rows,n,pt,s<0,true);
  const j=n*rows;
  for(let i=1;i<n-1;i++)m.triangles.push(s>0?[j,j+i,j+i+1]:[j,j+i+1,j+i]);
  parts.push(m);
 }
 rubber('heel block',-77,16,-.987,.987,()=>5.2,()=>18.94);
 for(let i=0;i<4;i++)rubber('heel lug '+i,-75+i*22.6,-56+i*22.6,-.976,.976,()=>0,()=>6.8);
 for(let i=0;i<6;i++)for(const side of [-1,1]){
  const start=64+i*21.8;
  rubber('sole lug '+side+' '+i,start,start+18.3,side>0?.058:-.97,side>0?.97:-.058,
   z=>step(140,197,z)*7.5,z=>floor(z)+1.3);
 }
}

const unit=p=>p.map(v=>v/hypot(...p));
const vec=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];

function finishBoot(parts,label,s){
 const knots=[85,94,105,120,139,161,185];
 const angle=y=>.325+.144*step(93,135,y);
 function tape(key,kind,n,k,at,flip=false){
  const m=grid(label+key,kind,'lower',n,k,at,flip);
  parts.push(m);
 }
 function thread(key,n,point,r,kind='bootSeam'){
  const path=Array.from({length:n+1},(_,i)=>point(i/n));
  const m=cord(label+key,kind,'lower',path,r);
  const last=m.vertices.length-7;
  for(let j=1;j<6;j++)m.triangles.push([0,j+1,j],[last,last+j,last+j+1]);
  parts.push(m);
 }
 const heel=t=>PI+.969*t;
 const cap=(u,d)=>upper(s,(u-.5)*1.82,32+57.8*(1-(2*u-1)**2),d);
 thread('toe cap welt',58,t=>cap(t,.88),1.42);
 thread('toe cap stitch',58,t=>lift(cap(t,.32),2.79),.59);
 function lift(p,y){
  return [p[0],p[1]+y,p[2]];
 }
 for(const f of [0,1]){
  thread('heel row '+f,64,t=>{
   const a=2*t-1;
   return upper(s,heel(a),35+69*(1-a*a)+2.93*f,.71);
  },f?.69:1.22);
 }
 const heelTape=(u,v)=>upper(s,PI+.22*(u-.5),106+98*v,1.48-1.72*cos(TAU*u));
 tape('back seam','bootFacing',6,33,heelTape,s<0);
 for(const u of [.05,.95])thread('back stitch '+u,33,v=>heelTape(u,v),.62);
 tape('tongue','bootTongue',18,54,(u,v)=>{
  const y=78+127*v,t=angle(y)*(u-.5)*2.46;
  return upper(s,t,y,1.1+1.3*sin(u*PI)+.62*sin(8*v)*sin(PI*u));
 },s<0);

 for(const side of [1,-1]){
  const stay=(u,v)=>{
   const y=77+127*v,k=angle(y),t=side*(k-.16+u*.52);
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
   counter(u,.77-.71*u-.31*sin(PI*1.28*u)+.049*f),f?.62:1.14);
  // Rolled brass eyelets lie in the local tangent plane of the stay.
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
  thread('lace return '+side,20,u=>upper(s,side*(angle(185)+.12*sin(u*PI)),185+18*u,1.4+4.51*sin(u*PI)),1.77,'bootLace');
 }
 thread('base lace',33,u=>{
  const v=u*u*(3-2*u);
  return upper(s,angle(85)*(2*v-1),85-2.61*sin(u*PI),.7+9.3*sin(u*PI));
 },1.63,'bootLace');
}

export function fitterBoots(){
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
   return upper(s,t,base+u*(222-base));
  },s<0));
  contact(parts,label,s);
  finishBoot(parts,label,s);
 }
 return parts;
}
