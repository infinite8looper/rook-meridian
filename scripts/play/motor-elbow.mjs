// Kade's turned sleeve in the offline handover. Work on the continuous
// panel from shoulder to cuff. The pocket, piping and cuff are separate
// islands using the same material. No vertex numbers are stable on export.
const smooth=v=>v<=0?0:v>=1?1:v*v*(3-2*v);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

export function workingPanel(indices,sleeve){
 const parent=new Map(sleeve.map(i=>[i,i]));
 function root(i){
  while(i!==parent.get(i)){
   parent.set(i,parent.get(parent.get(i)));
   i=parent.get(i);
  }
  return i;
 }
 const faces=[];
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2];
  if(!parent.has(a)||!parent.has(b)||!parent.has(c))continue;
  faces.push(a,b,c);
  parent.set(root(b),root(a));
  parent.set(root(c),root(a));
 }
 const count=new Map();
 for(const i of sleeve){
  const r=root(i);
  count.set(r,1+(count.get(r)||0));
 }
 const [main]=[...count.keys()].sort((a,b)=>count.get(b)-count.get(a));
 if(!faces.length)throw Error('Missing right sleeve panel');
 return faces.filter(i=>root(i)===main);
}

// Bind overlaid stitches and the soft pocket to nearby cloth in the
// neutral pattern. Transfer displacements, preserving the initial offsets.
// At the rolled edge, taper to the independent cuff motion.
function bindTrim(xyz,sleeve,core){
 const carry=[];
 const rows=new Map();
 for(const k of core){
  const l=3*k,r=Math.floor(xyz[l+1]/.022);
  if(!rows.has(r))rows.set(r,[]);
  rows.get(r).push(l);
 }
 for(const i of sleeve){
  if(core.has(i))continue;
  const j=i*3;
  if(xyz[j]<.120||xyz[j+1]<1.075||xyz[j+1]>1.265)continue;
  const near=[];
  const row=Math.floor(xyz[j+1]/.022);
  for(let r=row-1;r<=row+1;r++)for(const l of rows.get(r)||[]){
   const dy=xyz[j+1]-xyz[l+1];
   if(Math.abs(dy)>.022)continue;
   const d=dy**2+(xyz[j]-xyz[l])**2+(xyz[j+2]-xyz[l+2])**2;
   if(d<.022**2)near.push([d,l]);
  }
  near.sort((a,b)=>a[0]-b[0]);near.length=Math.min(near.length,9);
  const denom=near.reduce((sum,[d])=>sum+1/(d+.000017)**2,0);
  const falloff=smooth((xyz[j+1]-1.075)/.035);
  if(denom>0)carry.push([j,near.map(([d,l])=>[l,falloff/(denom*(d+.000017)**2)])]);
 }
 return carry;
}

export function fitElbow(m,indices){
 const {xyz,first,second,weight}=m;
 const sleeve=indices.filter(i=>xyz[3*i]>0);
 const triangles=workingPanel(m.mesh.castIndex,sleeve);
 const core=new Set(triangles);
 const active=new Float32Array(first.length);
 const links=new Map(),patch=[],edges=[];
 for(const i of core){
  const y=xyz[3*i+1];
  active[i]=smooth((y-1.065)/.032)*smooth((1.249-y)/.044);
  links.set(i,new Set());
 }
 for(let i=0;i<triangles.length;i+=3){
  const a=triangles[i],b=triangles[i+1],c=triangles[i+2];
  if(!(active[a]||active[b]||active[c]))continue;
  for(const [x,y] of [[a,b],[b,c],[c,a]]){
   if(links.get(x).has(y))continue;
   links.get(x).add(y);links.get(y).add(x);
   const u=3*x,v=3*y;
   const l=Math.hypot(xyz[u]-xyz[v],xyz[u+1]-xyz[v+1],xyz[u+2]-xyz[v+2]);
   if(l&&(active[x]||active[y]))edges.push([u,v,l,active[x],active[y]]);
  }
  const A=a*3,B=b*3,C=c*3;
  const x=xyz[B]-xyz[A],y=xyz[B+1]-xyz[A+1],z=xyz[B+2]-xyz[A+2];
  const u=xyz[C]-xyz[A],v=xyz[C+1]-xyz[A+1],w=xyz[C+2]-xyz[A+2];
  const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
  const l=Math.hypot(nx,ny,nz);
  if(l>1e-10)patch.push([A,B,C,nx/l,ny/l,nz/l,l,0,0,0]);
 }
 const verts=[...links].filter(([i])=>active[i]).map(([i,n])=>{
  const j=i*3,y=xyz[j+1],z=xyz[j+2];
  const lift=smooth((y-1.080)/.065)*smooth((1.253-y)/.048);
  const lead=smooth((y-1.080)/.044)*smooth((1.190-y)/.056)*smooth((z+.006)/.034);
  return [j,[...n].map(i=>3*i),lift,lead,smooth((y-1.08)/.045)*smooth((1.240-y)/.045)*smooth((z+.039)/.04)];
 });
 const lining=fitLining(xyz,sleeve);
 const carry=bindTrim(xyz,sleeve,core);
 const rest=new Float32Array(xyz.length),temp=new Float32Array(xyz.length);
 // The diagnostic samples the final panel after every deformation.
 m.elbowPanel={triangles,patch};
 return (p,frames,{along,up,side},elbow,shoulder)=>{
  for(const i of core)for(let k=0;k<3;k++)rest[3*i+k]=p[3*i+k];
  // Lift the inside folds over the cuff's measured envelope in the
  // plane of the elbow. Feather both ends into the existing drape.
  for(const [j,,lift,lead] of verts){
   const d=[p[j]-elbow[0],p[j+1]-elbow[1],p[j+2]-elbow[2]];
   const u=dot(d,side),v=dot(d,along),h=dot(d,up);
   const delta=lift*smooth((v-.006)/.041)*Math.max(0,.064-.021*((u-.010)/.052)**2-h);
   const push=.005*lead*smooth((v-.003)/.038);
   for(let k=0;k<3;k++)p[j+k]+=up[k]*delta+along[k]*push;
  }
  // Smooth the clearance correction only at the crook. Jacobi
  // updates avoid pulling a seam towards the first visited vertex.
  for(let iter=0;iter<16;iter++){
   for(const [j,neigh] of verts){
    let x=0,y=0,z=0;
    for(const k of neigh){x+=p[k];y+=p[k+1];z+=p[k+2]}
    temp[j]=x/neigh.length;temp[j+1]=y/neigh.length;temp[j+2]=z/neigh.length;
   }
   for(const [j,,,,w] of verts)for(let k=0;k<3;k++)p[j+k]+=.64*w*(temp[j+k]-p[j+k]);
  }
  // Spread the gathered material to either side, fading before
  // the counter and the armhole. Fit to the six painted widths.
  for(const [j] of verts){
   const d=[p[j]-elbow[0],p[j+1]-elbow[1],p[j+2]-elbow[2]];
   const u=dot(d,side),v=dot(d,along),h=dot(d,up);
   const band=smooth((h-.01)/.038)*smooth((.104-h)/.039);
   const outer=smooth((xyz[j+2]+.025)/.037)*smooth((-u-.008)/.019)*smooth((v+.016)/.058);
   const inner=smooth((u-.060)/.023)*smooth((.012-v)/.029);
   const offset=active[j/3]*band*(.008*inner-.011*outer);
   for(let k=0;k<3;k++)p[j+k]+=side[k]*offset;
  }
  // Transport each rest normal by its three skinning rotations.
  // A face may turn away from the camera without reversing winding.
  for(const face of patch){
   const [a,b,c,nx,ny,nz]=face;
   let A=0,B=0,C=0;
   for(const i of [a/3,b/3,c/3]){
    const f=frames[first[i]],g=frames[second[i]],t=weight[i];
    const run=k=>nx*(f[k]+t*(g[k]-f[k]))+ny*(f[k+1]+t*(g[k+1]-f[k+1]))+nz*(f[k+2]+t*(g[k+2]-f[k+2]));
    A+=run(0);B+=run(4);C+=run(8);
   }
   const len=Math.hypot(A,B,C)||1;
   face[7]=A/len;face[8]=B/len;face[9]=C/len;
  }
  // First limit changes in material length. End with signed-area
  // projections alone so tension cannot pull the fold inside out.
  for(let iter=0;iter<36;iter++){
   if(iter<18)for(const [a,b,L,wa,wb] of edges){
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
    const d=Math.sqrt(x*x+y*y+z*z);
    if(!d||(d<L*1.26&&d>L*.54))continue;
    const target=d>L?1.26*L:.54*L;
    const s=(d-target)/d*.62/Math.max(.15,wa+wb);
    p[a]+=s*wa*x;p[a+1]+=s*wa*y;p[a+2]+=s*wa*z;
    p[b]-=s*wb*x;p[b+1]-=s*wb*y;p[b+2]-=s*wb*z;
   }
   for(const [a,b,c,,,,area,A,B,C] of patch){
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
    const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
    const deficit=area*.20-((y*w-z*v)*A+(z*u-x*w)*B+(x*v-y*u)*C);
    if(deficit<1e-10)continue;
    const bx=v*C-w*B,by=w*A-u*C,bz=u*B-v*A;
    const cx=B*z-C*y,cy=C*x-A*z,cz=A*y-B*x;
    const ax=-bx-cx,ay=-by-cy,az=-bz-cz;
    const da=active[a/3],db=active[b/3],dc=active[c/3];
    const denom=da*(ax*ax+ay*ay+az*az)+db*(bx*bx+by*by+bz*bz)+dc*(cx*cx+cy*cy+cz*cz);
    if(denom<1e-15)continue;
    const t=deficit/denom;
    p[a]+=da*t*ax;p[a+1]+=da*t*ay;p[a+2]+=da*t*az;
    p[b]+=db*t*bx;p[b+1]+=db*t*by;p[b+2]+=db*t*bz;
    p[c]+=dc*t*cx;p[c+1]+=dc*t*cy;p[c+2]+=dc*t*cz;
   }
  }
  for(const [j,near] of carry){
   let x=0,y=0,z=0;
   for(const [i,weight] of near){
    x+=weight*(p[i]-rest[i]);
    y+=weight*(p[i+1]-rest[i+1]);
    z+=weight*(p[i+2]-rest[i+2]);
   }
   p[j]+=x;p[j+1]+=y;p[j+2]+=z;
  }
  lining(p,frames[8],along,up,side,elbow,shoulder);
 }
}

// The rolled edge rides down the forearm as the elbow closes. Its
// underside stays supported on the bench. The return seam needs room
// behind the upper arm when the elbow opens. Measure both motions in
// the elbow plane so changing the camera cannot move the cloth.
function fitLining(xyz,sleeve){
 const rows=[];
 for(const i of sleeve){
  const j=i*3,x=xyz[j],y=xyz[j+1],z=xyz[j+2];
  if(y>1.35)continue;
  const front=smooth((1.345-y)/.151)*smooth((z+.036)/.051)*
   (1-smooth((.143-x)/.038)*smooth((y-1.185)/.070));
  const back=smooth((y-1.17)/.052)*smooth((1.305-y)/.040)*smooth((-z-.049)/.022);
  // Distribute the pocket fullness into the cap. Fade the resulting
  // taper before the edge of the armour and the lower pleats.
  const inner=smooth((.153-x)/.045)*smooth((z+.018)/.021)*smooth((y-1.220)/.058)*smooth((1.324-y)/.030);
  const outer=smooth((x-.175)/.030)*smooth((y-1.224)/.069)*smooth((1.332-y)/.031);
  const cap=smooth((.155-x)/.036)*smooth((y-1.296)/.024)*smooth((1.355-y)/.034)*smooth((z+.040)/.030);
  // Carry the outer pocket over the hollow between the last two
  // folds. Fade to zero before the cuff and the reinforced panel.
  const pocket=smooth((x-.194)/.026)*smooth((y-1.203)/.021)*smooth((1.253-y)/.021);
  const taper=.003*inner+.006*outer-.009*cap+.0018*pocket;
  if(front||back||taper)rows.push([j,front,back,taper]);
 }
 return (p,upper,along,up,side,elbow,shoulder)=>{
  const arm=shoulder.map((v,k)=>v-elbow[k]);
  const cosine=dot(arm,along)/Math.hypot(...arm);
  const sine=Math.sqrt(Math.max(0,1-cosine*cosine));
  const roll=.039*smooth((cosine-.05)/.57),seam=.011+.012*smooth((.59-cosine)/.43);
  for(const [j,front,back,taper] of rows){
   const delta=[p[j]-elbow[0],p[j+1]-elbow[1],p[j+2]-elbow[2]];
   const u=dot(delta,side),v=dot(delta,along),h=dot(delta,up);
   const travel=roll*front*smooth((h+.020)/.050)*smooth((v+.049)/.086)*
    smooth((.130-h)/.070)*smooth((u+.078)/.065);
   const away=seam*back*smooth((u+.027)/.042);
   for(let k=0;k<3;k++){
    p[j+k]+=travel*along[k]+away*(.25*side[k]-sine*along[k]+cosine*up[k]);
    p[j+k]+=upper[4*k]*taper;
   }
  }
 };
}
