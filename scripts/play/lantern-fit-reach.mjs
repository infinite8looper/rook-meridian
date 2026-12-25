import {readFileSync} from 'node:fs';
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
export function crouch(actor,model,file,V){
 const data=readFileSync(file),first=8+data.readUInt32LE(4),previous=model.flexSleeve;
 const right=[],arm=[],panels=[];
 for(let i=0;i<model.meta.vertices;i++){
  const part=model.meta.labels[data[first+10*i+9]];
  if(['sleeve','arm','band','hand'].includes(part)&&model.xyz[i*3]>0)arm.push(3*i);
  if((part==='boots'||part==='trousers'||part==='body')&&model.xyz[i*3]>0&&model.xyz[i*3+1]<.94)right.push(3*i);
 }
 const idx=model.mesh.castIndex;
 for(let j=0;j<idx.length;j+=3){
  const a=idx[j];
  if(model.meta.labels[data[first+10*a+9]]==='trousers'&&model.xyz[3*a]>0)panels.push([3*a,3*idx[j+1],3*idx[j+2]]);
 }
 const local=v=>V.basis(actor.yaw).map(a=>V.dot(a,V.sub(v,actor.pos)));
 const {h,k,a}=model.bones[1];
 const {dot,sub,add,cross,unit,mul,mix,len}=V;
 function align(from,to){
  const v=unit(from),w=unit(to),axis=cross(v,w),r=1/(1+dot(v,w));
  return p=>{
   const d=cross(axis,p);
   return add(add(p,d),mul(cross(axis,d),r));
  };
 }
 model.flexSleeve=(p,frames)=>{
  previous?.(p,frames);
  const hip=[0,4,8].map(j=>dot(frames[11].slice(j,j+3),h)+frames[11][j+3]);
  // Find the lowest point under the bent forearm by dropping its
  // actual vertices onto the trouser triangles along the gravity axis.
  const sample=arm.filter(j=>p[j+1]<1.16).sort((a,b)=>p[a]-p[b]);
  function clearance(){
   let gap=1;
   for(const [i,j,l] of panels){
    const x=p[i],y=p[i+1],z=p[i+2];
    if(y<.75)continue;
    const a=p[j]-x,b=p[l]-x,c=p[j+2]-z,d=p[l+2]-z,det=a*d-b*c;
    if(Math.abs(det)<1e-10)continue;
    const low=Math.min(x,p[j],p[l]),high=Math.max(x,p[j],p[l]);
    let left=0,right=sample.length;
    while(left<right){const mid=(left+right)>>1;if(p[sample[mid]]<low)left=mid+1;else right=mid}
    for(let n=left;n<sample.length&&p[sample[n]]<=high;n++){
     const q=sample[n],dx=p[q]-x,dz=p[q+2]-z;
     const u=(d*dx-b*dz)/det,v=(a*dz-c*dx)/det;
     if(u<0||v<0||u+v>1)continue;
     gap=Math.min(gap,p[q+1]-y-u*(p[j+1]-y)-v*(p[l+1]-y));
    }
   }
   return gap;
  }
  const rest=p.slice();
  function raise(level){
   const v=mul(unit(sub(local([.607,level,.274]),hip)),len(sub(k,h)));
   const knee=add(hip,v);
   const thigh=align(sub(k,h),v),calf=align(sub(a,k),[.013,-.395,-.062]);
   for(const j of right){
    const q=Array.from(model.xyz.subarray(j,j+3));
    const upper=add(hip,thigh(sub(q,h))),lower=add(knee,calf(sub(q,k)));
    const bent=mix(lower,upper,ease((q[1]-k[1]+.065)/.13));
    const weight=ease((q[0]-.012)/.058)*ease((.925-q[1])/.15);
    p.set(mix(Array.from(rest.subarray(j,j+3)),bent,weight),j);
   }
   return clearance();
  }
  let low=.803,high=.964;
  for(let i=0;i<12;i++){
   const trial=(low+high)/2;
   if(raise(trial)>.00085)low=trial;else high=trial;
  }
  actor.supportGap=raise(low)*1000;
  if(!(actor.supportGap>0&&actor.supportGap<1.1))throw Error('Refit the knee to the forearm');
 };
}
export function grasp(model){
 // Reuse Kade’s own curved finger chains from the neutral garment fit.
 // Blend out the motor pool's extended index before turning the wrist.
 const p=model.support.rest;
 for(const j of model.handPoints){
  if(model.xyz[j]<0)continue;
  const t=ease((.875-model.xyz[j+1])/.048);
  for(let k=0;k<3;k++)p[j+k]+=t*(model.xyz[j+k]-p[j+k]);
 }
}

// The threaded post, its shoulder and transverse pin are rigid. Compute
// signed distance to the capped cylinders, in metres in the workshop.
export function post([x,y,z]){
 x-=.252;z+=.086;
 function cylinder(r,h){
  return Math.min(Math.max(r,h),0)+Math.hypot(Math.max(0,r),Math.max(0,h));
 }
 const radius=Math.hypot(x,z);
 return Math.min(cylinder(radius-.041,Math.abs(y-1.041)-.007),
  cylinder(radius-.026,Math.abs(y-.95)-.084),
  cylinder(Math.hypot(x,y-1.027)-.015,Math.abs(z)-.079));
}

export function settle(a,m,V,mount){
 const p=m.support.rest,{aim,pitch,roll,wrist}=a.marks.arms[1];
 const [right,up,ahead]=V.basis(aim,pitch,roll),w=m.bones[1].w;
 const axes=[up,V.mul(ahead,-1),V.mul(right,-1)];
 let maxShift=0;
 for(const j of m.handPoints){
  if(p[j]<0)continue;
  const point=mount(V.sub(p.subarray(j,j+3),w),wrist,axes,1);
  const original=Array.from(point);
  for(let i=0;i<4;i++){
   const d=post(point);
   if(d>=.0005)break;
   const dy=V.unit([0,1,2].map(k=>{
    point[k]+=.00008;const hi=post(point);
    point[k]-=.00016;const lo=post(point);
    point[k]+=.00008;return hi-lo;
   }));
   const v=V.mul(dy,.0006-d);
   for(let k=0;k<3;k++)point[k]+=v[k];
  }
  const delta=V.sub(point,original);
  for(let k=0;k<3;k++)p[j+k]+=V.dot(delta,axes[k]);
  maxShift=Math.max(maxShift,V.len(delta));
 }
 return maxShift*1000;
}
