// Use the reviewed 08 patient surface. The original standing mesh stays
// in millimetres until the pigments have been sampled in its own frame.
import {readStanding} from './patient-standing-render.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {patientFinish} from './patient-material.mjs';

export function patientHead(site){
 const {model,views}=readStanding(site);
 const meshes=model.filter(m=>m.layer==='base'||m.layer==='hair');
 const sheets=readShirtArt(site,['face']);
 const size=meshes.reduce((n,m)=>n+m.vertices.length,0);
 const coords=new Float32Array(3*size),depth=new Float32Array(size),ids=new Uint16Array(size);
 const pixels=new Uint8ClampedArray(4*size),indices=[];
 let base=0;
 for(const [i,m] of meshes.entries()){
  const cut=([x,y])=>y<1425||y<1460&&Math.abs(x)>76;
  for(const [j,p] of m.vertices.entries()){
   const k=base+j;
   if(cut(p))continue;
   coords.set(p,3*k);depth[k]=1/8000;ids[k]=i;
   pixels[4*k]=m.kind==='body'?116:m.kind==='eye'?153:52;
  }
  for(const [a,b,c] of m.triangles)if(depth[base+a]&&depth[base+b]&&depth[base+c])
   indices.push(base+a,base+b,base+c);
  base+=m.vertices.length;
 }
 patientFinish(meshes,pixels,ids,coords,depth,size,1,sheets,views,true,1,0);
 const p=new Float32Array(3*size),c=new Float32Array(p.length),n=new Float32Array(p.length);
 for(let i=0;i<size;i++)if(depth[i]){
  const j=3*i;
  for(let k=0;k<3;k++){
   c[j+k]=pixels[4*i+k]/255;
   p[j+k]=(coords[j+k]-(k===1?1600:0))*.001;
  }
 }
 // Seat the occiput on the flat centre of the actual 24-sided pillow.
 // Keep skin rigid and compress only loose strands below the contact.
 let low=Infinity;
 for(let i=0;i<meshes[0].vertices.length;i++){
  if(!depth[i])continue;
  const j=3*i;
  if((p[j]/.110)**2+((.017-p[j+1])/.100)**2<1)low=Math.min(low,p[j+2]);
 }
 if(!(low>-.125&&low<-.045))throw Error('Unexpected occiput height');
 for(let i=0;i<size;i++){
  if(!depth[i])continue;
  const j=3*i;
  if(meshes[ids[i]].layer==='hair'&&p[j+2]<low+.007){
   p[j+2]=low+.007*Math.exp((p[j+2]-low-.007)/.007);
  }
 }
 // Area-weighted shading without welding the hair into skin.
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i]*3,b=indices[i+1]*3,d=indices[i+2]*3;
  const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2];
  const x=p[d]-p[a],y=p[d+1]-p[a+1],z=p[d+2]-p[a+2];
  for(const k of [a,b,d]){
   n[k]+=v*z-w*y;n[k+1]+=w*x-u*z;n[k+2]+=u*y-v*x;
  }
 }
 for(let i=0;i<p.length;i+=3){
  const len=Math.hypot(n[i],n[i+1],n[i+2])||1;
  for(let k=0;k<3;k++)n[i+k]/=len;
 }
 return {p,n,c,low,e:new Float32Array(size),castIndex:Uint32Array.from(indices),castRevision:1};
}
