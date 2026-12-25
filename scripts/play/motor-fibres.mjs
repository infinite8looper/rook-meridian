import {hangarAir} from './motor-lens.mjs';
import {apronLight} from './motor-light.mjs';

// Keep the material-ID passes on the native sample grid. Only the
// final shot resolves fine hair separately against the opaque scene.
export function filmLight(samples=1){
 const layers=[];
 return {
  illuminate(room,actors,faces){
   layers.length=0;
   apronLight(room,actors,faces);
   for(let i=faces.length-1;i>=0;i--)if(faces[i].fibres)layers.push(...faces.splice(i,1));
  },
  optics(room,raster){
   hangarAir(room,raster);
   for(const draw of layers)resolveHair(draw,room.camera,raster,samples);
  }
 };
}

// Render the fine geometry through the shot's lens at three samples
// per axis. Only allocate the projected bounding rectangle. Axes are
// shifted by multiples of the forward vector to move the lens centre.
export function resolveHair(draw,cam,r,samples=1){
 const {p}=draw.obj.m;
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const relative=draw.pos.map((a,k)=>a-cam.eye[k]);
 const offset=cam.basis.map(a=>dot(a,relative));
 const [u,v,d]=cam.basis.map(a=>draw.basis.map((b,k)=>dot(a,b)*draw.scale[k]));
 const {width:w,height:h,sx,sy}=r;
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(let i=0;i<p.length;i+=3){
  const x=p[i],y=p[i+1],z=p[i+2];
  const depth=d[0]*x+d[1]*y+d[2]*z+offset[2];
  if(depth<=.15){left=top=0;right=w;bottom=h;break}
  const a=w/2+sx*(u[0]*x+u[1]*y+u[2]*z+offset[0])/depth;
  const b=h/2-sy*(v[0]*x+v[1]*y+v[2]*z+offset[1])/depth;
  left=Math.min(left,a);right=Math.max(right,a);top=Math.min(top,b);bottom=Math.max(bottom,b);
 }
 // Integrate a half-pixel footprint in final film units. The native
 // and 2x passes must not change the apparent width of the highlights.
 const rate=3,sigma=.5*rate*samples,radius=4*samples;
 const pad=Math.ceil(radius/rate);
 left=Math.max(0,Math.floor(left)-pad);right=Math.min(w,Math.ceil(right)+pad);
 top=Math.max(0,Math.floor(top)-pad);bottom=Math.min(h,Math.ceil(bottom)+pad);
 if(right<=left||bottom<=top)return;
 const width=(right-left)*rate,height=(bottom-top)*rate;
 const shift=[(w-left-right)/(2*sx),(top+bottom-h)/(2*sy),0];
 const basis=cam.basis.map((a,k)=>a.map((value,j)=>value+shift[k]*cam.basis[2][j]));
 const data=new Uint8ClampedArray(width*height*4),depth=new Float32Array(width*height);
 const patch=Object.assign(Object.create(r),{width,height,depth,sx:sx*rate,sy:sy*rate,frame:{data}});
 patch.mesh(draw,{...cam,basis});
 const weights=Float64Array.from({length:2*radius+1},(_,i)=>Math.exp(-.5*((i-radius)/sigma)**2));
 const norm=weights.reduce((a,b)=>a+b)**2;
 // Weight only strands in front of the receiving pixel. Leave the
 // missing mass on the opaque surface, including at the frame edges.
 const rgba=r.frame.data;
 for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
  const i=y*w+x,bg=r.depth[i];
  const cx=(x-left)*rate+1,cy=(y-top)*rate+1;
  let red=0,green=0,blue=0,coverage=0;
  const start=Math.max(-cx,-radius),end=Math.min(radius,width-1-cx);
  for(let a=Math.max(-cy,-radius);a<=radius&&cy+a<height;a++){
   const row=(cy+a)*width+cx;
   for(let b=start;b<=end;b++){
    const q=row+b;
    if(depth[q]<=bg)continue;
    const weight=weights[radius+a]*weights[radius+b];
    red+=weight*data[4*q];green+=weight*data[4*q+1];blue+=weight*data[4*q+2];coverage+=weight;
   }
  }
  if(coverage){
   rgba[4*i]=(red+rgba[4*i]*(norm-coverage))/norm;
   rgba[4*i+1]=(green+rgba[4*i+1]*(norm-coverage))/norm;
   rgba[4*i+2]=(blue+rgba[4*i+2]*(norm-coverage))/norm;
  }
 }
}
