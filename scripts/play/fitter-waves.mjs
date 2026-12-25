import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {strandAxes,strandLight} from './cast-strands.mjs';

// Hair islands from his own 01 sheet. Stop inside the skin edge,
// excluding the grease above the left brow and the rims of the ears.
export function fitterHairMaps(sheets,views){
 const curves=[
  [[131,157],[134,122],[151,91],[185,51],[227,21],[279,18],[320,34],[335,55],[351,57],[373,78],[392,118],[397,167],[380,187],[369,162],[362,112],[343,78],[318,62],[265,60],[211,69],[190,75],[168,117],[152,161],[145,182]],
  [[105,172],[113,113],[137,69],[194,34],[257,17],[301,29],[339,65],[290,61],[242,80],[221,110],[195,145],[177,173],[141,171],[119,187],[124,224],[139,248],[137,268],[113,232]],
  [[86,178],[98,117],[131,76],[171,48],[257,23],[329,31],[361,60],[323,72],[295,96],[288,137],[267,164],[228,166],[190,175],[181,211],[190,255],[165,281],[139,292],[110,235]],
  [[138,175],[148,110],[173,67],[225,28],[275,22],[342,51],[384,100],[393,162],[369,223],[353,283],[318,305],[257,308],[194,297],[164,238]],
  [[154,61],[184,35],[246,19],[331,31],[385,55],[418,106],[432,164],[423,213],[393,272],[357,294],[348,259],[356,199],[341,173],[310,167],[264,187],[235,150],[220,92],[202,63]],
  [[154,64],[178,41],[243,19],[309,26],[363,56],[411,113],[422,183],[401,250],[386,265],[388,205],[373,173],[341,173],[320,139],[293,87],[265,63],[231,58]]
 ];
 const fields=curves.map((poly,i)=>{
  const v=views['face-'+(i+1)],map=pigmentIsland(sheets.face,v.cell,[poly],[],(r,g,b)=>r<g+29);
  return {v,map};
 });
 function range(n,x,y,w,h){
  const [l,t]=views['face-'+n].cell;
  const patch=pigmentIsland(sheets.face,[x+l,y+t,w,h],[[[0,0],[w,0],[w,h],[0,h]]]);
  return Array.from({length:w*h},(_,k)=>[patch.rgb[3*k],patch.rgb[3*k+1],patch.rgb[3*k+2]])
   .sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);
 }
 return {fields,black:range(4,196,103,144,125),crest:range(1,216,30,88,25),
  grey:range(3,245,111,37,41),burn:range(3,287,214,23,33)};
}

export function fitterWave(out,sample,atlas,axes,m,x,y,z,S,C,light){
 const {abs,atan2,min,max,sin,cos,floor}=Math;
 const mix=(a,b,t)=>a+(b-a)*t;
 const angle=atan2(x,z-15)*180/Math.PI,h=abs(angle),a=angle>0?1:5,p=angle>0?2:4;
 const [i,j,t]=h<34?[0,a,h/34]:h<90?[a,p,(h-34)/56]:[p,3,(h-90)/90];
 function tap(index,k){
  const {v,map}=atlas.fields[index];
  const d=8000/(8000-x*v.sin-z*v.cos),u=d*(v.center-256+v.scale*(z*v.sin-x*v.cos)),r=d*v.scale*(v.level-y);
  const distance=pigmentAt(map,255.5+v.rollCos*u-v.rollSin*r,255.5+v.rollSin*u+v.rollCos*r,sample);
  const weight=k*max(0,1-distance*.083);
  for(let c=0;c<3;c++)out[c]+=sample[c]*weight;
  return weight;
 }
 out[0]=out[1]=out[2]=0;
 const f=t*t*(3-2*t);
 const amount=m.burn?0:tap(i,1-f)+tap(j,f);
 const shade=.79+.23*light;
 const part=x+42-.089*(z-58)+.079*(y-1700);
 const scalp=Math.exp(-((part/1.02)**2))*min(1,max(0,(y-1687)/10))*min(1,max(0,(z+24)/17));
 if(m.kind==='roots'){
  for(let k=0;k<3;k++){
   const dark=[34,27,24][k];
   out[k]=shade*mix(dark+.92*(out[k]-amount*dark),[109,84,71][k],scalp);
  }
  return;
 }
 strandLight(axes,x,y,z,S,C,sample);
 const [beam,rim,v]=sample;
 const patch=m.burn?atlas.burn:m.silver>.41?atlas.grey:y>1670&&z>27?atlas.crest:atlas.black;
 const rank=m.burn?.015+.9*m.tone:.04+.95*m.tone**.91;
 const color=patch[floor(rank*(patch.length-1))];
 const grey=max(0,(m.tone-.62)*2.63);
 const taper=.59+.41*min(1,9*v);
 const flash=(12*beam+10*rim)*(.4+.6*sin(3.07*v))*(.31+.69*m.tone);
 const indent=1+.17*cos(.12*x+8*v)+.13*sin(.127*z+.28*y+16*v);
 for(let k=0;k<3;k++){
  const base=[32,26,23][k];
  const painted=base+1.21*(out[k]-amount*base);
  const dye=(color[k]+grey*(m.burn?6:m.silver*47+18))*taper*indent;
  const fiber=(m.burn?.81+.14*min(1,abs(S))*(.67+.33*v):1)*(mix(dye,painted,m.burn?0:m.silver>.78?.54:.63-.26*grey)+flash)*shade;
  out[k]=mix(fiber,[155,109,82][k],scalp*.3);
 }
}
export const fitterWaveHelpers=[strandAxes,strandLight,fitterHairMaps,fitterWave];
