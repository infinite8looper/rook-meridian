import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {digest} from './reference-set.mjs';
import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {vanArt} from './van-esch-measure.mjs';

// Van Esch rear-1, absolute pixel coordinates within the original cell.
// Confine every tap to a single material. Keep the scuff patches off the
// quarter's raised seam, the rivets, the lace eyelets and the floor.
export const pieces={
 drill:[144,1056,51,99],worn:[289,1029,58,124],grain:[163,838,45,74],
 boot:[296,1308,46,33],heel:[130,1321,51,20],toe:[407,1336,26,16],
 mud:[289,1363,54,13]
};
export function vanLowerAtlas(sheet=readShirtArt(vanArt,['rear']).rear){
 const source=digest(readFileSync(join(vanArt,'rear.png')));
 if(source!=='ad8735fa91ce7f26f415d315dfbcb12504eea74e0bd29ec08f6d6d8547114eaa')throw Error('Expected Van Esch 01 rear');
 const maps={},patches={};
 for(const [id,cell] of Object.entries(pieces)){
  const [,,w,h]=cell;
  const m=pigmentIsland(sheet,cell,[[[0,0],[w,0],[w,h],[0,h]]],[],(r,g,b)=>r>=g&&r>b+3);
  const mean=[0,1,2].map(c=>{
   let sum=0;
   for(let j=0;j<w*h;j++)if(!m.distance[j])sum+=m.rgb[3*j+c];
   return Math.round(sum/m.count);
  });
  patches[id]={cell,count:m.count,mean};
  maps[id]={...m,mean};
 }
 return {maps,sampling:{source,patches}};
}

export function vanLowerFinish(meshes,pixels,ids,xyz,depth,w,h,{maps}){
 const a=[],b=[],d=[];
 const wrap=(x,m)=>Math.abs(x-2*m*Math.floor((x+m)/(2*m)));
 const sat=x=>Math.min(1,Math.max(0,x));
 const patch=(map,u,v,p)=>pigmentAt(map,wrap(u,map.w-1),wrap(v,map.h-1),p);
 const bell=x=>Math.exp(-x*x);
 for(let i=0;i<ids.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],fabric=m.layer==='trousers';
  if(!fabric&&m.layer!=='boots')continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],k=m.kind;
  const l=pixels[4*i]/128;
  const r=.41*x+.12*y+.68*z;
  const u=.317*x-.826*y+.41*z,v=.685*x+.381*y-.774*z;
  const noise=Math.sin(.84*u+.39*v+2.1*r)*Math.cos(.72*x+.96*y+1.1*z);
  const scratch=Math.sin(2.25*x+.49*y+3.41*z+noise);
  const coarse=.33*Math.sin(x*.026+z*.084+y*.04)+.35*Math.cos(z*.09-y*.031);
  let light=.29+.755*l;
  if(fabric){
   light*=1.117;
   patch(maps.drill,.72*x+.61*z+2*coarse,y*.82-x*.21+z*.21+5.8*coarse,a);
   patch(maps.worn,u*.77+.48*noise+3.9*coarse,v*.86+4.7*coarse,b);
   patch(maps.grain,x*1.55-z*1.23,y*1.3+z*.61,d);
   light*=1-.27*sat((y-737)/59)-.33*bell(x/47)*sat((y-574)/164);
   if(k==='bag'||k==='tape')light*=1.07;
   if(k==='cuff')light*=1.12;
   if(k==='drill'){
    light*=1-.34*bell((y-170)/9);
    const r=Math.abs(x)-121,h=z+29,s=x<0?-1:1;
    const tuck=(pos,w)=>bell(pos/w);
    const d=y+2*s;
    light*=1-.39*tuck(d-490-.52*r*s,8)*sat((18-z)/44)
     -.21*tuck(d-529+.44*r*s,9)*sat((10-z)/58)
     -.23*tuck(d-215+.37*r*s+10*Math.cos(h*.036),9)
     -.31*tuck(d-594+.66*r,12)*sat((24-z)/46);
   }
  }else{
   patch(maps.boot,.76*x+.54*z+2.3*coarse,.73*y-.17*x-.11*z,a);
   patch(maps.heel,.59*x+.9*z,y+.67*v,b);
   patch(maps.mud,u*2.1,v*1.6,d);
   const wear=sat((z-75)/60)*sat((80-y)/34)+.73*sat((-78-z)/39)*sat((58-y)/19);
   if(wear>.01){
    const toe=[];
    patch(maps.toe,.65*u+r,.43*v+coarse,toe);
    for(let c=0;c<3;c++)a[c]+=(toe[c]-a[c])*wear*.68;
   }
   light*=1-.44*sat((y-104)/37);
   if(k==='leather')light*=1-.19*bell((y-33)/10)-.25*bell((y-82)/8)*sat((z-56)/67);
   if(k==='suede')light*=1.08;
   if(k==='heel'&&y<22)light*=1.42;
   if(k==='leather')light*=.92;
   if(k==='heel'||k==='rubber')light*=k==='heel'?.73:.47;
   if(k==='brass')light=.21+.64*l;
   if(k==='rope')light*=1.31+.23*scratch;
  }
  if(k==='crease')light*=.55;
  if(k==='welt')light*=.83;
  if(k==='thread'){
   const stitch=Math.sin(.87*y+1.41*x+1.095*z)>.01;
   light*=stitch?1.84:.98;
  }
  let occlusion=0;
  for(const delta of [-3*w,-5*w+3,-4*w-2,4,-4,3*w]){
   const p=i+delta;
   if(!depth[p])continue;
   const gap=1/depth[i]-1/depth[p];
   if(gap>2&&gap<68)occlusion+=sat(gap/6)*(ids[p]===ids[i]?.28:1);
  }
  light*=1-.083*occlusion;
  for(let c=0;c<3;c++){
   let value;
   if(fabric)value=a[c]*.58+.38*maps.drill.mean[c]+.81*(b[c]-maps.worn.mean[c])+.53*(d[c]-maps.grain.mean[c]);
   else value=.77*a[c]+.27*b[c]+.46*(d[c]-maps.mud.mean[c]);
   if(k==='brass')value=[151,115,80][c];
   pixels[4*i+c]=(value+3.7*noise+1.6*scratch)*light;
  }
 }
}
