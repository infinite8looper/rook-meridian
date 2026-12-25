// The subdivisions colour a cheek without changing its geometry. Compute
// normals on the original moving surface first. Every midpoint receives
// the same interpolation as the paint sample at that point.
import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';

export function sourceSurface(file){
 const path=file.replace(/\.bin$/,'.surface.json');
 if(path===file||!existsSync(path))return null;
 const {surface,parents,sha256}=JSON.parse(readFileSync(path));
 if(createHash('sha256').update(readFileSync(file)).digest('hex')!==sha256)
  throw Error('Shading topology from a different cast export');
 const faces=Uint32Array.from(surface,i=>3*i);
 const split=Uint32Array.from(parents,i=>3*i);
 // Keep the accumulated normals at the neck seam. Only the vertices
 // touched by a split need the coarser lighting surface.
 const changed=new Set(split);
 const base=Uint32Array.from(new Set(faces).intersection(changed));
 const local=new Float32Array(3*(1+surface.reduce((a,b)=>Math.max(a,b),0)));
 return function shade(p,n){
  local.fill(0);
  for(let j=0;j<faces.length;j+=3){
   const a=faces[j],b=faces[j+1],c=faces[j+2];
   const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
   const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
   const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
   local[a]+=nx;local[b]+=nx;local[c]+=nx;
   local[a+1]+=ny;local[b+1]+=ny;local[c+1]+=ny;
   local[a+2]+=nz;local[b+2]+=nz;local[c+2]+=nz;
  }
  for(const a of base){
   const length=Math.hypot(local[a],local[a+1],local[a+2])||1;
   for(let k=0;k<3;k++)n[a+k]=local[a+k]/length;
  }
  // Do not normalize halfway through a chain of midpoint splits.
  // The renderer normalizes after the last interpolation.
  for(let j=0;j<split.length;j+=3){
   const a=split[j],b=split[j+1],c=split[j+2];
   for(let k=0;k<3;k++)n[a+k]=.5*(n[b+k]+n[c+k]);
  }
 };
}
