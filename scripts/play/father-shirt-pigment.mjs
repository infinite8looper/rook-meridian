import {pigmentAt,pigmentIsland} from './cast-islands.mjs';

// The rasterizer uses the same neutral grey for each garment material.
// Read its red channel as incident light before applying the dyes.
export const fatherShirtColors=Object.fromEntries([
 'check','placket','checkCollar','navy','shellCollar','hood','lining','cuff',
 'tab','zipTape','stitch','steel','brass','button','cord','zipTeeth'
].map(key=>[key,'#808080']));

// Father 01, in local pixels of the identified cells. Keep each sampling
// footprint inside one piece of cloth, well clear of seams and hardware.
export function fatherShirtMaps(sheets){
 const navy=(r,g,b)=>b>g+5&&r<100;
 const cotton=(r,g,b)=>r-g<=27&&r>25&&b>35;
 function patch(sheet,index,poly,accept){
  const [cols,w,h]=sheet==='face'?[3,512,512]:sheet==='rear'?[2,543,1448]:[6,362,724];
  const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);
  const x=Math.min(...xs),y=Math.min(...ys);
  const rect=[x+w*((index-1)%cols),y+h*Math.floor((index-1)/cols),Math.max(...xs)-x,Math.max(...ys)-y];
  const region=poly.map(([u,v])=>[u-x,v-y]);
  const map=pigmentIsland(sheets[sheet],rect,[region],[],accept);
  const hist=[new Uint32Array(256),new Uint32Array(256),new Uint32Array(256)];
  for(let i=0;i<map.distance.length;i++)if(!map.distance[i]){
   for(let j=0;j<3;j++)hist[j][map.rgb[3*i+j]]++;
  }
  const quantile=q=>hist.map(counts=>{
   let n=Math.floor(q*map.count);
   for(let i=0;i<256;i++)if((n-=counts[i])<0)return i;
  });
  return {...map,sheet,rect,region,base:quantile(.5),dark:quantile(.06),bright:quantile(.96)};
 }
 const gingham=patch('face',6,[[350,352],[364,374],[351,403],[336,427],[312,466],
  [284,438],[304,422],[327,395],[344,372]],cotton);
 // At the two crease-free axes of the left collar, separate the two
 // mixed crossings. Stripe normals +32° and +136° in face-6. The
 // cream and navy extremes use quantiles to avoid edge blending.
 const sums=[[0,0,0],[0,0,0]],counts=[0,0];
 for(let i=0;i<gingham.distance.length;i++)if(!gingham.distance[i]){
  const x=i%gingham.w+gingham.rect[0]-1024,y=Math.floor(i/gingham.w)+gingham.rect[1]-512;
  const a=Math.cos((.848048*x+.529919*y-8.50)*Math.PI*2/17.6);
  const b=Math.cos((-.71934*x+.694658*y-5.87)*Math.PI*2/17.4);
  if(Math.abs(a)<.72||Math.abs(b)<.72||a*b>0)continue;
  const k=+(a>0);
  counts[k]++;
  for(let j=0;j<3;j++)sums[k][j]+=gingham.rgb[3*i+j];
 }
 const yarn=sums.map((rgb,k)=>rgb.map((v,j)=>counts[k]?v/counts[k]:gingham.base[j]));
 const front=patch('body',1,[[163,173],[181,182],[183,253],[174,277],[163,269],[148,266],[150,219]],navy);
 const back=patch('rear',1,[[138,400],[230,400],[240,475],[267,574],[267,682],[150,682],[138,594]],navy);
 const arm=patch('rear',1,[[315,312],[340,309],[356,329],[367,423],[385,545],
  [388,626],[355,632],[320,537],[292,426],[294,349]],navy);
 const collar=patch('face',1,[[86,424],[126,378],[153,347],[151,402],[165,445],[160,451],[114,432]],navy);
 const hood=patch('face',4,[[90,430],[154,393],[191,395],[182,467],[116,479],[86,463]],navy);
 const tab=patch('rear',1,[[374,710],[398,704],[401,715],[374,720]]);
 const lining=patch('face',1,[[132,467],[149,471],[169,478],[178,499],[145,499]]);
 const tape=patch('face',1,[[85,440],[107,446],[151,458],[152,462],[103,449],[85,444]]);
 const snap=patch('face',1,[[442,468],[446,466],[452,468],[455,473],[450,479],[443,477],[440,473]]);
 const button=patch('face',3,[[308,444],[313,443],[316,447],[312,451],[307,449]]);
 return {gingham,yarn,counts,front,back,arm,collar,hood,tab,lining,tape,snap,button};
}

// A round-edged yarn with gradually reduced contrast as the footprint
// approaches a complete repeat. The amount of cream is ~54 percent.
function fatherYarn(t,span){
 const d=Math.abs(t-Math.floor(t+.5));
 const half=Math.min(.27,.035+.5*span);
 const k=Math.max(0,Math.min(1,.5+.5*(d-.23)/half));
 return .54+(k*k*(3-2*k)-.54)*Math.max(0,Math.min(1,(1-span)*1.55));
}

function fatherChecks(m,atlas,x,y,z,light,footprint,rgba,i){
 const {sin,cos,abs,min,max}=Math;
 let u,v;
 if(m.kind==='checkCollar'){
  // Folded leaves turn the warp into the neck and the weft across
  // the stand. Opposite handedness on the two sides of the V.
  const a=m.side===1||m.side===-1?m.side*x:abs(x);
  const along=-.84*a+.54*z;
  const height=y-1420;
  u=(.85*along+.53*height)/12.25+.19;
  v=(.71*along-.71*height)/12.85+.41;
 }else{
  // Body-1 transverse dark centres at rows 164,170,175,181,187,
  // 193,199. Warp centres near x207,211,216,222. Wrap an integral
  // number of repeats round the torso, preserving phase at the back.
  const h=1359-y;
  const collar=max(0,min(1,(y-1260)/140));
  const split=159-.14*max(0,y-1290)-.21*max(0,y-1380);
  const a=abs(x);
  if(y>1110&&a>split){
   // Wrap each short sleeve about its own sloping axis. His 01
   // paintings reveal only the chest. Sleeve phase is inferred.
   const center=224-.257*(y-1140)-.206*max(0,y-1340);
   const depth=2-13*max(0,min(1,(y-1140)/125));
   const angle=Math.atan2((a-center)*(1.04+.33*collar),z-depth);
   u=angle*28/(2*Math.PI)+.31;
   v=(1360-y+.19*(a-center))/14.4+.35;
  }else{
   const plane=.77-.14*collar;
   const axis=8-20*collar;
   const angle=Math.atan2(x*plane,z-axis);
   const t=max(0,min(1,(abs(angle)-.49)/.68));
   const cylinder=angle*72/(2*Math.PI);
   u=x/13.25+(cylinder-x/13.25)*t*t*(3-2*t)+.36;
   v=h/(14.22+.00172*max(0,h-180));
  }
  if(m.kind==='placket')u-=.13;
 }
 // Drift with folds, keeping yarn intersections continuous on each leaf.
 u+=.044*sin(.031*y+.032*z)+.025*sin(.053*x+.076*y);
 v+=.043*sin(.086*x+.023*y)+.017*sin(.095*z+.11*x);
 const a=fatherYarn(u,footprint/13),b=fatherYarn(v,footprint/14);
 const warp=sin(2*Math.PI*17*u+.38*sin(12*v));
 const weft=cos(2*Math.PI*18*v+.27*sin(9*u));
 const fibres=(warp*(.28+.58*a)+weft*(.28+.58*b))*max(0,1-footprint/1.7);
 const gain=(.55+.50*light)*(1+.046*fibres+.017*sin(.23*x+.17*y+.09*z));
 const {gingham,yarn}=atlas;
 for(let j=0;j<3;j++){
  const blue=gingham.dark[j]*(1-a)+yarn[1][j]*a;
  const cream=yarn[0][j]*(1-a)+gingham.bright[j]*a;
  rgba[i+j]=gain*(blue*(1-b)+cream*b);
 }
}

// Bin small fixed trims once per frame. Only registered kinds participate.
// Their boundaries, attachment positions and shadows come from geometry.
function fatherClothKinds(m,atlas){
 if(m.layer&&m.layer!=='coat'&&m.layer!=='shirt')return;
 switch(m.kind){
  case 'check':case 'checkCollar':case 'placket':return {check:true};
  case 'navy':return {shell:true,map:atlas.front,gain:1};
  case 'hood':return {map:atlas.hood,gain:1};
  case 'shellCollar':return {map:atlas.collar,gain:1};
  case 'lining':return {map:atlas.lining,gain:1.15};
  case 'cuff':return {map:atlas.arm,gain:.78};
  case 'tab':return {map:atlas.tab,gain:1};
  case 'zipTape':return {map:atlas.tape,gain:.75};
  case 'stitch':return {map:atlas.collar,gain:1.32};
  case 'cord':return {map:atlas.collar,gain:.44};
  case 'zipTeeth':return {metal:atlas.snap.base,gain:.45};
  case 'steel':return {metal:atlas.snap.base,gain:1};
  case 'brass':return {metal:atlas.button.bright,gain:1};
  case 'button':return {metal:atlas.button.bright,gain:1.16};
 }
}

export function fatherShirtFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S=0,C=1){
 if(!textured||!sheets.face||!sheets.rear||!sheets.body)return;
 const atlas=sheets.fatherCloth??=fatherShirtMaps(sheets);
 const surfaces=meshes.map(m=>fatherClothKinds(m,atlas));
 const {abs,min,max,sin,cos,floor}=Math;
 const clamp=v=>min(1,max(0,v));
 const tile=(v,n)=>n-abs(abs(v)%(2*n)-n);
 const sampled=[0,0,0],other=[0,0,0];
 const steps=[-1,1,-w,w];
 for(let p=0;p<depth.length;p++){
  if(!depth[p])continue;
  const id=ids[p],surface=surfaces[id];
  if(!surface)continue;
  const k=3*p,i=4*p,x=xyz[k],y=xyz[k+1],z=xyz[k+2];
  let extent=0,count=0,occlusion=0;
  // Infer sample spacing in millimetres from the same visible patch.
  // A nearer cloth edge can shadow the material just behind it.
  for(let j=0;j<4;j++){
   const q=p+steps[j];
   if(j===0&&p%w===0||j===1&&p%w===w-1||!depth[q])continue;
   const a=3*q,dx=xyz[a]-x,dy=xyz[a+1]-y,dz=xyz[a+2]-z;
   const ds=dx*dx+dy*dy+dz*dz;
   if(ids[q]===id&&ds<1024){
    extent+=ds;count++;
   }else if(surfaces[ids[q]]&&ds<6400){
    const near=dx*S+dz*C;
    if(near>0)occlusion=max(occlusion,min(1,near/5)*(1-ds/6400));
   }
  }
  const foot=count?Math.sqrt(extent/count):1;
  // Sample the next two rings beyond the seam. Ignore the opposite
  // silhouette across an air gap. This gives the pocket return, hood
  // and collar a short, soft contact shadow on the underlying panel.
  const reach=min(10,max(2,Math.round(7/max(.6,foot))));
  let shadeNear=0;
  for(const radius of [reach,reach*2]){
   const u=p%w;
   if(u<radius||u>=w-radius)continue;
   for(const offset of [-radius,radius,-w*radius,w*radius]){
    const q=p+offset;
    if(!depth[q]||ids[q]===id||!surfaces[ids[q]])continue;
    const a=3*q,dx=xyz[a]-x,dy=xyz[a+1]-y,dz=xyz[a+2]-z;
    const near=dx*S+dz*C;
    if(near>1)shadeNear+=clamp((near-1)/10)*clamp(1-(dx*dx+dy*dy+dz*dz)/8000)*(radius===reach?.16:.08);
   }
  }
  const light=pixels[i]/128*(1-.32*occlusion)*(1-min(.42,shadeNear));
  if(surface.check){
   fatherChecks(meshes[id],atlas,x,y,z,light,foot,pixels,i);
   continue;
  }
  if(surface.metal){
   const glow=max(0,light-.9);
   const shine=surface.gain*(.07+.82*light+2.55*glow*glow);
   for(let j=0;j<3;j++)pixels[i+j]=surface.metal[j]*shine;
   continue;
  }
  const arm=surface.shell?clamp((abs(x)-145)/48)*clamp((1450-y)/120):0;
  const back=surface.shell?clamp((25-z)/80):0;
  // Interleave material grain from the uninterrupted back panel and
  // sleeve. Two oblique directions carry it over the shoulder roll.
  const u=.82*x+.41*z,v=.71*y-.21*z,s=.87*z-.36*x;
  const drift=sin(.042*v+.018*u)+.66*sin(.032*s-.024*v);
  const map=surface.map;
  pigmentAt(atlas.back,tile(u+2.3*drift,atlas.back.w-1),tile(v+.21*u,atlas.back.h-1),sampled);
  pigmentAt(atlas.arm,tile(s+.18*v,atlas.arm.w-1),tile(v-.36*s+drift,atlas.arm.h-1),other);
  const fleck=sin(floor(x*2.4)*41.1+floor(y*2.7)*17.9+floor(z*2.4)*37.1)*8819;
  const nap=(fleck-floor(fleck)-.5)*clamp(1.3-foot*.22);
  const warp=sin(7.32*u+1.05*v+.15*drift)*cos(6.2*v-1.2*s)*clamp(1.2-foot);
  const cloth=arm*arm;
  const grain=1+.02*drift+.098*nap+.043*warp;
  const fold=sin(.118*v+.033*s+.006*u+drift)*sin(.083*y+.041*u);
  // Broad fill against the camera lamp across the rounded trunk.
  // Retain the local lighting on the folds and the sleeve itself.
  const side=surface.shell?(x*C-z*S)/Math.sqrt(x*x+z*z+2500):0;
  const fill=.2*side*(1-.83*arm);
  const shade=surface.gain*(.16+1.024*light-fill)*grain*(1+(.013+.055*cloth)*fold);
  for(let j=0;j<3;j++){
   const tone=map.base[j]*(1-back)+atlas.back.base[j]*back;
   const base=tone*(1-arm)+atlas.arm.base[j]*arm;
   const relief=.49*(sampled[j]-atlas.back.base[j])+.28*(other[j]-atlas.arm.base[j]);
   pixels[i+j]=(base+relief)*shade;
  }
 }
}

export const fatherShirtHelpers=[pigmentIsland,pigmentAt,fatherShirtMaps,fatherYarn,fatherChecks,fatherClothKinds];
