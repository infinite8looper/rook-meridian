// The sloping front pockets and angular rear corners are different
// cuts. Put the reinforcing seams against the actual folded surface.
import {depthField} from './cast-strands.mjs';
import {grid,cord} from './tailor-coat.mjs';
import {fitterLeg} from './fitter-lower.mjs';
const {sin,cos,abs,min,max,PI}=Math;
const lift=([x,y,z],h)=>[x,y,z+h];
const row=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));

export function fitterPockets(pants){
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
  panel(name,kind,n,h,fn,flip);
  for(const a of [0,1]){
   seam(name+' seam '+a,h,v=>fn(a,v),1.32,'binding');
   seam(name+' vertical '+a,h,v=>fn(a?.96:.04,v));
   seam(name+' hem '+a,n,u=>fn(u,a),1.3,'binding');
   seam(name+' across '+a,n,u=>fn(u,a?.975:.025));
  }
 }
 for(const s of [1,-1]){
  const label=s>0?'Right ':'Left ';
  const outer=field(([x,y,z])=>[z,y,s*x]);
  for(const side of [-1,1]){
   const tread=v=>{
    const y=209+803*v;
    const z=fitterLeg(y)[2]+3*side+6*sin(.009*y);
    return [s*(outer(z,y)+.37),y,z];
   };
   seam(label+' outside row '+side,226,tread,.87);
  }
  // In both profiles the tool strip starts at the outside seam
  // and lies forward of it. A diagonal runs up to the rear pocket.
  const strip=(u,v)=>{
   const y=579+160*v+5*u+8*(2*u-1)**4;
   const z=fitterLeg(y)[2]+6*sin(.009*y)+8+64*u;
   return [s*(outer(z,y)+.38+2.54*sin(PI*u)*sin(PI*v)),y,z];
  };
  sewn(label+' side reinforcement',17,41,strip,s>0,'reinforced');
  for(const a of [0,1])seam(label+' bias '+a,36,u=>{
   const y=737+87*u+4*a,z=fitterLeg(y)[2]+6*sin(.009*y)-3-84*u;
   return [s*(outer(z,y)+.32),y,z];
  });
  for(const f of [1,-1]){
   const name=label+(f>0?'hip pocket':'rear pocket');
   const fn=(u,v)=>{
    const cut=max(0,1-v*9),lo=(f>0?75:51)+17*cut;
    const hi=(f>0?192-27*v:181-16*v)-16*cut;
    const x=s*(lo+(hi-lo)*u);
    const y=(f>0?766+223*v:814+171*v)-2.4*sin(PI*u)-(f>0?32*max(0,(u-.69)/.31)*v:0)+1.52*s*u;
    const z=f>0?front(x,y):rear(x,y);
    const bulge=sin(u*PI)*sin(v*PI);
    return [x,y,f*(z+.61+4.3*bulge+.86*sin(4*PI*u+7*v)*bulge+1.2*v**6)];
   };
   sewn(name,26,54,fn,s*f<0);
   if(f<0){
    const welt=(u,v)=>lift(fn(u,.916+.084*v),-1.18*sin(PI*v)-.56);
    panel(name+' welt','patch',26,4,welt,s>0);
    seam(name+' welt rim',26,u=>welt(u,0),1.39,'binding');
    seam(name+' welt thread',26,u=>welt(u,.27));
   }
  }
  const knee=(u,v)=>{
   const y=365+197*v+8.81*(2*u-1)**2+s*2.33*u;
   const [a,b]=fitterLeg(y);
   const x=s*(a+(b-23+4*v)*(2*u-1));
   return [x,y,front(x,y)+.57+2.13*sin(PI*u)*sin(PI*v)];
  };
  sewn(label+' knee reinforcement',37,51,knee,s<0,'reinforced');
 }
 const fly=(u,v)=>{
  const x=4.9-35*(1-u)*(1-.95*max(0,1-7*v));
  const y=826+192*v;
  return [x,y,front(x,y)+.81+2.24*sin(PI*u)];
 };
 panel('Fly guard','patch',9,49,fly,false);
 for(const a of [0,1]){
  seam('Fly binding '+a,49,v=>fly(a,v),1.49,'binding');
  seam('Fly seam '+a,49,v=>fly(a?.84:.16,v));
 }
 seam('Fly teeth',49,v=>lift(fly(.865,v),.71),2.27,'trouserZip');
 // The rag is tucked over his left pocket mouth in body-1. Its two
 // unequal tails fold back toward the hip, with the longer one behind.
 for(const f of [0,1]){
  const name=f?'Short rag':'Long rag';
  const rag=(u,v)=>{
   const pleat=13.4*u+2.13*v+.51*cos(6*v+.66*f)+3.19*f;
   const ripple=sin(pleat)+.39*sin(2.19*pleat+.62*v)+.29*cos(1.28*pleat-2.9*v);
   const hem=724+47*f+17*cos(PI*u)+6*sin(7*u+f)+2.4*cos(18*u)+.84*cos(38*u);
   const x=-126.2-9.8*(1-v)-u*(40+22*(1-v))+.88*cos(pleat)+4.53*sin(7*v)-6.92*(1-f);
   const y=hem+(990-27*u-hem)*v+5*sin(PI*u)*v;
   const a=abs(x);
   const loose=145-.55*(a-135)+8.89*ripple+9.1*sin(5*v+.61*u)+18.5*f;
   const b=max(0,1-(1-v)*7.62);
   const z=loose+(front(max(-165,x),y)-1.1+.76*f+1.42*ripple-loose)*b*b+
    6.32*sin(PI*b)*b;
   return [x,y,z];
  };
  panel(name,'wiping',46,59,rag,true,true);
  for(const side of [0,1])seam(name+' fold '+side,59,t=>rag(side,t),1.35,'clothHem');
  seam(name+' lower edge',46,t=>rag(t,0),.56,'clothHem');
  seam(name+' lower seam',46,t=>rag(t,.018),.4,'clothHem');
  // The worn lower edge has a few longer, loose fibres in rear-2.
  for(let i=0;i<(f?12:31);i++){
   const t=.04+.92*((i*.618034)%1),[x,y,z]=rag(t,0);
   const length=2.7+3.3*(1+sin(i*5.34))+(i%9===1?9:0);
   seam(name+' fray '+i,4,u=>[x+.75*sin(3.41*u+i)*u,y-length*u,z+.79*u*cos(i*7+3.1*u)],.32,'clothHem');
  }
 }
 return pieces;
}
