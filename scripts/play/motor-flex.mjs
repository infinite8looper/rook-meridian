// Local correction for the rolled work jacket in the CPU rehearsal.
// With two rotations about a shared pivot, linear blending leaves
// their relative axis fixed and contracts the perpendicular plane.
// Restore part of that radius on the cloth before computing normals.
const dot=(a,b,j,k)=>a[j]*b[k]+a[j+1]*b[k+1]+a[j+2]*b[k+2];
function axis(a,b){
 const x=dot(b,a,8,4)-dot(b,a,4,8),y=dot(b,a,0,8)-dot(b,a,8,0),z=dot(b,a,4,0)-dot(b,a,0,4);
 const n=Math.hypot(x,y,z);
 if(n<1e-6)return null;
 const cos=(dot(a,b,0,0)+dot(a,b,4,4)+dot(a,b,8,8)-1)*.5;
 return [x/n,y/n,z/n,2*(1-cos)];
}

const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
// Preserve the fitted contact patch under the leather cuff. Blend
// the expansion back in above it and around the sides.
const free=(x,y,z)=>x<0?1:1-smooth((1128-y)/35)*smooth((-z-29)/25);

export function sleeveFlex({first,second,weight,bones,xyz},indices,{skin=false}={}){
 const regions=new Map();
 for(const i of indices){
  const a=first[i],b=second[i];
  const shoulder=(a===9&&b===8)||(a===3&&b===2);
  const elbow=(a===8&&b>=101&&b<=133)||(a===2&&b>=68&&b<=100);
  if(!(shoulder||elbow)||weight[i]===0||weight[i]===1)continue;
  const k=a*256+b;
  if(!regions.has(k)){
   const bone=bones[+(a===9||a===8)];
   regions.set(k,{a,b,center:shoulder?bone.s:bone.e,shoulder,points:[]});
  }
  const j=3*i;
  regions.get(k).points.push([i,skin?1:free(xyz[j],1000*xyz[j+1],1000*xyz[j+2])]);
 }
 return (p,frames)=>{
  for(const {a,b,center,shoulder,points} of regions.values()){
   const m=frames[a],n=frames[b],direction=axis(m,n);
   if(!direction)continue;
   const [x,y,z,loss]=direction;
   const [u,v,w]=[0,4,8].map(k=>dot(m,center,k,0)+m[k+3]);
   for(const [i,release] of points){
    const j=i*3,t=weight[i];
    const factor=1/Math.sqrt(Math.max(.09,1-t*(1-t)*loss))-1;
    // The arm keeps its radius. Only the cloth can take up slack
    // against the cuff or gather inside the elbow.
    const scale=release*factor*(skin?1:shoulder?.82:.74);
    const dx=p[j]-u,dy=p[j+1]-v,dz=p[j+2]-w;
    const along=dx*x+dy*y+dz*z;
    p[j]+=scale*(dx-x*along);
    p[j+1]+=scale*(dy-y*along);
    p[j+2]+=scale*(dz-z*along);
   }
  }
 };
}

// Tuck the extra fabric into the crook of the working arm. The same
// displacement carries the arm pocket and seam across each fold.
export function gather(model,indices){
 const {xyz,press,albedo,mesh}=model;
 const nap=model.sleeveNap=new Float32Array(model.meta.vertices);
 for(const i of indices){
  const j=3*i,x=xyz[j]*1000,y=xyz[j+1]*1000,z=xyz[j+2]*1000;
  // Keep the original seam masks and rebalance the warm cloth in
  // this lighting. Pigment coordinates remain in the flat pattern.
  mesh.e[i]*=2.1;
  const high=smooth((y-1040)/90);
  albedo[j]*=1.07-.08*high;
  albedo[j+1]*=1.05+.08*high;
  albedo[j+2]*=1.12+.3*high;
  if(x<0||y<1060||y>1340)continue;
  const dx=x-(196-.141*(y-1170)),dz=z+22+.089*(y-1170);
  const a=Math.atan2(dz,dx),u=Math.cos(a),v=Math.sin(a);
  const inset=smooth((.72-u)/1.5);
  const ease=free(x,y,z)*smooth((y-1060)/120)*smooth((1340-y)/100);
  // Dye stays on the pattern. Let the turned cuff keep its paler edge.
  nap[i]=smooth((y-1060)/65)*smooth((1340-y)/48);
  albedo[j]*=1-.09*nap[i];
  albedo[j+1]*=1-.16*nap[i];
  albedo[j+2]*=1-.21*nap[i];
  const wave=.119*(y-1100)+2.3*u+.8*Math.sin(3*a+.02*y);
  const ridge=Math.cos(wave*.5)**10;
  const room=smooth((u+.96+.8*v)/.97);
  // The inner sleeve bears against the jacket. Gather the excess
  // towards the front of the arm, clear of the chest and mounting.
  const gusset=3+15*smooth((1224-y)/55);
  const give=gusset+room*(6+18*inset+4*(Math.sin(wave)-ridge)-gusset);
  const pouch=smooth((.15-u)/.86)*smooth((y-1110)/110)*smooth((1328-y)/70);
  const chest=smooth((v+.28)/1.08);
  const loft=pouch*(6*smooth((1220-y)/45)+27*chest*smooth((y-1180)/72));
  // Carry the shallow pocket over the folds. The lower sleeve can
  // bunch around the outside of the elbow without raising the cuff.
  const bag=5*smooth((u-.15)/.71)*smooth((y-1110)/80)*smooth((1330-y)/82);
  const radius=bag+ease*(give+2*room*(Math.sin(wave)-1.45*ridge));
  for(const p of [xyz,press.rest,press.end]){
   p[j]+=.001*(u*radius-8*ease*inset*room-loft);
   p[j+2]+=.001*(v*radius+.65*loft);
  }
 }
}

// Cut through the projected triangles along each painted segment.
// Return both boundaries so a shift cannot masquerade as a better fit.
export function sleeveSections(points,indices,lines){
 return lines.map(([x,y,u,v])=>{
  const length=Math.hypot(u-x,v-y),dx=(u-x)/length,dy=(v-y)/length;
  let lo=Infinity,hi=-Infinity;
  for(let j=0;j<indices.length;j+=3){
   if(!points.has(indices[j]))continue;
   for(let k=0;k<3;k++){
    const a=points.get(indices[j+k]),b=points.get(indices[j+(k+1)%3]);
    const h=(a[1]-y)*dx-(a[0]-x)*dy,g=(b[1]-y)*dx-(b[0]-x)*dy;
    if((h<0)===(g<0))continue;
    const t=h/(h-g);
    const s=(a[0]-x+t*(b[0]-a[0]))*dx+(a[1]-y+t*(b[1]-a[1]))*dy;
    lo=Math.min(lo,s);hi=Math.max(hi,s);
   }
  }
  if(hi<lo)throw Error('Missing sleeve at '+x+','+y);
  return {start:lo,end:hi-length,width:hi-lo,target:length};
 });
}

// Round a unilateral contact over a small band. Leave a little give on
// the compressed side so the rows of the lining never collapse together.
function contact(depth){
 if(depth<=-.009)return 0;
 return depth>=.009?depth:(depth+.009)**2/.036;
}

// Correct the cloth after bending. Project each point into the plane of
// the posed elbow. The inside folds take up space on the shoulder side
// of the forearm. This frame travels with the arm, independent of lens.
export function settleSleeve(p,ids,shoulder,elbow,wrist,bench){
 const unit=v=>{
  const length=Math.hypot(...v);
  return length<1e-8?[0,0,0]:v.map(x=>x/length);
 };
 const sub=v=>v.map((x,k)=>x-elbow[k]);
 const along=unit(sub(wrist)),upper=sub(shoulder);
 const length=dot(upper,along,0,0);
 const up=unit(upper.map((x,k)=>x-along[k]*length));
 const [x,y,z]=along,[a,b,c]=up;
 const side=[y*c-z*b,z*a-x*c,x*b-y*a];

 for(const [j,crease] of ids){
  if(crease){
   const delta=[p[j]-elbow[0],p[j+1]-elbow[1],p[j+2]-elbow[2]];
   const lateral=dot(delta,side,0,0),longitudinal=dot(delta,along,0,0);
   const center=smooth((.055-Math.abs(lateral))/.031)*smooth((longitudinal-.007)/.027);
   const depth=.043-dot(delta,up,0,0)-.006*(lateral/.04)**2;
   const move=.76*crease*center*contact(depth);
   for(let k=0;k<3;k++)p[j+k]+=up[k]*move;
  }
  if(!bench)continue;
  // Blend across the lip of the worktop, never flooring the whole
  // sleeve when her arm starts outside the edge.
  const distance=bench.x*p[j]+bench.z*p[j+2]-bench.edge;
  p[j+1]+=.84*smooth(1+distance/.048)*contact(bench.top+.0035-p[j+1]);
 }
 return {along,up,side};
}
