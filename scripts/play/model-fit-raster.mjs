// The same triangle and texture sampler runs in the comparison tool and in
// the offline measurements. Orthographic projection keeps scale fixed at all angles.
export function raster(mesh,atlas,camera,layer=null,light=true){
 const {width:w,height:h,yaw=0,pitch=0,scale,offset=[0,0],pivot=[0,0,0],distance=0}=camera;
 const frame=new Uint8ClampedArray(w*h*4),depth=new Float32Array(w*h).fill(-Infinity);
 const ids=new Int32Array(w*h).fill(-1);
 const a=yaw*Math.PI/180,b=pitch*Math.PI/180;
 const sa=Math.sin(a),ca=Math.cos(a),sb=Math.sin(b),cb=Math.cos(b);
 const {p,n,c,e,uv}=mesh;
 const points=new Float64Array(p.length);
 for(let j=0;j<p.length;j+=3){
  const x=p[j]-pivot[0],y=p[j+1]-pivot[1],z=p[j+2]-pivot[2];
  const forward=z*ca-x*sa,d=y*sb-forward*cb;
  const ratio=distance?distance/(distance-d):1;
  points[j]=w*.5+offset[0]+(x*ca+z*sa)*scale*ratio;
  points[j+1]=h*.5+offset[1]-(y*cb+forward*sb)*scale*ratio;
  points[j+2]=d;
 }
 const ranges=layer?mesh.layers[layer]:[[0,p.length/9]];
 for(const [first,end] of ranges)for(let i=first*9;i<end*9;i+=9){
  const x=points[i],y=points[i+1],z=points[i+2];
  const ax=points[i+3]-x,ay=points[i+4]-y,az=points[i+5]-z;
  const bx=points[i+6]-x,by=points[i+7]-y,bz=points[i+8]-z;
  const det=ax*by-ay*bx;
  if(Math.abs(det)<1e-8)continue;
  const x0=Math.max(0,Math.ceil(x+Math.min(0,ax,bx)-.5)),x1=Math.min(w-1,Math.floor(x+Math.max(0,ax,bx)-.5));
  const y0=Math.max(0,Math.ceil(y+Math.min(0,ay,by)-.5)),y1=Math.min(h-1,Math.floor(y+Math.max(0,ay,by)-.5));
  if(x1<x0||y1<y0)continue;
  const j=i*2/3,tex=atlas&&uv?.[j]>=0&&uv[j+2]>=0&&uv[j+4]>=0;
  const nz=n[i+2]*ca-n[i]*sa,nx=n[i]*ca+n[i+2]*sa,ny=n[i+1]*cb+nz*sb;
  const normal=n[i+1]*sb-nz*cb,lum=Math.max(0,-.38*nx+.63*ny+.66*normal);
  const glow=Math.max(0,e[i/3]||0),shade=light?.57+.51*lum+.27*Math.pow(lum,16)+glow*.73:1;
  for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){
   const dx=px+.5-x,dy=py+.5-y,u=(dx*by-dy*bx)/det,v=(dy*ax-dx*ay)/det;
   if(u<0||v<0||u+v>1)continue;
   const at=px+py*w,dist=z+az*u+bz*v;
   if(dist<=depth[at])continue;
   depth[at]=dist;ids[at]=i/9;
   const l=1-u-v;
   let col;
   if(tex){
    const tx=Math.max(0,Math.min(atlas.w-1.001,(uv[j]*l+uv[j+2]*u+uv[j+4]*v)*atlas.w-.5));
    const ty=Math.max(0,Math.min(atlas.h-1.001,(uv[j+1]*l+uv[j+3]*u+uv[j+5]*v)*atlas.h-.5));
    const k=4*(Math.floor(ty)*atlas.w+Math.floor(tx)),f=tx%1,g=ty%1,step=4*atlas.w;
    const t=atlas.pixels;
    for(let q=0;q<3;q++){
     const base=k+q;
     col=(t[base]*(1-f)+t[base+4]*f)*(1-g)+(t[base+step]*(1-f)+t[base+step+4]*f)*g;
     frame[at*4+q]=shade*col;
    }
   }else for(let q=0;q<3;q++)frame[at*4+q]=255*shade*(l*c[i+q]+u*c[i+3+q]+v*c[i+6+q]);
   frame[at*4+3]=255;
  }
 }
 return {frame,ids,depth};
}
