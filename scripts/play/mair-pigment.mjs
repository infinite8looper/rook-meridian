import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {strandAxes} from './cast-strands.mjs';
import {senetContact} from './senet-pigment.mjs';
import {hairHelpers,hairMaps,mairWaves} from './mair-hair.mjs';

// Draw the exposed skin separately on each sheet. In particular the
// workshop grime belongs to her left cheek, never mirrored to the right.
export function mairAtlas(sheets,views){
 function piece(n,outline,holes=[]){
  return pigmentIsland(sheets.face,views['face-'+n].cell,[outline],holes,(r,g,b)=>r>g+7&&r>b+13);
 }
 const face=piece(1,[[183,198],[199,161],[207,131],[226,111],[263,115],[305,109],[329,124],[338,159],[356,186],[364,219],[358,270],[349,309],[333,333],[306,347],[284,355],[256,354],[217,337],[196,306],[185,261]],[
 [[190,210],[212,198],[235,198],[251,211],[231,217],[211,216]],
 [[292,209],[304,198],[325,197],[347,208],[327,215],[304,215]],
 [[188,194],[204,181],[225,176],[247,183],[250,191],[230,188],[214,185]],
 [[290,191],[295,181],[323,174],[346,183],[353,191],[330,184],[306,188]]
 ]);
 const right=piece(3,[[365,100],[383,117],[396,151],[399,177],[399,194],[418,222],[428,233],[418,241],[408,249],[409,268],[402,280],[402,303],[405,319],[397,330],[373,333],[334,328],[298,310],[273,276],[288,242],[301,221],[321,225],[325,203],[344,173]],[
 [[352,189],[377,177],[386,183],[375,193]],[[356,168],[374,157],[398,159],[398,167],[382,162]]
 ]);
 const left=piece(5,[[148,103],[165,152],[199,183],[210,206],[228,225],[233,255],[229,281],[205,310],[166,336],[133,341],[110,336],[101,325],[104,302],[100,288],[98,277],[100,253],[80,240],[105,194],[112,167],[122,133]],[
 [[122,182],[140,182],[157,194],[138,197],[124,193]],[[111,169],[133,160],[165,170],[149,170],[131,165]]
 ]);
 const earR=piece(3,[[218,201],[235,193],[249,198],[262,225],[277,221],[269,247],[257,252],[243,248],[226,232]]);
 const earL=piece(5,[[239,220],[257,212],[276,192],[291,202],[286,222],[266,248],[253,258],[239,252]]);
 const neck=piece(1,[[207,339],[235,354],[267,364],[313,354],[340,336],[350,375],[319,412],[269,462],[223,409]]);
 const nape=piece(4,[[205,326],[251,337],[311,328],[322,348],[241,357],[210,350]]);
 const throatR=piece(3,[[201,302],[222,280],[251,292],[284,321],[324,338],[303,389],[269,384],[208,346]]);
 const throatL=piece(5,[[188,348],[229,329],[276,306],[302,322],[304,338],[237,371],[209,379]]);
 // Additional independently traced patches cover the zygomatic arch.
 // The soot should wrap around the cheek, not streak out to the ear.
 const cheekR=piece(2,[[218,226],[236,199],[248,192],[258,194],[271,207],[289,214],[308,214],[315,232],[299,270],[286,301],[297,332],[270,329],[227,297],[205,261]]);
 const cheekL=piece(6,[[165,205],[195,199],[213,205],[244,197],[266,183],[275,215],[278,247],[262,289],[236,307],[213,322],[190,320],[194,290],[173,249]]);
 return {face,right,left,earR,earL,neck,nape,throatR,throatL,cheekR,cheekL};
}

export function mairFlesh(out,tmp,a,views,x,y,z,light){
 const {max,min,exp,abs,sin,floor}=Math;
 const fade=(l,r,v)=>{const t=min(1,max(0,(v-l)/(r-l)));return t*t*(3-2*t)};
 const side=x>0,b=abs(x);
 const read=(map,id,weight,dx=0,dy=0)=>{
  if(weight<=0)return;
  const v=views['face-'+id],k=8000/(8000-x*v.sin-z*v.cos);
  const u=(v.center-256+v.scale*(z*v.sin-x*v.cos))*k,h=(v.level-y)*v.scale*k;
  const d=pigmentAt(map,255.5+v.rollCos*u-v.rollSin*h+dx,255.5+v.rollSin*u+v.rollCos*h+dy,tmp);
  const t=weight*fade(16,1,d);
  for(let j=0;j<3;j++)out[j]+=(tmp[j]-out[j])*t;
 };
 const grit=sin(floor(x*3)*54.23+floor(y*3)*93.37+floor(z*3)*11.1)*2984;
 const grain=10*(grit-floor(grit)-.5);
 // Small secondary pores come from the clean throat and nape swatches.
 const u=1.26*x+.85*z+.12*y,v=1.41*y+.18*x-.19*z;
 const n=4*Math.abs(u/96-floor(u/96)-.5)-1;
 const m=4*Math.abs(v/34-floor(v/34)-.5)-1;
 pigmentAt(a.neck,266+44*n,386+16*m,out);
 // Keep the pore structure at native frequency. Do not tile the
 // large creases from the original throat around the entire neck.
 for(let j=0;j<3;j++)out[j]=.32*out[j]+.68*[146,92,70][j];
 if(z<0){
  pigmentAt(a.nape,264+42*m,344+6*n,tmp);
  for(let j=0;j<3;j++)out[j]+=(tmp[j]-out[j])*fade(0,-38,z)*.34;
 }
 read(side?a.throatR:a.throatL,side?3:5,fade(1545,1502,y)*fade(24,55,b));
 read(a.neck,1,fade(1540,1498,y)*fade(-30,46,z)*fade(0,.83,z/max(1,b)));
 const ear=fade(52,64,b)*fade(1549,1566,y)*fade(1627,1613,y)*fade(46,25,z);
 const profile=fade(.38,1.01,b/max(14,z))*fade(-24,25,z)*fade(1482,1529,y);
 read(side?a.right:a.left,side?3:5,profile);
 const frontal=fade(1.28,.51,b/max(1,z))*fade(10,51,z)*fade(1495,1518,y);
 read(a.face,1,frontal);
 const cheek=fade(29,51,b)*fade(16,54,z)*fade(1632,1589,y)*fade(1504,1534,y);
 read(side?a.cheekR:a.cheekL,side?2:6,cheek*.94,side?1:-4,-1);
 if(ear>0)read(side?a.earR:a.earL,side?3:5,ear);
 const jaw=exp(-(((y-1498)/11)**2))*fade(5,62,z);
 const orbit=exp(-(((b-29)/15)**2+((y-1607)/6.4)**2))*fade(64,84,z);
 const uEye=b-28.76,vEye=y-1606.4,eyeEdge=fade(15.4,10,abs(uEye))*fade(77,87,z);
 const lower=exp(-(((vEye+5.06-.015*uEye*uEye)/.97)**2))*eyeEdge;
 const top=exp(-(((vEye-4+.023*uEye*uEye-.08*uEye)/1.3)**2))*eyeEdge;
 const intensity=(.751+.338*light)*(1-.12*jaw-.12*orbit-.25*lower-.38*top);
 for(let j=0;j<3;j++)out[j]=out[j]*intensity+grain;
}

export function mairEye(out,x,y,z,S,C){
 const r=Math.hypot(x,1.04*y),a=Math.atan2(y,x);
 const iris=5.88+.07*Math.sin(17*a);
 const fleck=Math.sin(64*a+.5*Math.sin(4*r))*.5+.5*Math.sin(a*25+r);
 const ramp=t=>Math.min(1,Math.max(0,t));
 const upper=ramp((y+1.73+.019*x*x)/4.25);
 const rim=ramp((r-iris+1.3)/1.16);
 const shadow=(1-.63*upper)*(1-.34*ramp((Math.abs(x)-4)/8));
 const shine=(px,py,w,h)=>Math.exp(-(((x-px)/w)**2+((y-py)/h)**2));
 const flash=shine(-1.47+S*4,1.33,1.72,.78)*113+shine(1.57+S*3,1.2,.7,.5)*63;
 const reflection=shine(S*3,2,6,1.4)*24;
 const color=[106+20*fleck,68+13*fleck,42+8*fleck];
 for(let j=0;j<3;j++){
  const edge=[48,30,19][j];
  const stroma=color[j]+rim*(edge-color[j]);
  const dark=[21,14,11][j],ring=dark+(stroma-dark)*ramp((r-2.29)/1.23);
  const white=[184,157,148][j]-Math.abs(x)*2;
  const tint=ring+(white-ring)*ramp((r-iris+.18)/1.07);
  out[j]=tint*shadow+flash+reflection;
 }
}

export function mairFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured||!sheets.face)return;
 const a=sheets.mair??=mairAtlas(sheets,views);
 const atlas=sheets.mairHair??=hairMaps(sheets),axes=sheets.mairAxes??=new WeakMap();
 const roots=meshes.filter(m=>m.kind==='roots'),shade=roots.length?(sheets.mairShadow??=senetContact(roots)):null;
 const out=[0,0,0],tmp=[0,0,0];
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],p=i*4,light=pixels[p]/128;
  if(m.kind==='skin'){
   mairFlesh(out,tmp,a,views,x,y,z,light);
   if(shade){
    const f=.54+.46*shade(x,y,z);
    for(let j=0;j<3;j++)out[j]*=f;
   }
  }else if(m.kind==='eye'){
   const [u,v,f]=m.vertices[0];
   mairEye(out,x-u,y-v,z-f,S,C);
  }else if(m.kind==='gold'){
   const v=light**3,glint=17*light**9;
   out[0]=48+95*v+glint;out[1]=29+78*v+glint;out[2]=14+61*v+glint;
  }else if(m.kind==='lash'||m.kind==='brow'){
   const tone=(m.kind==='brow'?37+58*m.tone:26+19*m.tone)*(.6+.55*light);
   out[0]=tone;out[1]=tone*.72;out[2]=tone*.55;
  }else if(m.kind==='curl'||m.kind==='roots'){
   if(m.kind==='curl'&&!axes.has(m))axes.set(m,strandAxes(m));
   mairWaves(out,tmp,atlas,m,axes.get(m),x,y,z,S,C,light);
  }else continue;
  for(let j=0;j<3;j++)pixels[p+j]=out[j];
 }
}
export const mairHelpers=[...new Set([...hairHelpers,senetContact,mairAtlas,mairFlesh,mairEye])];
