// Fixed, neutral-only drape. A common section field for all layers of
// each sleeve carries the piping, fasteners and folded cuff with it.
import {transformSurface,modelPoint} from './studio-volume.mjs';
import {clearance} from './rook-hands.mjs';
import {sections} from './rook-drape-controls.mjs';

function smooth(a,b,x){
 const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
 return t*t*(3-2*t);
}
function quadratic(x){
 x=Math.abs(x);
 return x<.5?.75-x*x:x>=1.5?0:.5*(1.5-x)**2;
}

// Tensor-product quadratic B-splines. Periodic around the seam, clamped
// along the limb. The three active basis weights sum to one on each axis.
export function radial(profile,level,theta){
 let delta=0;
 for(let j=Math.round(level)-1;j<=Math.round(level)+1;j++){
  const row=profile[Math.max(0,Math.min(profile.length-1,j))];
  for(let a=Math.round(theta)-1;a<=Math.round(theta)+1;a++){
   delta+=quadratic(a-theta)*quadratic(j-level)*row[(a+12)%12];
  }
 }
 return delta;
}

export function drapePoint(leg,x,y,z,q){
 q[0]=x;q[1]=y;q[2]=z;
 let u,v,level,weight;
 if(leg){
  if(y<=150||y>=800)return;
  // Follow the line of each thigh down to its offset ankle. Leave the
  // centre seat seam, the folded hem and the boot attachment fixed.
  const low=smooth(755,345,y);
  u=Math.abs(x)-91-43*low;v=z+5+39*low;
  level=(y-180)/28;
  weight=smooth(150,210,y)*smooth(800,700,y)*smooth(0,37,Math.abs(x));
 }else{
  if(y<=908||y>=1345)return;
  // The elbow sits behind the wrist. Blend to the shoulder before the
  // yoke and stop above the wristband. The armature remains unchanged.
  u=Math.abs(x)-220-16*smooth(1100,905,y)+32*smooth(1180,1350,y);
  v=z+43-74*smooth(1100,895,y)-23*smooth(1180,1350,y);
  level=(y-910)/21;
  weight=smooth(908,965,y)*smooth(1345,1240,y);
 }
 const r=Math.hypot(u,v),theta=6*Math.atan2(v,u)/Math.PI;
 // Dampen the angular displacement inside cap fans where many rays
 // land on the same point. A full pull there can flip the thin wedges.
 const f=weight*smooth(0,leg?60:38,r)/Math.max(leg?64:47,r);
 const delta=radial(sections[(leg?0:2)+(x<0?0:1)],level,theta);
 q[0]+=f*delta*Math.sign(x)*u;q[2]+=f*delta*v;
}

function normal(p,i){
 const a=p[i+3]-p[i],b=p[i+4]-p[i+1],c=p[i+5]-p[i+2];
 const d=p[i+6]-p[i],e=p[i+7]-p[i+1],f=p[i+8]-p[i+2];
 return [b*f-c*e,c*d-a*f,a*e-b*d];
}

export function clothStats(before,after,limit=14){
 const src=before.obj.m.p,dst=after.obj.m.p;
 if(!src.length||dst.length!==src.length||dst.length%9)throw Error('Changed cloth topology');
 let minCosine=1,minArea=1,maxMM=0;
 const a=[],b=[];
 for(let i=0;i<src.length;i+=9){
  const u=normal(src,i),v=normal(dst,i),l=Math.hypot(...u),r=Math.hypot(...v);
  const cosine=u.reduce((s,c,k)=>s+c*v[k],0)/(l*r);
  if(!(cosine>.7&&r/l>.55))throw Error('Folded or compressed cloth at '+before.key+' triangle '+i/9);
  minCosine=Math.min(minCosine,cosine);minArea=Math.min(minArea,r/l);
  for(let j=i;j<i+9;j+=3){
   modelPoint(before,j,a);modelPoint(after,j,b);
   maxMM=Math.max(maxMM,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]));
  }
 }
 if(!(maxMM<limit))throw Error('Excessive drape at '+before.key);
 return {triangles:src.length/9,minCosine,minArea,maxMM};
}

// Exact part names exclude the exposed forearm and both hands. Keep
// the five originals intact until the panel and hand checks all pass.
const parts=['trouser seat rook','sleeve rook-1 booth','forearm rook-1 booth',
 'sleeve rook1 booth','forearm rook1 rolled'];
export function fitDrape(draws){
 const panels=parts.map(name=>{
  const found=draws.filter(d=>d.key==='fitting arrival '+name);
  if(found.length!==1)throw Error('Expected one fitted '+name);
  return found[0];
 });
 const stats=[],draft=new Map();
 for(const [i,d] of panels.entries()){
  const copy={...d,obj:{...d.obj}};
  transformSurface([copy],(x,y,z,q)=>drapePoint(i===0,x,y,z,q));
  stats.push(clothStats(d,copy));
  draft.set(d,copy);
 }
 const gap=clearance(draws.map(d=>draft.get(d)??d));
 if(!(gap.left>3&&gap.right>3))throw Error('Drape too close to neutral hands');
 for(const [d,copy] of draft)d.obj.m=copy.obj.m;
 return {stats,gap};
}
