import {pigmentAt,pigmentIsland} from './cast-islands.mjs';

// All rectangles use native sheet coordinates. Keep the grey knit,
// oily collar, dark twill between the seams and hardware separate.
export function fitterFabric(sheets){
 const patches={
  worn:['face',144,419,32,27],leaf:['face',358,425,27,24],knit:['face',249,470,40,13],
  right:['body',164,188,34,45],left:['body',245,183,34,44],
  back:['rear',168,317,80,162],yoke:['rear',199,249,116,29],
  sleeve:['rear',351,328,37,82],elbow:['rear',387,510,31,60]
 };
 const out={};
 for(const [key,[sheet,x,y,w,h]] of Object.entries(patches)){
  const field=pigmentIsland(sheets[sheet],[x,y,w,h],[[[0,0],[w,0],[w,h],[0,h]]]);
  out[key]={...field,rect:[sheet,x,y,w,h]};
 }
 return out;
}

export const fitterDrillColors={
 drill:'#808080',band:'#808080',pocket:'#808080',collar:'#808080',fold:'#808080',stand:'#808080',inner:'#808080',piping:'#808080',
 stitches:'#808080',cotton:'#808080',rib:'#808080',tape:'#808080',steel:'#808080',antique:'#808080',tooth:'#808080'
};

export function fitterDrillFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured||!sheets.body||!sheets.rear||!sheets.face)return;
 const cloth=sheets.fitterFabric??=fitterFabric(sheets);
 const {sin,cos,floor,abs,min,max,exp}=Math;
 const wrap=x=>abs(2*(x-floor(x))-1);
 const g=x=>exp(-x*x);
 const clamp=x=>max(0,min(1,x));
 const edge=(x,a,b)=>clamp((x-a)/(b-a));
 const tint=[],tap=[],extra=[];
 const read=(field,u,v)=>pigmentAt(field,(field.w-1)*wrap(.5*u/field.w),(field.h-1)*wrap(.5*v/field.h),tap);
 const grain=(x,y,z)=>{
  const q=sin(floor(x)*61.78+floor(y)*19.84+floor(z)*37.89)*27491.673;
  return q-floor(q)-.5;
 };
 for(let i=0;i<ids.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]];
  if(m.layer!=='coat')continue;
  const kind=m.kind,k=4*i;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],a=abs(x);
  const light=pixels[k]/128;
  const speck=grain(x*1.6,y*1.6,z*1.6);
  const metal=kind==='steel'||kind==='antique'||kind==='tooth';
  if(metal){
   const warm=kind==='antique',shine=kind==='steel';
   const metalLight=clamp(light);
   const hot=clamp(1.5*metalLight-.49);
   const flash=sin(1.2*x+.45*z+.66*y+2.6*S)*.49+.51;
   const q0=(warm?44:shine?112:54)*(1.3*metalLight+.14)+(shine?91:25)*hot*flash+speck*17;
   const q=kind==='tooth'&&a<6?q0*.61:q0;
   tint[0]=q+7;tint[1]=q+(warm?-7:0);tint[2]=q-(warm?21:9);
  }else if(kind==='stitches'||kind==='piping'||kind==='tape'){
   const dash=sin(.29*x+1.22*y+.55*z)+.77*cos(1.35*x+.14*y+.67*z);
   const n=kind==='stitches'?(dash<-.87?42:102+15*dash):kind==='tape'?24:47+13*dash;
   const q=n*(.63+.44*light)+speck*27;
   tint[0]=q+4;tint[1]=q-3;tint[2]=q-(kind==='stitches'?17:6);
  }else{
   const knit=kind==='cotton'||kind==='rib',flip=x<0;
   const pocket=kind==='pocket',collar=kind==='collar',band=kind==='band';
   const arm=edge(a,158,196)*edge(y,1441,1373);
   const u=x+.36*z+4*sin(.028*y+.019*z)+9*cos(.015*x+.017*z);
   const v=y+.26*z+4*sin(.043*x+.012*z);
   const yoke=(1-arm)*edge(y,1326,1390);
   if(pocket)read(flip?cloth.left:cloth.right,(a-42)*.29,(1335-y)*.254);
   else if(knit)read(cloth.knit,.84*x,.76*y);
   else{
    read(cloth.back,.93*x+.21*z+.3*y,.67*y+.2*z-.12*x);
    const blend=(map,b,p,q)=>{
     if(b<=0)return;
     pigmentAt(map,(map.w-1)*wrap(.5*p/map.w),(map.h-1)*wrap(.5*q/map.h),extra);
     for(let j=0;j<3;j++)tap[j]+=b*(extra[j]-tap[j]);
    };
    const bend=1.23*z+.34*y+.33*a;
    const up=.93*y-.31*z;
    if(collar){
     const along=114*Math.atan2(a,z)+2*sin(.21*y+.014*x);
     blend(flip?cloth.leaf:cloth.worn,.56,along,y*1.26+.28*along);
     blend(cloth.yoke,.12,x+.63*z,y+.3*z);
    }else{
     blend(cloth.yoke,.76*yoke,.75*x-.43*z,.91*y+.19*x);
     blend(cloth.sleeve,.77*arm*edge(y,1059,1191),bend,up);
     blend(cloth.elbow,.76*arm*edge(y,1191,1059),bend,up);
    }
   }
   const grain2=grain(.72*x,.72*y,.72*z);
   const twill=3.1*sin(6.5*u+4.6*v+.4*speck)+2.4*cos(5.2*v-.34*u);
   const wear=1+.27*speck+.16*grain2;
   const drag=sin(.074*u+.032*v+1.14*sin(.098*y))+cos(.145*u-.096*v+.09*z)+.72*sin(.29*v+.135*x)+.45*cos(.55*u-.42*v);
   const trace=clamp((drag-1.09+speck+.86*grain2)*.61);
   const shoulder=(.59+.33*cos(.053*x+.048*z))*edge(y,1322,1412);
   const rust=trace*(.14+.54*shoulder+.17*g((y-1183)/72)+.48*g((y-925)/65)+.48*g((x-92)/40)*g((y-1158)/75)+.47*g((x+271)/31)*g((y-1081)/58));
   const rub=knit?0:rust*(.83+1.18*speck);
   const wash=collar?1.07:pocket?1:band?1.04:1.09-.22*yoke-.035*arm;
   const cast=clamp(light*1.1);
   const bright=wash*(.264+.768*light+.077*cast);
   const oil=clamp(.71*sin(.051*x+.049*y)+.72*cos(.044*u-.034*v)+.43*sin(.115*x+.099*v)+.28*speck-1);
   let contact=1;
   if(kind==='drill'){
    const face=edge(z,35,83),pit=g((a-181)/18)*g((y-1217)/137);
    const flap=(y>1330?g((y-1396-.003*(a-108)*(a-108))/14)*g((a-96)/57):0);
    const patch=edge(a,33,46)*edge(164-a,0,17)*edge(y,1144,1158)*edge(1338-y,0,9);
    contact-=face*(.31*patch+.43*flap+.29*g(a/19))+.36*pit+.26*g((y-1074)/12);
    contact-=edge(-z,75,116)*(.31*g((y-1352+.00057*x*x)/9)+.22*g((a-124-.21*(y-1147))/8));
    contact-=arm*.19*g((y-908)/9);
   }else if(pocket){
    const seam=min(abs(a-45),abs(a-155-.075*(y-1156)),abs(y-1156),abs(y-1330));
    contact-=.24*g(seam/5)+.32*g((y-1317)/6);
   }else if(band){
    contact-=.17*g(a/12)+.23*g((y-1071)/4);
    if(y>1000&&y<1090&&z<0){
     const t=Math.atan2(x,z-12),v=(y-1024)/47;
     const fold=sin(61*t+1.56*v)+.68*cos(43*t-1.28*v);
     contact+=.27*fold*edge(-z,0,85);
    }
   }
   const shadow=kind==='inner'?.55:kind==='stand'?.83:kind==='fold'?.65:knit?.87:contact;
   const crease=1-.17*arm*g((y-1113)/92)*g((sin(.097*y+.011*x+.029*z)-.77)/.23);
   const t=bright*shadow*crease*(1-.26*oil);
   const fuzz=(twill+14*speck+9*grain2)*(.68+light*.34);
   for(let j=0;j<3;j++){
    const base=tap[j];
    const n=knit?base*.71+29:base+.23*(base-54)+(j===2?2.3:0);
    tint[j]=(n+[44,27,10][j]*rub*wear)*t+fuzz*shadow;
   }
  }
  for(let j=0;j<3;j++)pixels[k+j]=max(0,min(255,tint[j]));
 }
}
export const fitterDrillHelpers=[pigmentIsland,pigmentAt,fitterFabric];
