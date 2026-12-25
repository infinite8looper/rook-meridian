import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
export const denimColors=Object.fromEntries(['denim','denimBack','denimFold','denimPocket','indigoThread','ochreThread'].map(k=>[k,'#808080']));

export function fatherDenimMaps(sheets){
 // The rear-1 photograph has the clearest twill, on two differently
 // lit legs. Stay out of the stitches, the knee and both hands.
 function patch(rect,top){
  const [x,y,w,h]=rect;
  const map=pigmentIsland(sheets.rear,rect,[[[0,0],[w,0],[w,h],[0,h]]],[],
   (r,g,b)=>b>=r-3&&b<top&&r>10&&g>10);
  const mean=[0,0,0];
  for(let p=0;p<map.distance.length;p++)if(!map.distance[p])
   for(let k=0;k<3;k++)mean[k]+=map.rgb[p*3+k];
  return {...map,rect,base:mean.map(x=>Math.round(x/map.count))};
 }
 return {calf:patch([114,1075,65,117],80),seat:patch([256,811,86,75],86),
  thigh:patch([145,810,77,71],77),welt:patch([252,734,42,22],81)};
}

export function fatherDenimFinish(meshes,rgba,ids,xyz,depth,w,h,sheets,views,textured){
 if(!textured)return;
 const {calf,seat,thigh,welt}=sheets.fatherDenim??=fatherDenimMaps(sheets);
 const {abs,min,max,sin,cos,exp,floor}=Math;
 const bell=x=>exp(-x*x);
 const sat=x=>min(max(x,0),1);
 const tile=(x,n)=>n-abs(n-abs(x)%(2*n));
 const gains={denim:1,denimPocket:.98,denimBack:.49,denimFold:.91,ochreThread:1,indigoThread:1};
 const surfaces=meshes.map(m=>m.layer==='lower'?gains[m.kind]:0);
 const a=[0,0,0],b=[0,0,0];
 for(let i=0;i<depth.length;i++){
  const id=ids[i],gain=surfaces[id];
  if(!depth[i]||!gain)continue;
  const x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],shade=rgba[4*i]/128;
  const kind=meshes[id].kind,seam=kind==='ochreThread'||kind==='indigoThread';
  // Stable warp direction on each leg with a second diagonal weave.
  const u=.76*x+.39*z+3.1*sin(.032*y+.04*x);
  const v=.78*y-.09*x+.057*z+1.6*cos(.017*x+.014*z);
  const wear=.5+.5*sin(.092*u+.094*v+1.3*sin(.047*v));
  const noise=sin(u*17.13+v*22.65)*739.02;
  const fuzz=noise-floor(noise)-.5;
  if(seam){
   const color=kind==='ochreThread'?[138,112,86]:[89,80,72];
   const thread=.81+.18*sin(1.51*(x+y-z))+.17*fuzz;
   for(let k=0;k<3;k++)rgba[i*4+k]=color[k]*thread*(.45+.54*shade);
   continue;
  }
  const sample=kind==='denimPocket'?welt:seat;
  pigmentAt(calf,tile(u,calf.w-1),tile(v,calf.h-1),a);
  pigmentAt(sample,tile(.52*x-.71*z+.044*y,sample.w-1),tile(.82*y+.13*x,sample.h-1),b);
  const front=sat((z+13)/80),upper=sat((y-366)/345);
  const knee=bell((y-512-.13*x)/68)*front;
  const thighFade=bell((abs(x)-112)/47)*bell((y-644)/68)*front;
  const ankle=sat((152-y)/29);
  // Recess the triangular fold below each back pocket and brighten
  // the worn rim, using the stitched seam's actual path.
  const pocketY=758+38*abs((abs(x)-37)/106-.515)-3.2*Math.sign(x)+5*(abs(x)-37)/106;
  const pocket=sat((abs(x)-34)/7)*sat((147-abs(x))/7)*sat((-z-25)/30);
  const weltShade=pocket*(.33*bell((y-pocketY+3.4)/4.3)-.07*bell((y-pocketY-2.3)/3.1));
  const diagonal=(.045+.041*front)*sin(2.54*u+1.32*v+.13*sin(1.74*v));
  const edge=1+.047*wear+diagonal+.108*fuzz+.14*thighFade+.19*knee+.13*ankle;
  const shadow=1-.39*sat((y-787)/60);
  const lighting=gain*edge*shadow*(1-weltShade)*(.248+.855*shade);
  for(let k=0;k<3;k++){
   const base=calf.base[k]+upper*((seat.base[k]-calf.base[k])*(1-front)+(thigh.base[k]-calf.base[k])*front);
   const out=base+.69*(a[k]-calf.base[k])+.53*(b[k]-sample.base[k]);
   rgba[4*i+k]=out*lighting;
  }
 }
}
export const fatherDenimHelpers=[pigmentIsland,pigmentAt,fatherDenimMaps];
