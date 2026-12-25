import {pigmentAt,pigmentIsland} from './cast-islands.mjs';

// Trace a strip down each panel in Tobin's own paintings. Follow the
// diagonal roll with a second axis so the reverse never samples his arm.
// Corners are TL, TR, BR, BL in the original cell.
export function tobinPanel(sheets,views){
 return function panel(id,w,h,corners){
  const [a,b,c,d]=corners;
  const sheet=sheets[id.split('-')[0]],[x,y]=views[id].cell;
  const left=Math.min(...corners.map(p=>p[0])),top=Math.min(...corners.map(p=>p[1]));
  const width=Math.max(...corners.map(p=>p[0]))-left,height=Math.max(...corners.map(p=>p[1]))-top;
  const src=pigmentIsland(sheet,[x+left,y+top,width,height],[corners.map(([u,v])=>[u-left,v-top])]);
  const rgb=new Uint8Array(w*h*3),tmp=[],mean=[0,0,0];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=(i+.5)/w,v=(j+.5)/h;
   const q=k=>((1-u)*a[k]+u*b[k])*(1-v)+((1-u)*d[k]+u*c[k])*v;
   pigmentAt(src,q(0)-left-.5,q(1)-top-.5,tmp);
   for(let k=0;k<3;k++)mean[k]+=(rgb[3*(j*w+i)+k]=Math.round(tmp[k]));
  }
  return {w,h,rgb,distance:new Uint16Array(w*h),mean:mean.map(s=>s/(w*h)),source:id,count:src.count};
 };
}

export function tobinCloth(sheets,views){
 const panel=tobinPanel(sheets,views);
 return {
  back:panel('rear-1',39,114,[[254,326],[296,326],[298,440],[273,440]]),
  tail:panel('rear-1',54,78,[[251,632],[302,623],[313,697],[252,724]]),
  right:panel('rear-1',44,99,[[348,371],[387,361],[394,447],[346,466]]),
  left:panel('rear-2',48,102,[[156,353],[189,364],[203,467],[149,450]]),
  rightFold:panel('rear-1',50,28,[[352,488],[402,469],[412,492],[364,511]]),
  leftFold:panel('rear-2',50,28,[[136,469],[185,487],[174,510],[125,493]]),
  yoke:panel('face-4',121,37,[[185,409],[340,409],[322,444],[204,444]]),
  collar:panel('face-4',137,21,[[194,353],[332,354],[337,369],[191,369]])
 };
}

export function panelSampler(smooth,out,tmp){
 const {floor,min}=Math;
 // Crossfade two ends of the actual fabric. Mix high and low frequency
 // passes with different skews to break the repeat across a whole back.
 return (map,a,b,weight)=>{
  const dx=min(12,map.w*.25),dy=min(12,map.h*.25),w=map.w-dx-1,h=map.h-dy-1;
  const u=a-w*floor(a/w),v=b-h*floor(b/h),fu=smooth(u/dx),fv=smooth(v/dy);
  for(let i=0;i<(fu<1?2:1);i++)for(let j=0;j<(fv<1?2:1);j++){
   pigmentAt(map,u+i*w,v+j*h,tmp);
   const amount=weight*(i?1-fu:fu)*(j?1-fv:fv);
   for(let c=0;c<3;c++)out[c]+=(tmp[c]-map.mean[c])*amount;
  }
 };
}

export function tobinWeave(cloth,kind,x,y,z,light,out,tmp){
 const {sin,cos,floor,min,max,abs,exp}=Math;
 const bell=v=>exp(-v*v);
 const smooth=v=>{const t=min(1,max(0,v));return t*t*(3-2*t)};
 const noise=sin(92*floor(3*x)+32.2*floor(2.4*y)+15.93*floor(3*z))*31945.2;
 const grain=noise-floor(noise)-.5;
 const button=kind==='horn'||kind==='rim';
 if(button||kind==='buttonhole'||kind==='cord'){
  const k=button?(kind==='rim'?152:106)+80*smooth((light-.89)*6):kind==='cord'?95:33;
  const tone=(k+13*grain)*(.23+.74*light);
  out[0]=tone;out[1]=tone*.81;out[2]=tone*.62;
  return;
 }
 const sample=panelSampler(smooth,out,tmp);
 const roll=kind==='reverse'||kind==='turnSeam',edge=kind==='welt',stitch=kind==='thread';
 const sleeve=smooth((abs(x)-140)/52);
 const side=smooth((68-abs(z+28*sleeve))/46);
 const offset=kind==='pocket'?37:kind==='facing'?15:0;
 const v=y+.11*z+offset+3.1*sin(.032*x+.04*z)+2.51*sin(.06*y+.057*x-.015*z);
 const sleeveMap=x>0?cloth.right:cloth.left;
 const base=roll?(x>0?cloth.rightFold:cloth.leftFold):kind==='collar'?cloth.collar:y>1365?cloth.yoke:y<1040?cloth.tail:cloth.back;
 out.fill(0);
 for(let i=0;i<2;i++){
  const weight=i?side:1-side;
  if(weight<=0)continue;
  const u=(i?z+.17*x:x+.17*z)+offset+4.7*sin(.024*y+x*.016)+.95*sin(.093*y+.082*z);
  const spread=roll||kind==='collar'?0:sleeve;
  if(spread<1)sample(base,.69*u+.13*v,.8*v-.08*u,weight*.43*(1-spread));
  if(spread)sample(sleeveMap,.91*u-.18*v,.94*v+.13*u,weight*.43*spread);
  sample(cloth.yoke,1.42*u-.51*v,1.54*v+.44*u,weight*.36);
  sample(cloth.tail,.38*u+.11*v,.35*v-.09*u,weight*.15);
 }
 const fibre=sin(3.22*x+1.87*z+4.76*y)*cos(4.62*x-2.44*z-1.27*y);
 const worn=sin(.17*x-.13*z+.011*y)*cos(.042*y+.103*z)+.63*sin(.049*x-.041*y+.038*z);
 const cuff=smooth((abs(x)-156)/31)*bell((y-1100)/65);
 const hem=(1-smooth((abs(x)-139)/17))*bell((y-1371+21*(x/155)**2)/13)*smooth(-z/50);
 const grime=1-.17*bell((abs(x)-142)/25)*bell((y-1227)/105)-.15*hem;
 const exposure=(.18+.96*light)*grime*(edge?.78:stitch?1.33:kind==='shade'?.49:kind==='turnSeam'?.77:1);
 const fade=grain*13+fibre*3.1+worn*3.5+(stitch?12:0);
 const tint=roll?[132,120,115]:[63,61,68];
 const arm=abs(x)-(148+.04*(y-1260)+.04*z+max(0,(1270-y)*.186));
 const armhole=smooth((y-1215)/54);
 const yoke=1-smooth((abs(x)-139)/17);
 const lip=yoke*bell((y-1372+21*(x/155)**2)/3)*smooth(-z/54);
 const abrasion=yoke*bell((y-1377+21*(x/155)**2)/7)*smooth(-z/54);
 const crease=bell((abs(arm)-7)/2.4)*armhole;
 const seamLine=bell((abs(arm)-3.85)/.98)*armhole;
 const wear=9*bell(arm/6)*armhole+24*abrasion;
 const dart=bell((abs(x)-100)/6)*smooth((1365-y)/12)*smooth((y-1050)/46)*smooth(-z/60);
 const sleeveShadow=bell((abs(x)-158)/18)*bell((y-1200)/95);
 const detail=kind==='denim'||kind==='facing';
 const thread=sin(y*2.25+z*.93)>-.57;
 const seam=detail?(wear+seamLine*(thread?29:2)-lip*27-crease*18-dart*12-sleeveShadow*12):0;
 for(let c=0;c<3;c++){
  const dyed=tint[c]+(edge||stitch?37*cuff:0)+(kind==='collar'?7:0);
  out[c]=(dyed+out[c]+fade+seam)*exposure;
 }
}

export function finishTobinShirt(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured){
 if(!textured)return;
 const cloth=sheets.indigo??=tobinCloth(sheets,views);
 const out=[0,0,0],tmp=[0,0,0];
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]];
  if(m.layer!=='shirt')continue;
  const p=4*i;
  tobinWeave(cloth,m.kind,xyz[i*3],xyz[i*3+1],xyz[i*3+2],pixels[p]/128,out,tmp);
  for(let c=0;c<3;c++)pixels[p+c]=out[c];
 }
}
