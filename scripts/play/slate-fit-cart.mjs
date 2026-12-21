// Legacy builds put the bar through the closed end cap. Incline the posts
// backwards from their original mounts. Move all rubber rings and the
// brake cable with them. Keep the pad, ship, pod and instruments fixed.
export const extension=.232,barZ=-1.36-extension,barY=1.12,handleX=.313;
export function clearPod(source){
 if(source.grip){
  const {x,y,z,radius}=source.grip;
  if(Math.max(Math.abs(x-handleX),Math.abs(y-barY),Math.abs(z-barZ),Math.abs(radius-.054))>1e-6)
   throw Error('Recalibrate the Slate study to the new handgrips');
  return source;
 }
 const p=source.p.slice(),n=source.n.slice();
 let count=0;
 for(let i=0;i<p.length;i+=9){
  const grip=[i,i+3,i+6].every(k=>Math.abs(p[k])>.119&&Math.abs(p[k])<.343&&p[k+1]>1.055&&p[k+2]<-1.29);
  for(let k=i;k<i+9;k+=3){
   const x=p[k],y=p[k+1],z=p[k+2];
   if(z> -1.286||y<=.48)continue;
   if(grip){p[k]+=Math.sign(x)*(handleX-.23);count++}
   if(y>1.05)p[k+2]-=extension;
   else if(y>.5&&z> -1.49){
    // The bowed brake cable joins the control box just below the rail.
    const gain=extension/(z< -1.407?.58:.62);
    p[k+2]-=gain*(y-.5);
    const v=n[k+1]+gain*n[k+2],d=Math.hypot(n[k],v,n[k+2])||1;
    n[k]/=d;n[k+1]=v/d;n[k+2]/=d;
   }
  }
 }
 if(count<500)throw Error('Recheck handgrip boundaries');
 return {...source,p,n};
}
