// Local adjustments for the handover study. Work in the fitted model's
// neutral coordinates so the marks move with the lids and cheeks.
const fitted=new WeakSet();
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
const bell=x=>Math.exp(-x*x);
export function fitLids(m){
 if(fitted.has(m))return;
 fitted.add(m);
 const {xyz,albedo,orbits,blink,expression}=m;
 for(let i=0;i<blink.length;i++){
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
  const hair=bell((y-arch)/2.6)*ease((20-Math.abs(x))/7);
  for(let k=0;k<3;k++){
   let c=albedo[j+k];
   c+=brow*(Math.max(c,[.49,.286,.19][k])-c)*.66;
   albedo[j+k]=c*(1-brow*hair*.74)*(1-.68*lash)*(1-.13*crease);
  }
 }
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
