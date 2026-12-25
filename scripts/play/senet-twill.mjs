import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

// Work inside four distinct swatches from the two rear paintings. The
// gauntlets, pocket, webbing, back felled seam and skin are outside them.
// Use the cloth weave in the creases as well as the lighter high points.
export function senetTwill(sheets,views){
 function piece(id,x,y,w,h){
  const [u,v]=views['rear-'+id].cell;
  return pigmentIsland(sheets.rear,[u+x,v+y,w,h],[[[0,0],[w,0],[w,h],[0,h]]],[],
   (r,g,b)=>r>67&&r-g>20&&g-b>11);
 }
 return [piece(1,264,584,74,82),piece(2,205,564,81,114),piece(1,355,362,47,106),piece(2,141,356,43,111)];
}

export function swatchSampler(smooth,out,tmp){
 const {floor}=Math;
 return (map,a,b,weight)=>{
  const w=map.w-14,h=map.h-14;
  const u=a-w*floor(a/w),v=b-h*floor(b/h);
  const fu=smooth(u/13),fv=smooth(v/13);
  for(let i=0;i<(fu<1?2:1);i++)for(let j=0;j<(fv<1?2:1);j++){
   const k=weight*(i?1-fu:fu)*(j?1-fv:fv);
   pigmentAt(map,u+i*w,v+j*h,tmp);
   for(let c=0;c<3;c++)out[c]+=k*tmp[c];
  }
 };
}

export function senetWeave(atlas,kind,x,y,z,light,out,tmp){
 const {sin,cos,abs,exp,floor,min,max}=Math;
 const bell=q=>exp(-q*q);
 const smooth=v=>{const t=min(1,max(0,v));return t*t*(3-2*t)};
 const grain=sin(42.12*floor(x*2.7)+34.86*floor(y*2.7)-21.34*floor(z*2.7))*7432.84;
 const fuzz=grain-floor(grain)-.5;
 const patina=sin(.24*x+.13*y+.084*z)*cos(.151*x-.313*y+.182*z);
 if(kind==='brass'||kind==='rim'){
  const highlight=smooth((light-.82)/.29)**3;
  const k=kind==='brass'?65:104;
  const tone=k*(.61+.5*light)+patina*13+fuzz*15+highlight*66;
  out[0]=tone;out[1]=.79*tone;out[2]=.6*tone;
  return;
 }
 const t=smooth((abs(x)-140)/46);
 const bias=kind==='pocket'?42:kind==='facing'?23:0;
 const warp=x+2*sin(.045*y+.03*z)+bias;
 const weft=y+2*cos(.024*x+.05*z)+bias*.44;
 // Blend across a rolling overlap of adjacent samples instead of
 // reflecting a rectangle, which mirrored whole folds at the elbows.
 const sample=swatchSampler(smooth,out,tmp);
 // Use a front/back projection on the placket and a side projection
 // along the ribs. Keep both coordinates fixed on the resting sleeve.
 const off=z-14+22*bell((y-1330)/133);
 const armZ=z-54*smooth((1102-y)/216)+14*smooth((y-1140)/200);
 const side=(1-t)*(1-smooth((abs(off)-14)/61))+t*(1-smooth((abs(armZ)-8)/33));
 const w=smooth((y-880)/525);
 const lateral=z+.18*x+1.42*cos(.034*y);
 const forward=warp+.12*z;
 const material=x>0?2:3;
 out.fill(0);
 for(let i=0;i<2;i++){
  const factor=i?side:1-side;
  if(factor<=0)continue;
  const a=i?lateral:forward,b=weft+.12*z;
  sample(atlas[i],a*.93+.365*b,.93*b-.365*a,factor*(.58-.19*t));
  sample(atlas[1-i],a*1.22-.29*b,.27*a+1.22*b,factor*(.42-.36*t));
  if(t)sample(atlas[material],a+.05*b,b-.17*a+11*w,factor*.55*t);
 }
 const thread=sin(.42*z+4.86*warp+2.02*weft)*cos(4.11*weft-.62*warp);
 const stitch=kind==='thread',edge=kind==='welt';
 const hem=kind==='facing'||kind==='pocket';
 const shadow=1-.18*bell((abs(x)-138)/27)*bell((y-1220)/110)-.1*bell((y-1367)/42)*bell((abs(x)-63)/35);
 const shade=shadow*(.4+.58*min(light,1.25))*(edge?.76:stitch?1.29:kind==='shadow'?.42:kind==='lining'?.57:hem?1.06:1);
 const seam=kind==='ochre'?bell((abs(x)-15)/2.6)*smooth(z/68):0;
 const age=4*thread+4*patina+20*fuzz+5*cos(.071*y-.041*z)*sin(.17*x+.047*y);
 for(let c=0;c<3;c++){
  const base=[164,108,58][c];
  out[c]=((out[c]-base)*1.05+base+age+(stitch?12:0))*shade*(1-.28*seam);
 }
}

export function finishSenetShirt(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured){
 if(!textured||!sheets.rear)return;
 const atlas=sheets.twill??=senetTwill(sheets,views);
 const pigment=[0,0,0],tmp=[0,0,0];
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]];
  if(m.layer!=='shirt')continue;
  const p=4*i;
  senetWeave(atlas,m.kind,xyz[i*3],xyz[i*3+1],xyz[i*3+2],pixels[p]/128,pigment,tmp);
  for(let c=0;c<3;c++)pixels[p+c]=pigment[c];
 }
}
