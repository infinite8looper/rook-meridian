// Coordinates are native pixels in the six individual patient-01
// portrait cells. Edge padding is restricted to one material island.
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {strandAxes,strandLight} from './cast-strands.mjs';
import {resolveCoverage} from './hair-coverage.mjs';

export const patientColors={body:'#8cb9d7',hair:'#392c27',eye:'#b9a395',
 pupil:'#1c1513',irisCore:'#6d5a47',iris:'#85735f',limbus:'#514336'};
export function patientCharts(sheet,views){
 const cut=(i,loops,holes=[],test)=>pigmentIsland(sheet,views['face-'+i].cell,loops,holes,test);
 const warm=(r,g,b)=>r-g>9&&r-b>12;
 const dark=(r,g,b)=>r>=g&&g+5>b&&r<147;
 const front=cut(1,[[[197,192],[208,144],[231,103],[244,66],[282,58],[319,65],
  [344,106],[363,175],[370,207],[354,256],[331,300],[310,312],[276,313],[240,313],
  [219,291],[201,243]]],[
  [[208,185],[215,179],[228,175],[244,178],[256,188],[240,194],[221,194]],
  [[302,187],[310,177],[326,173],[343,178],[349,185],[337,193],[315,193]],
  [[221,297],[231,270],[257,250],[286,250],[308,252],[334,271],[346,298],[315,291],[265,293]],
  [[244,161],[208,177],[210,164],[244,155]],[[308,158],[341,151],[350,162],[308,164]]
 ],warm);
 const bare=cut(3,[[[231,279],[250,281],[266,317],[260,356],[220,339],[222,300]]],[],warm);
 const right=cut(3,[[[298,145],[326,82],[346,61],[379,105],[401,152],[399,169],
  [419,193],[438,217],[436,224],[413,238],[364,284],[334,270],[300,217]]],
  [[[343,180],[376,166],[379,183],[364,186]],[[313,182],[335,138],[306,44],[362,59],[350,178]]],warm);
 const left=cut(5,[[[134,123],[174,80],[197,66],[213,140],[224,203],[206,270],
  [162,282],[105,236],[83,221],[84,210],[115,177],[124,144]]],
  [[[136,159],[165,172],[169,178],[144,181],[132,173]]],warm);
 const earR=cut(3,[[[197,206],[211,193],[256,198],[262,228],[261,262],[250,265],[221,248]]],[],warm);
 const earL=cut(5,[[[254,202],[283,185],[308,192],[305,221],[280,249],[256,258],[250,241]]],[],warm);
 const throat=cut(1,[[[206,316],[261,364],[315,361],[357,322],[357,395],[295,461],[228,419]]],[],warm);
 const nape=cut(3,[[[175,334],[211,278],[250,273],[297,324],[309,400],[264,379],[217,358]]],[],warm);
 const hair=cut(4,[[[111,177],[143,107],[198,67],[262,38],[319,38],[390,117],
  [414,201],[367,264],[333,309],[249,328],[187,290],[145,244]]],[],dark);
 const temple=cut(3,[[[97,180],[145,94],[204,53],[280,29],[303,39],[253,82],[234,166],
  [194,202],[196,233],[169,308],[130,289]]],[],dark);
 const silver=cut(1,[[[239,324],[265,333],[307,333],[335,318],[320,340],[298,356],[261,356]]],[],(r,g,b)=>r>=g&&r-g<=24);
 return {front,bare,right,left,earR,earL,throat,nape,hair,temple,silver};
}

export function patientEye(mesh,x,y,z,light,out){
 const [cx,cy,cz]=mesh.vertices[0],dx=x-cx,dy=y-cy+.19;
 const d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
 const {sin,cos,exp,max,min}=Math;
 const iris=min(1,max(0,(5.53-d)*2.1)),pupil=min(1,max(0,(2.24-d)*2.3));
 const redness=min(1,max(0,(d-5.3)/6));
 const rim=exp(-(((d-5.09)/.55)**2)),sun=exp(-(((d-2.8)/.53)**2));
 const fibre=8*sin(53*a+3*sin(5*a)+sin(2.1*d))+7*cos(69*a-.5*d)+6*sin(128*a+cos(7*a));
 const capillary=exp(-(((sin(3*dy+.49*dx+sin(dx))+sin(1.4*dx+.8*dy)-1.76)/.19)**2));
 const dark=exp(-(((d-5.24)/.36)**2));
 const lid=.53+.41*min(1,max(0,(3.2-dy)/3.75));
 const line=exp(-(((dy-2.45+.021*dx*dx)/1.14)**2));
 const reflection=exp(-(((dx-1.64)**2+(dy-.95)**2)/.43))*174+
  exp(-(((dx-1.08)**2+(dy-.59)**2)/1.3))*44;
 for(let k=0;k<3;k++){
  const sclera=[154,134,125][k]-redness*(k?59+capillary*13:45);
  const hazel=[102,92,77][k]+fibre-sun*(k*11-7)-rim*33-8*dy-dark*23;
  const cornea=(1-iris)*sclera+iris*(pupil*(22-3*k)+(1-pupil)*hazel);
  out[k]=cornea*lid*(.79+.3*light)*(1-.42*line)+reflection;
 }
}

export function patientFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,on,S,C){
 if(!on||!sheets.face)return;
 const maps=sheets.patient??=patientCharts(sheets.face,views);
 const axes=sheets.axes??=new WeakMap(),a=[0,0,0],b=[0,0,0],l=[0,0,0];
 const {min,max,abs,sin,cos,hypot,exp}=Math;
 const ease=(x,a,b)=>{const u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)};
 const mix=t=>{for(let k=0;k<3;k++)a[k]+=t*(b[k]-a[k])};
 const front=views['face-1'],back=views['face-4'];
 function plain(x,y,z){
  // Blend independent taps at different orientations on the same
  // shadow-free patch under the ear. Keep pores at their native scale.
  const u=241+11*sin(.126*x+.131*z+.03*y);
  const v=313+25*sin(.068*y+.02*x+.24*sin(.045*z));
  pigmentAt(maps.bare,u,v,b);
  pigmentAt(maps.bare,239+12*cos(.148*y-.1*z),318+21*cos(.069*x-.076*z),l);
  const grain=sin(1.93*x+.97*z+.77*y+sin(.74*y+.7*x))+cos(2.58*y-.81*x+.54*z+sin(x-.74*z));
  for(let j=0;j<3;j++)b[j]=.17*b[j]+.21*l[j]+.62*[147,103,82][j]+grain*1.2;
 }
 const mass=meshes.some(m=>m.control==='mass'),beard=meshes.some(m=>m.control==='ends');
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],p=4*i,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],r=abs(x+1.225);
  const positive=x>-1.225,side=views[positive?'face-3':'face-5'];
  const k=8000/(8000-z),d=8000/(8000-side.sin*x);
  const px=(front.center-256-x*front.scale)*k,py=(front.level-y)*front.scale*k;
  const u=255.5+px*front.rollCos-py*front.rollSin,v=255.5+py*front.rollCos+px*front.rollSin;
  const s=255.5+(side.center-256+z*side.sin*side.scale)*d,t=255.5+(side.level-y)*side.scale*d;
  const rng=sin(x*52.33+y*77.78+z*16.86)*2577;
  const pore=rng-Math.floor(rng)-.5;
  if(m.layer==='hair'){
   const q=8000/(8000+z);
   const U=255.5+(back.center-256+x*back.scale)*q,V=255.5+(back.level-y)*back.scale*q;
   pigmentAt(maps.hair,U,V,a);
   pigmentAt(maps.temple,211+1.48*z,178+(1618-y)*1.46,b);
   mix(ease(z,-58,42)*.7);
   if(m.fibre){
    if(!axes.has(m))axes.set(m,strandAxes(m));
    strandLight(axes.get(m),x,y,z,S,C,l);
    const grey=m.control==='ends',brow=m.control==='brows';
    if(grey)pigmentAt(maps.silver,286+x*.77,337+8*sin(.17*y+.11*z),a);
    const sheen=(l[0]*20+l[1]*9)*(grey?.4:1);
    const root=ease(l[2],0,.46);
    const weather=ease(y,1551,1528);
    const tips=grey?(.74+.073*root+.14*weather):(.82+.23*root);
    // Dark temple and shadowed nape swatches on both profiles
    // are noticeably cooler than the loose silver fringe.
    const temple=ease(r,46,74)*ease(z,64,19)*ease(y,1687,1628);
    const capLight=1-.25*temple-.11*ease(y,1578,1541)-.095*ease(y,1677,1708);
    const shade=grey?(.89+.15*ease(z,53,103)):(.65+.35*ease(y,1545,1660))*capLight;
    for(let j=0;j<3;j++){
     const tone=(grey?m.tone*.84+14:m.tone)*(grey||m.tone>111?[1,.925,.874][j]:[1,.82,.735][j]);
     a[j]=(tone*tips+(a[j]-(grey?96:48))*.26+sheen*(brow?.4:1))*shade+pore*9;
    }
   }else{
    const light=pixels[p]/57;
    for(let j=0;j<3;j++)a[j]=(a[j]*.68+6)*(.62+.35*light)+pore*9;
   }
  }else if(m.kind==='eye')patientEye(m,x,y,z,pixels[p]/185,a);
  else if(abs(x)<18&&y>1550&&y<1561&&z>4&&z<72){
   // Recessed inner mouth surface. The opening is under one native
   // pixel wide but is visible when inspecting the lip line at zoom.
   a[0]=59;a[1]=30;a[2]=26;
  }else{
   const dist=pigmentAt(maps.front,u,v,a);
   const sideDist=pigmentAt(positive?maps.right:maps.left,s,t,b);
   const sw=ease(r,41,59)*ease(z,102,67)*ease(y,1665,1630);
   mix(sw);
   const invalid=ease(dist+sw*(sideDist-dist),2,11);
   if(invalid){
    plain(x,y,z);
    mix(invalid);
   }
   const stubble=ease(y,1568,1545)*ease(z,31,96);
   if(stubble){
    plain(x,y,z);
    mix(stubble*.88);
   }
   const neck=ease(y,1538,1500)*ease(z,112,77);
   if(neck){
    pigmentAt(maps.throat,u,v,b);mix(neck);
   }
   const hidden=ease(z,35,-8)+neck*ease(z,57,12);
   if(hidden){
    plain(x,y,z);
    mix(min(1,hidden));
   }
   const temple=ease(y,1621,1649)*ease(r,29,48);
   if(temple){plain(x,y,z);mix(temple*.78)}
   const ear=ease(r,56,68)*ease(y,1542,1564)*ease(y,1622,1608)*ease(z,-16,-2)*ease(z,42,28);
   if(ear){
    pigmentAt(positive?maps.earR:maps.earL,s,t,b);mix(ear*.89);
   }
   const sideNeck=ease(r,18,45)*ease(y,1562,1523)*ease(z,-35,26);
   if(sideNeck){
    pigmentAt(maps.nape,235+z*.73,332+(1518-y)*.72,b);
    mix(sideNeck*.53);
   }
   const eyelid=exp(-(((r-30)/14)**2+((y-1621)/5.4)**2))*ease(z,74,91);
   const upper=exp(-(((y-1624+.014*(r-29)**2)/1.15)**2));
   const light=pixels[p]/140;
   const micro=sin(9*x+7.4*y+11.8*z)*4921;
   const fine=sin(8.4*x+.7*y-11.5*z)*1753;
   const freckles=8*(micro-Math.floor(micro)+fine-Math.floor(fine)-1);
   const salt=sin(2.9*x+.58*y+.97*z+cos(1.3*y))+sin(.91*y+1.65*z+sin(x*1.2));
   const whiskers=ease(y,1595,1555)*ease(z,34,89);
   const lip=exp(-(((y-1554)/2.3)**2))*ease(r,19,13)*ease(z,84,116);
   a[0]+=lip*8;a[1]-=lip*7;a[2]-=lip*2;
   const mouth=exp(-(((y-1556)/1.09)**2))*ease(r,25,14)*ease(z,80,106);
   const edge=beard?ease(y,1582,1569)*ease(y,1549,1559)*ease(r,27,14)*ease(z,82,112):0;
   if(beard){
    const jawBand=ease(y,1565,1539)*ease(y,1503,1525)*ease(z,45,98);
    pigmentAt(maps.silver,281+25*sin(.043*x+.079*z),335+8*cos(.086*y+.025*x),b);
    mix(.31*jawBand);
   }
   const hairs=mass?ease(r,41,58)*ease(z,-8,50)*ease(y,1574,1614):0;
   const cheek=ease(r,28,52)*ease(z,17,52)*ease(y,1631,1594)*ease(y,1520,1551);
   const fill=ease(r,30,55)*ease(y,1656,1620);
   const shade=(1+.083*cheek+.046*whiskers-.045*sideNeck+
    (light-.83)*(.41-.3*fill+.42*ear))*(1-.08*eyelid-.48*upper*eyelid-.39*mouth-.19*edge-.079*hairs-
    (mass?.19*ease(y,1640,1695):0)-(beard?.151*whiskers:0));
   for(let j=0;j<3;j++)a[j]=a[j]*shade+pore*15+salt*2.5+freckles;
  }
  for(let c=0;c<3;c++)pixels[p+c]=a[c];
 }
}
export const patientHelpers=[pigmentIsland,pigmentAt,strandAxes,strandLight,resolveCoverage,patientCharts,patientEye];
