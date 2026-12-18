// Neutral study only. Fit the same 3D measurements to every camera.
// Dimensions here are millimetres in Rook's standing frame. Material
// coordinates are bound before tailoring so they follow the surface.
function ramp(a,b,x){
 const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
 return t*t*(3-2*t);
}
function band(a,b,c,d,x){return ramp(a,b,x)*ramp(d,c,x)}

function clampNeck(x,limit){return Math.sign(x)*(Math.min(limit,Math.abs(x))+.17*Math.max(0,Math.abs(x)-limit))}
function head(x,y,z,hair){
 const side=Math.abs(x),sign=Math.sign(x),h=y-1503;
 if(hair){
  const crown=ramp(123,267,h),fringe=ramp(32,87,z)*ramp(168,113,h);
  const nape=ramp(8,-45,z)*ramp(130,34,h);
  const tuck=ramp(59,90,side)*band(-61,-30,1,27,z)*band(44,77,108,139,h);
  const back=ramp(-27,-95,z)*band(8,37,145,207,h);
  return [x*(1.016-.20*crown+.078*nape)-5*crown-sign*14*tuck,
   y+6*fringe-9*nape-2*crown+6*tuck,
   z*(1-.22*crown)-10*crown-6*nape-3*back-8*tuck-9*band(132,156,180,210,h)*ramp(56,99,z)];
 }
 const face=ramp(32,76,z);
 const orbital=band(83,110,135,158,h)*face*ramp(79,52,side);
 const jaw=band(-9,13,57,95,h)*ramp(0,45,z);
 const chin=ramp(70,97,z)*ramp(55,22,h)*ramp(5,15,h);
 const nose=ramp(100,124,z)*band(59,76,103,119,h);
 const neck=ramp(25,-12,h);
 const mouth=band(32,43,62,76,h)*face*ramp(53,31,side);
 const width=ramp(8,37,side);
 const base=ramp(-35,-81,h);
 const breadth=x*(1+.26*neck);
 const neckX=clampNeck(breadth,64+6*base);
 const throat=neck*ramp(-24,22,z)*(21-15*ramp(-31,-67,h));
 // Carry the exposed throat to the V of the shirt. Narrow the skin
 // progressively between the two folded cotton facings.
 const clavicle=ramp(-49,-105,h)*ramp(-15,39,z)*ramp(59,5,side);
 const tendon=neck*ramp(-4,30,z)*Math.exp(-(((side-26-.22*h)/8)**2));
 const larynx=band(-64,-39,-29,-17,h)*ramp(16,38,z)*ramp(17,0,side);
 const lowerLip=band(37,43,50,57,h)*ramp(74,97,z)*ramp(34,11,side);
 const round=band(7,16,25,39,h)*ramp(67,93,z);
 const brow=ramp(92,103,z)*band(99,113,139,152,h);
 const forehead=ramp(59,97,z)*band(135,156,188,216,h);
 return [
  breadth+(neckX-breadth)*neck+sign*(3*jaw*width-6.3*orbital*width+4*ramp(68,88,side)-4*mouth*width-5*ramp(14,39,side)*ramp(35,57,z)*band(-2,10,19,38,h)),
  y+2*orbital-.11*(h-121)*orbital*ramp(14,6,Math.abs(h-121))+3.4*nose-2*jaw+1.7*mouth-23*clavicle+1.8*ramp(22,7,h)*ramp(58,95,z),
  z+4*chin+7*round+3*mouth+4*lowerLip-2*nose+2*brow-9*forehead+throat-base*ramp(43,75,z)*19+48*clavicle+2*tendon+3*larynx
 ];
}

function torso(x,y,z,refine){
 const front=ramp(-52,70,z);
 const collar=ramp(1360,1520,y);
 const inset=ramp(103,35,Math.abs(x))*ramp(30,85,z);
 const shoulder=ramp(82,165,Math.abs(x))*band(1280,1380,1420,1460,y);
 const waist=ramp(1250,1080,y);
 const opening=ramp(62,0,Math.abs(x))*ramp(28,76,z)*ramp(1280,1445,y);
 const lining=refine?17*ramp(58,34,Math.abs(x))*band(1360,1384,1447,1496,y)*ramp(12,58,z):0;
 const placket=band(0,19,53,73,Math.abs(x))*ramp(42,87,z)*band(1310,1367,1442,1489,y);
 return [x*(1+.20*collar+.045*shoulder-.022*waist),
   y+collar*(9-41*front+8*inset)-8*shoulder+10*waist-28*opening,
   z*(1+.17*waist+.14*ramp(0,-88,z))+(17*waist-4)*front-2*collar+32*ramp(1220,1090,y)*ramp(0,-107,z)-17*band(1260,1380,1390,1470,y)*ramp(-54,-113,z)-23*placket-lining];
}

function legs(x,y,z,boot){
 const s=Math.sign(x),lower=ramp(883,302,y);
 const apart=33*lower+7*band(280,426,533,678,y)-7*band(600,718,780,848,y);
 const thigh=band(465,620,842,965,y);
 const back=46*ramp(745,212,y)+12*band(266,423,533,660,y);
 const calf=band(61,156,429,565,y);
 const width=1+.10*thigh+.10*calf;
 const shift=apart+(Math.abs(x)-88)*(.085*thigh+.005*calf)+7*band(572,670,765,814,y);
 return [boot?x+s*(32+.04*z):x+s*shift*ramp(0,67,Math.abs(x)),
   y+19*ramp(370,126,y),
   z*(boot?1.28:width+.09*thigh+.06*calf)-back+2*thigh+9*band(690,767,830,953,y)];
}

function arm(x,y,z,hand,s,refine){
 const ease=ramp(1420,1150,y),wrist=band(732,850,947,1120,y);
 const reach=14*ease+3*wrist;
 if(hand&&refine){
  // The palm drops from the wrist with the thumb in front. Preserve
  // the scanned knuckles and only relax the last curl toward the leg.
  const t=ramp(909,815,y),a=Math.cos(.76*t),b=Math.sin(.76*t);
  const dx=x*s-223,dz=z-18;
  const fingers=ramp(786,725,y),thumb=ramp(68,94,z)*ramp(842,788,y);
  const knuckle=ramp(815,780,y);
  const palm=dx+32*fingers;
  return [
   s*(223+reach+(1.18+.15*knuckle)*palm*a-dz*b-2*t-10*fingers+5*thumb),
   y+12*ramp(875,712,y)-17*thumb,
   18+palm*b+dz*a+16-8*fingers-5*thumb
  ];
 }
 if(hand){
  // Turn the palm slightly toward the thigh, then flex the fingertips.
  const t=ramp(917,832,y),angle=.91*t,a=Math.cos(angle),b=Math.sin(angle);
  const dx=x*s-223,dz=z-18;
  const thumb=ramp(51,84,z)*band(759,787,822,866,y);
  const tips=ramp(788,728,y)*ramp(43,87,z);
  const shift=dz-16*thumb-16*tips;
  return [s*(223+reach+(a*dx-b*shift)*(1.02-.045*t)+4*t+10*ramp(800,733,y)),
   y+21*ramp(880,715,y)-26*thumb-8*tips,18+dx*b+shift*a+15*t+9*ramp(780,880,y)];
 }
 const taper=band(843,930,1050,1175,y);
 return [x+s*reach-(x-s*219)*.12*taper,y-13*ramp(1360,1450,y)+15*band(880,1040,1120,1260,y),
  z+16*wrist-3*band(887,1070,1160,1310,y)];
}

export function fitNeutralRook(draws,refine=false){
 for(const draw of draws){
  const {key,basis,scale,pos}=draw,m=draw.obj.m;
  const isHead=key.includes('arrival head'),isBoot=key.includes(' boot '),hand=key.includes(' hand ');
  const limb=hand||key.includes('forearm')||key.includes('sleeve');
  if(!limb&&!isHead&&!isBoot&&!key.includes('uniform')&&!key.includes('binding')&&!key.includes('trouser'))throw Error('Missing neutral cut for '+key);
  const transform=isHead?head:key.includes('uniform')||key.includes('binding')?(x,y,z)=>torso(x,y,z,refine):
   isBoot||key.includes('trouser')?(x,y,z)=>legs(x,y,z,isBoot):(x,y,z)=>arm(x,y,z,hand,Math.sign(pos[0]),refine);
  const p=new Float64Array(m.p.length),n=new Float64Array(m.n.length);
  const world=(i,j)=>1000*(pos[j]+basis[0][j]*scale[0]*m.p[i]+basis[1][j]*scale[1]*m.p[i+1]+basis[2][j]*scale[2]*m.p[i+2]);
  const normal=(i,j)=>basis[0][j]*m.n[i]/scale[0]+basis[1][j]*m.n[i+1]/scale[1]+basis[2][j]*m.n[i+2]/scale[2];
  for(let i=0;i<p.length;i+=3){
   const x=world(i,0),y=world(i,1),z=world(i,2),hair=m.e[i/3]===-10;
   const q=transform(x,y,z,hair);
   // Inverse transpose of the local deformation, including all off-axis
   // terms, keeps the light continuous over the cheek and cuff.
   const a=transform(x+.05,y,z,hair),b=transform(x,y+.05,z,hair),c=transform(x,y,z+.05,hair);
   const nx=normal(i,0),ny=normal(i,1),nz=normal(i,2);
   const v=[];
   for(let j=0;j<3;j++){a[j]-=q[j];b[j]-=q[j];c[j]-=q[j]}
   for(let j=0;j<3;j++){
    const l=(j+1)%3,r=(j+2)%3;
    v[j]=nx*(b[l]*c[r]-b[r]*c[l])+ny*(c[l]*a[r]-c[r]*a[l])+nz*(a[l]*b[r]-a[r]*b[l]);
    q[j]=q[j]*.001-pos[j];
   }
   let length=0;
   for(let j=0;j<3;j++){
    const axis=basis[j];
    p[i+j]=(axis[0]*q[0]+axis[1]*q[1]+axis[2]*q[2])/scale[j];
    n[i+j]=(axis[0]*v[0]+axis[1]*v[1]+axis[2]*v[2])*scale[j];
    length+=n[i+j]**2;
   }
   const len=Math.sqrt(length)||1;
   for(let j=0;j<3;j++)n[i+j]/=len;
  }
  draw.obj.m={...m,p,n};
  if(key.includes('uniform'))facing(draw,refine);
  if(isHead)draw.obj.m.studioEye=[.0405,.1478];
  // Ground the boot soles after shortening the lower leg.
  draw.pos=[pos[0],pos[1]-.019,pos[2]];
 }
}

// A turned cotton collar follows the clavicle down to the zipper. Build
// the roll and both faces in 3D, using the existing shirt fabric island.
function facing(draw,refine){
 const m=draw.obj.m,extra={p:[],n:[],uv:[],c:[],e:[],panelUV:[]};
 const vertex=(p,n,rim)=>{
  const [x,y,z]=p;
  for(let i=0;i<3;i++)extra.p.push((p[i]*.001-draw.pos[i])/draw.scale[i]);
  extra.n.push(...n);
  extra.c.push(.51,.41,.32);
  extra.e.push(-4.25);
  extra.uv.push(.165+x*.00038,.745+(1460-y)*.0006-.00016*z);
  extra.panelUV.push(.36+x*.00007,.337+y*.00001,rim?.04:.14);
 };
 const minus=(a,b)=>a.map((v,i)=>v-b[i]);
 const cross=(a,b)=>a.map((_,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3]);
 const unit=a=>{const d=Math.hypot(...a);return a.map(x=>x/d)};
 const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 for(const side of [-1,1]){
  // Inner fold, roll, corner and outer return on the shoulder.
  const point=(u,t)=>{
   if(refine){
    // The shirt wraps up behind the neck. Its pressed edge and folded
    // return rise over the chest, leaving a V between the two leaves.
    const high=blend([39,1455,61],[72,1495,2],u);
    const low=blend([1,1330,122],[60,1360,117],u);
    const [x,y,z]=blend(low,high,t);
    const wave=Math.sin(Math.PI*t),roll=Math.sin(Math.PI*u);
    const seam=Math.exp(-(((u-.062)/.032)**2));
    return [side*(x+3*wave+4*roll),y+6*roll*(1-t),
     z+wave*(8+u*21)+roll*(10+u*4)+3*seam-12*ramp(.77,1,u)+6*wave*Math.sin(2*Math.PI*u)];
   }
   const high=blend([41,1447],[69,1474],u);
   const low=blend([6,1356],[59,1368],u);
   const p=blend(low,high,t);
   const turn=Math.sin(u*Math.PI);
   p[0]=side*(p[0]+(10-10*u)*Math.sin(t*Math.PI)+5*turn);
   p[1]+=turn*(14*t-5*(1-t));
   const fold=Math.exp(-(((u-.07)/.044)**2));
   const cloth=95-.47*(p[1]-1400)-.001*(p[1]-1400)**2;
   p[2]=cloth+2.4*fold+4*turn-34*u*t*t-9*ramp(.84,1,u)-20*ramp(.26,0,t);
   return p;
  };
  const w=24,h=26;
  const grid=Array.from({length:w+1},(_,i)=>Array.from({length:h+1},(_,j)=>{
   const u=i/w,t=j/h,p=point(u,t);
   const a=minus(point(u+.001,t),point(u-.001,t)),b=minus(point(u,t+.001),point(u,t-.001));
   const n=unit(cross(a,b)).map(x=>x*side);
   return {p,n,back:p.map((x,i)=>x-2*n[i])};
  }));
  for(let i=0;i<w;i++)for(let j=0;j<h;j++){
   const q=[grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]];
   for(const k of [0,1,2,0,2,3]){
    const v=q[k];vertex(v.p,v.n,i===0);
   }
   for(const k of [3,2,0,2,1,0]){
    const v=q[k];vertex(v.back,v.n.map(x=>-x),false);
   }
   for(let k=0;k<4;k++){
    if(![j===0,i===w-1,j===h-1,i===0][k])continue;
    const a=q[k],b=q[(k+1)%4];
    const n=unit(cross(minus(b.p,a.p),a.n)).map(x=>x*side);
    for(const v of [a.p,b.p,b.back,b.back,a.back,a.p])vertex(v,n,true);
   }
  }
 }
 const original=m.e.length;
 for(const k of Object.keys(extra)){
  const length=k==='uv'?original*2:m[k].length;
  const result=new Float64Array(length+extra[k].length);
  if(k==='uv')result.fill(-1);
  result.set(m[k]);result.set(extra[k],length);m[k]=result;
 }
}
