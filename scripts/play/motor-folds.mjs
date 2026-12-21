// Independent orientation audit of the exported facial skin. Record
// the original triangle IDs so repeat failures on one triangle count once.
import {readFileSync} from 'node:fs';
export function faceAudit(m,file){
 const {meta,xyz,mesh:{castIndex:idx,p,n}}=m;
 const bytes=readFileSync(file),start=8+bytes.readUInt32LE(4);
 const triangles=[],seen=new Set();
 function normal(q,a,b,c){
  const x=q[b]-q[a],y=q[b+1]-q[a+1],z=q[b+2]-q[a+2];
  const u=q[c]-q[a],v=q[c+1]-q[a+1],w=q[c+2]-q[a+2];
  return [y*w-z*v,z*u-x*w,x*v-y*u];
 }
 for(let i=0;i<idx.length;i+=3){
  const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
  if(meta.labels[bytes[start+10*idx[i]+9]]!=='head'||xyz[a+1]<1.491||xyz[a+2]<.048)continue;
  const [x,y,z]=normal(xyz,a,b,c),norm=x*x+y*y+z*z;
  if(!(norm>0))throw Error('Collapsed rest triangle '+i/3);
  triangles.push([a,b,c,x/norm,y/norm,z/norm,i/3]);
 }
 if(!triangles.length)throw Error('Missing facial surface');
 return ()=>{
  const f=m.frames[1];
  let min=Infinity,folds=0,reversedNormals=0,alignment=1;
  for(const [a,b,c,x,y,z,id] of triangles){
   const [u,v,w]=normal(p,a,b,c);
   const ratio=(f[0]*x+f[1]*y+f[2]*z)*u+(f[4]*x+f[5]*y+f[6]*z)*v+(f[8]*x+f[9]*y+f[10]*z)*w;
   // A valid winding can still shade inside out. Compare the final
   // interpolated normal at the centroid to the posed face normal.
   const nx=n[a]+n[b]+n[c],ny=n[a+1]+n[b+1]+n[c+1],nz=n[a+2]+n[b+2]+n[c+2];
   const magnitude=Math.sqrt((nx*nx+ny*ny+nz*nz)*(u*u+v*v+w*w));
   const dot=magnitude?(nx*u+ny*v+nz*w)/magnitude:0;
   if(!Number.isFinite(magnitude))throw Error('Nonfinite shading normal on face '+id);
   if(dot<=0)reversedNormals++;
   alignment=Math.min(alignment,dot);
   min=Math.min(min,ratio);
   if(ratio<=0){folds++;seen.add(id)}
  }
  if(!Number.isFinite(min))throw Error('Nonfinite face projection');
  return {triangles:triangles.length,min,folds,unique:seen.size,reversedNormals,alignment};
 };
}
