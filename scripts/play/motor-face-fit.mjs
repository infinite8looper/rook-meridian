// Build the one-ring of the selected samples. Store the unit normal and
// twice the rest area. Indices are offsets in the XYZ buffers.
function patch({xyz,mesh:{castIndex:indices}},active){
 const tris=[];
 for(let i=0;i<indices.length;i+=3){
  const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
  if(!(active[a/3]||active[b/3]||active[c/3]))continue;
  const x=xyz[b]-xyz[a],y=xyz[b+1]-xyz[a+1],z=xyz[b+2]-xyz[a+2];
  const u=xyz[c]-xyz[a],v=xyz[c+1]-xyz[a+1],w=xyz[c+2]-xyz[a+2];
  const A=y*w-z*v,B=z*u-x*w,C=x*v-y*u;
  const norm=Math.sqrt(A*A+B*B+C*C);
  if(norm)tris.push([a,b,c,A/norm,B/norm,C/norm,norm]);
 }
 return tris;
}

// Fit blink weights once. Use the same spherical depth approximation as
// the actor rig. Constrain signed area projected on each neutral normal.
// Deeper vertices can yield more than the visible eyelid margins.
function fitBlink(m){
 const {xyz,blink,finish,orbits}=m;
 const h=orbits[0].center[1],z=orbits[0].center[2],r=orbits[0].radius[2];
 const range=m.role==='rook'?.0078:.0097;
 const weights=new Float64Array(blink.length),p=new Float64Array(xyz.length);
 for(let i=0;i<blink.length;i++){
  const j=i*3;
  if(finish[i]!==2||Math.abs(xyz[j+1]-h)>.035||xyz[j+2]<z-.01)continue;
  const origin=orbits[+(xyz[j]<0)].center;
  if(Math.abs(xyz[j]-origin[0])>.028)continue;
  const depth=(xyz[j+2]-z)/r;
  const u=Math.min(1,Math.max(0,(depth-.05)/.42));
  blink[i]*=u*u*(3-2*u);
  weights[i]=.12+1.2*(1-Math.min(1,Math.max(0,depth)));
 }
 const tris=patch(m,weights);
 function move(j,close){
  const d=close*blink[j/3];
  p[j]=xyz[j];
  p[j+1]=xyz[j+1]-d;
  p[j+2]=xyz[j+2]+d*(xyz[j+1]-h-d*.5)/r;
 }
 for(let iteration=0;iteration<32;iteration++){
  for(const close of [range,range*.72,range*.44]){
   for(const [a,b,c] of tris){move(a,close);move(b,close);move(c,close)}
   for(const [a,b,c,A,B,C,area] of tris){
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
    const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
    const deficit=area*.24-((y*w-z*v)*A+(z*u-x*w)*B+(x*v-y*u)*C);
    if(deficit<=0)continue;
    // Chain the signed area gradient through the blink trajectory.
    const grad=(i,x,y,z)=>close*((x*C-z*A)+(p[i+1]-h)/r*(x*B-y*A));
    const da=grad(a,x-u,y-v,z-w),db=grad(b,u,v,w),dc=grad(c,-x,-y,-z);
    const total=weights[a/3]*da**2+weights[b/3]*db**2+weights[c/3]*dc**2;
    if(total<1e-23)continue;
    const t=deficit/total;
    blink[a/3]+=t*weights[a/3]*da;
    blink[b/3]+=t*weights[b/3]*db;
    blink[c/3]+=t*weights[c/3]*dc;
    move(a,close);move(b,close);move(c,close);
   }
  }
 }
}

// Taper the corner of the mouth and detach the brow lift from the
// lid. A hard change in expression at the brow used to split the motion
// of neighbouring vertices. Speech and gaze can still combine to fold
// the surface. Project those triangles back to positive area before
// computing normals, holding every rigid vertex fixed.
export function fitFace(m){
 const {xyz,blink,finish}=m;
 const ease=q=>q<=0?0:q>=1?1:q*q*(3-2*q);
 for(let j=0;j<xyz.length;j+=3){
  if(m.expression[j+2]){
   const lip=m.meta.joints['face-13'];
   m.expression[j+2]*=1-ease((Math.abs(xyz[j]-lip[0])-.011)/.009);
  }else if(m.expression[j+1]&&xyz[j+1]>1.58){
   const w=ease((xyz[j+1]-1.61)/.008);
   m.expression[j]*=w;m.expression[j+1]*=w;
  }
 }
 fitBlink(m);
 const active=new Uint8Array(blink.length);
 for(let i=0;i<active.length;i++){
  if(finish[i]!==2||xyz[3*i+2]<.061||xyz[3*i+1]<1.511)continue;
  if(blink[i]||m.mouth[i]||m.expression[3*i]||m.expression[3*i+1]||m.expression[3*i+2])active[i]=1;
 }
 // Build a local lip displacement in the neutral skull frame. Draw
 // the corners together vertically, open the centre and roll the upper
 // lip forward. The lower lip travels farther to offset jaw retraction.
 // Exclude the gum, dental arches and tongue.
 const round=[];
 if(m.role==='kade'&&m.meta?.fine){
  const [cx,cy,cz]=m.meta.joints['face-13'];
  for(let i=0;i<active.length;i++){
   if(!active[i]||m.oral?.[i])continue;
   const j=3*i,x=xyz[j]-cx,y=xyz[j+1]-cy+.003,z=xyz[j+2]-cz;
   const skin=ease((z+.035)/.020)*ease((.025-Math.abs(y))/.017)*ease((.032-Math.abs(x))/.018);
   if(!skin)continue;
   // Keep a broad central opening. The lower lip rises gradually
   // towards each corner as the two sides draw together.
   const side=ease((Math.abs(x)-.008)/.011);
   const front=ease((.024-Math.abs(x))/.015);
   const jaw=m.mouth[i],lip=m.expression[j+2];
   const lower=ease((-y-.001)/.006);
   const wing=ease((Math.abs(x)-.003)/.012);
   const bowl=wing*ease((.024-Math.abs(x))/.009);
   const lift=lip*.0024*(1-side)-.003*side*(1-2*jaw)-.003*lower*front
    +.0035*front*(1-side)-.002*side+.002*front+.004*jaw*bowl;
   // Roll the leading edge without dragging the philtrum forward.
   // The vertical displacement is shared at the central seam.
   const upper=front*ease((z+.014)/.012)*(1-jaw);
   const crest=ease((.009-Math.abs(y-.006))/.007);
   const forward=(.0065+.0085*jaw)*(.68+.32*front)+.004*bowl
    +upper*(.002*ease((.006-y)/.006)-.002*crest);
   round.push([j,-x*skin*(.16+.24*wing),skin*lift,skin*forward]);
  }
 }
 // The downward glance was opening a slit only at the bottom of
 // each globe. Share the additional aperture between the two rims.
 // The signed lower weights are roughly a tenth of the upper ones.
 // Fade before the canthi so the eye corners stay on the skull.
 // Rook's narrower eye needs less travel. Keep the centre of the
 // aperture on the moving pupil without lifting the whole eyelid.
 const lids=[],rook=m.role==='rook';
 for(let i=0;i<active.length;i++){
  if(!active[i]||!blink[i])continue;
  const j=i*3,b=blink[i];
  const dy=b*(rook?(b>0?.00084:.0084):(b>0?.00156:.015));
  const distance=Math.abs(xyz[j]-m.orbits[+(xyz[j]<0)].center[0]);
  const taper=1-ease((distance-.005)/.008);
  if(taper)lids.push([j,dy*taper,b,xyz[j+1]-m.orbits[0].center[1]]);
 }
 const surface=patch(m,active);
 return function relax(p,f,close,down=0){
  // Follow the cornea from the already posed height, then include
  // both rims in the same triangle repair as the rest of the face.
  if(down)for(const [j,dy,b,y] of lids){
   const v=dy*down,w=-v*(y-close*b+.5*v)/m.orbits[0].radius[1];
   for(let k=0;k<3;k++)p[j+k]+=f[4*k+1]*v+f[4*k+2]*w;
  }

  // Apply before the signed-area solve so all corrected triangles
  // participate in the same winding and normal checks as speech.
  if(m.rounding)for(const [j,x,y,z] of round){
   for(let k=0;k<3;k++)p[j+k]+=m.rounding*(f[4*k]*x+f[4*k+1]*y+f[4*k+2]*z);
  }
  // Occlude the globe as the eyelids meet. Keep the globe and lashes
  // separate so a downward glance cannot illuminate the lid margin.
  const opening=lids.length?(rook?.20:.30)*down:0;
  m.lidShade=ease((close/(m.role==='rook'?.0078:.0097)-opening-.13)/.76);

  for(let iter=0;iter<14;iter++){
   let count=0;
   for(const [a,b,c,nx,ny,nz,area] of surface){
    const A=f[0]*nx+f[1]*ny+f[2]*nz,B=f[4]*nx+f[5]*ny+f[6]*nz,C=f[8]*nx+f[9]*ny+f[10]*nz;
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
    const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
    const deficit=area*.16-((y*w-z*v)*A+(z*u-x*w)*B+(x*v-y*u)*C);
    if(deficit<=area*.001)continue;
    // The derivative for a corner is its opposite edge crossed
    // with the neutral normal rotated into the current head frame.
    const bx=v*C-w*B,by=w*A-u*C,bz=u*B-v*A;
    const cx=z*B-y*C,cy=x*C-z*A,cz=y*A-x*B;
    const ax=-bx-cx,ay=-by-cy,az=-bz-cz;
    const da=active[a/3],db=active[b/3],dc=active[c/3];
    const denom=da*(ax*ax+ay*ay+az*az)+db*(bx*bx+by*by+bz*bz)+dc*(cx*cx+cy*cy+cz*cz);
    if(denom<1e-16)continue;
    const t=deficit/denom;
    p[a]+=da*t*ax;p[a+1]+=da*t*ay;p[a+2]+=da*t*az;
    p[b]+=db*t*bx;p[b+1]+=db*t*by;p[b+2]+=db*t*bz;
    p[c]+=dc*t*cx;p[c+1]+=dc*t*cy;p[c+2]+=dc*t*cz;
    count++;
   }
   if(!count)break;
  }
 };
}

// With area-weighted vertex normals a small face on a sharp crease can
// borrow so much of its neighbours' orientation that it shades backwards.
// Project just those corners into the front half-space at the centroid.
// Use the final skin positions. Never move vertices or blur across a rim.
export function fitNormals({mesh:{p,n,castIndex},xyz},skin){
 const faces=[];
 for(let i=0;i<castIndex.length;i+=3){
  const a=3*castIndex[i];
  if(skin[a/3]===2||(skin[a/3]&&xyz[a+1]>=1.491&&xyz[a+2]>=.048))
   faces.push(a,3*castIndex[i+1],3*castIndex[i+2]);
 }
 const ids=Uint32Array.from(faces);
 function tilt(i,x,y,z){
  const a=n[i]+x,b=n[i+1]+y,c=n[i+2]+z;
  const r=1/(Math.sqrt(a*a+b*b+c*c)||1);
  n[i]=a*r;n[i+1]=b*r;n[i+2]=c*r;
 }
 return ()=>{
  for(let pass=0;pass<12;pass++){
   let count=0;
   for(let j=0;j<ids.length;j+=3){
    const a=ids[j],b=ids[j+1],c=ids[j+2];
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
    const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
    const X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u;
    const dot=X*(n[a]+n[b]+n[c])+Y*(n[a+1]+n[b+1]+n[c+1])+Z*(n[a+2]+n[b+2]+n[c+2]);
    const area=X*X+Y*Y+Z*Z;
    if(!area||dot>0&&dot*dot>.0036*area)continue;
    const t=(.075*Math.sqrt(area)-dot)/(3*area);
    tilt(a,X*t,Y*t,Z*t);tilt(b,X*t,Y*t,Z*t);tilt(c,X*t,Y*t,Z*t);
    count++;
   }
   if(!count)break;
  }
 };
}
