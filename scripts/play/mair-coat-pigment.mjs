import {mairSleeveMaps,mairKnitDye,mairSleeveColors,mairSleeveHelpers,mairSleeveFinish} from './mair-sleeve-pigment.mjs';
import {mairGearFinish,mairGearColors,mairGearHelpers} from './mair-gear-pigment.mjs';
import {mairHideFinish,mairHideColors,mairHideHelpers} from './mair-hide-pigment.mjs';

export const mairCoatColors={...mairSleeveColors,...mairGearColors,...mairHideColors,wool:'#808080',ribStand:'#808080'};
export const mairCoatHelpers=[...new Set([...mairSleeveHelpers,...mairGearHelpers,...mairHideHelpers,mairSleeveFinish,mairGearFinish,mairHideFinish])];
export function mairCoatFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured)return;
 const params=[meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C];
 mairSleeveFinish(...params);
 mairGearFinish(...params);
 mairHideFinish(...params);
 const {abs,atan2,floor,sin,min,max,exp}=Math;
 const maps=mairSleeveMaps(sheets),a=[],b=[],other=[];
 for(let i=0;i<ids.length;i++){
  const m=meshes[ids[i]];
  if(!depth[i]||m.kind!=='wool'&&m.kind!=='ribStand')continue;
  const x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],ax=abs(x);
  const raw=sin(floor(x*1.8)*61+floor(y*2)*37+floor(z*1.8)*17)*7651;
  const t=atan2(x,z-12);
  let u=92*t+.65*sin(.037*y+t*5)+.34*sin(.13*x-.03*y),ambient=.99,blend=0,arm=0;
  if(m.kind==='ribStand'){u=t*53;ambient=1.07}
  else if(m.layer==='apron'){
   u=(ax+y*.116)*.59;
   ambient=1.12;
  }else if(y>1180&&ax>155&&y<1385){
   const left=+(x<0);
   const v=atan2(ax-(215+left*3-.225*(y-1180)),z+29+left*11);
   const drop=y-1328+(.91*(ax-159))+6*sin(z*.021);
   blend=min(1,max(0,(6-drop)/11))*min(1,(ax-155)/12);
   arm=32*v+sin(3*v+.044*y)+.09*sin(.121*y+.026*z);
   ambient*=1-.24*exp(-.019*drop*drop);
  }
  if(y<1070&&z<0)ambient*=.75;
  if(m.layer==='coat'&&z<0&&y>1060&&y<1445){
   const strap=17+max(0,y-1256)*.452+max(0,1244-y)*.189;
   const gap=abs(ax-strap)-17;
   ambient*=1-.41*exp(-max(0,gap)/7);
  }
  if(ax<165&&y<1050)ambient*=.87;
  const light=pixels[4*i]/128,grain=raw-floor(raw)-.5;
  mairKnitDye(maps,pixels,4*i,u,y,light,grain,ambient,a,b);
  if(blend){
   mairKnitDye(maps,other,0,arm,y,light,grain,ambient,a,b);
   for(let j=0;j<3;j++)pixels[4*i+j]+=(other[j]-pixels[4*i+j])*blend;
  }
 }
}
