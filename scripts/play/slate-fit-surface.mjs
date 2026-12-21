import {clearPod} from './slate-fit-cart.mjs';
import {deserialize} from 'node:v8';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
import {slateRig,roles} from './slate-fit-pose.mjs';
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const point=(T,x,y,z,k)=>x*T[k*3]+y*T[k*3+1]+z*T[k*3+2]+T[k+9];
const mix=(x,y,t)=>x+(y-x)*t;
const identity=[[1,0,0],[0,1,0],[0,0,1]];
function poseSurface({xyz,tri,colors8,layers},{bones,hip,chest,head,role}){
 const p=new Float32Array(xyz.length),n=new Float32Array(xyz.length),c=new Float32Array(xyz.length);
 const medic=role==='medic',watch=role==='port-watch';
 for(let i=0;i<layers.length;i++){
  if(!layers[i])continue;
  const j=i*3,x=xyz[j],y=xyz[j+1],z=xyz[j+2],limb=bones[+(x>0)];
  let a,b,d,m=0,t=0;
  switch(layers[i]){
   case 1:a=head;break;
   case 2:{
    const high=smooth((y-1.16)/.25);
    const edge=(medic?.185:watch?.194:.218)-.028*high;
    a=chest;b=limb.upper;d=limb.lower;
    t=smooth(.5+(Math.abs(x)-edge)/((medic?.02:.05)+.095*high));
    m=smooth((1.20-y)/.155);break;
   }
   case 3:
    a=hip;b=limb.thigh;d=limb.shin;
    t=smooth((.982-y)/.176)*smooth(Math.abs(x)/.09+(.82-y)/.12);
    m=smooth((.60-y)/.157);break;
   case 4:a=limb.boot;b=limb.shin;t=smooth((y-.126)/.091);break;
   case 5:a=limb.upper;b=limb.lower;t=smooth((1.204-y)/.166);break;
   case 6:a=chest;break;
   case 7:a=limb.lower;break;
  }
  for(let k=0;k<3;k++){
   const u=point(a,x,y,z,k);
   const v=t?point(b,x,y,z,k):u;
   p[j+k]=mix(u,m?mix(v,point(d,x,y,z,k),m):v,t);
   c[j+k]=colors8[4*i+k]/255;
  }
 }
 for(let i=0;i<tri.length;i+=3){
  const a=tri[i]*3,b=tri[i+1]*3,d=tri[i+2]*3;
  const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2];
  const x=p[d]-p[a],y=p[d+1]-p[a+1],z=p[d+2]-p[a+2];
  for(const k of [a,b,d]){
   n[k]+=v*z-w*y;n[k+1]+=w*x-u*z;n[k+2]+=u*y-v*x;
  }
 }
 for(let i=0;i<p.length;i+=3){
  const len=Math.hypot(n[i],n[i+1],n[i+2])||1;
  for(let k=0;k<3;k++)n[i+k]/=len;
 }
 return {p,n,c,e:new Float32Array(layers.length),castIndex:tri,castRevision:1};
}

// The knurled bands measure 54 mm from the centre of the bar.
// Bend each finger around the post and oppose it with the thumb.
export function glove({wrist,handle,side}){
 const p=[],n=[],c=[],indices=[],digits=[];
 const leather=[.285,.214,.151],thread=[.153,.112,.088];
 let previous=null;
 function row(x,angle,r,width,depth,color){
  const start=p.length/3,co=Math.cos(angle),si=Math.sin(angle);
  for(let i=0;i<20;i++){
   const u=i*Math.PI/10,a=Math.cos(u),b=Math.sin(u),d=r+b*depth;
   p.push(handle[0]+x+width*a,handle[1]+d*co,handle[2]+d*si);
   const l=Math.hypot(depth*a,width*b);
   n.push(depth*a/l,width*b*co/l,width*b*si/l);c.push(...color);
   if(previous!==null){
    const j=(i+1)%20;
    indices.push(previous+i,previous+j,start+i,start+i,previous+j,start+j);
   }
  }
  previous=start;
 }
 const dz=wrist[2]-handle[2],dy=wrist[1]-handle[1],roll=Math.atan2(dz,dy);
 for(let i=0;i<=20;i++){
  const t=i/20;
  row(0,mix(roll-.27,.49,t),mix(Math.hypot(dz,dy),.067,smooth(t)),.031+.014*Math.sin(2.18*t),.022-.011*smooth(t),i===3?thread:leather);
 }
 for(let j=0;j<5;j++){
  previous=null;digits.push(p.length);
  const thumb=j===4,r=thumb?.012:.0105-.00046*j;
  for(let i=0;i<=25;i++){
   const t=i/25;
   const width=r*Math.sqrt(1-Math.max(0,(t-.89)/.111)**2);
   const x=side*(thumb?-.039-.008*Math.sin(Math.PI*t):-.029+j*.0193);
   row(x,thumb?-.40-1.22*t:.32+[1.24,1.43,1.38,1.17][j]*t,.05422+r,.93*width,width,
    i===8||i===17?thread:leather);
  }
 }
 return {p:new Float32Array(p),n:new Float32Array(n),c:new Float32Array(c),
  castIndex:new Uint32Array(indices),e:new Float32Array(p.length/3),castRevision:1,digits};
}
export function slateCast(dir,stride){
 const fits={},models={},lighting={};
 for(const role of roles){
  const cast=deserialize(readFileSync(join(dir,role.replace(' ','-')+'.bin')));
  if(cast.role!==role.replace(' ','-'))throw Error('Wrong standing asset');
  models[role]={cast,solve:slateRig(cast,stride)};
 }
 const pose=(actor,...rest)=>{fits[actor.role]=models[actor.role].solve(actor,...rest)};
 const adjust=m=>{
  if(!m.role){
   if(m.key==='custody-cart'){const original=m.build;m.build=()=>clearPod(original())}
   if(m.key==='custody-bay'&&lighting.receiver){
    const {map,project}=lighting.receiver(m.rest[3]);
    m.rest[3]=map;lighting.project=project;
   }
   return;
  }
  const fit=fits[m.role],model=models[m.role].cast;
  Object.assign(m,{basis:identity,pos:fit.origin,dynamic:true,rest:[24],scale:1});
  if(m.key.startsWith('custody-uniform-'))m.build=()=>{
   const mesh=poseSurface(model,fit);
   lighting.project?.(mesh.p,model.layers,fit.origin);
   return mesh;
  };
  else if(m.role==='medic'&&m.key.startsWith('custody-forearm-'))
   m.build=()=>glove(fit.bones[m.key.endsWith('-1')?0:1]);
  else m.skip=true;
 };
 return {fits,pose,adjust,lighting,triangles:Object.fromEntries(roles.map(k=>[k,models[k].cast.tri.length/3]))};
}
