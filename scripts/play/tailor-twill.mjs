// Rook's work trousers. Dimensions are in the same neutral millimetres
// as the body. Keep the main shell continuous across the fork. Every
// pocket, welt and turn-up is another piece of cloth on that shell.
import {grid,cord} from './tailor-coat.mjs';
import {solveSurface} from './solve-neutral.mjs';
import {fine} from './studio-volume.mjs';
import {legBoundary} from './tailor-stance.mjs';
import {project} from './reference-tailor.mjs';

const mix=(a,b,t)=>a+(b-a)*t;
const ramp=(a,b,x)=>{
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return t*t*(3-2*t);
};
const bell=t=>Math.exp(-t*t);
const tau=2*Math.PI;

// Trace from the folded hem towards the hip. The leg axes are only a
// coordinate system for the folds. The underlying section still comes
// from the measured and draped garment.
function axis(y){
 const ankle=ramp(540,180,y),thigh=ramp(470,835,y);
 return [121+18*ankle-38*thigh,-16-31*ankle+27*thigh];
}

// A raised ridge and its narrower trough. Terminate folds as they wrap
// around the seam. Keep the knee cap free to stretch on the front.
function wrinkle(at,width){
 return bell(at/width)-.64*bell((at+width*1.17)/(.76*width));
}
export function breakTwill([x,y,z]){
 if(y>=990||y<=116)return [x,y,z];
 const side=x<0?-1:1,[cx,cz]=axis(y),dx=Math.abs(x)-cx,dz=z-cz;
 const d=Math.hypot(dx,dz)||1,u=dx/d,v=dz/d;
 const {sin,cos}=Math,a=Math.atan2(v,u);
 const front=ramp(-.55,.65,v),back=1-front;
 const lateral=ramp(.1,.96,Math.abs(u));
 const knee=478+side*12,heel=202+side*8;
 const mid=(y-knee)/75;
 const leg=ramp(805,650,y);
 // Diagonal tension lines radiating out from each side of the seat.
 const seat=back*(5.9*wrinkle(y-754+23*u+11*sin(3*a)+5*side,13)
  +4.6*wrinkle(y-704-43*u+9*cos(4*a)+side*13,16)
  +3.6*wrinkle(y-644+38*u+side*12,17));
 const fly=front*(3.8*wrinkle(y-798-24*u+side*5,13)+3.2*wrinkle(y-765+29*u,10)
  +2.4*wrinkle(y-853+16*u-5*cos(4*a),12));
 const bend=back*(6.3*wrinkle(y-knee-29*u+side*5,11)
  +4.7*wrinkle(y-knee-42+19*u,14)+4*wrinkle(y-knee+29+18*u,12));
 const outer=front*(5.2*wrinkle(y-knee+34+31*u+side*8,15)
  +3.1*wrinkle(y-knee+9+45*u,13)+4.5*wrinkle(y-knee-57-56*u,16));
 // Pushed-up cloth above the boot. Phase and slope differ on each leg.
 const stack=6*wrinkle(y-heel+53-8*sin(3*a+side)-12*u,11)
  +5.6*wrinkle(y-heel+16+19*u+8*cos(4*a),13)
  +5.8*wrinkle(y-heel-30-32*u+side*14,17)
  +3.4*wrinkle(y-heel-83+38*u+13*sin(2*a+side),19);
 const grain=(1.7*sin(6*a+y*.014+side)+1.1*cos(9*a-y*.021)
  +.85*sin(3*a+y*.064+side))*(.55+.55*bell(mid)+.42*bell((y-heel)/84));
 const relief=grain+seat+fly+bend+outer+stack;
 const taper=ramp(116,151,y)*ramp(990,924,y)*ramp(0,37,Math.abs(x));
 // The profile and front widths are already constrained by the donor.
 // Taper excess material between those measured tangents at the calves.
 const bias=leg*(1.8+3.5*(2*u*v)**2)*ramp(545,270,y);
 const move=taper*(relief-bias);
 return [x+side*u*(move*(.85-.17*lateral)),y,z+v*move];
}

// Bin edges by height. Intersect the triangles exactly at the requested
// level instead of fitting the pocket to the nearest vertex ring.
export function clothRay(mesh){
 const bins=new Map(),points=mesh.vertices;
 for(const tri of mesh.triangles){
  const t=tri.map(i=>points[i]),heights=t.map(p=>p[1]);
  const last=Math.floor(Math.max(...heights)/8);
  for(let j=Math.floor(Math.min(...heights)/8);j<=last;j++){
   if(!bins.has(j))bins.set(j,[]);
   bins.get(j).push(t);
  }
 }
 return (ox,y,oz,dx,dz,offset=0)=>{
  let dist=Infinity;
  for(const t of bins.get(Math.floor(y/8))||[]){
   let u,v;
   for(let i=0;i<3;i++){
    const a=t[i],b=t[(i+1)%3];
    if((a[1]>y)===(b[1]>y))continue;
    const s=(y-a[1])/(b[1]-a[1]);
    const x=mix(a[0],b[0],s)-ox,z=mix(a[2],b[2],s)-oz;
    if(u===undefined){u=x;v=z;continue}
    const f=u*dz-v*dx,g=x*dz-z*dx;
    if((f>0)!==(g>0)){
     const r=f/(f-g),d=dx*mix(u,x,r)+dz*mix(v,z,r);
     if(d>0&&d<dist)dist=d;
    }
    break;
   }
  }
  if(!Number.isFinite(dist))throw Error('Missed '+mesh.name+' at '+[ox,y,oz,dx,dz]);
  return [ox+dx*(dist+offset),y,oz+dz*(dist+offset)];
 };
}

// Recover extra room from the visible cloth edges. Use both standing
// profiles and the first rear angle. Keep rear-2 out of this solve,
// and exclude the section occluded by the hands. Only a change in
// radius can survive this pass. The body and pose never move.
function fitEase(mesh,views){
 const targets=Object.values(views).filter(v=>v.name.startsWith('body')||v.name==='rear-1').map(v=>({...v}));
 const points=Float64Array.from(mesh.vertices.flat()),index=Int32Array.from(mesh.triangles.flat(),i=>3*i);
 const rows=solveSurface({points,index},targets,{volume:fine,garments:true,steps:4,band:[122,665],stiffness:.045,
  viewWeights:{'body-1':2,'body-4':2,'rear-1':2.6},log:()=>{}});
 return fine.displacement(fine.readGrid(rows));
}

// A section can match both principal widths and still be too square
// on the bias. Measure the visible tangents of each leg in the angled
// paintings. Average neighbouring rows so a wrinkle, or a single bad
// segmentation row, cannot carve a notch across the fabric.
function biasFit(views){
 const targets=['body-2','body-6','rear-1'].map(key=>{
  const v=views[key],radius=Math.ceil(14*v.scale);
  const edges=Array.from({length:v.height},(_,row)=>
   [false,true].map(right=>[0,1].map(edge=>legBoundary(v,row,right,edge))));
  return {v,radius,edges};
 });
 return (x,y,z,dx,dz)=>{
  const bias=4*dx*dx*dz*dz*ramp(167,231,y)*ramp(781,695,y);
  if(bias<.001)return 0;
  let take=0,limit=Infinity;
  for(const {v,radius,edges} of targets){
   // Apply both cuts of the same pattern. The unused rear view stays
   // independent. Never infer an inseam through an overlapping leg.
   for(const mirror of v.name==='rear-1'?[1,-1]:[1]){
    const facing=dz*v.sin-dx*mirror*v.cos;
    if(Math.abs(facing)<.5)continue;
    const [u,t]=project(v,[x*mirror,y,z]);
    const edge=Number(facing>0),side=Number(x*mirror>0);
    let sum=0,seen=0;
    for(let i=-radius;i<=radius;i++){
     const line=edges[Math.floor(t)+i]?.[side][edge];
     if(line==null)continue;
     seen++;
     const error=(u-line)*Math.sign(facing)/v.scale;
     sum+=Math.min(18,Math.max(0,error))*(radius+1-Math.abs(i));
    }
    const excess=sum/(radius+1)**2;
    take=Math.max(take,excess);
    // Preserve the front silhouette at a grazing angle. Allow a
    // 4 mm fold and more slack where the surface turns out of view.
    if(v.name!=='rear-1'&&seen>=radius)limit=Math.min(limit,excess+4+45*(1-Math.abs(facing)));
   }
  }
  return Math.min(limit,take)*bias;
 };
}

// Diffuse the requested change over neighbouring triangles. Smoothing
// the vertices themselves would iron out the twill and alter the hem.
function relaxCut(mesh,cut){
 const n=cut.length,weights=new Float64Array(n),next=new Float64Array(n);
 const faces=mesh.triangles;
 for(const [a,b,c] of faces){weights[a]+=2;weights[b]+=2;weights[c]+=2}
 for(let pass=0;pass<10;pass++){
  next.fill(0);
  for(const [a,b,c] of faces){
   next[a]+=cut[b]+cut[c];
   next[b]+=cut[a]+cut[c];
   next[c]+=cut[a]+cut[b];
  }
  for(let i=0;i<n;i++)if(weights[i])cut[i]=.25*cut[i]+.75*next[i]/weights[i];
 }
}

// The folds cannot pull through the calf or the boot shaft. Raycast
// from within each leg, then ease up to a small positive clearance.
// Below the shaft the turn-up is already supported by the last.
function drape(mesh,body,boots,views){
 const lower={...body,triangles:body.triangles.filter(t=>t.some(i=>body.vertices[i][1]<800))};
 const inner=clothRay(lower),last=boots.map(clothRay);
 mesh.vertices=mesh.vertices.map(breakTwill);
 const moveFit=fitEase(mesh,views),takeIn=biasFit(views),goal=[];
 const cut=new Float64Array(mesh.vertices.length);
 const rows=mesh.vertices.map((q,i)=>{
  const [x,y,z]=q;
  if(y<116||y>781)return;
  const [cx,cz]=axis(y),ox=cx*Math.sign(x);
  const d=Math.hypot(x-ox,z-cz),dx=(x-ox)/d,dz=(z-cz)/d;
  const required=(hit,h)=>{
   const v=hit(ox,h,cz,dx,dz);
   return Math.hypot(v[0]-ox,v[2]-cz);
  };
  let radius=required(inner,y)+2.8;
  if(y<192){
   const shaft=required(last[x>0?0:1],Math.min(y,179))+2.1;
   radius=Math.max(radius,shaft*ramp(192,183,y));
  }
  moveFit(x,y,z,goal);
  const fit=((goal[0]-x)*dx+(goal[2]-z)*dz)*ramp(116,150,y)*ramp(680,645,y);
  cut[i]=takeIn(x+dx*fit,y,z+dz*fit,dx,dz);
  return {d,radius,fit,dx,dz};
 });
 relaxCut(mesh,cut);
 mesh.vertices=mesh.vertices.map((q,i)=>{
  if(!rows[i])return q;
  const [x,y,z]=q,{d,radius,fit,dx,dz}=rows[i];
  const delta=fit-cut[i]*ramp(0,.36,Math.abs(2*dx*dz));
  const gap=radius-d-delta;
  const move=delta+Math.max(0,gap)+Math.max(0,3-Math.abs(gap))**2/12;
  return [x+dx*move,y,z+dz*move];
 });
}

// Patch corner picks from body-4 in pixels, measured outwards from
// the centre seam. Solve on the draped seat so the patch follows the
// cloth in the other views, including the turn at the outer corner.
function patchPattern(view,sign,surface){
 function pin(offset,row){
  let y=view.level+(view.height/2-row)/view.scale,angle;
  for(let pass=0;pass<2;pass++){
   let lo=-2.1,hi=-.43;
   for(let step=0;step<15;step++){
    angle=(lo+hi)/2;
    const [x]=project(view,surface(angle,y,2));
    if(sign*(x-view.center)<offset)lo=angle;
    else hi=angle;
   }
   const [,v]=project(view,surface(angle,y,2));
   y+=(v-row)/view.scale;
  }
  return {angle,y};
 }
 const top=[pin(20,330),pin(64,331)];
 const end=[pin(22,384),pin(43,394),pin(65,384)];
 return (u,v,rise=0)=>{
  const i=u<.5?0:1,t=u*2-i;
  const a=mix(top[0].angle,top[1].angle,u);
  const b=mix(end[i].angle,end[i+1].angle,t);
  const sag=2.4*Math.sin(Math.PI*u);
  const y=mix(mix(top[0].y,top[1].y,u)-sag,mix(end[i].y,end[i+1].y,t),v);
  const fold=1.9*bell((v-.025)/.04)+.75*bell((v-.11)/.018);
  const lift=2.1+fold+sag*Math.sin(Math.PI*v)+.56*Math.cos(11*u+2*v+sign);
  return surface(mix(a,b,v),y,lift+rise);
 };
}

export function finishTwill(mesh,body,boots,views){
 drape(mesh,body,boots,views);
 const out=[mesh],layer='trousers';
 const shoot=clothRay(mesh);
 const path=(name,kind,n,point,r)=>out.push(cord(name,kind,layer,Array.from({length:n+1},(_,i)=>point(i/n)),r));
 const panel=(name,kind,n,m,point,flip)=>out.push(grid(name,kind,layer,n,m,point,flip));
 for(const sign of [-1,1]){
  const label=sign===1?'Right ':'Left ';
  const surface=(angle,y,rise=0)=>{
   const [cx,cz]=axis(y);
   return shoot(sign*cx,y,cz,sign*Math.cos(angle),Math.sin(angle),rise);
  };
  const pocket=patchPattern(views['body-4'],sign,surface);
  panel(label+'back pocket','denim',24,36,pocket,sign<0);
  const border=(u,v,side,r)=>{
   if(side===0)return pocket(u,v,r);
   if(side===1)return pocket(v,1-u,r);
   if(side===2)return pocket(1-u,1-v,r);
   return pocket(1-v,u,r);
  };
  for(let j=0;j<4;j++){
   // Turn every edge back into the cloth. Send each stitch below
   // the patch between its exposed spans, including around the point.
   panel(label+'pocket return '+j,'weltDark',36,2,(u,t)=>border(0,u,j,-5*t),sign>0);
   path(label+'patch '+j,'weltDark',36,q=>border(0,q,j,.35),1.18);
   for(const [t,radius] of [[.037,.7],[.066,.47]]){
    const count=j%2?32:28;
    path(label+'patch '+j+' '+t,'topThread',count*4,q=>
     border(t,t+(1-2*t)*q,j,1.02-1.9*Math.cos(Math.PI*count*q)**6),radius);
   }
  }
  path(label+'pocket lip','topThread',24,u=>pocket(.04+.92*u,.11,1.05),.81);
  for(const edge of [0,1]){
   path(label+'bar tack '+edge,'topThread',30,t=>pocket(
    edge+(1-2*edge)*(.034+.019*Math.cos(10*Math.PI*t)),.025+.079*t,1.25),.8);
  }
  const seam=(t,a,rise)=>{
   const y=108+859*t;
   return surface(a+.08*Math.sin(t*5.1)+.034*Math.sin(17*t+sign),y,rise);
  };
  for(const [a,kind,width] of [[0,'weltDark',1.55],[.048,'topThread',.66],[-.048,'topThread',.68]]){
   path(label+'outseam '+a,kind,174,t=>seam(t,a,1.16),width);
  }
  // Full wrap around each boot shaft. Carry the break across the
  // instep on the front and let the back fall closer to the sole.
  const cuff=(u,v,rise=0)=>{
   const a=tau*u;
   const y=101+8.5*(.5+.5*Math.sin(a))+1.9*Math.cos(3*a+sign)+22*v;
   return surface(a,y,1.7+1.25*Math.sin(v*Math.PI)+rise);
  };
  panel(label+'twill hem','denim',72,5,cuff,sign===1);
  for(const [v,kind,r] of [[0,'weltDark',1.55],[.18,'topThread',.75],[.84,'topThread',.68]]){
   path(label+'turn-up '+v,kind,72,u=>cuff(u,v,1),r);
  }
  const slash=(t,rise)=>surface(.26+.47*t,845+110*t,rise);
  path(label+'slash pocket','weltDark',26,u=>slash(u,1.3),3.7);
  path(label+'slash fold','denim',26,u=>surface(.32+.47*u,845+110*u,1.8),2.4);
  path(label+'slash stitch','topThread',26,u=>surface(.37+.47*u,845+110*u,1.7),.8);
 }
 for(const sign of [-1,1]){
  const name=sign>0?'Fly':'Seat seam';
  const seam=(u,t)=>{
   const y=784+179*t,x=sign>0?u+19*ramp(0,.16,t):u;
   return shoot(x,y,0,0,sign,1.25);
  };
  path(name,'weltDark',40,t=>seam(0,t),2.1);
  for(const offset of [-4,4])path(name+' '+offset,'topThread',40,t=>seam(offset,t),.72);
 }
 return out;
}
