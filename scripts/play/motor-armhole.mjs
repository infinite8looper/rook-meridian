// Kade 19, close-up wardrobe. Coordinates are metres in the neutral
// pattern. Separate the covered upper arm from the coat before fitting
// the folds. The chest, upper arm and armour have independent frames.
import {crossings} from './cast-crossings.mjs';

const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const place=(f,k,x,y,z)=>x*f[k]+y*f[k+1]+z*f[k+2]+f[k+3];

// Relax distances, with mobility tapering to zero at the edge of the
// patch. Each seek starts from the current skinned pose. Iteration order
// is fixed so the worker rendering a frame never needs its predecessor.
function relax(p,edges,passes,min,max){
 for(let it=0;it<passes;it++)for(const [a,b,l,wa,wb] of edges){
  const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
  const d=Math.sqrt(x*x+y*y+z*z);
  if(d<1e-8||d<max*l&&d>min*l)continue;
  const scale=(d-(d>l?max:min)*l)/d/Math.max(.25,wa+wb);
  p[a]+=wa*scale*x;p[a+1]+=wa*scale*y;p[a+2]+=wa*scale*z;
  p[b]-=wb*scale*x;p[b+1]-=wb*scale*y;p[b+2]-=wb*scale*z;
 }
}

function edge(xyz,a,b,wa,wb){
 const i=3*a,j=3*b;
 return [i,j,Math.hypot(xyz[i]-xyz[j],xyz[i+1]-xyz[j+1],xyz[i+2]-xyz[j+2]),wa,wb];
}

function tissue({xyz,mesh,first,second},part){
 const nodes=new Map(),verts=[],faces=[],edges=[];
 const inside=i=>xyz[3*i]>.05&&xyz[3*i+1]>1.19&&xyz[3*i+1]<1.44&&part(i)==='liner';
 const ix=mesh.castIndex;
 for(let k=0;k<ix.length;k+=3){
  const a=ix[k],b=ix[k+1],c=ix[k+2];
  if(!inside(a)||!inside(b)||!inside(c))continue;
  for(const i of [a,b,c])if(!nodes.has(i)){
   const j=i*3,x=xyz[j],y=xyz[j+1];
   const mobility=smooth((x-.065)/.05)*smooth((y-1.210)/.060)*smooth((1.42-y)/.07);
   nodes.set(i,{id:nodes.size,mobility});
   // A horizontal section just below the armpit separates the rib
   // cage (up to 130 mm) and arm (from 134 mm). Ease back into
   // the original shoulder weights before the two surfaces join.
   if(y<1.193||y>1.310||second[i]!==8)continue;
   const r=.65*smooth((1.31-y)/.046)*smooth((y-1.193)/.035);
   verts.push([j,first[i],smooth((x-.132)/.036+.5),r]);
  }
  faces.push([nodes.get(a).id,nodes.get(b).id,nodes.get(c).id]);
  // Adjacent triangles run the other way on their common edge.
  for(const [u,v] of [[a,b],[b,c],[c,a]])if(u<v){
   const e=edge(xyz,u,v,nodes.get(u).mobility,nodes.get(v).mobility);
   if(e[2]>.002)edges.push(e);
  }
 }
 // The upper back follows the scapula as the elbow comes in.
 // Leave the sleeve side and the neckline of the lining undisturbed.
 const scapula=[];
 for(let i=0;i<xyz.length/3;i++){
  const j=i*3,x=xyz[j],y=xyz[j+1],z=xyz[j+2];
  if(x<.04||z>-.015||y<1.26||y>1.468||part(i)!=='liner')continue;
  const t=smooth((x-.047)/.044)*smooth((.194-x)/.045)*smooth((-z-.016)/.044)*
   smooth((y-1.303)/.078)*smooth((1.468-y)/.039);
  // Leave a small allowance under the two rear seams throughout
  // the roll. One follows the yoke, the other follows the humerus.
  const yoke=smooth((x-.047)/.044)*smooth((.224-x)/.035)*smooth((-z-.016)/.025)*
   smooth((y-1.330)/.040)*smooth((1.468-y)/.039);
  const inner=smooth((x-.102)/.041)*smooth((.185-x)/.025)*smooth((-z-.03)/.030)*
   smooth((y-1.26)/.046)*smooth((1.353-y)/.038);
  if(t||yoke||inner)scapula.push([j,t,yoke,inner]);
 }
 const ids=[...nodes.keys()];
 // Edge lengths alone allow two triangles to hinge back onto each
 // other. Limit compression between their opposite corners along
 // the rear axillary fold. Leave the front and collar free to slide.
 const opposite=new Map(),spans=[];
 for(const face of faces)for(let k=0;k<3;k++){
  const [a,b,c]=[0,1,2].map(j=>ids[face[(k+j)%3]]);
  const key=Math.min(a,b)*xyz.length+Math.max(a,b);
  const d=opposite.get(key);
  if(d===undefined){opposite.set(key,c);continue}
  const x=(xyz[3*c]+xyz[3*d])/2,y=(xyz[3*c+1]+xyz[3*d+1])/2,z=(xyz[3*c+2]+xyz[3*d+2])/2;
  if(x<.105||x>.17||y<1.21||y>1.375||z>-.02)continue;
  spans.push(edge(xyz,c,d,nodes.get(c).mobility,nodes.get(d).mobility));
 }
 const arm=edges.filter(([a,b])=>Math.min(xyz[a],xyz[b])>.133&&Math.max(xyz[a+1],xyz[b+1])<1.305);
 if(!arm.length)throw Error('Missing covered upper arm');
 function inspect(p){
  const vertices=ids.map(i=>[p[3*i],p[3*i+1],p[3*i+2]]);
  const {hits}=crossings({vertices,triangles:faces},()=>true);
  const strain=arm.map(([a,b,l])=>Math.abs(Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2])/l-1));
  strain.sort((a,b)=>a-b);
  return {faces:faces.length,crossings:hits.length,edges:arm.length,spans:spans.length,
   p95:strain[Math.floor(.95*strain.length)],maximum:strain.at(-1)};
 }
 function fit(p,f,pull){
  for(const [j,key,v,r] of verts){
   const x=xyz[j],y=xyz[j+1],z=xyz[j+2];
   for(let k=0;k<3;k++){
    const a=place(f[key],4*k,x,y,z),b=place(f[8],4*k,x,y,z);
    p[j+k]+=r*((1-v)*a+v*b-p[j+k]);
   }
  }
  for(let it=0;it<25;it++){
   relax(p,spans,1,.75,Infinity);
   relax(p,edges,1,.90,1.14);
  }
  for(const [j,t,yoke,inner] of scapula)for(let k=0;k<3;k++){
   p[j+k]+=t*(.012-.010*pull)*f[65][4*k+2];
   p[j+k]+=.003*yoke*f[65][4*k+2]+.002*inner*f[8][4*k+2];
  }
 }
 return {fit,inspect};
}

function coatEdges({xyz,meta,mesh},part){
 const mobility=new Map(),seen=new Set(),edges=[];
 for(let i=0;i<meta.vertices;i++){
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(x<.04||y<1.15||y>1.48||part(i)!=='jacket')continue;
  // Keep both the zipper and the back seam out of the stretched patch.
  const a=smooth((x-.053)/.05)*smooth((y-1.210)/.072)*smooth((1.45-y)/.054);
  mobility.set(i,a*smooth((y-1.275)/.039)*smooth((.097-z)/.042)*smooth((z+.113)/.031));
 }
 const ix=mesh.castIndex;
 for(let t=0;t<ix.length;t+=3){
  if(!mobility.has(ix[t])&&!mobility.has(ix[t+1])&&!mobility.has(ix[t+2]))continue;
  for(let k=0;k<3;k++){
   const a=ix[t+k],b=ix[t+(k+1)%3],code=Math.min(a,b)*meta.vertices+Math.max(a,b);
   if(seen.has(code))continue;
   seen.add(code);
   const wa=mobility.get(a)||0,wb=mobility.get(b)||0;
   if(wa+wb<1e-5)continue;
   const e=edge(xyz,a,b,wa,wb);
   if(e[2]>1e-7)edges.push(e);
  }
 }
 return edges;
}

export function fitArmhole(m,part,sleeve){
 const {xyz,mesh,meta}=m;
 const lining=tissue(m,part),edges=coatEdges(m,part),front=[],rear=[];
 for(const i of sleeve){
  const j=i*3,x=xyz[j],y=xyz[j+1],z=xyz[j+2];
  if(x<.10||y<1.2)continue;
  // Re-centre the rear meridian within Kade's own right twill chart.
  // The original cylindrical mapping faded to plain colour here.
  if(z<-.042&&mesh.uv[2*i]>=0){
   const strength=smooth((-z-.042)/.026)*smooth((y-1.2)/.064);
   const centre=.176-.11*(y-1.33);
   const u=.873+.031*Math.atan2(x-centre,-z-.025);
   mesh.uv[2*i]+=strength*(u-mesh.uv[2*i]);
   mesh.e[i]+=strength*(-1.25-mesh.e[i]);
  }
  const edge=smooth((.184-x)/.045)*smooth((y-1.314)/.033)*smooth((1.415-y)/.068);
  const t=edge*(.095+.21*smooth(-z/.062));
  const wave=smooth((y-1.249)/.05)*smooth((1.416-y)/.056)*smooth((-z-.031)/.036);
  // The turned-back cloth gathers behind the triceps on flexion.
  const tuck=smooth((x-.126)/.032)*smooth((-z-.029)/.035)*smooth((y-1.25)/.046)*smooth((1.391-y)/.046);
  const inside=smooth((.177-x)/.033)*smooth((1.36-y)/.055);
  if(t||wave||tuck)rear.push([j,t,wave,smooth((x-.17)/.030),tuck,inside]);
 }
 for(let i=0;i<meta.vertices;i++){
  const j=3*i,x=xyz[j],y=xyz[j+1],z=xyz[j+2];
  if(y<1.22||y>1.47||x<.026||part(i)!=='jacket')continue;
  const seam=smooth((.101-z)/.076)*smooth((z+.062)/.077);
  const frontCap=smooth((y-1.313)/.037)*smooth((1.412-y)/.055);
  const draw=.59*seam*smooth((x-.069)/.072)*frontCap;
  const back=smooth((-.013-z)/.06);
  const cap=smooth((y-1.266)/.066)*smooth((1.450-y)/.057);
  const wall=cap*smooth((x-.082)/.068)*smooth((.070-z)/.070);
  const out=wall*smooth((y-1.3)/.042)*smooth((1.383-y)/.038);
  const ease=smooth((y-1.315)/.050)*smooth((1.415-y)/.066)*back*smooth((x-.006)/.063)*smooth((.162-x)/.050);
  const top=smooth((y-1.372)/.055)*smooth((1.469-y)/.031)*smooth((.140-x)/.032)*back;
  if(draw||wall||ease||top)front.push([j,draw,out,wall,ease,top]);
 }
 const previous=m.flexSleeve;
 m.armholeCheck=()=>lining.inspect(mesh.p);
 m.flexSleeve=(p,f)=>{
  previous(p,f);
  // The two patterns share one shoulder notch. Measure separation of
  // its projections on the upper arm and spine. Take up the slack only
  // as those points part, letting the cloth settle on the return.
  const upper=f[8],chest=f[65];
  const notch=(frame,k)=>place(frame,k,.147,1.32,-.02);
  const gap=Math.hypot(...[0,4,8].map(k=>notch(upper,k)-notch(chest,k)));
  const pull=smooth((gap-.085)/.018);
  lining.fit(p,f,pull);
  for(const [j,t,wave,flare,tuck,inside] of rear){
   const fullness=(.1+.9*pull)*wave;
   const residue=tuck*(.015*(1-pull)+.012*inside);
   for(let k=0;k<3;k++){
    const target=place(chest,k*4,xyz[j],xyz[j+1],xyz[j+2]);
    p[j+k]+=pull*t*(target-p[j+k])+fullness*(.008*flare*upper[4*k]-(.018+.004*flare)*upper[4*k+2]);
    p[j+k]-=residue*upper[4*k+2];
   }
  }
  for(const [j,draw,out,wall,ease,top] of front){
   const dx=(.008+.014*pull)*out,dz=.001*wall-(.007+.006*pull)*ease-(.0075+.002*pull)*top;
   for(let k=0;k<3;k++){
    const target=place(upper,k*4,xyz[j],xyz[j+1],xyz[j+2]);
    p[j+k]+=pull*draw*(target-p[j+k]);
    p[j+k]+=dx*chest[4*k]+dz*chest[4*k+2];
   }
  }
  relax(p,edges,42,.77,1.24);
 };
}
