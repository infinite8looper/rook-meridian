// Father 04 retains the cuticle, free edge, two lateral folds and centre
// of each nail bed. Measure these in place on the rounded standing skin.
import {depthField} from './cast-strands.mjs';

const roots={thumb:2766,index:2068,middle:2260,ring:2452,pinky:2644};
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=a=>a.map(x=>x/Math.hypot(...a));
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const bevel=t=>Math.sign(t)*Math.abs(t)**.72;

function bedFrame(skin,key,base){
 const ids=[0,1,5,6,10].map(i=>i+base);
 const [root,end,a,b,origin]=ids.map(i=>skin.vertices[i]);
 const rail=sub(b,a),long=sub(end,root);
 const v=unit(long);
 let n=unit(cross(rail,v));
 const [last,tip]=skin.digits[key].slice(-2);
 const axis=unit(sub(tip,last));
 const delta=sub(origin,last);
 const pad=delta.map((q,k)=>q-axis[k]*dot(delta,axis));
 if(dot(n,pad)<0)n=n.map(x=>-x);
 if(dot(axis,v)<.76||dot(n,pad)<2)throw Error('Lost distal frame '+key);
 const u=cross(v,n);
 // Dimensions are half widths and half lengths in millimetres.
 const w=Math.abs(dot(u,rail))*.478,h=Math.hypot(...long)*.437;
 return {key,ids,origin:origin.slice(),u,v,n,w,h};
}

function cap(bed,skin,around){
 const {key,ids,origin,u,v,n,w,h}=bed;
 // Restrict rays to this fingertip even where two digits touch.
 const near=new Set(ids),tris=new Set();
 for(let i=0;i<6;i++)for(const j of [...near])for(const t of around[j]){
  tris.add(t);
  for(const id of t)near.add(id);
 }
 const index=new Map([...near].map((j,i)=>[j,i]));
 const bedSurface=depthField({
  vertices:[...near].map(j=>[u,v,n].map(a=>dot(a,sub(skin.vertices[j],origin)))),
  triangles:[...tris].map(t=>t.map(j=>index.get(j)))
 });
 const vertices=[],triangles=[],rings=12,steps=36;
 function add(x,y,r){
  const a=w*x*(1-.059*y),b=h*y+.17*(1-x*x);
  const rise=.122+.227*(1-r*r)+.072*Math.max(y,0)**3;
  const d=bedSurface(a,b);
  if(!Number.isFinite(d))throw Error('Outside nail fold '+key);
  vertices.push(origin.map((p,i)=>+(p+u[i]*a+v[i]*b+n[i]*(d+rise)).toFixed(3)));
 }
 add(0,0,0);
 for(let j=1;j<=rings;j++)for(let i=0;i<steps;i++){
  const t=i*2*Math.PI/steps,r=j/rings;
  const a=vertices.length,b=i===steps-1?a+1-steps:a+1;
  add(r*bevel(Math.cos(t)),r*bevel(Math.sin(t)),r);
  if(j===1)triangles.push([0,a,b]);
  else triangles.push([a-steps,a,b],[a-steps,b,b-steps]);
 }
 return {name:key+' nail',layer:'nails',kind:'nail',bed,vertices,triangles};
}

export function fatherNails(skin){
 const around=skin.vertices.map(()=>[]);
 for(const t of skin.triangles)for(const i of t)around[i].push(t);
 const plates=[];
 for(const side of ['right','left'])for(const [digit,root] of Object.entries(roots)){
  const bed=bedFrame(skin,side+'-'+digit,root+(side==='left'?6668:0));
  plates.push(cap(bed,skin,around));
 }
 return plates;
}
