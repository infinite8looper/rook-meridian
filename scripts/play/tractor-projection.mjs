// Project the same tapered diamonds as the filament shader into DeckRaster.
// Recover the perspective depth and transverse/longitudinal interpolants.
export function projectFilament(surface,quad,color){
 const {width:w,height:h,depth}=surface,pixels=surface.frame.data;
 const [a,b,c,d]=quad.map(({x,y,z})=>[x*w,y*h,1/z]);
 function triangle(u,v,q,sign){
  const ux=u[0],uy=u[1],ax=v[0]-ux,ay=v[1]-uy,bx=q[0]-ux,by=q[1]-uy;
  const det=ax*by-ay*bx;if(Math.abs(det)<1e-7)return;
  const x0=Math.max(0,Math.floor(Math.min(ux,v[0],q[0]))),x1=Math.min(w,Math.max(ux,v[0],q[0]));
  const y0=Math.max(0,Math.floor(Math.min(uy,v[1],q[1]))),y1=Math.min(h,Math.max(uy,v[1],q[1]));
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
   const dx=i+.5-ux,dy=j+.5-uy;
   const l=(dx*by-dy*bx)/det,r=(ax*dy-ay*dx)/det,k=1-l-r;
   if(l<0||r<0||k<0||(sign<0&&r===0))continue;
   const z=k*u[2]+l*v[2]+r*q[2],index=j*w+i;
   if(depth[index]>z||z<=0)continue;
   const edge=r*q[2]/z,along=Math.abs(l*v[2]-k*u[2])/z;
   const t=Math.min(1,Math.max(0,(along-.73)/.23));
   const power=255*Math.exp(-69*edge*edge)*(1-t*t*(3-2*t));
   for(let channel=0;channel<3;channel++)pixels[4*index+channel]+=color[channel]*power;
  }
 }
 triangle(a,c,b,1);triangle(a,c,d,-1);
}
