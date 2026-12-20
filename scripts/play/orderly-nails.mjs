// Four retained nail landmarks on each distal phalanx of the verified
// hm08 donor. All frames and physical dimensions come from orderly 04.
import {depthField} from './cast-strands.mjs';
import {rounded} from './orderly-stance.mjs';
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
const sub=(p,q)=>p.map((v,k)=>v-q[k]);
const unit=p=>p.map(x=>x/Math.hypot(...p));
const cross=(a,b)=>a.map((_,k)=>a[(k+1)%3]*b[(k+2)%3]-b[(k+1)%3]*a[(k+2)%3]);
const pins={thumb:2770,index:2072,middle:2264,ring:2456,pinky:2648};
const bevel=x=>Math.sign(x)*Math.abs(x)**.72;
function surfaces(skin){
 const adj=skin.vertices.map(()=>[]);
 for(const t of skin.triangles)for(const j of t)adj[j].push(t);
 return (ids,frame)=>{
  const around=new Set(ids),triangles=new Set();
  // A local neighbourhood prevents a curled neighbouring finger from
  // supplying the depth when projected along the nail normal.
  for(let r=0;r<5;r++){
   for(const i of [...around])for(const t of adj[i]){
    triangles.add(t);
    for(const j of t)around.add(j);
   }
  }
  const map=new Map([...around].map((k,i)=>[k,i]));
  const mesh={vertices:[...around].map(i=>frame(skin.vertices[i])),
   triangles:[...triangles].map(t=>t.map(i=>map.get(i)))};
  return depthField(mesh);
 };
}
export function orderlyNails(skin){
 const at=surfaces(skin),all=[];
 for(const side of ['right','left'])for(const [digit,base] of Object.entries(pins)){
  const key=side+'-'+digit,s=side==='right'?1:-1;
  const ids=[0,3,4,5].map(j=>base+j+(s<0?6668:0));
  const [a,b,c,d]=ids.map(i=>skin.vertices[i]);
  const origin=a.map((v,k)=>(v+b[k]+c[k]+d[k])/4);
  const width=a.map((v,k)=>s*(b[k]+c[k]-d[k]-v)/2);
  const length=a.map((v,k)=>(c[k]+d[k]-b[k]-v)/2);
  const v=unit(length),n=unit(cross(width,v)),u=cross(v,n);
  const [last,tip]=skin.digits[key].slice(-2);
  if(dot(v,unit(sub(tip,last)))<.72||Math.hypot(...sub(origin,tip))>16)throw Error('Check nail axis '+key);
  const w=Math.hypot(...width)*(digit==='thumb'?.693:.679);
  const h=Math.hypot(...length)*(digit==='pinky'?.552:.513);
  const level=at(ids,p=>[u,v,n].map(q=>dot(sub(p,origin),q)));
  const vertices=[],triangles=[],steps=48,rings=12;
  const point=(x,y,t)=>{
   const px=w*x*(1-.067*y-.044*x*x),py=h*y+.13*(1-x*x),z=level(px,py);
   if(!Number.isFinite(z))throw Error('Missing nail bed '+key);
   // Sink the edge a fraction of a millimetre into the cuticle. Retain
   // a shallow arch in the middle and a small raised distal margin.
   const lift=.343-.14*t*t-.44*t**10+.114*Math.max(y,0);
   vertices.push(origin.map((q,k)=>q+px*u[k]+py*v[k]+(z+lift)*n[k]));
  };
  point(0,0,0);
  for(let j=0;j<rings;j++)for(let i=0;i<steps;i++){
   const angle=i*2*Math.PI/steps,t=(j+1)/rings;
   const a=vertices.length,b=1+j*steps+(i+1)%steps;
   point(t*bevel(Math.cos(angle)),t*bevel(Math.sin(angle)),t);
   if(j)triangles.push([a-steps,a,b],[a-steps,b,b-steps]);
   else triangles.push([0,a,b]);
  }
  all.push(rounded({name:key+' nail',kind:'nail',layer:'nails',vertices,triangles,
   bed:{ids,origin,u,v,n,w,h,key}}));
 }
 return all;
}
