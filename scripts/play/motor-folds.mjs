// Independent orientation audit of the exported facial skin. Record
// the original triangle IDs so repeat failures on one triangle count once.
import {readFileSync} from 'node:fs';
import {crossings} from './cast-crossings.mjs';
function normal(q,a,b,c){
 const x=q[b]-q[a],y=q[b+1]-q[a+1],z=q[b+2]-q[a+2];
 const u=q[c]-q[a],v=q[c+1]-q[a+1],w=q[c+2]-q[a+2];
 return [y*w-z*v,z*u-x*w,x*v-y*u];
}

// Compare the deformed neck with its *own* bones. A rigid skull
// transform alone can flag a correct bend lower down as a reversal.
export function neckAudit(m,material){
 const {xyz,first,second,weight,mesh:{castIndex:idx,p,n}}=m;
 const faces=[];
 for(let j=0;j<idx.length;j+=3){
  const a=3*idx[j],b=3*idx[j+1],c=3*idx[j+2];
  if(Math.abs(xyz[a])>.095||xyz[a+1]>1.542||xyz[a+1]<1.4||xyz[a+2]>.052)continue;
  const part=material(idx[j]);
  if(part!=='head'&&part!=='liner')continue;
  const v=normal(xyz,a,b,c);
  const norm=v[0]**2+v[1]**2+v[2]**2;
  if(!norm)throw Error('Collapsed neck triangle '+j/3);
  faces.push({corners:[a,b,c],v,norm});
 }
 return ()=>{
  let min=Infinity,max=0,alignment=1;
  for(const {corners,v,norm} of faces){
   const [a,b,c]=corners,[x,y,z]=normal(p,a,b,c);
   let area=0;
   for(const j of corners){
    const i=j/3,t=weight[i];
    const f=m.frames[first[i]],g=m.frames[second[i]];
    const dot=r=>x*(r[0]*v[0]+r[1]*v[1]+r[2]*v[2])+
     y*(r[4]*v[0]+r[5]*v[1]+r[6]*v[2])+z*(r[8]*v[0]+r[9]*v[1]+r[10]*v[2]);
    area+=((1-t)*dot(f)+t*dot(g))/(3*norm);
   }
   min=Math.min(min,area);max=Math.max(max,area);
   const u=n[a]+n[b]+n[c],h=n[a+1]+n[b+1]+n[c+1],w=n[a+2]+n[b+2]+n[c+2];
   const length=Math.sqrt((u*u+h*h+w*w)*(x*x+y*y+z*z));
   alignment=Math.min(alignment,length?(x*u+y*h+z*w)/length:0);
  }
  if(!Number.isFinite(min+max+alignment))throw Error('Invalid neck sample');
  return {triangles:faces.length,min,max,alignment};
 };
}

export function faceAudit(m,file){
 const {meta,xyz,mesh:{castIndex:idx,p,n}}=m;
 const bytes=readFileSync(file),start=8+bytes.readUInt32LE(4);
 const material=i=>meta.labels[bytes[start+10*i+9]];
 const mouth=oralAudit(m,material);
 const triangles=[],seen=new Set();
 const neck=m.role==='kade'?neckAudit(m,material):null;
 for(let i=0;i<idx.length;i+=3){
  const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
  if(material(idx[i])!=='head'||xyz[a+1]<1.491||xyz[a+2]<.048)continue;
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
  const [upper,lower,lining,tongue]=mouth();
  return {triangles:triangles.length,min,folds,unique:seen.size,reversedNormals,alignment,dental:[upper,lower],lining,tongue,neck:neck?.()};
 };
}

// Positive winding cannot rule out another surface piercing the lip.
// Test both sets of triangle edges against the opposite surface.
export function oralAudit(m,material){
 const {meta,xyz,mesh:{castIndex:idx,p}}=m;
 const names=['head','mouth-upper','mouth-lower','mouth','mouth-tongue'];
 const layers=Int8Array.from({length:xyz.length/3},(_,i)=>names.indexOf(material(i)));
 const id=i=>layers[i];
 const [x,y,z]=meta.joints['face-13'];
 const triangles=[],vertices=[];
 for(let j=0;j<idx.length;j+=3){
  const i=idx[j],part=id(i);
  if(part<0)continue;
  const t=[i,idx[j+1],idx[j+2]];
  if(!part&&!t.some(k=>Math.abs(xyz[3*k]-x)<.04&&Math.abs(xyz[3*k+1]-y)<.052&&xyz[3*k+2]>z-.065))continue;
  triangles.push(t);
  for(const k of t)vertices[k]??=[0,0,0];
 }
 // The head mesh includes the *inside* of the cheeks and lips, where
 // contact with the teeth is expected. Locate the outer envelope
 // in neutral head space before the actor starts to open their mouth.
 const cells=new Map(),bin=x=>Math.floor(x/.004);
 const bounds=(t,k)=>t.map(i=>bin(xyz[3*i+k]));
 for(const t of triangles)if(!id(t[0])){
  const u=bounds(t,0),v=bounds(t,1);
  for(let i=Math.min(...u);i<=Math.max(...u);i++)for(let j=Math.min(...v);j<=Math.max(...v);j++){
   const key=i+','+j;
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(t);
  }
 }
 function exterior(t){
  const [i,j,k]=t.map(index=>3*index);
  const cx=(xyz[i]+xyz[j]+xyz[k])/3,cy=(xyz[i+1]+xyz[j+1]+xyz[k+1])/3,cz=(xyz[i+2]+xyz[j+2]+xyz[k+2])/3;
  for(const tri of cells.get(bin(cx)+','+bin(cy))){
   if(t===tri)continue;
   const a=3*tri[0],b=3*tri[1],c=3*tri[2];
   if(cz>=xyz[a+2]&&cz>=xyz[b+2]&&cz>=xyz[c+2])continue;
   const x=cx-xyz[a],y=cy-xyz[a+1],u=xyz[b]-xyz[a],v=xyz[b+1]-xyz[a+1],r=xyz[c]-xyz[a],s=xyz[c+1]-xyz[a+1];
   const det=u*s-v*r;
   if(!det)continue;
   const q=(x*s-y*r)/det,h=(u*y-v*x)/det;
   if(q>=0&&h>=0&&q+h<=1&&cz+.000001<(1-q-h)*xyz[a+2]+q*xyz[b+2]+h*xyz[c+2])return false;
  }
  return true;
 }
 const exposed=triangles.filter(t=>id(t[0])||exterior(t));
 const ids=[...new Set(exposed.flat())];
 if(!names.every((_,k)=>ids.some(i=>id(i)===k)))throw Error('Missing oral audit surface');
 const pair=(a,b)=>(id(a.t[0])===0)!==(id(b.t[0])===0);
 return ()=>{
  for(const i of ids)for(let k=0;k<3;k++)vertices[i][k]=1000*p[3*i+k];
  const hits=Array(names.length-1).fill(0);
  crossings({triangles:exposed,vertices},()=>true,pair,(a,b)=>{
   hits[(id(a.t[0])||id(b.t[0]))-1]++;
  });
  return hits;
 };
}
