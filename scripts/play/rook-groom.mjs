import {transformSurface} from './studio-volume.mjs';
import {hairMargin,verifyLocks} from './rook-fringe.mjs';
import {observeSkin} from './rook-profile.mjs';
const ease=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const bell=(x,w)=>Math.exp(-((x/w)**2));

// The rear outline is tighter at the top than behind the ears.
// Shift the curls along the sweep, preserving the facial attachments.
export function shapeCurls(head){
 const m=head.obj.m,base=3*(m.e.findLastIndex(v=>v!==-10)+1);
 if(!base||base%9||base>=m.p.length||m.e.length*3!==m.p.length)
  throw Error('Expected a contiguous hair run');
 const locks={...head,obj:{m:{p:m.p.slice(base),n:m.n.slice(base)}}};
 transformSurface([locks],(x,y,z,q)=>{
  const right=ease(62,94,x+5),left=ease(-62,-94,x+5);
  const sweep=ease(-45,-95,z);
  q[0]=x+right*(1.08*bell(y-1620,23)+.67*bell(y-1542,21))
   -left*(1.1*bell(y-1584,23));
  q[1]=y;
  q[2]=z+sweep*(1.5*bell(y-1715,24)-1.8*bell(y-1641,19)-1.65*bell(y-1524,23));
 });
 const p=m.p.slice(),n=m.n.slice();
 p.set(locks.obj.m.p,base);n.set(locks.obj.m.n,base);
 verifyLocks(m.p,p,base);
 head.obj.m={...m,p,n};
}

// Exclude skin, paper and the transition into the jacket from the
// six diagnostic frames. The reference and model are read only.
export function protectHairline(frames,face){
 if(frames.length!==6||face.w!==1536||face.h!==1024)throw Error('Expected six hair views');
 frames.forEach(({error},i)=>{
  const left=i%3*512,top=i>2?512:0;
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
   const a=4*((top+y)*face.w+left+x),k=3*(512*y+x);
   const edge=hairMargin(i,x+.5,y+.5);
   const w=Math.min(1,Math.max(0,(edge-3)/12))*Math.min(1,Math.max(0,(face.pixels[a]-face.pixels[a+2]-9)/14));
   for(let j=0;j<3;j++)error[k+j]*=w;
  }
 });
}

// Each triangle of the fitted haircut owns a rectangular patch in the
// shared texture. Project the patch, including the padding along its
// diagonal, into the six depth measurements. The direction from the
// skull centre is more stable than the normal of a single fine fibre.
export function toneLocks(head,surface,frames){
 const {w,h,pixels}=surface,{p,e,panelUV:uv}=head.obj.m;
 const first=3*(e.findLastIndex(v=>v!==-10)+1);
 const color=[],sum=[];
 let touched=0;
 for(let i=first;i<p.length;i+=9){
  const u=uv[i]*w-.5,v=uv[i+1]*h-.5;
  const du=uv[i+3]*w-.5-u,dv=uv[i+4]*h-.5-v;
  const eu=uv[i+6]*w-.5-u,ev=uv[i+7]*h-.5-v;
  const area=du*ev-dv*eu;
  const left=Math.round(u+Math.min(0,du,eu)),right=Math.round(u+Math.max(0,du,eu));
  const top=Math.round(v+Math.min(0,dv,ev)),end=Math.round(v+Math.max(0,dv,ev));
  if(!(left>=0&&top>=2048&&right<w&&end<h&&Math.abs(area)>.5))throw Error('Invalid hair patch');
  for(let row=top;row<=end;row++)for(let col=left;col<=right;col++){
   const b=((col-u)*ev-(row-v)*eu)/area,c=((row-v)*du-(col-u)*dv)/area,a=1-b-c;
   const x=836*(a*p[i]+b*p[i+3]+c*p[i+6])-5;
   const y=836*(a*p[i+1]+b*p[i+4]+c*p[i+7])+1484;
   const z=836*(a*p[i+2]+b*p[i+5]+c*p[i+8])+16;
   const nx=x+5,ny=(y-1604)*.8,nz=z+15;
   const length=Math.hypot(nx,ny,nz);
   if(length<64)continue;
   let total=0;
   sum[0]=sum[1]=sum[2]=0;
   for(const frame of frames){
    const weight=observeSkin(frame,x,y,z,nx/length,ny/length,nz/length,color,true);
    if(!weight)continue;
    total+=weight;
    for(let j=0;j<3;j++)sum[j]+=weight*Math.max(-56,Math.min(56,color[j]));
   }
   if(total===0)continue;
   const gain=1.28/(.12+total),offset=4*(row*w+col);
   for(let j=0;j<3;j++)pixels[offset+j]+=gain*sum[j];
   touched++;
  }
 }
 return touched;
}

// Standing millimetres, relative to the median plane. Follow the
// existing curls over the temples and brow, then turn back in.
const guides=[
 [[-64,1662,72],[-76,1644,74],[-84,1633,50],[-90,1610,45],[-94,1596,30],[-104,1593,19],[-100,1600,8]],
 [[-77,1640,41],[-93,1628,53],[-102,1605,44],[-100,1599,28],[-108,1594,10],[-99,1589,-12],[-87,1591,-31]],
 [[79,1651,42],[96,1638,74],[109,1617,58],[108,1605,32],[103,1598,9],[95,1602,-13]],
 [[8,1714,72],[22,1695,108],[39,1674,103],[44,1650,95],[60,1638,97],[73,1643,88],[80,1658,68]],
 [[4,1702,86],[22,1687,109],[29,1660,105],[42,1644,93],[54,1642,99],[68,1648,90]]
];
const unit=q=>{const l=Math.hypot(...q);if(!(l>0))throw Error('Empty hair axis');return q.map(x=>x/l)};
const cross=(a,b)=>a.map((v,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3]);
function curve(points,t){
 const h=t*(points.length-1),j=Math.floor(h),f=h-j;
 const get=k=>points[Math.max(0,Math.min(points.length-1,j+k))];
 const a=get(-1),b=get(0),c=get(1),d=get(2);
 return b.map((v,k)=>v+.5*f*(c[k]-a[k]+f*(2*a[k]-5*v+4*c[k]-d[k]+f*(3*(v-c[k])+d[k]-a[k]))));
}

export function wisps(head){
 // Append the thin geometry only after sampling all of the textured
 // locks. Use vertex pigment here so moving a strand cannot stretch
 // highlights or borrow colour from the skin behind it.
 const p=[],n=[],c=[],uv=[];
 let seed=5413;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function fibre(path,radius,tone){
  const steps=4*(path.length-1);
  const knots=Array.from({length:steps+1},(_,i)=>curve(path,i/steps));
  let last,across;
  for(let i=0;i<=steps;i++){
   const t=i/steps,point=knots[i],before=knots[Math.max(0,i-1)],after=knots[Math.min(steps,i+1)];
   const tangent=unit(after.map((x,k)=>x-before[k]));
   // Carry the cross section along the curve to avoid abrupt twists.
   const side=unit(cross(tangent,across||[0,0,1]));
   across=unit(cross(side,tangent));
   const size=radius*(.07+.93*Math.sin(t*Math.PI)**.56);
   const ring=Array.from({length:3},(_,j)=>{
    const angle=j*2*Math.PI/3;
    const normal=side.map((x,k)=>Math.sin(angle)*x+Math.cos(angle)*across[k]);
    const q=point.map((x,k)=>(x+size*normal[k]-[0,1484,16][k])/836);
    return {q,normal};
   });
   if(last)for(let j=0;j<3;j++){
    const k=(j+1)%3;
    for(const v of [last[j],last[k],ring[k],last[j],ring[k],ring[j]]){
     p.push(...v.q);n.push(...v.normal);c.push(tone,tone*.78,tone*.60);uv.push(-1,0);
    }
   }
   last=ring;
  }
 }
 for(const path of guides)for(let j=0;j<5;j++){
  const offsets=[random()-.5,random()-.5,random()-.5];
  const strand=path.map((p,i)=>p.map((x,k)=>x+(i?offsets[k]*9+(random()-.5)*4:0)));
  fibre(strand,.14+random()*.19,.19+random()*.20);
 }
 const append=(a,b)=>{const q=new a.constructor(a.length+b.length);q.set(a);q.set(b,a.length);return q};
 const m=head.obj.m;
 head.obj.m={...m,p:append(m.p,p),n:append(m.n,n),c:m.c.concat(c),uv:m.uv.concat(uv),
  panelUV:append(m.panelUV,new Float64Array(p.length)),e:m.e.concat(Array(p.length/3).fill(-10))};
 return p.length/9;
}
