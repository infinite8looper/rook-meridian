// Tobin 01, body-1 and both three-quarter paintings. The visible
// spring bow is about 10 pixels across. The points below the opening
// are inferred, turned inwards to sit clear of the pocket seams.
import {strip} from './senet-stitch.mjs';

const {PI,cos,sin,hypot,sign,abs}=Math;
const mirror=([x,y,u,v,w,d])=>[-x,y,-u,v,w,d];
const bevel=x=>sign(x)*abs(x)**.58;

// Sections store centre, tangent and half widths. A pair of matched
// tangents turns the spring into the shanks without a hard elbow.
function sections(){
 const r=10.35,end=PI-.55;
 const arc=Array.from({length:35},(_,i)=>{
  const a=i*end/34;
  return [r*sin(a),r*cos(a),cos(a),-sin(a),2.13,1.95];
 });
 const [x,y,u,v]=arc.at(-1);
 const pitch=.31,shank=h=>3.95+pitch*(h-16);
 const X=[x,x+3.4*u,shank(13),shank(16)],Y=[y,y+3.4*v,-13,-16];
 for(let i=1;i<=16;i++){
  const t=i/16,k=1-t;
  const curve=(a,b,c,d)=>a*k**3+3*b*t*k*k+3*c*k*t*t+d*t**3;
  const slope=(a,b,c,d)=>(b-a)*k*k+2*(c-b)*t*k+(d-c)*t*t;
  arc.push([curve(...X),curve(...Y),slope(...X),slope(...Y),2.13+.57*t,1.95+.17*t]);
 }
 // A reduced section retains the ferrule and its dark lock ring.
 const seat=([h,w,d])=>[shank(h),-h,pitch,-1,w,d];
 const leg=[[16.35,2.3,1.8],[19.25,2.3,1.8],[19.65,2.76,2.16]].map(seat);
 for(let i=1;i<=16;i++){
  const t=i/16,h=19.65+t*(49-19.65);
  leg.push(seat([h,2.76-.5*t,2.16-.37*t]));
 }
 for(let i=1;i<=24;i++){
  const t=i/24;
  const slope=pitch*43;
  leg.push([shank(49)+slope*t-23*t*t,-49-43*t,slope-46*t,-43,
   2.26-1.68*t*t,1.79-1.22*t*t]);
 }
 const half=arc.concat(leg);
 const bow=[...half.slice(1).reverse().map(([x,y,u,v,w,d])=>[-x,y,u,-v,w,d]),...half];
 const band=(a,b)=>[
  [a,2.41,1.91],[a,2.89,2.24],[a+.18,3.04,2.38],
  [b-.18,3.04,2.38],[b,2.89,2.24],[b,2.41,1.91]
 ].map(seat);
 return {bow,ferrule:band(17.2,19.13),lock:band(16.46,17.13)};
}

function forged(name,kind,rows,closed=false){
 const n=16;
 const count=closed?rows.length:rows.length-1;
 const mesh=strip('Calipers • '+name,kind,'apron',n,count,(a,t)=>{
  const [x,y,u,v,w,d]=rows[Math.round(t*count)%rows.length];
  const q=w*bevel(cos(2*PI*a))/hypot(u,v);
  return [x-v*q,y+u*q,d*bevel(sin(2*PI*a))];
 });
 if(closed){
  mesh.vertices.length-=n;
  mesh.triangles=mesh.triangles.map(face=>face.map(i=>i%mesh.vertices.length));
 }else for(const j of [0,rows.length-1]){
  const [x,y]=rows[j],centre=mesh.vertices.push([x,y,0])-1;
  for(let i=0;i<n;i++){
   const face=[centre,j*n+i,j*n+(i+1)%n];
   mesh.triangles.push(j===0?face.reverse():face);
  }
 }
 return mesh;
}

export function tobinCalipers(front){
 const {bow,ferrule,lock}=sections();
 const parts=[forged('spring bow','steel',bow)];
 for(const [name,left] of [['right',false],['left',true]]){
  const side=rows=>left?rows.map(mirror):rows;
  parts.push(forged(name+' ferrule','pewter',side(ferrule),true),
   forged(name+' lock ring','tarnish',side(lock),true));
 }
 // Rotate the entire tool to the slope across the chest pocket.
 // Centre its thickness in the cavity without bending the metal.
 const x=-67,y=1228;
 const a=(front(x+16,1186)-front(x-16,1186))/32;
 const b=(front(x,1236)-front(x,1140))/96;
 const h=hypot(1,a),k=hypot(1,a,b);
 let lo=Infinity,hi=-Infinity;
 for(const m of parts)for(const p of m.vertices){
  const [u,v,w]=p;
  p[0]=x+u/h-v*a*b/(h*k)-w*a/k;
  p[1]=y+v*h/k-w*b/k;
  p[2]=u*a/h+v*b/(h*k)+w/k;
  const clearance=p[2]-front(p[0],p[1]);
  lo=Math.min(lo,clearance);
  hi=Math.max(hi,clearance);
 }
 for(const m of parts)for(const p of m.vertices)p[2]+=6-(lo+hi)/2;
 return parts;
}
