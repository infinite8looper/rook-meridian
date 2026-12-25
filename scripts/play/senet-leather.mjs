// Worn shoulder leather sampled inside Senet's own stiffened straps.
// The coating, gouges, and oiled edges stay attached as she turns.
import {pigmentIsland} from './cast-islands.mjs';
import {swatchSampler} from './senet-twill.mjs';

export function senetLeather(sheets,views){
 const patch=(id,x,y,w,h,outline)=> {
  const [u,v]=views['face-'+id].cell;
  return pigmentIsland(sheets.face,[u+x,v+y,w,h],[outline],[],
   (r,g,b)=>r>36&&r-g<54&&r-g>=3&&g-b<31);
 };
 return [
  patch(1,102,477,40,34,[[1,6],[34,1],[39,34],[4,34]]),
  patch(1,415,474,32,37,[[2,1],[32,9],[31,37],[0,37]]),
  patch(4,109,423,48,45,[[0,16],[27,1],[48,28],[22,45]]),
  patch(4,369,426,45,44,[[14,0],[45,13],[27,44],[0,29]])
 ];
}

// Stamp cloth-adjacent surfaces into a rest-space volume once. Use the
// nearest occluder to avoid double-darkening the crossed leather straps.
// The material finish can drop this volume when the harness is hidden.
export function gearContact(mounts){
 const {round,min,max,floor,ceil,exp}=Math;
 const w=114,h=138,d=92,stride=w*h,values=new Float32Array(stride*d);
 const weight=Array.from({length:626},(_,i)=>.48*exp(-i/94)+.14*exp(-i/228));
 for(const m of mounts){
  if(!['saddle','case','strap','edge'].includes(m.kind))continue;
  for(const [px,py,pz] of m.vertices){
   const x=px/4+57,y=(py-956)/4,z=pz/4+39;
   for(let k=max(0,ceil(z-6));k<=min(d-1,z+6);k++)
    for(let j=max(0,ceil(y-6));j<=min(h-1,y+6);j++){
     const q=((j-y)**2+(k-z)**2)*16;
     if(q>625)continue;
     for(let i=max(0,ceil(x-6));i<=min(w-1,x+6);i++){
      const loc=i+w*j+stride*k,dist=round(q+16*(x-i)**2);
      if(dist<=625&&weight[dist]>values[loc])values[loc]=weight[dist];
     }
    }
  }
 }
 return (px,py,pz)=>{
  const x=px/4+57,y=(py-956)/4,z=pz/4+39;
  if(x<0||y<0||z<0||x>=w-1||y>=h-1||z>=d-1)return 1;
  const i=floor(x),j=floor(y),k=floor(z),u=x-i,v=y-j,t=z-k;
  const base=i+w*j+stride*k;
  const row=q=>(1-u)*values[q]+u*values[q+1];
  const plane=q=>(1-v)*row(q)+v*row(q+w);
  return 1-((1-t)*plane(base)+t*plane(base+stride));
 };
}

export function wornLeather(charts,kind,x,y,z,light,out,tmp){
 const {sin,cos,floor,min,max}=Math;
 const smooth=x=>{const t=max(0,min(1,x));return t*t*(3-2*t)};
 const hash=sin(39.61*floor(x*2.1)+63.11*floor(y*2.1)-31.62*floor(z*2.1))*954.54;
 const grit=hash-floor(hash)-.5;
 const wear=cos(.19*x-.084*z+.081*y+sin(.23*z))*sin(.14*y+.16*z);
 if(kind==='metal'||kind==='iron'){
  const gold=kind==='metal';
  const shine=light**2+smooth((light-.85)/.26)**4;
  const v=(gold?56:35)+shine*(gold?96:24)+grit*19+wear*7;
  out[0]=v;out[1]=v*.76;out[2]=v*.56;
  return;
 }
 if(kind==='slate'||kind==='paper'||kind==='leaf'||kind==='linen'){
  const base={slate:[49,57,62],paper:[202,166,124],leaf:[116,85,65],linen:[175,124,77]}[kind];
  const fray=kind==='linen'?23*sin(1.65*y+.31*x+.67*z):4*wear;
  for(let c=0;c<3;c++)out[c]=(base[c]+8*grit+fray)*(.39+.61*light);
  return;
 }
 const sampler=swatchSampler(smooth,out,tmp);
 const side=x>0?1:0,back=z<0;
 const bias=kind==='case'?13:kind==='strap'?26:0;
 const u=.96*x+.47*z+2*wear+2*cos(.12*y-.021*x)+bias;
 const v=y+.18*z+2*sin(.12*x+.09*z)+bias*.27;
 const a=.51*u+.24*v,b=.51*v-.24*u;
 out.fill(0);
 sampler(charts[side],a,b,.59);
 sampler(charts[back?2:3],.8*u-.27*v,.8*v+.27*u,.41);
 const crease=sin(x*.45-y*.38+z*.71+2.7*wear+.92*grit);
 const scars=max(0,crease+.52*grit+.27*wear-.97);
 const gain={edge:.57,saddle:1,strap:1.06,case:.87,cover:1.22,tab:1.24}[kind];
 if(!gain)throw Error('Missing leather finish '+kind);
 const rubbed=5*wear+76*scars+grit*16;
 for(let c=0;c<3;c++){
  const stain=kind==='cover'?[18,7,1][c]:0;
  out[c]=(out[c]+stain+rubbed*(1-c*.15))*gain*(.21+.74*min(1.2,light));
 }
}

// Short radiating creases where the leather draws the cloth in. Keep
// them in cloth coordinates so they follow the elbow around a turn.
export function clothRelief(x,y,z){
 const {abs,exp,sin,cos}=Math;
 const bell=x=>exp(-x*x);
 const u=abs(x),side=x>0?1:-1;
 const sleeve=bell((u-193)/40)*bell((y-1137)/190);
 const t=.086*y+.094*x+.033*z+1.6*sin(.047*y+.09*z);
 const rolled=sin(t)+.52*sin(t*2+.13*z)+.38*cos(.154*z-.04*x);
 const pinch=bell((y-1088)/130)*bell((u-67)/58);
 const v=.167*u+.052*y*side+.034*z+1.32*sin(.031*y+.06*x);
 const radiate=sin(v)+.34*sin(2*v+.043*z);
 const pleat=bell((y-1248)/111)*bell((u-75)/55)*
  sin(.09*x+.067*y+.033*z+.7*sin(.133*x-.072*z));
 return 1+.16*sleeve*rolled+.115*pinch*radiate+.074*pleat-.18*bell((u-133)/33)*bell((y-1204)/89);
}

export function finishSenetHarness(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured){
 const mounts=meshes.filter(m=>m.layer==='harness');
 if(!textured||!mounts.length||!sheets.face)return;
 const shadow=sheets.harnessContact??=gearContact(mounts);
 const charts=sheets.leather??=senetLeather(sheets,views);
 const out=[0,0,0],tmp=[];
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],p=i*4;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(m.layer==='harness'){
   wornLeather(charts,m.kind,x,y,z,pixels[p]/128,out,tmp);
   for(let c=0;c<3;c++)pixels[p+c]=out[c];
  }else if(m.layer==='shirt'){
   const gain=shadow(x,y,z)*clothRelief(x,y,z);
   for(let c=0;c<3;c++)pixels[p+c]*=gain;
  }
 }
}
