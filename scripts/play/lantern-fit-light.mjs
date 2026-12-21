// Soft occlusion from the shared depth image. Each neighbour represents
// an occupied distance along the sample's own camera ray. Reject gaps
// across the window and near/far planes so there is no black halo.
export function expose(scene,n){
 const {depth,pixels,f}=scene,W=1672*n,H=941*n;
 const offsets=Array.from({length:28},(_,i)=>{
  const radius=(2+28*((i+.5)/28)**1.6)*n,a=i*2.399963;
  return [Math.round(radius*Math.cos(a)),Math.round(radius*Math.sin(a)),radius/f];
 });
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const j=x+W*y,z=1/depth[j],dx=x/W-.5,dy=y/H-.5;
  let shade=0;
  if(z<5)for(const [u,v,r] of offsets){
   if(x+u<0||x+u>=W||y+v<0||y+v>=H)continue;
   const delta=z-1/depth[j+u+v*W];
   if(delta>.002&&delta<.183)shade+=Math.min(.65,delta/(r*z+.001))*(1-delta/.183);
  }
  const xx=(x/n-978)/218,yy=(y/n-150)/113;
  const glow=17*Math.exp(-xx*xx-yy*yy);
  const vignette=1-.67*(dx*dx+.41*dy*dy);
  const light=vignette*(1-.041*shade)*(z>3.7&&z<8?.62:z<2.43?.77:1);
  for(let k=0;k<3;k++){
   const i=4*j+k,c=pixels[i];
   const q=c/255;
   pixels[i]=c*light*(.75+.29*q)*[1.05,.974,.91][k]+glow*[1,.57,.25][k]+2;
  }
 }
}

// Reconstruct the points of the trouser surface from visible triangles.
// The warp and weft, seams and wear use undeformed fabric millimetres.
export function knee(scene,n,model,project,world,data){
 const {depth,pixels}=scene,W=1672*n,H=941*n;
 const {meta,mesh:{p,castIndex:idx},xyz}=model,base=8+data.readUInt32LE(4);
 const points=new Map(),painted=new Set();
 function point(i){
  if(points.has(i))return points.get(i);
  const j=i*3,r=project(world([p[j],p[j+1],p[j+2]]));
  const v=[r[0]*n,r[1]*n,1000/(8000-r[2]),xyz[j]*1000,xyz[j+1]*1000,xyz[j+2]*1000];
  points.set(i,v);return v;
 }
 const {min,max,atan2,sin,cos,exp,floor}=Math;
 for(let i=0;i<idx.length;i+=3){
  const id=idx[i];
  if(meta.labels[data[base+10*id+9]]!=='trousers'||xyz[3*id]<0)continue;
  const a=point(id),b=point(idx[i+1]),c=point(idx[i+2]);
  const x0=max(0,floor(min(a[0],b[0],c[0]))),x1=min(W-1,max(a[0],b[0],c[0]));
  const y0=max(0,floor(min(a[1],b[1],c[1]))),y1=min(H-1,max(a[1],b[1],c[1]));
  const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1];
  const det=dx*ey-ex*dy;
  if(Math.abs(det)<1e-6)continue;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const j=y*W+x;
   if(painted.has(j))continue;
   const sx=x+.5-a[0],sy=y+.5-a[1],u=(sx*ey-sy*ex)/det,v=(sy*dx-sx*dy)/det;
   if(u<0||v<0||u+v>1)continue;
   const z0=(1-u-v)*a[2],z1=u*b[2],z2=v*c[2],d=z0+z1+z2;
   if(Math.abs(depth[j]-d)>.00021)continue;
   painted.add(j);
   const lerp=k=>(a[k]*z0+b[k]*z1+c[k]*z2)/d;
   const Y=lerp(4),t=atan2(lerp(3)-125,lerp(5)+16),U=72*t+1.5*sin(Y*.042);
   const fold=Y+21*cos(t*1.2)+6*sin(3*t+Y*.035);
   const seam=U-65+2*sin(Y*.03);
   const band=fold-555;
   const bell=t=>exp(-t*t);
   const grain=sin(43*floor(U*1.18)+133*floor(Y*1.28))*11429;
   const weave=.067*sin(3.9*U+1.35*Y)+.055*cos(3.14*Y-U)+.22*(grain-floor(grain)-.5);
   const pleats=(.105*sin(fold*.25)+.16*cos(fold*.136)+.06*sin(fold*.42))*bell((Y-538)/115);
   let light=.825+weave+pleats-.36*bell(seam/4)+.35*bell((seam+4)/2);
   light+=.36*bell((seam-5)/.94)*max(0,sin(Y*1.57))-.32*bell(band/2.7)+.28*bell((band-3)/2);
   light+=.47*bell((band-6)*.88)*max(0,cos(1.14*U));
   for(let k=0;k<3;k++)pixels[4*j+k]*=light;
  }
 }
 return painted.size;
}
