import {fitFace} from './motor-face-fit.mjs';
// Local adjustments for the handover study. Work in the fitted model's
// neutral coordinates so the marks move with the lids and cheeks.
const fitted=new WeakSet();
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
const bell=x=>Math.exp(-x*x);
export function fitPortrait(m,groom,shadeFace){
 if(fitted.has(m))return;
 fitted.add(m);
 const {xyz,albedo,orbits,blink,expression}=m;
 for(let i=0;i<blink.length;i++){
  if(m.finish[i]===1&&groom){
   const j=i*3,x=xyz[j],y=xyz[j+1],h=y-1.61,z=xyz[j+2];
   const r=Math.hypot(x/.095,h/.13,z/.115);
   const w=ease((y-1.535)/.085)*ease((r-.64)/.40);
   const dx=w*x/.107*groom[x<0?0:1],dy=w*Math.max(h,0)/.135*groom[2],dz=w*z/.119*groom[z<0?3:4];
   // Lift the low sweep at the temple into the rest of the wave.
   // The same continuous deformation applies to cap, locks and wisps.
   const lift=m.role==='rook'?.021*ease((x+dx-.018)/.038)*ease((z+dz-.048)/.047)
    *ease((1.727-y-dy)/.070)*ease((y+dy-1.568)/.04):0;
   const temple=m.role==='rook'?
    .011*ease((x+dx-.069)/.021)*ease((z+dz-.029)/.041)*ease((1.675-y-dy)/.049)*ease((y+dy-1.57)/.038):
    .005*ease((-x-dx-.042)/.022)*ease((z+dz-.038)/.039)*ease((1.695-y-dy)/.046)*ease((y+dy-1.615)/.024);
   for(const p of [xyz,m.press.rest,m.press.end]){
    p[j]+=dx;p[j+1]+=dy+lift+temple;p[j+2]+=dz;
   }
   const fade=ease((z-.048)/.035)*ease((1.69-y)/.08);
   for(let k=0;k<3;k++)albedo[j+k]*=1-.24*fade;
   continue;
  }
  if(m.finish[i]===2&&xyz[3*i+1]>1.32){
   const dark=(1-ease((xyz[3*i+1]-1.431)/.078))*.39;
   for(let k=0;k<3;k++)albedo[3*i+k]*=1-dark;
  }
  const j=3*i,side=+(xyz[j]<0),o=orbits[side].center;
  const x=(xyz[j]-o[0])*1000*(side?-1:1);
  const y=(xyz[j+1]-o[1])*1000,z=(xyz[j+2]-o[2])*1000;
  if(m.first[i]===66+side&&z>0){
   const r=Math.hypot(x,y);
   // Limbal ring and the tissue beyond the iris fall into the
   // shadow of the lashes. Do not bake a catchlight onto the globe.
   const iris=1-ease((r-5.6)/1.8);
   for(let k=0;k<3;k++){
    const rim=[.134,.082,.052][k];
    const outer=ease((r-5.1)/.9)*(1-ease((r-6.2)/1.55));
    albedo[j+k]=albedo[j+k]*(1.05-.09*iris)*(1-outer)+rim*outer;
   }
  }
  if(m.tongue[i]>0)for(let k=0;k<3;k++)albedo[j+k]*=.42;
  if(m.finish[i]!==2||z<0||Math.abs(x)>26||Math.abs(y)>32)continue;
  // End the fold below the brow. The old profile moved the brow
  // by nearly half the aperture during each downward glance.
  if(blink[i]>0)blink[i]*=1-ease((y-5.8)/6.4);
  else if(blink[i]<0)blink[i]*=1.75;
  if(m.role==='rook'){
   // Rim heights in mm from the fitted Rook globes. Keep the
   // pigment on the moving edge, fading out before the tear duct.
   const margin=2.37-.018*(x-3)**2;
   const span=ease((z-9)/5)*ease((16-Math.abs(x-2))/5);
   const lash=bell((y-margin-.14)/1.04)*span;
   const fold=bell((y-margin-3.4)/1.04)*span;
   const brow=bell((y-12-.13*x+.012*x*x)/3.4)*ease((21-Math.abs(x))/8)*ease((z-9)/5);
   for(let k=0;k<3;k++)albedo[j+k]*=(1-.72*lash)*(1-.28*fold)*(1-.38*brow);
   continue;
  }
  if(m.role!=='kade')continue;
  // A soft inner lift, with a quiet tail at the temple.
  if(y>0){
   const arch=bell((x+7)/13)*bell((y-14)/8)*ease((z-5)/8);
   expression[j+1]=.0041*arch;
   expression[j]=.0013*(side?-1:1)*arch;
  }
  const margin=4.8-.011*x*x+.08*x;
  const lash=bell((y-margin)/1.35)*ease((z-8)/5)*ease((16-Math.abs(x))/5);
  const crease=bell((y-margin-3.9)/1.5)*ease((z-9)/5)*ease((17-Math.abs(x))/7);
  const brow=ease((y-7)/4)*ease((23-y)/6)*ease((z-6)/7)*ease((24-Math.abs(x))/6);
  const arch=14+1.2*Math.sin(.158*x)-.009*x*x;
  const hair=bell((y-arch)/3.3)*ease((20-Math.abs(x))/7);
  for(let k=0;k<3;k++){
   let c=albedo[j+k];
   c+=brow*(Math.max(c,[.49,.286,.19][k])-c)*.66;
   albedo[j+k]=c*(1-brow*hair*.91)*(1-.83*lash)*(1-.25*crease);
  }
 }
 if(groom){
  m.groom=comb(m,shadeFace);
  if(m.meta.fine)m.relaxFace=fitFace(m);
 }
}

// Thin two-sided ribbons have unstable face normals along the fold.
// Turn them outward and blend with the underlying volume. Keep the
// local deviations of the thick locks to catch light as the head turns.
function comb(m,shadeFace){
 const roots=[],{xyz,finish}=m;
 for(let i=0;i<finish.length;i++)if(finish[i]===1){
  const j=3*i;
  roots.push(j,xyz[j]/.104**2,(xyz[j+1]-1.61)/.143**2,xyz[j+2]/.125**2);
 }
 const vectors=Float32Array.from(roots);
 function normals(n,a){
  shadeFace?.(m.mesh.p,n);
  for(let i=0;i<vectors.length;i+=4){
   const j=vectors[i],x=vectors[i+1],y=vectors[i+2],z=vectors[i+3];
   const u=a[0]*x+a[1]*y+a[2]*z,v=a[4]*x+a[5]*y+a[6]*z,w=a[8]*x+a[9]*y+a[10]*z;
   const nx=n[j],ny=n[j+1],nz=n[j+2];
   const flip=nx*u+ny*v+nz*w<0?-1:1;
   const strength=flip*.29*Math.sqrt((x*x+y*y+z*z)/(nx*nx+ny*ny+nz*nz||1));
   n[j]=u+strength*nx;n[j+1]=v+strength*ny;n[j+2]=w+strength*nz;
  }
 }
 // Broad skylight and a warmer edge from the bench lamps. The roots
 // share the same lighting except where sheltered beneath the fringe.
 function shade(c,j,ny,grazing,facing){
  const top=Math.max(0,ny),bank=Math.max(0,ny*.56+grazing*.57);
  const volume=ease((xyz[j+1]-1.615)/.07);
  const shine=(.08+.92*volume)*(.15*bank**3+.38*grazing**2*(1-facing));
  const glint=.115*top**4;
  const mask=.7+.31*volume,shade=1-.65*m.capShadow[j/3];
  c[j]=(c[j]*mask+shine+glint*.71)*shade;
  c[j+1]=(c[j+1]*mask+shine*.72+glint*.82)*shade;
  c[j+2]=(c[j+2]*mask+shine*.45+glint)*shade;
 }
 return {normals,shade};
}

// Test against both physical lid rims after posing, independently of
// the approximate front-of-eye landmarks used by the optimizer.
export function lidCentres(m){
 return m.orbits.map(({center,radius},side)=>{
  const rims=[Infinity,Infinity],indices=[];
  for(let i=0;i<m.finish.length;i++){
   if(m.finish[i]!==2)continue;
   const j=i*3;
   const x=m.xyz[j]-center[0],y=m.xyz[j+1]-center[1],z=m.xyz[j+2]-center[2];
   if(Math.abs(x)>.0015||Math.abs(y)>.01||z<.8*radius[2])continue;
   const upper=+(y>0);
   const score=Math.abs(y)+.5*Math.abs(x)+.7*Math.abs(z-radius[2]);
   if(score<rims[upper]){rims[upper]=score;indices[upper]=j}
  }
  if(!rims.every(Number.isFinite))throw Error('Cannot locate lid '+m.role+side);
  return [0,1,2].map(k=>(m.mesh.p[indices[0]+k]+m.mesh.p[indices[1]+k])*.5);
 });
}

// Measure the physical separation at the centre of the posed lip seam.
// Classify in rest space so a tilted or translating head cannot turn
// forward motion into an apparent opening. Positive is open, in mm.
export function lipGap({meta,xyz,frames,mesh:{p}}){
 const [x,,z]=meta.joints['face-13'],f=frames[1];
 const margin=(indices,sign)=>{
  let edge=Infinity;
  for(const i of indices){
   const j=3*i;
   if(Math.abs(xyz[j]-x)>.0035||xyz[j+2]<z-.008)continue;
   edge=Math.min(edge,sign*(f[1]*p[j]+f[5]*p[j+1]+f[9]*p[j+2]));
  }
  if(!Number.isFinite(edge))throw Error('Missing lip margin');
  return edge;
 };
 return 1000*(margin(meta.lips.upper,1)+margin(meta.lips.lower,-1));
}
