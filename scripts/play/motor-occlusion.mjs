// Bake short-range occlusion on the posed actor. Keep only the shading
// common to several poses, so an arm raised in one pose cannot leave a
// permanent shadow across the chest. All inputs are the live game meshes.
import {paintOrbits} from './motor-eyes.mjs';
import {game} from '../game-vm.mjs';

function exposure({p,n,castIndex:idx},directions){
 const count=p.length/3,width=2048,scale=1560,depth=new Float32Array(width*width);
 const u=new Float32Array(count),v=u.slice(),z=u.slice(),blocked=u.slice(),weight=u.slice();
 for(let k=0;k<directions;k++){
  // Equal-area spiral. Each projection is an orthographic depth pass.
  const y=1-(2*k+1)/directions,angle=k*Math.PI*(3-Math.sqrt(5));
  const r=Math.sqrt(1-y*y),c=Math.cos(angle),s=Math.sin(angle);
  for(let i=0,j=0;i<count;i++,j+=3){
   const x=p[j],h=p[j+1]-1.24,d=p[j+2]-.20,t=c*x+s*d;
   u[i]=width/2+scale*(c*d-s*x);
   v[i]=width/2+scale*(r*h-y*t);
   z[i]=r*t+y*h;
  }
  depth.fill(-Infinity);
  for(let j=0;j<idx.length;j+=3){
   const a=idx[j],b=idx[j+1],d=idx[j+2];
   if(p[3*a+1]<.70)continue;
   const x=u[a],h=v[a],bx=u[b]-x,by=v[b]-h,dx=u[d]-x,dy=v[d]-h;
   const left=Math.max(0,Math.ceil(Math.min(x,u[b],u[d]))),right=Math.min(width-1,Math.floor(Math.max(x,u[b],u[d])));
   if(left>right)continue;
   const top=Math.max(0,Math.ceil(Math.min(h,v[b],v[d]))),bottom=Math.min(width-1,Math.floor(Math.max(h,v[b],v[d])));
   const det=bx*dy-by*dx;
   if(bottom<top||Math.abs(det)<1e-7)continue;
   const inv=1/det,bz=z[b]-z[a],dz=z[d]-z[a];
   for(let row=top;row<=bottom;row++){
    const t=row-h;
    let B=((left-x)*dy-t*dx)*inv,D=(bx*t-by*(left-x))*inv;
    for(let i=row*width+left,end=row*width+right;i<=end;i++,B+=dy*inv,D-=by*inv){
     if(B<0||D<0||B+D>1)continue;
     const dist=z[a]+bz*B+dz*D;
     if(dist>depth[i])depth[i]=dist;
    }
   }
  }
  for(let i=0,j=0;i<count;i++,j+=3){
   const x=Math.round(u[i]),h=Math.round(v[i]);
   if(x<0||h<0||x>=width||h>=width||p[j+1]<.78)continue;
   const dot=r*(c*n[j]+s*n[j+2])+y*n[j+1];
   if(dot<=0)continue;
   weight[i]+=dot;
   const gap=depth[h*width+x]-z[i];
   if(gap*dot>.00065&&gap<.07)blocked[i]+=dot*(1-gap/.07)**2;
  }
 }
 for(let i=0;i<count;i++)blocked[i]/=weight[i]||1;
 // Filter along connected cloth or skin edges. Never carry paint or
 // shadow across the gap between two independent surfaces.
 for(let pass=0;pass<2;pass++){
  const total=blocked.slice();weight.fill(1);
  for(let j=0;j<idx.length;j+=3){
   for(let d=0;d<3;d++){
    const a=idx[j+d],b=idx[j+(d+1)%3];
    const x=p[3*a]-p[3*b],y=p[3*a+1]-p[3*b+1],z=p[3*a+2]-p[3*b+2];
    const w=.24/(1+25000*(x*x+y*y+z*z));
    total[a]+=w*blocked[b];weight[a]+=w;
    total[b]+=w*blocked[a];weight[b]+=w;
   }
  }
  for(let i=0;i<count;i++)blocked[i]=total[i]/weight[i];
 }
 return blocked;
}

export function motorOcclusion(role,bytes){
 const run=game(),cast=run('motorCast'),actor=cast.install(role,bytes);
 paintOrbits(actor,bytes);
 const stage=run(`(()=>{
  p=newPilot('classic');spawnLocal();p.hearthConcern='lonner';
  p.recruitment={room:'outfit',outfit:hearthMeetings.outfit.length,bayView:'bench'};
  return (role,age)=>{
   const room=motorPoolParty(p.recruitment,{age,clock:4.2+age});
   motorCast.draw(room.cast.find(a=>a.role===role),room.age,{mesh(){}});
  };
 })()`);
 const shade=new Float32Array(actor.meta.vertices).fill(1);
 for(const age of [.18,2.89,4.37]){
  stage(role,age);
  const occlusion=exposure(actor.mesh,64);
  for(let i=0;i<shade.length;i++)shade[i]=Math.min(shade[i],occlusion[i]);
 }
 const offset=8+bytes.readUInt32LE(4);
 for(let i=0;i<shade.length;i++){
  const j=offset+i*10+6,name=actor.meta.labels[bytes[j+3]];
  const strength=/eye|mouth/.test(name)?.19:/hair|locks|wisps/.test(name)?.42:.82;
  const light=1-strength*shade[i];
  if(!(light>0&&light<=1))throw Error('Invalid exposure for '+role+' vertex '+i);
  for(let k=0;k<3;k++)bytes[j+k]=Math.round(bytes[j+k]*light);
 }
}
