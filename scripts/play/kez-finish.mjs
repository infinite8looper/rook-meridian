import {kezPigment} from './kez-pigment.mjs';
import {pigmentAt} from './cast-islands.mjs';
import {strandAxes,strandLight} from './cast-strands.mjs';

export const kezColors={body:'#92b2ca',hair:'#392821',eye:'#c1a08c',pupil:'#1e130f',iris:'#63432b',irisCore:'#51301d',limbus:'#31251b'};

// Projection is fixed in the portrait frame, including while turning.
// Material switches change shading alone and never affect visibility.
export function kezShadow(meshes){
 const step=3,grid=new Uint8Array(96**3);
 const cell=(x,y,z)=>Math.floor((x+144)/step)+96*(Math.floor((y-1450)/step)+96*Math.floor((z+128)/step));
 for(const mesh of meshes)if(mesh.control&&mesh.control!=='curls'){
  for(let i=0;i<mesh.vertices.length;i+=mesh.fibre?6:1){
   const [x,y,z]=mesh.vertices[i],pos=cell(x,y,z);
   const n=mesh.control==='bed'?4:2;
   for(let j=-n;j<=n;j++)for(let k=-n;k<=n;k++)for(let l=-n;l<=n;l++){
    const q=pos+j+96*(k+96*l);
    const w=Math.round(255*Math.max(0,1-Math.hypot(j,k,l)/(n+.4)));
    if(w>grid[q])grid[q]=w;
   }
  }
 }
 return (x,y,z)=>{
  const q=cell(x,y,z);
  return ((grid[q]||0)*4+(grid[q-1]||0)+(grid[q+1]||0)+(grid[q+96]||0)+(grid[q-96]||0))/2040;
 };
}

export function kezFinish(meshes,rgba,ids,xyz,depth,w,h,sheets,views,on,S,C){
 if(!on||!sheets.face)return;
 const maps=sheets.kez??=kezPigment(sheets.face,views);
 const axes=sheets.axes??=new WeakMap();
 const signature=meshes.length+'-'+meshes[1]?.kind+'-'+meshes.at(-1)?.name;
 if(sheets.shadowKey!==signature){
  sheets.shadowKey=signature;
  sheets.contact=kezShadow(meshes);
 }
 const a=[0,0,0],b=[0,0,0],spec=[0,0,0];
 const smooth=(x,l,r)=>{
  const t=Math.min(1,Math.max(0,(x-l)/(r-l)));
  return t*t*(3-2*t);
 };
 const blend=t=>{for(let k=0;k<3;k++)a[k]+=t*(b[k]-a[k])};
 const front=views['face-1'],back=views['face-4'];
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const piece=meshes[ids[i]],p=i*4;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],r=Math.abs(x+.93);
  const right=x>-.93,side=views[right?'face-3':'face-5'];
  const k=8000/(8000-z),l=8000/(8000-x*side.sin);
  const u=255.5+k*(front.center-256-front.scale*x),v=255.5+k*(front.level-y)*front.scale;
  const s=255.5+l*(side.center-256+side.scale*z*side.sin),t=255.5+l*(side.level-y)*side.scale;
  if(piece.kind==='eye'){
   const [cx,cy]=piece.vertices[0],dx=x-cx,dy=y-cy;
   const d=Math.hypot(dx,dy),theta=Math.atan2(dy,dx);
   const light=99*Math.exp(-((dx+2.35)**2+(dy-.66)**2)*1.41);
   const veins=Math.sin(43*theta+1.04*d)+Math.sin(69*theta-2.4*d);
   const shade=.76-.38*smooth(dy,0,3.5)-.19*smooth(d,6,12);
   const iris=smooth(d,2.14,2.65)*(1-.59*smooth(d,4.9,5.85));
   for(let c=0;c<3;c++){
    const color=[23,17,14][c]+iris*([91,62,40][c]+8*veins);
    rgba[p+c]=(color+smooth(d,5.85,6.4)*([159,138,128][c]-color))*shade+light;
   }
   continue;
  }
  if(piece.layer==='hair'){
   const face=piece.control==='moustache'||piece.control==='brows';
   if(face){
    pigmentAt(maps.moustache,282+(u-282)*.79,284+(v-284)*.49,a);
   }else{
    const df=z>12?pigmentAt(maps.hairFront,u,v,a):pigmentAt(maps.hairBack,back.center+back.scale*x,256+(back.level-y)*back.scale,a);

    const ds=pigmentAt(right?maps.hairRight:maps.hairLeft,s,t,b);
    const f=smooth(r,21,76)*smooth(Math.abs(z-12),111,33);
    blend(f);
    const gap=df*(1-f)+ds*f;
    if(gap>3){
     pigmentAt(maps.hairBack,270+1.05*x+.44*z,183+.72*(1600-y)+.29*z,b);
     blend(smooth(gap,3,15));
    }
   }
   let gain=.72+.48*rgba[p]/57,highlight=0;
   if(piece.fibre){
    if(!axes.has(piece))axes.set(piece,strandAxes(piece));
    strandLight(axes.get(piece),x,y,z,S,C,spec);
    gain=(.81+.15*spec[1]+.16*spec[2])*piece.tone;
    highlight=(spec[0]*16+spec[1]*7)*piece.tone;
   }
   if(face){
    const tone=piece.control==='brows'?.81:1;
    for(let c=0;c<3;c++)a[c]=(.59*a[c]+.41*[65,47,34][c])*tone;
   }
   for(let c=0;c<3;c++)rgba[p+c]=a[c]*gain+highlight*(1-.17*c);
   continue;
  }
  const direct=rgba[p]/146;
  const dist=pigmentAt(maps.front,u,v,a);
  const distance=pigmentAt(right?maps.right:maps.left,s,t,b);
  const ear=smooth(r,63,71)*smooth(y,1549,1559)*smooth(y,1616,1606)*
   smooth(z,-27,-14)*smooth(z,29,17);
  const throat=smooth(y,1523,1486)*smooth(z,115,70);
  const sideWeight=smooth(r,38,63)*smooth(z,114,69);
  blend(sideWeight);
  const hidden=smooth(dist+(distance-dist)*sideWeight,4,14);
  if(hidden){
   pigmentAt(maps.front,212+8*Math.sin(.105*x+.06*z),222+5*Math.sin(.089*y+.032*z),b);
   blend(hidden);
  }
  // The back of the head is completely hidden in the paintings.
  // Never let frontal features shine through when the curls are hidden.
  const scalp=Math.max(smooth(z,44,5),smooth(y,1648,1681));
  if(scalp){
   const theta=Math.atan2(x,z)*5;
   const sampleX=210+7*Math.sin(theta+.031*y);
   const sampleY=222+5*Math.cos(.133*y+.039*z+theta*.8);
   pigmentAt(maps.front,sampleX,sampleY,b);
   for(let c=0;c<3;c++)b[c]=.22*b[c]+[109,73,53][c];
   blend(scalp);
  }
  const neck=Math.max(throat,smooth(z,62,28)*smooth(y,1588,1548));
  if(neck){
   const theta=Math.atan2(x,z+4);
   const U=theta/Math.PI*3,V=(y-1498)/38;
   const fold=a=>2*Math.abs(a-2*Math.floor((a+1)*.5))-1;
   pigmentAt(maps.throat,280+58*fold(U+.63),398+21*fold(V+.15),b);
   const sub=[0,0,0];
   pigmentAt(maps.throat,280+61*fold(U+.17),397+20*fold(V+.64),sub);
   for(let c=0;c<3;c++)b[c]=.54*b[c]+.46*sub[c];
   blend(neck);
  }
  if(ear){
   pigmentAt(right?maps.earRight:maps.earLeft,s*.82+(right?205:301)*.18,t*.77+231*.23,b);
   blend(ear);
  }
  const lip=smooth(z,100,119)*smooth(r,26,17)*smooth(y,1528,1533)*smooth(y,1548,1543);
  if(lip){
   pigmentAt(maps.lips,u,302+(v-302)*.44,b);
   blend(lip);
  }
  const orbit=smooth(r,48,38)*smooth(r,11,21)*smooth(Math.abs(y-1608),14,2)*smooth(z,65,89);
  const nostril=Math.exp(-(((r-10)/4.3)**2+((y-1568-.11*(r-10))/1.88)**2))*smooth(z,123,134);
  const seam=smooth(Math.abs(y-1539.8),1.85,.35)*lip;
  const lid=orbit*Math.exp(-(((y-1608.3+((r-31)*.15)**2)/5.4)**2));
  const shade=(.59+.48*direct)*(1-.38*lid)*(1-.35*sheets.contact(x,y,z))*(1-.12*orbit)*(1-.67*nostril)*(1-.71*seam);
  const n=Math.sin(Math.floor(x*1.8)*12.9898+Math.floor(y*1.8)*78.233+Math.floor(z*1.8)*83.255)*43758.5453;
  const grain=(n-Math.floor(n)-.5)*12;
  for(let c=0;c<3;c++)rgba[p+c]=a[c]*shade+grain;
 }
}
