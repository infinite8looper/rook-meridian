// Turned cuffs in the seated Hearth take. Keep the original joints and
// grip poses. Correct the surfaces before the renderer builds normals.
import {forearmChart} from './motor-complexion.mjs';
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);

export function fitArms(model,part){
 if(model.role==='rook')listeningArms(model,part);
 if(model.role==='kade')reachingArm(model,part);
}

function reachingArm(m,part){
 const {xyz,press,albedo}=m;
 const layers=[xyz,press.rest,press.end],cap=[];
 for(let i=0;i<m.meta.vertices;i++){
  const j=3*i,x=xyz[j],y=xyz[j+1],z=xyz[j+2],label=part(i);
  if(x<0){
   if(label==='sleeve'&&y>1.165)cap.push(j);
   // The shoulder roll behind the plate is folded cloth. Follow
   // the pleats of the unmounted roll, independent of the camera.
   if(label==='pauldron-twill'){
    const line=Math.cos(51*(y-1.354)/.093+13*z);
    const welt=1-ease((Math.abs(line)-.73)/.23);
    const wear=.92+.12*Math.sin(533*y+256*x)+.08*Math.cos(951*x-227*z)+.24*welt;
    albedo[j]=.285*wear;albedo[j+1]=.277*wear;albedo[j+2]=.342*wear;
   }
   continue;
  }
  if(x<.16||y<.830||y>1.097)continue;
  if(label==='sleeve'){
   // Pull the facing and the outer roll in together around the arm.
   const t=ease((1.097-y)/.064);
   for(const p of layers){
    p[j]-=(x-.220)*.095*t;
    p[j+2]-=(z+.012)*.083*t;
   }
   continue;
  }
  if(y>1.062||!(label==='arm'||label==='hand'||label==='liner'))continue;
  // Centreline from rings through the heel, wrist seam and cuff.
  // Apply one displacement to both copies of the seam, and taper to
  // zero before the thumb web, fingertips and buried upper boundary.
  const t=y-.916;
  const cx=.225-.069*t,cz=.014-.215*t+.010*ease(-t/.044);
  const fit=ease((y-.839)/.048)*(.224-.305*ease((y-.913)/.084))*ease((1.062-y)/.048);
  for(const p of layers){
   p[j]+=(x-cx)*fit;
   p[j+2]+=(z-cz)*fit*.95;
  }
 }
 // Lift the braced sleeve cap into the padded roll after the elbow
 // has bent. Keep the rear seam and the ceramic mount independent.
 const flex=m.flexSleeve;
 m.flexSleeve=(p,frames)=>{
  flex(p,frames);
  for(const j of cap){
   const front=ease((p[j+2]-.310)/.105),side=ease((-p[j]-.19)/.072);
   const under=ease((1.285-p[j+1])/.062);
   const v=ease((xyz[j+1]-1.165)/.168)*(.08+.92*front);
   p[j]-=.011*v*side;
   p[j+1]+=.0195*v*under;
   p[j+2]+=.0185*v;
  }
 };
}

function joint(f,q){
 return [0,4,8].map(k=>f[k]*q[0]+f[k+1]*q[1]+f[k+2]*q[2]+f[k+3]);
}

// Find the binding and both rows of stitching as complete strips.
// All three run from the armpit over the shoulder. The adjoining
// leather extends higher and the long seams continue to the cuff.
function armhole({mesh,meta,xyz},part){
 const id=Uint32Array.from({length:meta.vertices},(_,i)=>i);
 const left=i=>xyz[3*i]<0&&part(i)==='sleeve';
 function root(i){
  while(id[i]!==i)i=id[i]=id[id[i]];
  return i;
 }
 const index=mesh.castIndex;
 for(let k=0;k<index.length;k+=3){
  const a=index[k],b=index[k+1],c=index[k+2];
  if(!left(a)||!left(b)||!left(c))continue;
  id[root(b)]=id[root(c)]=root(a);
 }
 const strips=new Map();
 for(let i=0;i<id.length;i++)if(left(i)){
  const key=root(i),y=xyz[3*i+1];
  if(!strips.has(key))strips.set(key,{lo:y,hi:y,ids:[]});
  const s=strips.get(key);
  s.lo=Math.min(s.lo,y);s.hi=Math.max(s.hi,y);s.ids.push(3*i);
 }
 return [...strips.values()].filter(s=>s.lo>1.18&&s.lo<1.22&&s.hi>1.36&&s.hi<1.41).flatMap(s=>s.ids);
}

function listeningArms(m,part){
 const {xyz,bones,albedo,mesh}=m;
 const stitching=armhole(m,part);
 forearmChart(m,part);
 const limbs=[[],[]],wrist=new Map();
 for(let i=0;i<m.meta.vertices;i++){
  const j=3*i,x=xyz[j],y=xyz[j+1];
  if(y<=.803||y>=1.274)continue;
  const label=part(i);
  if(label!=='sleeve'&&label!=='arm'&&label!=='hand'&&label!=='band')continue;
  limbs[+(x>0)].push(j);
  if(y<.9&&(label==='hand'||label==='arm')){
   // Separate paint charts share a single skin normal and colour
   // along the actual wrist edge. Never merge nearby fingers or trim.
   const key=x+','+y+','+xyz[j+2],other=wrist.get(key);
   if(other===undefined)wrist.set(key,j);
   else if(part(other/3)!==label){
    m.seam.push(other,j);
    for(let k=0;k<3;k++)albedo[j+k]=albedo[other+k]=(albedo[j+k]+albedo[other+k])*.5;
    mesh.e[i]*=.76;mesh.e[other/3]*=.76;
   }
  }
 }
 // Measure along the posed radius and ulna. Expand perpendicular to
 // their axis, preserving the counter contact and the space between
 // the crossed arms. The left sleeve gathers inside the bent elbow.
 m.flexSleeve=(p,frames)=>{
  // Seat the raised thread against the back of the gathered sleeve.
  for(const j of stitching){
   const t=ease((1.267-xyz[j+1])/.042)*ease((-xyz[j+2]-.046)/.035);
   p[j]+=.0012*t;
   p[j+2]+=.0008*t;
  }
  for(const [side,ids] of limbs.entries()){
   const {e,w}=bones[side],id=2+6*side;
   const origin=joint(frames[id+2],w),elbow=joint(frames[id],e);
   const a=elbow.map((v,k)=>v-origin[k]),len=Math.hypot(...a);
   const [ax,ay,az]=a.map(v=>v/len),horizontal=Math.hypot(ax,az);
   if(horizontal<1e-6)continue;
   for(const j of ids){
    const y=xyz[j+1],rx=p[j]-origin[0],ry=p[j+1]-origin[1],rz=p[j+2]-origin[2];
    const u=rx*ax+ry*ay+rz*az;
    const up=(ry-u*ay)/horizontal,across=(-rx*az+rz*ax)/horizontal;
    const weight=ease((y-.804)/.067)*ease((1.274-y)/.126);
    const muscle=.155+.202*ease((u-.012)/.187),fold=ease((u-.114)/.075);
    const lift=side?muscle*(1-.22*fold):.082+.31*fold;
    const h=weight*(lift*up+(side?-.008:.009)*fold)*ease((p[j+1]-.980)/.027);
    const d=weight*(side?.156:.076)*across*ease((p[j+2]-.374)/.092);
    p[j]+=(-ay*ax*h-az*d)/horizontal;
    p[j+1]+=horizontal*h;
    p[j+2]+=(-ay*az*h+ax*d)/horizontal;
   }
  }
 };
}
