import {barZ} from './slate-fit-cart.mjs';
import {readFileSync} from 'node:fs';
import {glove} from './slate-fit-surface.mjs';
export const guide=JSON.parse(readFileSync(new URL('../../docs/reference/slate-custody/trolley.json',import.meta.url)));
export const project=(cam,p)=>{
 const d=p.map((x,i)=>x-cam.eye[i]);
 const [x,y,z]=cam.basis.map(axis=>d.reduce((sum,v,j)=>sum+v*axis[j],0));
 const f=.5*guide.height/Math.tan(cam.fov/2)/z;
 return [.5*guide.width+x*f,.5*guide.height-y*f];
};
const add=(a,b)=>a.map((v,i)=>v+b[i]);

export function landmarks(scene,fits){
 const trolley=scene.meshes.find(m=>m.key==='custody-cart'),grip=trolley.build().grip;
 const z=scene.cart.z,rail=z+(fits?barZ:grip?.z??-1.36),marks={valve:[.20,1.32,z-1.48],lamp:[0,2.15,z-1.135],
  wheelLeft:[-.89,.23,z-1.08],wheelRight:[.89,.23,z-1.08],barLeft:[-.89,1.12,rail],barRight:[.89,1.12,rail]};
 for(const p of Object.values(marks))p[1]+=trolley.pos[1];
 for(const role of scene.cast){
  const key=role==='port watch'?'watch':role;
  const fit=fits?.[role];
  const part=(id,i=0)=>scene.meshes.filter(m=>m.role===role&&m.key.startsWith('custody-'+id+'-'))[i];
  if(fit)marks[key+'Head']=add(fit.origin,fit.headPoint);
  else{
   const head=part('head');
   marks[key+'Head']=add(head.pos,head.basis[1].map(x=>x*.154));
  }
  for(const [i,side]of ['Left','Right'].entries()){
   for(const [bone,piece]of [['Shoulder','sleeve'],['Elbow','forearm'],['Knee','shin'],['Ankle','boot']]){
    marks[key+bone+side]=fit?add(fit.origin,fit.bones[i][bone.toLowerCase()]):part(piece,i).pos;
   }
  }
 }
 return marks;
}
export function match(cam,points){
 const rows={};
 for(const [k,goal] of Object.entries(guide.marks)){
  const seen=project(cam,points[k]);
  rows[k]={goal,seen,error:Math.hypot(seen[0]-goal[0],seen[1]-goal[1])};
 }
 const rms=Math.sqrt(Object.values(rows).reduce((s,r)=>s+r.error*r.error,0)/Object.keys(rows).length);
 return {rms,rows};
}
export function contact(fit){
 return fit.bones.map(({side,wrist,handle})=>{
  const {p,digits}=glove({side,wrist,handle});
  const clearance=[0,...digits].map((start,i)=>{
   let min=Infinity;
   for(let j=start;j<(digits[i]??p.length);j+=3){
    const axial=Math.abs(p[j]-handle[0])-.107;
    const radial=Math.hypot(p[j+1]-handle[1],p[j+2]-handle[2])-.054;
    min=Math.min(min,1000*(Math.hypot(Math.max(0,axial),Math.max(0,radial))+Math.min(0,Math.max(axial,radial))));
   }
   return min;
  });
  return {side,palmMm:clearance[0],digitMm:clearance.slice(1)};
 });
}

// Stay on the tracking dolly. The camera can move a small amount relative
// to the game lens. The trolley, handle span and human proportions are fixed.
export function revisedLens(cam,p,lookAt){
 const forward=cam.basis[2];
 const eye=add(cam.eye,p),yaw=Math.atan2(forward[0],forward[2])+p[3],pitch=Math.asin(forward[1])+p[4];
 return lookAt(eye,add(eye,[Math.sin(yaw),Math.tan(pitch),Math.cos(yaw)]),cam.fov+p[5]);
}
export function tune(camera,points,lookAt){
 const prior=[.08,.11,.26,.038,.04,.071];
 const residual=p=>{
  const next=revisedLens(camera,p,lookAt);
  const positions=Object.entries(guide.marks).flatMap(([name,goal])=>
   project(next,points[name]).map((x,i)=>x-goal[i]));
  return positions.concat(p.map((x,i)=>17*x/prior[i]));
 };
 let q=[0,0,0,0,0,0];
 // A six-parameter regularized Gauss-Newton solve. The displacement
 // prior keeps the normal system positive even with coplanar points.
 const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
 for(let iteration=0;iteration<8;iteration++){
  const f=residual(q);
  const J=q.map((v,k)=>residual(q.map((w,i)=>w+(i===k?1e-5:0))).map((x,i)=>(x-f[i])*1e5));
  const M=J.map(a=>[...J.map(b=>dot(a,b)),-dot(a,f)]);
  for(let i=0;i<6;i++){
   M[i]=M[i].map(x=>x/M[i][i]);
   for(let j=0;j<6;j++)if(j!==i)M[j]=M[j].map((x,k)=>x-M[i][k]*M[j][i]);
  }
  q=q.map((x,i)=>x+M[i][6]);
 }
 return q;
}

// Check actual mesh bounds along the axis of motion. If the greatest
// glove z is less than the lowest shell z then no triangles can cross
// even where the camera projects the glove directly onto the pod.
export function assembly(scene,fits){
 const measure=(key,axis,keep=()=>true)=>{
  const m=scene.meshes.find(m=>m.key===key),{p}=m.build();
  let min=Infinity,max=-Infinity;
  for(let i=0;i<p.length;i+=3){
   if(!keep(p[i],p[i+1],p[i+2]))continue;
   const x=m.pos[axis]+m.scale*(p[i]*m.basis[0][axis]+p[i+1]*m.basis[1][axis]+p[i+2]*m.basis[2][axis]);
   min=Math.min(min,x);max=Math.max(max,x);
  }
  if(!(min<=max))throw Error('Empty measurement '+key);
  return [min,max];
 };
 const pod=measure('rescue-pod',2)[0];
 const valve=measure('custody-valve',2)[0];
 const bar=measure('custody-cart',2,(x,y,z)=>Math.abs(x)<.52&&y>1.042&&z<-1.25);
 const out={barVsPodMm:1000*(pod-bar[1]),barDepthRelativeM:bar.map(z=>z-scene.cart.z)};
 if(fits){
  const gloves=[-1,1].map(side=>measure('custody-forearm-medic'+side,2));
  const limit=Math.max(...gloves.map(g=>g[1]));
  out.gloveVsPodMm=(pod-limit)*1000;out.gloveVsValveMm=(valve-limit)*1000;
  const barEnd=bar[1];
  out.escortWristGapM=Math.min(...fits['port watch'].bones.map(b=>b.wrist[2]+fits['port watch'].origin[2]-barEnd));
 }
 return out;
}
