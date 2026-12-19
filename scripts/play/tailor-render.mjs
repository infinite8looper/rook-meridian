// Shared by the offline review page and the render tests. Keep this
// function self contained so the exported workbook works from file://.
export function shadeConstruction(meshes,show,colors,width,height,S,C,finish){
 const pixels=new Uint8ClampedArray(4*width*height);
 const depth=new Float32Array(width*height);
 const surface=finish?new Uint16Array(width*height):null;
 const xyz=finish?new Float32Array(width*height*3):null;
 for(const [meshIndex,m] of meshes.entries()){
  const color=kind=>Number.parseInt((colors[kind]??colors[m.kind]).slice(1),16);
  const base=color(m.kind),strips=m.strips?.map(color);
  const nails=m.nailFaces?new Set(m.nailFaces):null;
  const points=m.vertices.map(p=>{
   const q=show(p);
   return [q[0],q[1],1/(8000-q[2]),0,0,0];
  });
  for(const tri of m.triangles){
   const a=m.vertices[tri[0]],b=m.vertices[tri[1]],c=m.vertices[tri[2]];
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
   const i=c[0]-a[0],j=c[1]-a[1],k=c[2]-a[2];
   const nx=y*k-z*j,ny=z*i-x*k,nz=x*j-y*i;
   for(const t of tri){
    points[t][3]+=nx;points[t][4]+=ny;points[t][5]+=nz;
   }
  }
  for(const p of points){
   const x=p[3],y=p[4],z=p[5],len=Math.hypot(x,y,z)||1;
   const left=(x*C-z*S)/len,front=(x*S+z*C)/len;
   const key=.46*left+.62*y/len+.635*front;
   const rim=Math.max(0,.85*-left+.32*y/len-.36*front);
   p[3]=p[2]*(.42+.73*Math.max(0,key)+.54*rim**3);
  }
  for(const [i,[ia,ib,ic]] of m.triangles.entries()){
   const rgb=nails?.has(i)?color('nail'):strips?strips[Math.floor((i+(m.stripOffset||0))/(2*m.segments))]:base;
   const a=points[ia],b=points[ib],c=points[ic];
   const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1];
   const det=dx*ey-dy*ex;
   if(det<1e-8)continue;
   const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5));
   const x1=Math.min(width,Math.floor(Math.max(a[0],b[0],c[0])-.5)+1);
   const y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5));
   const y1=Math.min(height,Math.floor(Math.max(a[1],b[1],c[1])-.5)+1);
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const px=x+.5-a[0],py=y+.5-a[1];
    const u=(px*ey-py*ex)/det,v=(py*dx-px*dy)/det,w=1-u-v;
    if(Math.min(u,v,w)<-1e-8)continue;
    const d=w*a[2]+u*b[2]+v*c[2],q=y*width+x;
    if(d<=depth[q])continue;
    depth[q]=d;
    if(finish){
     surface[q]=meshIndex;
     const A=m.vertices[ia],B=m.vertices[ib],D=m.vertices[ic];
     for(let axis=0;axis<3;axis++)xyz[q*3+axis]=(w*a[2]*A[axis]+u*b[2]*B[axis]+v*c[2]*D[axis])/d;
    }
    const t=(w*a[3]+u*b[3]+v*c[3])/d;
    pixels[4*q]=(rgb>>16)*t;pixels[4*q+1]=(rgb>>8&255)*t;
    pixels[4*q+2]=(rgb&255)*t;pixels[4*q+3]=255;
   }
  }
 }
 if(finish)finish(meshes,pixels,surface,xyz,depth,width,height);
 return pixels;
}
