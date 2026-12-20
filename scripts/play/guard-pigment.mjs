import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {strandAxes,strandLight} from './cast-strands.mjs';

// All coordinates are local to guard-01. Keep the eyes, brows, side
// curls and metal out of the skin. Do not use the far eye in profile.
export function guardMaps(sheets,views){
 function pick(id,loop,holes=[],accept=(r,g,b)=>r>g+4&&r>b+6){
  const v=views['face-'+id];
  return {v,map:pigmentIsland(sheets.face,v.cell,[loop],holes,accept)};
 }
 const front=pick(1,[[167,178],[188,131],[229,125],[286,109],[341,108],[365,147],[371,231],[375,283],[365,323],[324,363],[290,381],[250,380],[213,358],[174,329],[161,295]],[
  [[193,202],[202,192],[219,188],[241,192],[250,205],[228,209],[204,206]],
  [[291,206],[304,191],[326,188],[346,196],[352,203],[331,208],[312,208]],
  [[172,185],[187,167],[211,159],[258,170],[267,189],[242,186],[211,177]],
  [[279,186],[287,171],[331,158],[355,163],[363,179],[336,177],[309,186]]
 ]);
 const right=pick(2,[[218,178],[245,130],[310,128],[341,118],[383,116],[393,141],[402,210],[387,298],[382,353],[369,377],[317,378],[249,353],[202,324],[195,263],[222,244]],[
  [[268,202],[292,191],[313,187],[329,196],[332,205],[311,211],[285,207]],
  [[360,204],[370,191],[401,186],[403,208],[378,211]],
  [[246,187],[286,158],[337,165],[355,187],[331,188],[291,177]],
  [[364,189],[372,173],[406,161],[407,185]]
 ]);
 const left=pick(6,[[126,172],[144,136],[186,114],[229,100],[282,103],[301,145],[317,188],[311,254],[334,265],[329,302],[302,336],[215,372],[169,376],[149,356],[132,305]],[
  [[116,197],[141,182],[171,195],[178,204],[154,211],[121,207]],
  [[212,203],[223,190],[241,185],[270,192],[280,201],[250,205],[226,205]],
  [[111,160],[178,172],[185,191],[115,183]],
  [[186,184],[196,167],[254,154],[290,176],[247,173],[219,188]]
 ]);
 const profileR=pick(3,[[333,175],[358,132],[399,135],[412,147],[420,206],[451,246],[448,260],[430,269],[431,327],[424,369],[393,384],[332,377],[293,350],[267,286],[300,250],[324,245]],[
  [[360,206],[381,194],[412,192],[416,211],[392,214]],[[343,186],[389,161],[435,179],[432,199],[386,181]]
 ]);
 const profileL=pick(5,[[104,206],[115,153],[146,127],[167,132],[195,179],[188,220],[198,250],[225,271],[241,307],[198,347],[133,380],[107,375],[95,358],[101,332],[98,283],[81,256]],[
  [[111,194],[133,188],[169,200],[165,209],[117,213]],[[94,195],[92,177],[122,164],[177,183],[133,180]]
 ]);
 const earR=pick(3,[[203,221],[215,200],[235,193],[249,201],[257,217],[254,233],[266,254],[261,280],[251,283],[221,264]]);
 const earL=pick(5,[[250,252],[263,231],[266,208],[279,195],[295,192],[306,203],[306,231],[297,252],[270,279],[258,279],[250,269]]);
 const neck=pick(1,[[170,340],[206,371],[259,389],[294,387],[323,370],[365,339],[362,385],[324,417],[276,437],[244,431],[189,404],[170,390]]);
 const nape=pick(4,[[173,341],[218,347],[282,351],[332,342],[368,339],[367,358],[173,358]]);
 const sideR=pick(3,[[173,333],[216,303],[227,289],[262,295],[289,348],[323,383],[313,407],[220,369],[164,338]]);
 const sideL=pick(5,[[201,402],[198,379],[261,286],[279,289],[303,326],[369,342],[295,365]]);
 const dark=(r,g,b)=>Math.max(r,g,b)<93&&r>=b-3;
 const curls=pick(4,[[158,243],[238,227],[367,237],[369,273],[347,314],[279,341],[205,325],[163,294]],[],dark);
 const locks=pick(3,[[262,176],[302,167],[328,163],[321,194],[302,224],[279,214]],[],dark);
 const cold=(r,g,b)=>b>=r&&b<140;
 const twill=pick(3,[[147,48],[172,33],[194,22],[241,22],[287,26],[293,43],[224,54],[161,75]],[],cold);
 const pile=pick(3,[[138,100],[174,80],[245,58],[284,52],[291,93],[246,105],[151,138],[136,140]],[],cold);
 const binding=pick(3,[[209,142],[261,126],[281,123],[282,142],[253,143],[209,151]],[],cold);
 return {front,right,left,profileR,profileL,earR,earL,neck,nape,sideR,sideL,curls,locks,twill,pile,binding};
}

export function guardFace(out,tap,maps,x,y,z,light){
 const {abs,exp,min,max,sin,floor}=Math;
 const a=abs(x),r=x>0,g=t=>exp(-t*t);
 const fade=(l,h,v)=>{const k=max(0,min(1,(v-l)/(h-l)));return k*k*(3-2*k)};
 function sample({v,map},weight,du=0,dv=0){
  if(weight<=0)return;
  const k=8000/(8000-x*v.sin-z*v.cos),u=k*(v.center-256+v.scale*(z*v.sin-x*v.cos)),w=k*(v.level-y)*v.scale;
  const d=pigmentAt(map,255.5+u*v.rollCos-w*v.rollSin+du,255.5+w*v.rollCos+u*v.rollSin+dv,tap);
  const blend=fade(8,1,d)*weight;
  for(let j=0;j<3;j++)out[j]+=blend*(tap[j]-out[j]);
 }
 const frac=t=>t-floor(t),tile=t=>abs(2*frac(t)-1);
 const rough=frac(sin(87.1*floor(2*x)+77.4*floor(y*2)+37.89*floor(2*z))*42131)-.5;
 pigmentAt(maps.neck.map,216+93*tile((x+.21*y-.59*z)/111),396+14*tile((y+.45*z)/31),out);
 for(let j=0;j<3;j++)out[j]=.34*out[j]+.66*[132,86,65][j];
 if(z<0){
  pigmentAt(maps.nape.map,181+38*tile((x+.71*y)/55),342+13*tile((y-.4*x)/25),tap);
  for(let j=0;j<3;j++)out[j]+=.30*fade(2,-28,z)*(tap[j]-out[j]);
 }
 const cheek=fade(1592,1577,y)*fade(1496,1517,y);
 const ratio=a/max(1,z-25*fade(34,47,a));
 sample(maps.neck,fade(1560,1516,y)*fade(1481,1497,y)*fade(3,42,z));
 sample(r?maps.sideR:maps.sideL,fade(.32,1.16,ratio)*fade(1608,1548,y)*fade(-57,-17,z)*fade(1490,1536,y)*.73);
 sample(r?maps.profileR:maps.profileL,fade(17,39,z)*fade(1509,1533,y));
 const side=fade(110,63,z)*fade(37,56,a);
 sample(r?maps.right:maps.left,fade(5,29,z)*fade(1508,1530,y)*fade(1.67,.38,ratio)*(1-.72*cheek*side));
 sample(maps.front,fade(.91,.26,ratio)*fade(40,81,z)*fade(1496,1519,y)*(1-cheek*fade(22,37,a)));
 const ear=fade(57,70,a)*fade(1555,1572,y)*fade(1639,1628,y)*fade(43,28,z)*fade(-28,-9,z);
 if(ear){
  const m=r?maps.earR:maps.earL;
  // Anchor the concha and helix in each ear's own bounded chart.
  const d=pigmentAt(m.map,(r?232:283)+(r?1:-1)*(z-8)*1.42,236-(y-1599)*1.53,tap);
  const power=ear*fade(7,1,d);
  for(let j=0;j<3;j++)out[j]+=power*(tap[j]-out[j]);
 }
 const shadow=fade(35,58,a)*fade(-6,25,z)*fade(1525,1564,y)*fade(1617,1586,y);
 const u=a-30,v=y-1619;
 const rim=fade(74,91,z)*fade(17,11,abs(u));
 const lid=rim*g((v-4.33+.024*u*u-.06*u)/.82),lower=rim*g((v+4.71-.014*u*u)/.82);
 const tear=fade(79,94,z)*g((u+12.4)/2)*g((v+2.14)/.9);
 const furrow=g((a-6.1-.19*(v-12))/1.11)*g((v-14)/7.34)*fade(101,118,z);
 const arch=g((v-12.6-.246*u+.011*u*u)/4.1)*fade(26,18,abs(u))*fade(64,85,z);
 const groove=fade(100,122,z)*g((y-1554+.0044*a*a)/.93);
 const nostril=fade(117,131,z)*g((a-10.43)/4.88)*g((y-1581.86-.135*(a-10.43))/1.48);
 const chin=fade(1567,1541,y)*fade(1502,1516,y)*fade(67,108,z);
 const whisker=fade(59,89,z)*fade(1591,1578,y)*fade(28,39,a)*fade(1508,1523,y);
 const stubble=max(chin,whisker);
 const browWash=fade(24,16,abs(u))*g((v-13.2-.23*u+.013*max(0,u)**2)/4.3)*fade(70,86,z);
 const sculpt=1+(.21+.32*ear)*(light-.9)-.15*lower-.26*lid+.52*tear-.16*furrow-.22*groove-.37*nostril-.09*arch-.071*shadow;
 const hash=frac(sin(17.3*floor(1.4*x)+31.7*floor(.75*y)+73.45*floor(1.3*z))*28201);
 for(let j=0;j<3;j++){
  out[j]+=.33*tear*([194,101,83][j]-out[j]);
  out[j]+=(.51*arch+.16*browWash)*([44,30,25][j]-out[j]);
  out[j]=out[j]*sculpt+rough*13+stubble*(hash-.51)*12;
 }
}

export function guardEye(out,u,v,S){
 const {abs,hypot,sin,atan2,min,max,exp}=Math;
 u-=8.4*S**7;v-=.02;
 const f=t=>min(1,max(0,t)),g=t=>exp(-t*t);
 const radius=hypot(u,v),angle=atan2(v,u);
 const pupil=f((radius-2.45)/.64),limbus=f((radius-4.72)/.77),white=f((radius-5.31)/.85);
 const upper=f((v+.024*u*u-.35)/3.6),outer=f((abs(u)-6)/7.56);
 const glint=165*g((u+1.58-3.8*S)/.85)*g((v-1.28)/.66)+105*g((u-.51-3.8*S)/.94)*g((v-1.57)/.71);
 for(let j=0;j<3;j++){
  const iris=[77,50,31][j]*(1+.13*sin(39*angle+.11*radius)+.11*sin(31*angle+radius))*(1-.61*limbus);
  const lens=11+(iris-11)*pupil,sclera=[166,141,126][j]-outer*[21,39,41][j];
  const color=(lens+(sclera-lens)*white)*(1-.51*upper-.18*outer);
  out[j]=color+glint+.48*g((v+4.9-.011*u*u)/.7)*([155,104,82][j]-color);
 }
}

export function guardFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured||!sheets.face)return;
 const maps=sheets.guard??=guardMaps(sheets,views),axes=sheets.guardAxes??=new WeakMap();
 const {abs,sin,cos,floor,max,min}=Math,tile=t=>abs((t-floor(t))*2-1),out=[],tap=[],shine=[];
 for(let i=0;i<ids.length;i++){
  if(!depth[i])continue;
  const mesh=meshes[ids[i]],p=i*4,kind=mesh.kind,light=pixels[p]/128;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(kind==='skin')guardFace(out,tap,maps,x,y,z,light);
  else if(kind==='eye'){
   const [a,b]=mesh.vertices[0];
   guardEye(out,x-a,y-b,S);
  }else if(kind==='beard'){
   const t=(48+56*mesh.tone)*(.69+.41*light);
   out[0]=t;out[1]=t*.782;out[2]=t*.68;
  }else if(kind==='brow'||kind==='lash'){
   const t=(kind==='brow'?27+28*mesh.tone:16+17*mesh.tone)*(.68+.41*light);
   out[0]=t;out[1]=t*.79;out[2]=t*.72;
  }else if(kind==='roots'||kind==='curl'){
   const rear=z<2;
   if(rear)pigmentAt(maps.curls.map,177+166*tile((x+.33*z)/229),247+62*tile((y+.24*z)/76),tap);
   else pigmentAt(maps.locks.map,274+35*tile((x+.52*z)/44),177+24*tile((y+.41*x)/31),tap);
   let brightness=.52+.44*light,reflection=0;
   if(mesh.fibre){
    if(!axes.has(mesh))axes.set(mesh,strandAxes(mesh));
    strandLight(axes.get(mesh),x,y,z,S,C,shine);
    brightness*=.43+.84*mesh.tone;
    reflection=(19*shine[0]+11*shine[1])*(.23+mesh.tone);
   }
   for(let j=0;j<3;j++)out[j]=(.66*tap[j]+[13,10,9][j])*brightness+reflection;
  }else if(mesh.layer==='wardrobe'){
   const u=x+.47*z+.03*y,v=y-.23*x+.33*z;
   const noise=tile(sin(137*floor(x*2)+599*floor(y*3)+301*floor(z*2))*3892)-.5;
   const coarse=sin(.16*x+.24*y+.33*z)*sin(.34*x-.18*y)+.64*sin(1.53*u+.74*v);
   if(kind==='pile')pigmentAt(maps.pile.map,161+119*tile(u/153),94+20*tile(v/32)-.288*(161+119*tile(u/153)-162),tap);
   else if(kind==='binding')pigmentAt(maps.binding.map,219+58*tile(u/77),142+6*tile(v/11)-.19*58*tile(u/77),tap);
   else pigmentAt(maps.twill.map,184+96*tile(u/127),37+16*tile(v/20)-.125*96*tile(u/127),tap);
   const t={navy:.955,band:1.03,foam:.23,binding:1.04,rubber:.52,pile:.89,plate:1.18,welt:.79,thread:1.39,rivet:1.19,slot:.17}[kind];
   for(let j=0;j<3;j++){
    const metal=kind==='rivet'||kind==='slot';
    const tone=metal?[72,68,65][j]:kind==='pile'?[32,34,44][j]:[53,55,66][j];
    const grain=noise*(kind==='pile'?58:21)+coarse*3.2;
    out[j]=(tap[j]*(metal?.21:.46)+tone*(metal?.79:.54)+grain)*t*(.48+.6*light)+(metal?131:14)*max(0,light-.72)**2;
   }
  }else continue;
  for(let j=0;j<3;j++)pixels[p+j]=out[j];
 }
}
export const guardHelpers=[pigmentAt,pigmentIsland,strandAxes,strandLight,guardMaps,guardFace,guardEye];
