import {depthField} from './cast-strands.mjs';
import {grid,cord} from './tailor-coat.mjs';
import {guardLeg,guardPantField} from './guard-lower.mjs';
const {sin,cos,abs,min,max,PI}=Math;

const row=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));

export function guardPockets(pants){
 // The inside of both trouser cuffs is visible over the boot collars.
 const pieces=[{...pants,inner:true,name:'Turned cuff linings',kind:'liningDrill',
  triangles:pants.triangles.filter(t=>t.some(i=>pants.vertices[i][1]<232)).map(([a,b,c])=>[a,c,b])}];
 const field=fn=>depthField({vertices:pants.vertices.map(fn),triangles:pants.triangles});
 const front=depthField(pants),rear=field(([x,y,z])=>[x,y,-z]);
 function seam(name,n,fn,r=.74,kind='topstitch'){
  const m=cord(name,kind,'lower',row(n,fn),r),end=m.vertices.length-7;
  for(let i=1;i<6;i++)m.triangles.push([0,i+1,i],[end,end+i,end+i+1]);
  pieces.push(m);
 }
 function panel(name,kind,n,h,fn,flip,reverse=false){
  const m=grid(name,kind,'lower',n,h,fn,flip);
  pieces.push(m);
  if(reverse)pieces.push({...m,name:name+' · return',inner:true,triangles:m.triangles.map(([i,j,k])=>[i,k,j])});
 }
 function sewn(name,n,h,fn,flip,kind='patch'){
  panel(name,kind,n,h,fn,flip,true);
  for(const a of [0,1]){
   seam(name+' seam '+a,h,v=>fn(a,v),1.32,'binding');
   seam(name+' vertical '+a,h,v=>fn(a?.96:.04,v));
   seam(name+' hem '+a,n,u=>fn(u,a),1.3,'binding');
   seam(name+' across '+a,n,u=>fn(u,a?.975:.025));
  }
 }
 // Guard body-3 and rear-1. Follow the drill grain round the outside
 // leg. The near hand hides the front stud in the profile painting.
 const rowFields=new Map();
 for(const s of [1,-1]){
  const label=s>0?'Right ':'Left ';
  const outer=field(([x,y,z])=>[z,y,s*x]);
  const point=(a,y,d=0)=>{
   const [c,r,b,h]=guardLeg(y),dx=sin(a),dz=cos(a);
   if(!rowFields.has(y))rowFields.set(y,guardPantField(y));
   const at=rowFields.get(y);
   let lo=.5,hi=1.45;
   for(let i=0;i<17;i++){
    const t=.5*(lo+hi);
    if(at(s*(c+dx*t*r),b+dz*t*h)<0)lo=t;else hi=t;
   }
   return [s*(c+dx*(lo*r+d)),y,b+dz*(lo*h+d)];
  };
  function outside(v,d){
   const y=225+757*v,z=guardLeg(y)[2]+d+3*sin(.027*y);
   return [s*(outer(z,y)+.43),y,z];
  }
  for(const j of [0,1]){
   seam(label+'outside row '+j,244,t=>outside(t,4*j),.78);
   seam(label+'back of knee '+j,59,t=>point(1.53+2.61*t,465+4*j+7*sin(PI*t),.42),.73);
   seam(label+'hip dart '+j,58,t=>{
    const y=826+134*t,x=s*(145-21*t+4*j);
    return [x,y,-rear(x,y)-.57];
   },.72);
  }
  const knee=(u,v)=>{
   const y=362+240*v+(1-v)*(22*(u*2-1)**2-6*sin(PI*u));
   return point(2.26*(u-.5),y,.48+3.68*sin(u*PI)*sin(v*PI));
  };
  sewn(label+'knee guard',45,59,knee,s<0,'reinforced');
  const guard=(u,v)=>knee(.028+.944*u,.694+.272*v-.039*sin(PI*u));
  for(const j of [0,1]){
   seam(label+'knee dart '+j,48,u=>guard(u,j),1.52,'binding');
   seam(label+'knee topstitch '+j,48,u=>guard(u,.073+.854*j));
  }
  // The cargo fold extends past the thigh, with two bellows corners,
  // a central pleat and a reinforced, bevelled flap.
  const fold=(u,v,d=0)=>{
   const y=606+196*v-5.12*sin(PI*u);
   const a=.758+1.728*u-.047*v;
   const ease=sin(PI*u)*sin(PI*v);
   const tuck=4.1*Math.exp(-((u-.495)**2)/.00092);
   return point(a,y,d+11.6+5.16*ease+1.24*sin(13*u+3*v)-tuck);
  };
  sewn(label+'cargo bag',48,54,fold,s<0);
  for(const j of [0,1]){
   const edge=(u,v)=>{
    const [x,y,z]=fold(j,u);
    return [x*(1-v)+s*(outer(z,y)-1.42)*v,y,z];
   };
   panel(label+'side gusset '+j,'patch',54,8,edge,!!j!==(s<0),true);
   panel(label+'cross gusset '+j,'patch',48,8,(u,v)=>{
    const [x,y,z]=fold(u,j);
    return [x*(1-v)+s*(outer(z,y)-1.42)*v,y,z];
   },!!j===(s<0),true);
   seam(label+'pleat '+j,49,t=>fold(.457+.036*j,t,.39),.9);
  }
  const flap=(u,v,d=0)=>{
   const cut=abs(u-.5)*2;
   const y=749+71*v+14*max(0,(cut-.8)*5)*(1-v)-1.49*sin(PI*u);
   const a=.672+1.755*u;
   return point(a,y,d+20.6+2.75*sin(PI*u)+1.3*cos(14*u+.039*y)-21*v**7);
  };
  sewn(label+'pocket flap',46,19,flap,s<0,'flapDrill');
  for(const [i,u] of [.17,.78].entries()){
   const [x,y,z]=flap(u,.24,.3),a=.672+1.755*u;
   const vertices=[],triangles=[],n=18;
   for(const [k,[r,d]] of [[6.2,-2.5],[6.2,.77],[4.77,2],[1.92,2.44]].entries())for(let j=0;j<n;j++){
    const b=j*PI*2/n,h=r*cos(b),l=vertices.length,q=l+1-(j===n-1?n:0);
    vertices.push([x+s*(cos(a)*h+sin(a)*d),y+r*sin(b),z-sin(a)*h+cos(a)*d]);
    if(k)triangles.push([l-n,q-n,l],[l,q-n,q]);
   }
   for(let j=1;j<n-1;j++)triangles.push([0,j+1,j],[n*3,n*3+j,n*3+j+1]);
   if(s<0)for(const t of triangles)t.reverse();
   pieces.push({name:label+'pocket snap '+i,kind:'darkSnap',layer:'lower',vertices,triangles});
  }
  // Rear horizontal welt, slant opening and belt loops.
  const welt=(u,v)=>{
   const x=s*(49+108*u),y=918+17*v-4.42*u+3*sin(u*PI);
   return [x,y,-rear(x,y)-.62-2.86*sin(PI*v)];
  };
  sewn(label+'rear welt',31,6,welt,s>0);
  seam(label+'rear opening',31,t=>welt(t,.54),1.79,'trouserZip');
  for(const j of [0,1]){
   seam(label+'slant pocket '+j,42,t=>{
    const x=s*(163-34*t+3.6*j),y=839+125*t;
    return [x,y,front(x,y)+.76];
   },j?.8:1.59,j?'topstitch':'binding');
   const loop=(u,v)=>{
    const x=s*(91+13*u),y=959+23*v,f=j?1:-1;
    return [x,y,f*((j?front:rear)(x,y)+2.12+2.42*sin(PI*v)-3.52*(2*v-1)**8)];
   };
   panel(label+'loop '+j,'patch',7,11,loop,j?s<0:s>0,true);
   for(const k of [0,1])seam(label+'loop '+j+' stitch '+k,11,t=>loop(.11+.78*k,t));
  }
 }
 const fly=(u,v)=>{
  const y=824+155*v,x=6.5-36*(1-u)*(1-.92*max(0,1-5.1*v)**2);
  return [x,y,front(x,y)+.81+2.15*sin(PI*u)];
 };
 panel('Covered fly','patch',11,49,fly,false,true);
 for(const a of [0,1]){
  seam('Fly binding '+a,49,v=>fly(a,v),1.53,'binding');
  seam('Fly seam '+a,49,v=>fly(a?.84:.16,v));
 }
 seam('Fly closure',49,v=>fly(.88,v),1.91,'trouserZip');
 seam('Seat seam',46,t=>[.6,841+144*t,-rear(.6,841+144*t)-.54],1.34,'binding');
 return pieces;
}
