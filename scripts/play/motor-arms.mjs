// Turned cuffs in the seated Hearth take. Keep the original joints and
// grip poses. Correct the surfaces before the renderer builds normals.
import {fitElbow} from './motor-elbow.mjs';
import {settleSleeve,sleeveFlex} from './motor-flex.mjs';
import {forearmChart,keyArmChart} from './motor-complexion.mjs';
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);

export function fitArms(model,part,sleeve){
 if(model.role==='rook')listeningArms(model,part);
 if(model.role==='kade')reachingArm(model,part,sleeve);
}

function reachingArm(m,part,sleeve){
 const {xyz,press,albedo}=m;
 if(m.meta.labels.includes('pauldron-twill'))keyArmChart(m,part);
 const layers=[xyz,press.rest,press.end],cap=[],roll=[],gusset=[];
 // Ease the cloth over the outer pocket before the elbow solver binds
 // the trim. The previous trough between folds looked like a hinge
 // during extension. Carry the same rounded section into each pose.
 for(const i of sleeve||[]){
  const j=i*3,x=xyz[j],y=xyz[j+1],z=xyz[j+2];
  if(x<.18||y<1.195||y>1.276)continue;
  const weight=ease((x-.194)/.024)*ease((y-1.195)/.038)*ease((1.276-y)/.034);
  const contour=.244-.25*(y-1.204)-5*(z+.008)**2;
  const dx=weight*(contour-x)*.63;
  for(const p of layers)p[j]+=dx;
 }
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
  if(label==='sleeve'&&y>=.99&&y<=1.31){
   // End the inside fold before it can pinch the bottom of the
   // pocket on the outside of the arm.
   const pocket=ease((x-.200)/.016)*ease((y-1.157)/.025);
   roll.push([j,ease((y-1.09)/.044)*ease((1.31-y)/.064)*(1-pocket)]);
  }
  // The inside panel pulls free of the jacket when she brings
  // the elbow forward. Keep it clear of the pocket and plate.
  if(label==='sleeve'&&x<.180){
   const fill=ease((.18-x)/.067)*ease((y-1.236)/.039)*ease((1.344-y)/.064)*ease((z+.026)/.042);
   if(fill)gusset.push([j,fill]);
  }
  // Taper the working sleeve into the deltoid. The raised pocket
  // edge and the lining must clear the plate on the closing turn.
  if(label==='sleeve'&&y>1.25&&y<1.387){
   const edge=ease((x-.174)/.036),front=ease((z+.035)/.039);
   const cap=ease((y-1.289)/.032)*ease((1.387-y)/.045);
   const pocket=ease((y-1.25)/.035)*ease((1.319-y)/.04);
   for(const p of layers){
    p[j]-=edge*(cap*(.002+.004*front)+.004*pocket);
    p[j+2]-=.002*edge*front*cap;
   }
  }
  // The pocket used to form a second bend below the plate. Spread
  // that fullness up the deltoid and return a little of the inside
  // tuck to the armhole. Use the same pattern for all grip shapes.
  if(label==='sleeve'&&y>1.2&&y<1.36){
   const outside=ease((x-.183)/.024);
   const fill=ease((y-1.244)/.067)*ease((1.35-y)/.028);
   const tuck=ease((y-1.201)/.043)*ease((1.29-y)/.038);
   const inside=ease((.165-x)/.050)*ease((z+.028)/.040);
   const shift=ease((y-1.205)/.06)*ease((1.351-y)/.046);
   const armhole=ease((y-1.273)/.041)*ease((1.35-y)/.03);
   const width=outside*(.0065*fill-.004*tuck)+inside*(.003*shift-.020*armhole);
   for(const p of layers){
    p[j]+=width;
    p[j+1]+=.0015*inside*shift;
   }
  }
  if(label==='arm'||label==='hand'){
   albedo[j+1]*=1.065;
   albedo[j+2]*=1.14;
  }
  if(x<.16||y<.830||y>1.097)continue;
  if(label==='sleeve'){
   // Faded cotton on the underside of the turned edge.
   const wear=ease((1.095-y)/.037);
   for(let k=0;k<3;k++)albedo[j+k]+=wear*(.084+.12*albedo[j+k]);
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
 const fold=sleeve&&fitElbow(m,sleeve);
 const flex=m.flexSleeve;
 m.flexSleeve=(p,frames)=>{
  flex(p,frames);
  const {s,e,w}=m.bones[1];
  const shoulder=joint(frames[8],s),elbow=joint(frames[8],e);
  const basis=settleSleeve(p,roll,shoulder,elbow,joint(frames[10],w),m.bench);
  const release=ease((.166+elbow[2]-shoulder[2])/.061);
  for(const [j,fill] of gusset){
   p[j]-=(.011+.007*release)*fill;
   p[j+1]-=.007*fill;
   p[j+2]+=.015*fill;
  }
  fold?.(p,frames,basis,elbow,shoulder);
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
  if(label==='sleeve')limbs[+(x>0)].push(j);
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
 const tissue=fitListenerSkin(m,part);
 const rolls=fitRolls(m,part);
 m.flexSleeve=(p,frames)=>{
  tissue(p,frames);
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
  rolls(p,frames);
 };
}

// Fit the wrist and forearm once, in the unbent pattern. Keep both
// paint charts together and leave the counter contact on the fist alone.
function fitListenerSkin(m,part){
 const {xyz,first,second,weight,bones,press}=m,skin=[];
 for(let i=0;i<m.meta.vertices;i++){
  const j=3*i,x=xyz[j],y=xyz[j+1],z=xyz[j+2];
  const label=part(i);
  if(y<=.804||y>1.255||!['arm','hand','band'].includes(label))continue;
  const side=+(x>0),{e,w}=bones[side];
  const d=e.map((v,k)=>v-w[k]),axis=d.map(v=>v/Math.hypot(...d));
  const along=axis[0]*(x-w[0])+axis[1]*(y-w[1])+axis[2]*(z-w[2]);
  const gain=(side?.15:.074)+(side?.044:.025)*ease((y-.905)/.063);
  const scale=(label==='band'?.15:gain*ease((y-.804)/.064)*ease((1.112-y)/.123));
  for(let k=0;k<3;k++){
   const delta=scale*(xyz[j+k]-w[k]-along*axis[k]);
   for(const p of [xyz,press.rest,press.end])p[j+k]+=delta;
  }
  if(label==='band'){
   // The band, stud and printed marks ride the last twist section.
   first[i]=second[i]=133;weight[i]=0;
  }else if(label==='arm'&&Math.abs(y-e[1])<.141){
   // Use the same hinge blend across a section, independent of skin
   // depth. Restore the radius lost by blending the two rotations.
   const t=32*ease(((e[1]-y)/(e[1]-w[1])-.08)/.79);
   first[i]=side?8:2;second[i]=(side?101:68)+Math.round(t);
   weight[i]=ease((e[1]+.120-y)/.240);
   skin.push(i);
  }
 }
 return sleeveFlex(m,skin,{skin:true});
}

// Leave room inside the gathered leather at each bent elbow. Taper
// into the upper arm seam and leave the bench contact undisturbed.
function fitRolls({xyz,meta,bones},part){
 const rolls=[[],[]],gussets=[[],[]];
 for(let i=0;i<meta.vertices;i++){
  const j=3*i,y=xyz[j+1],side=+(xyz[j]>0);
  const top=side?1.235:1.300;
  if(part(i)!=='sleeve'||y<.87)continue;
  // Open the underarm seam towards the torso in the upper arm frame.
  const g=ease((.191-Math.abs(xyz[j]))/.039)*ease((y-1.236)/.061)*ease((1.405-y)/.059);
  if(g)gussets[side].push([j,(side?-.007:.007)*g]);
  if(y>=top)continue;
  const elbow=ease((top-y)/(side?.082:.095))*ease((y-1.03)/.079);
  const cuff=side?0:.125*ease((1.02-y)/.061);
  const fold=side?0:ease((y-1.106)/.09)*ease((top-y)/.070);
  rolls[side].push([j,elbow,cuff,fold]);
 }
 return (p,frames)=>{
  for(const [side,ids] of rolls.entries()){
   const {e,s,w}=bones[side],id=2+side*6;
   const elbow=joint(frames[id],e),shoulder=joint(frames[id],s),wrist=joint(frames[id+2],w);
   const center=elbow.map((v,k)=>v+.24*(shoulder[k]-v));
   const cuff=wrist.map((v,k)=>v+.26*(elbow[k]-v));
   for(const [j,g] of gussets[side]){
    for(let k=0;k<3;k++)p[j+k]+=g*frames[id][k*4];
   }
   const drop=[-.003,-.024,.008];
   for(const [j,a,b,fold] of ids){
    const h=(side?.10:.24)*a*ease((p[j+1]-1.042)/.061);
    for(let k=0;k<3;k++){
     p[j+k]+=fold*drop[k]+h*(p[j+k]-center[k])+b*(p[j+k]-cuff[k]);
    }
   }
  }
 };
}
