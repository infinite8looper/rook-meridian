import {motorDepth} from './motor-depth.mjs';
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
export function earShadow({xyz,finish,mesh:{castIndex:ids}}){
 const strength=new Float32Array(finish.length);
 for(const side of [1,-1]){
  // Local hemispheres centred on the outer ear. Project over the
  // actual pose-independent cartilage and hair, preserving occlusion
  // across the seam between the ear and the skull.
  const keep=new Int32Array(finish.length).fill(-1),group=[],faces=[],skin=[];
  const xs=[],ys=[],zs=[];
  for(let i=0,j=0;i<finish.length;i++,j+=3){
   const x=xyz[j]*side-.068,y=xyz[j+1]-1.591,z=xyz[j+2]-.015;
   if(Math.abs(x)>.04||Math.abs(y)>.076||Math.abs(z)>.068)continue;
   if(finish[i]!==2&&finish[i]!==1)continue;
   const a=keep[i]=group.length;
   if(finish[i]===2)skin.push(a);
   group.push(i);xs.push(x);ys.push(y);zs.push(z);
  }
  if(!skin.length)continue;
  for(let j=0;j<ids.length;j+=3){
   const a=keep[ids[j]],b=keep[ids[j+1]],c=keep[ids[j+2]];
   if(a>=0&&b>=0&&c>=0)faces.push(a,b,c);
  }
  const dim=224,scale=dim/.14;
  const buf=()=>new Float32Array(group.length),u=buf(),v=buf(),w=buf();
  const depth=new Float32Array(dim*dim);
  const count=52;
  for(let k=0;k<count;k++){
   const r=(k+.5)/count,t=k*2.39996322972865,c=Math.cos(t),s=Math.sin(t),a=Math.sqrt(1-r*r);
   for(let i=0;i<group.length;i++){
    const x=xs[i],y=ys[i],z=zs[i],d=c*z+s*y;
    u[i]=dim/2+scale*(c*y-s*z);
    v[i]=dim/2+scale*(a*x-r*d);
    w[i]=r*x+a*d;
   }
   motorDepth(null,faces,dim,u,v,w,depth);
   for(const i of skin){
    const x=Math.round(u[i]),y=Math.round(v[i]);
    if(x<0||x>=dim||y<0||y>=dim)continue;
    const offset=depth[y*dim+x]-w[i];
    strength[group[i]]+=ease((offset-.00065)/.0026)/count;
   }
  }
  for(const i of skin){
   const mask=ease((xs[i]+.018)/.013)*ease((.056-Math.abs(ys[i]))/.02)*ease((.048-Math.abs(zs[i]))/.023);
   strength[group[i]]*=mask;
  }
 }
 return strength;
}
