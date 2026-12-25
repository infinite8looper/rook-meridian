import {strandAxes} from './cast-strands.mjs';
import {fitterHairMaps,fitterWave,fitterWaveHelpers} from './fitter-waves.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

// Native pixels of the fitter's six 01 cells. The oil smear is on his
// left. The pale sideburns, brow hairs and reflective eyes stay out of
// the skin measurements, including the otherwise dark brow recess.
export function fitterMaps(sheets,views){
 const crop=(id,outline,holes=[])=>{
  const v=views['face-'+id];
  const map=pigmentIsland(sheets.face,v.cell,[outline],holes,(r,g,b)=>r>g+4&&r>b+7);
  return {v,map};
 };
 const front=crop(1,[[175,161],[188,111],[205,84],[241,77],[287,74],[325,77],[349,119],[353,174],[356,210],[347,247],[362,280],[352,311],[334,333],[295,359],[255,366],[228,359],[192,329],[173,301],[167,272],[184,242],[176,217]],[
 [[189,186],[198,178],[211,173],[225,173],[244,185],[232,193],[207,192]],
 [[288,187],[304,173],[324,173],[345,184],[330,192],[308,192]],
 [[177,166],[185,153],[205,148],[233,150],[251,159],[246,167],[215,160],[196,160]],
 [[282,166],[299,151],[328,148],[352,160],[352,172],[328,161],[306,160]]
 ]);
 const right=crop(2,[[204,163],[229,124],[242,88],[281,73],[332,77],[350,90],[361,132],[379,147],[385,178],[380,203],[391,228],[381,251],[380,302],[369,341],[350,363],[311,357],[246,324],[216,300],[230,265],[228,251],[217,214],[197,186]],
 [[[247,185],[280,172],[298,171],[318,182],[298,193],[273,190]],[[247,164],[256,150],[295,147],[325,153],[322,165],[284,159]],
 [[336,166],[366,146],[391,151],[393,167],[364,163]],[[344,186],[363,171],[393,171],[388,196],[353,193]]]);
 const left=crop(6,[[139,115],[165,87],[194,78],[251,74],[273,96],[309,154],[296,193],[277,258],[300,268],[291,303],[255,326],[192,362],[159,356],[134,330],[135,275],[126,236],[135,193]],[
 [[182,184],[209,171],[230,171],[268,188],[233,194],[202,192]],[[177,163],[192,148],[235,146],[259,165],[210,159]],
 [[107,161],[160,148],[167,193],[112,199]]
 ]);
 const profileR=crop(3,[[320,142],[329,109],[353,81],[373,95],[396,143],[402,166],[395,183],[428,224],[427,239],[410,247],[425,274],[418,292],[417,341],[396,361],[342,353],[292,322],[269,270],[324,257],[318,197]],
 [[[335,188],[376,171],[399,171],[391,193],[354,193]],[[341,164],[371,149],[401,149],[402,161],[383,160]]]);
 const profileL=crop(5,[[125,159],[143,103],[162,84],[190,80],[216,144],[203,192],[192,220],[183,253],[232,260],[241,278],[226,312],[174,343],[129,361],[104,341],[109,311],[98,278],[113,247],[94,232],[126,185]],
 [[[124,170],[160,173],[190,194],[137,195]],[[120,159],[120,148],[157,153],[178,168]]]);
 const earR=crop(3,[[199,198],[211,184],[235,183],[249,197],[256,216],[252,229],[260,245],[259,263],[247,265],[213,245]]);
 const earL=crop(5,[[278,253],[303,206],[321,185],[335,186],[340,204],[335,230],[318,251],[284,266]]);
 const neck=crop(1,[[177,332],[217,366],[260,377],[321,363],[352,336],[349,377],[330,431],[282,462],[253,460],[201,430],[180,386]]);
 const nape=crop(4,[[177,308],[227,322],[283,322],[355,308],[354,331],[180,331]]);
 const sideR=crop(3,[[151,307],[183,289],[237,273],[257,305],[309,342],[305,383],[215,337]]);
 const sideL=crop(5,[[207,348],[273,306],[295,277],[336,297],[375,311],[275,357],[221,383]]);
 return {front,right,left,profileR,profileL,earR,earL,neck,nape,sideR,sideL};
}

export function fitterFace(out,tap,maps,x,y,z,light){
 const {abs,exp,min,max,sin,floor}=Math;
 const b=abs(x),r=x>0,g=t=>exp(-t*t);
 const fade=(l,h,v)=>{const k=max(0,min(1,(v-l)/(h-l)));return k*k*(3-2*k)};
 function glaze({v,map},strength,du=0,dv=0){
  if(strength<=0)return;
  const f=8000/(8000-x*v.sin-z*v.cos),a=f*(v.center-256+v.scale*(z*v.sin-x*v.cos)),c=f*(v.level-y)*v.scale;
  const d=pigmentAt(map,255.5+a*v.rollCos-c*v.rollSin+du,255.5+c*v.rollCos+a*v.rollSin+dv,tap);
  const part=fade(16,1,d)*strength;
  for(let j=0;j<3;j++)out[j]+=part*(tap[j]-out[j]);
 }
 const hash=sin(41.39*floor(x*2)+74.91*floor(y*2)+23.9*floor(z*2))*3511;
 const rough=hash-floor(hash)-.5;
 const tile=v=>abs(2*(v-floor(v)) - 1);
 pigmentAt(maps.neck.map,210+103*tile((1.4*x+.29*y-.6*z)/211),376+38*tile((1.56*y+.17*z)/76),out);
 for(let j=0;j<3;j++)out[j]=.47*out[j]+.53*[117,73,55][j];
 const nape=fade(0,-37,z)*fade(1650,1560,y);
 if(nape){
  pigmentAt(maps.nape.map,190+150*tile((x+.36*y)/234),321+8*tile(y/23),tap);
  for(let j=0;j<3;j++)out[j]+=(tap[j]-out[j])*nape*.7;
 }
 const ratio=b/max(1,z);
 glaze(maps.neck,fade(1573,1524,y)*fade(-12,54,z)*.73);
 glaze(r?maps.sideR:maps.sideL,fade(.37,1.36,ratio)*fade(1600,1550,y)*fade(-65,-17,z));
 glaze(r?maps.profileR:maps.profileL,fade(-15,34,z)*fade(1490,1536,y));
 glaze(r?maps.right:maps.left,fade(-5,48,z)*fade(1508,1547,y)*fade(2.1,.93,ratio));
 glaze(maps.front,fade(1.26,.41,ratio)*fade(19,76,z)*fade(1494,1530,y));
 const ear=fade(56,67,b)*fade(1564,1578,y)*fade(1640,1630,y)*fade(42,27,z)*fade(-34,-15,z);
 glaze(r?maps.earR:maps.earL,ear,r?2:-3,1);
 const u=b-30.22,v=y-1629;
 const lid=fade(77,95,z)*fade(17,10,abs(u));
 const top=lid*g((v-4.18+.024*u*u-.063*u)/.88);
 const lower=lid*g((v+4.28-.014*u*u)/.78);
 const seam=fade(106,124,z)*g((y-1564+.004*b*b)/.95);
 const nostril=g((b-11.4)/4.53)*g((y-1590.86-.145*(b-11.4))/1.28)*fade(116,125,z);
 const orbit=fade(66,92,z)*g((u-2)/17)*g(v/8);
 const crease=g((v+8.4-.023*u*u-.095*u)/.71)*fade(14,8,abs(u))*fade(78,90,z);
 const tear=g((u+12.55)/2.32)*g((v+2.21)/.74)*fade(74,89,z);
 const worn=g((v+7.6)/6.2)*g((u+1)/14.6)*fade(72,91,z);
 const arch=g((v-13+.019*(u-1)*(u-1))/4.1)*fade(21,14,abs(u))*fade(77,87,z);
 const sculpt=1+(.173+.27*ear)*(light-.88)-.082*orbit-.16*lower-.25*top-.18*seam-.42*nostril-.14*crease+.64*tear+.083*worn;
 for(let j=0;j<3;j++){
  out[j]+=.26*fade(1543,1508,y)*fade(10,76,z)*([92,50,34][j]-out[j]);
  out[j]+=.35*tear*([184,94,75][j]-out[j]);
  out[j]+=.36*arch*([59,40,31][j]-out[j]);
  out[j]+=.18*worn*([141,88,65][j]-out[j]);
 }
 for(let j=0;j<3;j++)out[j]=out[j]*sculpt+rough*15;
}

export function fitterEye(out,u,v,S){
 const {abs,exp,hypot,min,max,sin,atan2}=Math;
 // At grazing angles the cornea refracts the apparent iris toward
 // the near side of the bulging globe. Keep the glint on the lens.
 u-=8.1*S**7;v-=.66;
 const radius=hypot(u,v),angle=atan2(v,u);
 const f=t=>max(0,min(1,t)),bell=t=>exp(-t*t);
 const grain=.6*sin(41*angle+.17*radius)+.4*sin(26*angle+radius);
 const edge=f((radius-4.38)/1.1),pupil=f((radius-2.12)/.69);
 const iris=f((radius-5.16)/1.15);
 const hood=f((v+.025*u*u-.31)/4.6),corner=f((abs(u)-6)/7.83);
 const sheen=228*bell((u+1.35-4*S)/1.03)*bell((v-1.18)/.86)+116*bell((u-1.14-4*S)/.86)*bell((v-1.31)/.73);
 for(let j=0;j<3;j++){
  const brown=[64,41,25][j]*(1+.25*grain);
  const ring=brown+([26,16,12][j]-brown)*edge;
  const dark=[18,14,12][j];
  const color=dark+(ring-dark)*pupil;
  const white=[145,123,110][j]-[12,39,41][j]*corner;
  const rim=bell((v+4.82-.011*u*u)/.81);
  const shade=(color+(white-color)*iris)*(1-.48*hood-.26*corner);
  out[j]=shade+.55*rim*([146,89,68][j]-shade)+sheen+9*bell((v-1.71)/.88);
 }
}

export function fitterFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured||!sheets.face)return;
 const maps=sheets.fitter??=fitterMaps(sheets,views);
 const atlas=sheets.fitterHair??=fitterHairMaps(sheets,views);
 const axes=sheets.fitterAxes??=new WeakMap(),out=[],tap=[];
 for(let i=0;i<ids.length;i++){
  if(!depth[i])continue;
  const mesh=meshes[ids[i]],p=4*i;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(mesh.kind==='skin')fitterFace(out,tap,maps,x,y,z,pixels[p]/128);
  else if(mesh.kind==='eye'){
   const [a,b]=mesh.vertices[0];
   fitterEye(out,x-a,y-b,S);
  }else if(mesh.kind==='brow'||mesh.kind==='lash'){
   const t=(mesh.kind==='brow'?41+33*mesh.tone:21+19*mesh.tone)*(.74+.58*pixels[p]/128);
   out[0]=t;out[1]=t*.753;out[2]=t*.636;
  }else if(mesh.kind==='roots'||mesh.kind==='wave'){
   if(mesh.fibre&&!axes.has(mesh))axes.set(mesh,strandAxes(mesh));
   fitterWave(out,tap,atlas,axes.get(mesh),mesh,x,y,z,S,C,pixels[p]/128);
  }else continue;
  for(let j=0;j<3;j++)pixels[p+j]=out[j];
 }
}
export const fitterHelpers=[pigmentAt,pigmentIsland,...fitterWaveHelpers,fitterMaps,fitterFace,fitterEye];
