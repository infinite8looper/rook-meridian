// Project the actual triangles onto a rectangular orthographic light map.
// Larger z is nearer to the source. u and v are in pixels.
export function motorDepth(p,idx,width,u,v,z,depth){
 depth.fill(-Infinity);
 for(let j=0;j<idx.length;j+=3){
  const a=idx[j],b=idx[j+1],d=idx[j+2];
  if(p&&p[3*a+1]<.70)continue;
  const x=u[a],h=v[a],bx=u[b]-x,by=v[b]-h,dx=u[d]-x,dy=v[d]-h;
  const left=Math.max(0,Math.ceil(Math.min(x,u[b],u[d]))),right=Math.min(width-1,Math.floor(Math.max(x,u[b],u[d])));
  if(left>right)continue;
  const top=Math.max(0,Math.ceil(Math.min(h,v[b],v[d]))),bottom=Math.min(depth.length/width-1,Math.floor(Math.max(h,v[b],v[d])));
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
}
