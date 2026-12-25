import {readShirtArt} from './cast-garment-sheet.mjs';
import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {porterArt} from './porter-measure.mjs';
import {porterBell as g,porterEase as s} from './porter-head.mjs';
import {hem,collar,cuff,armCentre} from './porter-shirt.mjs';

// Each cell uses its own original paint. Reject the off-white embroidery
// from the patch and the burnt orange edging from the cream panels.
export function porterClothAtlas(data){
 const sheets=readShirtArt(porterArt);
 const colors={},swatches={};
 function pick(key,id,a,b,w,h,accept){
  const [x,y]=data.views[id].cell;
  const m=pigmentIsland(sheets[id.split('-')[0]],[x+a,y+b,w,h],[[[0,0],[w,0],[w,h],[0,h]]],[],accept);
  const mean=[0,1,2].map(c=>{
   let total=0;
   for(let i=0;i<w*h;i++)if(!m.distance[i])total+=m.rgb[3*i+c];
   return Math.round(total/m.count);
  });
  colors[key]={...m,mean};
  swatches[key]={id,cell:[a,b,w,h],count:m.count,mean};
 }
 const linen=(r,g,b)=>r>102&&r-g>8&&r-g<24&&g>b+6;
 const olive=(r,g,b)=>g>=r-7&&g>b+7;
 pick('drill','body-1',224,156,22,117,linen);
 pick('back','body-4',136,178,26,99,linen);
 pick('arm','rear-1',329,303,35,139,linen);
 pick('band','body-3',172,102,30,12,linen);
 pick('rib','body-4',125,285,79,14,linen);
 pick('olive','rear-1',204,248,70,19,olive);
 pick('side','body-3',211,218,12,47,olive);
 pick('badge','body-4',158,149,23,22,(r,g,b)=>r>g+49);
 pick('cross','body-4',167,152,5,15,linen);
 pick('rust','body-1',269,162,36,4,(r,g,b)=>r>g+46);
 pick('tape','body-1',252,144,4,107,(r,g,b)=>r<110&&r<b+18);
 const panels=[];
 const patch=(id,shape,exclude=[])=>{
  const v=data.views['body-'+id],map=pigmentIsland(sheets.body,v.cell,[shape],exclude,linen);
  panels.push({map,sin:v.sin,cos:v.cos,level:v.level,center:v.center,scale:v.scale});
 };
 patch(1,[[155,178],[174,149],[197,173],[182,262],[174,322],[147,321],[151,258]]);
 patch(1,[[308,172],[330,148],[350,220],[358,316],[329,320],[315,240]]);
 patch(1,[[197,159],[233,133],[245,134],[245,282],[214,282],[218,223]]);
 patch(1,[[262,135],[280,135],[309,154],[296,219],[293,279],[262,282]],[[[265,159],[315,159],[315,171],[265,171]]]);
 patch(4,[[112,158],[151,148],[155,174],[180,174],[183,149],[227,156],[215,275],[123,275]]);
 patch(4,[[94,154],[109,187],[87,304],[66,323],[64,273]]);
 patch(4,[[234,171],[248,148],[272,293],[266,325],[248,310]]);
 patch(3,[[160,158],[181,136],[200,153],[204,205],[201,262],[218,322],[189,324],[162,248]]);
 patch(5,[[123,155],[144,137],[157,151],[153,254],[130,323],[109,319],[123,259]]);
 return {colors,swatches,panels};
}
export function porterCloth(meshes,pixels,ids,xyz,depth,w,h,atlas){
 const ink=[],other=[],mark=[],m=atlas.colors;
 const thread={facing:[49,42,34],lining:[65,58,46],welt:[91,78,65],stitch:[194,183,157],
  gunmetal:[52,52,48],metal:[121,121,115],teeth:[78,76,71],copper:[122,66,37]};
 const wrap=(v,n)=>Math.abs(v-2*n*Math.floor((v+n)/(2*n)));
 for(let i=0;i<w*h;i++){
  if(!depth[i])continue;
  const piece=meshes[ids[i]];
  if(piece.layer!=='coat')continue;
  const k=piece.kind,o=i*4,l=pixels[o]/128;
  const x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],a=Math.abs(x);
  const metallic=k==='metal'||k==='gunmetal'||k==='teeth';
  if(thread[k]){
   for(let c=0;c<3;c++)pixels[o+c]=thread[k][c]*(metallic?.22+.96*l:.54+.5*l)+(metallic?46*Math.max(0,l-.72)**2:0);
   continue;
  }
  const arm=a>169||y<990,turn=x>0?1:-1;
  const band=k==='rib',atArm=band&&arm;
  const swatch=k==='thread'?m.drill:k==='drill'?(arm?m.arm:z<0?m.back:m.drill):m[k];
  const A=x+.46*z+.052*y+2.6*Math.cos(.059*y+.018*x),B=y-.14*x+.22*z+1.4*Math.sin(.021*x+.04*z);
  pigmentAt(swatch,wrap(.473*A+1.85*Math.cos(B*.048),swatch.w-1),wrap(.682*B+.29*A,swatch.h-1),ink);
  pigmentAt(swatch,wrap(.93*A-.33*B,swatch.w-1),wrap(1.292*B+.24*A,swatch.h-1),other);
  const twill=Math.sin(2.1*A-1.37*B)+.61*Math.cos(4.29*B+.37*A);
  const seed=Math.sin(93.31*x+55.2*y+68.41*z)*23848.9;
  let relief=1,detail=1.65*twill+12*(seed-Math.floor(seed)-.5);
  const threadwork=(q,t)=>-19*g(q/2.05)+(8+13*Math.cos(1.3*t))*g((q-1.48)/1.16);
  if(k==='thread'){
   relief=.902;
   detail+=17*Math.cos(y*1.34);
  }else if(band||k==='band'){
   const d=k==='band'?collar(x,z)-y:y-(atArm?cuff:hem)(x,z);
   detail+=threadwork(d-4,A)+threadwork(d-39,A)+threadwork(d-33,A);
   detail+=band?5*Math.sin(.94*d+.06*A)+6*Math.cos(A*.74):12*Math.cos(.139*y+.065*x-.047*z);
   relief=1-.23*g(d/3)-.14*g((d-46)/3);
   if(k==='band'){
    const wave=(d+.24*x+4*Math.sin(.042*x));
    detail+=15*Math.sin(.29*wave)-14*g((d-9)/2);
    relief-=.12*g((d-31-.13*x)/6);
   }
  }else if(k==='drill'){
   if(arm){
    const [u,v]=armCentre(y,turn);
    const angle=Math.atan2(z-v,a-u);
    const seam=(Math.abs(angle)-.97)*41;
    detail+=threadwork(seam,y)+threadwork(seam-6,y);
    relief=1-.164*g((y-1149+.59*(z-v))/10)-.19*g((y-1281)/69)*g((a-159)/21);
   }else{
    const t=a-89-14*g((y-1051)/55)-10*s((y-1232)/110);
    detail+=threadwork(t-3,y)+threadwork(t+3,y);
    if(z>30)detail+=threadwork(a-10,y)+threadwork(a-15,y);
    relief=1-.13*g((y-1053)/8)-.11*g((y-1355)/11)*s((-x-29)/15)*s((145+x)/14)
     -.12*g((y-1218)/70)*s((a-100)/26);
   }
  }else if(k==='olive'){
   detail+=threadwork(y-1402+30*(a/180)**2-(18+105*g(x/96))*s((z+36)/52),A);
   const seam=a-170-8*g((z+32)/54);
   detail+=threadwork(seam,B)+threadwork(seam+5,B);
   detail+=6*Math.sin(.08*x+.035*y+.08*z)+4*Math.sin(.14*x-.081*z);
   relief=.89-.13*g((a-144)/29)*g((y-1410)/29)-.18*g((collar(x,z)-y-49)/4);
  }else if(k==='side'){
   detail+=threadwork(z-76+43*s((y-1208)/95),y)+threadwork(z+32-5*Math.cos(.024*y),y);
   relief=1-.27*s((y-1154)/109);
  }else if(k==='cross'||k==='badge'||k==='rust')detail*=.68;
  else if(k==='tape')relief=.7;
  if(k==='drill'){
   // Retain observed highlights and diagonal elbow compression where
   // projections agree. Only cloth within the corresponding mask can
   // contribute. At grazing angles blend out to the measured weave.
   const [u,v]=armCentre(y,turn);
   const nx=arm?x-turn*u:x,nz=arm?z-v:z;
   for(const [j,cam] of atlas.panels.entries()){
    if(arm!==(j<2||j>4))continue;
    const dot=cam.sin*nx+cam.cos*nz;
    if(dot<=0)continue;
    const q=8000/(8000-x*cam.sin-z*cam.cos);
    const px=(cam.center-cam.map.w/2+cam.scale*(z*cam.sin-x*cam.cos))*q+cam.map.w/2;
    const py=(cam.level-y)*cam.scale*q+cam.map.h/2;
    const dist=pigmentAt(cam.map,px-.5,py-.5,mark);
    if(dist>5)continue;
    const strength=s((5-dist)/5)*s(dot/(.92*Math.hypot(nx,nz)));
    detail+=strength*(j===5||j===6?.49:.75)*Math.max(-47,mark[0]-swatch.mean[0]);
   }
  }
  const light=(.31+.77*l)*relief;
  for(let c=0;c<3;c++){
   const avg=swatch.mean[c];
   const fibre=.13*(ink[c]-avg)+.18*(other[c]-avg);
   pixels[o+c]=light*(avg+fibre)+detail;
  }
 }
}
