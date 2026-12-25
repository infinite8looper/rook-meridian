import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {patternRow} from './cast-pattern.mjs';
import {mairSleeveSection,mairSleeveSlack,mairTurn} from './mair-sleeves.mjs';

export const mairSleeveColors={sleeveKnit:'#808080',cuffBuff:'#808080'};

// Interior swatches in native 01 pixels. The cuff patch stops above the
// wrist and the rib samples start below the dropped shoulder seam.
export function mairSleeveMaps(sheets){
 function sample(sheet,x,y,w,h){
  const map=pigmentIsland(sheets[sheet],[x,y,w,h],[[[0,0],[w,0],[w,h],[0,h]]]);
  const base=[0,0,0];
  for(let i=0;i<map.distance.length;i++)if(!map.distance[i])
   for(let j=0;j<3;j++)base[j]+=map.rgb[i*3+j]/map.count;
  return {...map,base};
 }
 return {
  rib:sample('rear',348,376,44,60),     // rear-1
  stock:sample('body',735+118,214,40,42), // body-3
  roll:sample('rear',395,610,30,13),    // rear-1
  buff:sample('body',116,325,22,9)      // body-1
 };
}

// u in radians per wale, y in millimetres along a column. Use the
// same yarn and course pitch for shoulder, cardigan and lower arm.
export function mairKnitDye(maps,pixels,index,u,y,light,grain,ambient,a,b){
 const {rib,stock}=maps;
 const {sin,cos,abs,PI,floor}=Math;
 function tile(x,n){
  return (1-abs(x-2*floor(x*.5)-1))*(n-1);
 }
 const v=1.23*y+.53*sin(.036*y)+.37*sin(u);
 const course=cos(v+2*abs(sin(u*.5)))+.56*cos(v*1.9-u);
 pigmentAt(rib,tile(u/(8*PI),rib.w),tile(y/75+.014*sin(u),rib.h),a);
 pigmentAt(stock,tile(u/(16*PI)+.1,stock.w),tile(y/89+.025*sin(u),stock.h),b);
 const yarn=1+.169*cos(u)+.122*course+.25*grain;
 const shade=(.4+.74*light)*ambient*yarn;
 for(let c=0;c<3;c++)pixels[index+c]=shade*(.56*a[c]+.4*b[c]+.04*rib.base[c]);
}

export function mairSleeveFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured)return;
 const {sin,cos,exp,atan2,PI,floor,abs,max,min}=Math;
 const fabric=meshes.map(m=>m.layer!=='coat'?0:m.kind==='sleeveKnit'?1:m.kind==='cuffBuff'?2:0);
 const maps=mairSleeveMaps(sheets),{buff,roll}=maps,a=[],b=[];
 const axes=[[],[]];
 function tile(x,n){
  const q=x-2*floor(x*.5);
  return (1-abs(q-1))*(n-1);
 }
 for(let i=0;i<ids.length;i++){
  const kind=fabric[ids[i]];
  if(!kind||!pixels[4*i+3])continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],s=x>0?1:-1;
  const axis=axes[+(s>0)],k=Math.round(y*4);
  const [cx,cz,rx,rz]=axis[k]??=mairSleeveSection(s,k*.25);
  const t=atan2((abs(x)-cx)/rx,(z-cz)/rz);
  const light=pixels[4*i]/128;
  const fleck=sin(61*floor(x*1.47)+37*floor(y*1.6)+17*floor(z*1.47))*7651;
  const grain=fleck-floor(fleck)-.5;
  const d=mairTurn(s,t)-y;
  if(kind===1){
   // 32 raised columns around an oval. The loops bend with the gathered
   // elbow, while the yarn on the reverse course crosses at an angle.
   const slack=mairSleeveSlack(s,t,y);
   const flow=sin(3*t+.044*y)+.48*sin(.126*y+4*t)+.113*slack;
   const u=32*t+flow;
   const contact=.61+.39*min(1,max(0,-d/10));
   const pocket=max(0,-sin(t));
   const ambient=contact*(1-.31*pocket*pocket)*(1+.05*sin(5*t+y*.036)+.075*min(1,slack)-.0011*slack*slack);
   mairKnitDye(maps,pixels,4*i,u,y+.41*slack,light,grain,ambient,a,b);
  }else{
   // The returned linen runs across the arm. Trace the turned seam and
   // its fine intermittent stitches on the same slant as the folded lip.
   const seam=104*sin((t-1.66-.04*s-.0041*d)*.5);
   const edge=abs(d-2);
   const thread=.25*exp(-.54*(abs(seam)-2.8)**2)+.09*exp(-.51*edge*edge);
   const crease=.25*exp(-.37*(abs(seam)-5.5)**2)+.11*exp(-.58*(d-4)**2);
   const stitch=thread*(.74+.26*cos(abs(seam)<6?1.52*d:96*t));
   const inside=min(1,max(0,(47-Math.hypot(abs(x)-cx,z-cz))*.071));
   const weave=1+.017*cos(3.9*d+.3*sin(8*t))+.018*cos(184*t)+.122*grain;
   pigmentAt(roll,tile(8*t/PI+.023*d,roll.w),tile(d/21+.15*sin(3*t),roll.h),a);
   pigmentAt(buff,tile(6*t/PI,buff.w),tile(d/14,buff.h),b);
   const valley=(d-23+8*sin(3*t+s)+4*sin(t-1))/4.4;
   const shade=(.29+.82*light)*weave*(1+stitch-crease-.56*inside-.12*exp(-valley*valley));
   for(let c=0;c<3;c++)pixels[4*i+c]=shade*(.4*a[c]+.22*b[c]+.38*buff.base[c]);
  }
 }
}

export const mairSleeveHelpers=[pigmentIsland,pigmentAt,patternRow,mairSleeveSection,mairSleeveSlack,mairTurn,mairSleeveMaps,mairKnitDye];
