import {refineSkin} from './cast-subdivide.mjs';

// Four anatomical marks per recessed nail in the standing 05 surface.
// Mark the centre of each cuticle and free edge and both side folds.
// Coordinates are reconstructed on this actor after local refinement.
const beds={
 'right-thumb':[2766,2767,2771,2772],'left-thumb':[9434,9435,9439,9440],
 'right-index':[2068,2980,2073,2074],'left-index':[8736,9648,8741,8742],
 'right-middle':[2260,3019,2265,2266],'left-middle':[8928,9687,8933,8934],
 'right-ring':[2452,3058,2457,2458],'left-ring':[9120,9726,9125,9126],
 'right-pinky':[2644,3097,2649,2650],'left-pinky':[9312,9765,9317,9318]
};
const sub=(a,b)=>a.map((p,i)=>p-b[i]);
const len=p=>Math.hypot(...p);
const unit=p=>p.map(x=>x/len(p));
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const round=p=>p.map(x=>+x.toFixed(3));
export function bell(x){return Math.exp(-x*x)}
export function step(t){
 t=Math.min(1,Math.max(0,t));
 return t*t*(3-2*t);
}
function plate(surface,key){
 const [base,tip,a,b]=beds[key].map(i=>surface.vertices[i]);
 const finger=surface.digits[key],t=unit(sub(tip,base)),w=sub(b,a);
 const n=unit(cross(t,w));
 const center=base.map((x,i)=>(x+tip[i])/2);
 const pad=finger[3].map((p,i)=>p+.26*(finger[2][i]-p));
 if(dot(n,sub(center,pad))<0)for(let j=0;j<3;j++)n[j]=-n[j];
 const u=unit(cross(n,t));
 if(len(sub(tip,finger[3]))>12)throw Error('Check doctor nail position '+key);
 return {key,base,tip,center,t,n,u,width:Math.abs(dot(w,u)),length:len(sub(tip,base))};
}

export function nailAt(frame,x,y,z){
 const {center,t,u,n,length,width}=frame;
 const a=x-center[0],b=y-center[1],c=z-center[2];
 if(Math.abs(a)>10||Math.abs(b)>10||Math.abs(c)>10)return;
 const d=n[0]*a+n[1]*b+n[2]*c;
 if(d< -2.4||d>2.8)return;
 const v=(t[0]*a+t[1]*b+t[2]*c)*2/length;
 const s=(u[0]*a+u[1]*b+u[2]*c)*2/(width*(.99-.12*v));
 const r=(s**4+v**4)**.25;
 if(r<1.32)return {v,s,d,r};
}

// Four extensor paths run from the narrow wrist to the MCP joints.
// Each root and next joint belongs to the frozen 05 chain. The skin at
// the cuff, thumb web and inside of the palm stays out of the relief.
export function handRelief(digits,x,y,z){
 const a=Math.abs(x),right=x>0,side=right?'right':'left';
 const back=step((a-222)/19),wrist=right?28:20;
 let cord=0,edge=0,joint=0;
 for(const digit of ['index','middle','ring','pinky']){
  const [root,pip]=digits[side+'-'+digit];
  const distance=y-root[1];
  const path=root[2]+.73*(wrist-root[2])*distance/(852-root[1]);
  const k=bell((distance-29)/31)*step((distance+8)/13);
  cord+=k*bell((z-path)/3.12);
  edge+=k*bell((z-path-3.8)/2.1);
  joint+=bell(distance/7.6)*bell((z-root[2])/7.1)+.44*bell((y-pip[1])/4.8)*bell((z-pip[2])/6.1);
 }
 return {cord:cord*back,edge:edge*back,joint:joint*back};
}

export function doctorHands(body){
 const selected=(p,i)=>body.areas[i].endsWith('arm')&&p[1]<865;
 const surface=refineSkin(body,(p,i)=>selected(p,i)?.72*step((858-p[1])/22):null);
 const frames=Object.keys(beds).map(k=>plate(surface,k));
 surface.vertices=surface.vertices.map((p,i)=>{
  const [x,y,z]=p;
  if(!surface.areas[i].endsWith('arm')||y>=854)return i>=body.vertices.length?round(p):p;
  const {cord,edge,joint}=handRelief(body.digits,x,y,z);
  const rise=step((849-y)/18)*(.84*cord-.086*edge+1.12*joint);
  const q=[x+Math.sign(x)*rise,y,z];
  for(const f of frames){
   const uv=nailAt(f,x,y,z);
   if(!uv)continue;
   const crown=.39*step((1.16-uv.r)/.64)-.085*bell((uv.r-1)/.12);
   for(let j=0;j<3;j++)q[j]+=crown*f.n[j];
  }
  return round(q);
 });
 const plates=Object.keys(beds).map(k=>plate(surface,k));
 return {...surface,plates};
}
