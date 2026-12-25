// Groom tools only. Supply the individual actor's measured surface,
// curves, thickness, colour and shading at the call site.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=p=>{
 const length=Math.hypot(...p);
 if(length<1e-9)throw Error('Collapsed hair section');
 return p.map(v=>v/length);
};
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];

export function depthField(mesh,accept=()=>true){
 const buckets=new Map();
 const bin=x=>Math.floor(x/4);
 const key=(x,y)=>x+65536*y;
 for(const tri of mesh.triangles){
  const [a,b,c]=tri.map(i=>mesh.vertices[i]);
  if(!accept(a)&&!accept(b)&&!accept(c))continue;
  const u=b[0]-a[0],v=b[1]-a[1],p=c[0]-a[0],q=c[1]-a[1];
  const det=u*q-p*v;
  if(Math.abs(det)<1e-10)continue;
  const surface={a,b,c,u,v,p,q,det};
  for(let i=bin(Math.min(a[0],b[0],c[0]));i<=bin(Math.max(a[0],b[0],c[0]));i++)
   for(let j=bin(Math.min(a[1],b[1],c[1]));j<=bin(Math.max(a[1],b[1],c[1]));j++){
    const id=key(i,j);
    if(!buckets.has(id))buckets.set(id,[]);
    buckets.get(id).push(surface);
   }
 }
 return (x,y)=>{
  let z=-Infinity;
  for(const {a,b,c,u,v,p,q,det} of buckets.get(key(bin(x),bin(y)))||[]){
   const l=((x-a[0])*q-(y-a[1])*p)/det,r=((y-a[1])*u-(x-a[0])*v)/det;
   if(l>=-1e-8&&r>=-1e-8&&l+r<1.00000001)z=Math.max(z,a[2]+(b[2]-a[2])*l+(c[2]-a[2])*r);
  }
  return z;
 };
}

export function strand(name,kind,path,size,tone){
 const vertices=[],triangles=[];
 let axis;
 for(let i=0;i<path.length;i++){
  const p=path[i],prev=path[Math.max(0,i-1)],next=path[Math.min(i+1,path.length-1)];
  const t=unit(next.map((v,j)=>v-prev[j]));
  if(!axis||Math.abs(dot(t,axis))>.998)axis=Math.abs(t[2])<.85?[0,0,1]:[1,0,0];
  const side=unit(cross(t,axis));
  axis=unit(cross(side,t));
  const v=i/(path.length-1),r=size*(.11+.89*(1-v**2.8))*(.64+.36*Math.min(1,v*6));
  for(let j=0;j<3;j++){
   const theta=2*Math.PI*j/3,s=Math.sin(theta)*r,c=Math.cos(theta)*r;
   vertices.push(p.map((x,k)=>x+axis[k]*c+side[k]*s));
   if(i){
    const a=i*3+j,b=i*3+(j+1)%3;
    triangles.push([a-3,b-3,a],[a,b-3,b]);
   }
  }
 }
 return {name,kind,layer:'hair',tone,vertices,triangles,fibre:true,round:true};
}

// Reconstruct the centreline of one strand. Interpolate adjacent unit
// tangents in the fitted frame. The renderer supplies xyz after the
// perspective divide, even when multiple curls cross a single pixel.
export function strandAxes(mesh){
 const pts=mesh.vertices.filter((_,i)=>i%3===1);
 const vector=(p,q)=>q.map((v,i)=>v-p[i]);
 const axis=pts.map((p,i)=>{
  const d=vector(pts[Math.max(0,i-1)],pts[Math.min(pts.length-1,i+1)]);
  const length=Math.hypot(...d)||1;
  return d.map(x=>x/length);
 });
 return pts.slice(1).map((end,i)=>{
  const p=pts[i],d=vector(p,end);
  const scale=1/(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]||1);
  return {p,d,scale,start:axis[i],delta:vector(axis[i],axis[i+1])};
 });
}
export function strandLight(axes,x,y,z,S,C,out){
 let best=Infinity,t=0,index=0;
 for(let i=0;i<axes.length;i++){
  const {p,d,scale}=axes[i];
  const dx=x-p[0],dy=y-p[1],dz=z-p[2];
  const u=Math.max(0,Math.min(1,(dx*d[0]+dy*d[1]+dz*d[2])*scale));
  const dist=(dx-u*d[0])**2+(dy-u*d[1])**2+(dz-u*d[2])**2;
  if(dist<best){best=dist;t=u;index=i}
 }
 const {start,delta}=axes[index];
 const a=start[0]+delta[0]*t,b=start[1]+delta[1]*t,c=start[2]+delta[2]*t;
 const len=Math.sqrt(a*a+b*b+c*c)||1;
 // Half-vector of the viewer and the fitting lamp, whose position is
 // fixed in the turntable camera. A wide secondary lobe is warmer.
 const h=(.254*(a*C-c*S)+.343*b+.905*(a*S+c*C))/len;
 out[0]=Math.exp(-42*(h-.085)**2);
 out[1]=Math.exp(-11*(h+.225)**2);
 out[2]=(index+t)/axes.length;
}

// Perspective depth lookup from inside a head. Project each triangle
// onto the relevant cube faces. Interpolate inverse distance to keep
// strand attachments on the actual polygon through each direction.
export function radialField(mesh,origin,radii){
 const local=mesh.vertices.map(p=>p.map((x,j)=>(x-origin[j])/radii[j]));
 const faces=[];
 for(let i=0;i<6;i++){
  const axis=i%3,s=i<3?1:-1;
  const vertices=local.map(p=>{
   const d=s*p[axis];
   if(d<.08)return null;
   return [128*p[(axis+1)%3]/d,128*p[(axis+2)%3]/d,1/d];
  });
  const triangles=mesh.triangles.filter(t=>t.every(j=>vertices[j])&&t.some(j=>{
   const [x,y]=vertices[j];
   return Math.max(Math.abs(x),Math.abs(y))<=150;
  }));
  faces.push(depthField({vertices,triangles}));
 }
 return dir=>{
  const q=dir.map(Math.abs),t=Math.max(...q),j=q.indexOf(t);
  const value=faces[dir[j]<0?j+3:j](128*dir[(j+1)%3]/t,128*dir[(j+2)%3]/t);
  if(!Number.isFinite(value))throw Error('Open section in radial surface at '+dir);
  return 1/(value*t);
 };
}
