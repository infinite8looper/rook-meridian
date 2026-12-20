// Mair 05. The outer wrap uses the scratched split back and front skirt
// as independent grain and wear samples. Nothing here projects a camera.
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

export const mairHideColors=Object.fromEntries([
 'hide','hidePocket','hideBand','wax','brassBell','brownHorn','buffLinen'
].map(kind=>[kind,'#808080']));

export function mairHideMaps(sheets){
 function sample(sheet,x,y,w,h){
  const map=pigmentIsland(sheets[sheet],[x,y,w,h],[[[0,0],[w,0],[w,h],[0,h]]]);
  const base=[0,0,0];
  for(let i=0;i<map.count;i++)for(let j=0;j<3;j++)base[j]+=map.rgb[3*i+j]/map.count;
  return {...map,base};
 }
 return {
  // Native rear-1. Keep the edging, open vent, belt studs and
  // diagonal straps out of the lower leather and patch pocket.
  back:sample('rear',264,754,97,155),patch:sample('rear',248,632,87,90),
  belt:sample('rear',271,524,43,15),brass:sample('rear',253,529,6,6),
  // Native body-1. Front skirt below the pocket and right of the nick.
  skirt:sample('body',218,411,67,88),nick:sample('body',199,466,4,2),
  horn:sample('body',279,176,6,6),shirt:sample('body',213,174,13,10)
 };
}

// A small triangular scuff at (202,466) in body-1. The painted dark
// notch tapers toward the right. It does not make a hole in the panel.
export function mairScuff(x,y){
 if(x<51||x>98||y<600||y>634)return [0,0];
 const rim=626.4-.17*(x-60)+.36*Math.sin(.74*x);
 const a=Math.min(1,Math.max(0,(x-60)/17)),b=Math.min(1,Math.max(0,(91-x)/14));
 const floor=rim-11.5*a*b,edge=Math.min(rim-y,y-floor);
 const dark=Math.min(1,Math.max(0,.5+.66*edge))*Math.min(1,3*a*b);
 const worn=Math.exp(-((edge+1.7)**2)/3.9)*Math.min(1,4*a*b);
 return [dark,worn];
}

// In rest space, trace the real seven-point cord rings. Nearby leather
// darkens in the seam bed and lightens over the rubbed edge. Index short
// spans in 16 mm cells so an orbit need only inspect local thread.
export function mairHideDetails(meshes){
 const {min,max,floor}=Math;
 const bins=new Map(),buttons=[];
 const cell=x=>floor(x/16);
 const key=(x,y,z)=>x+64*z+4096*y;
 for(const [id,m] of meshes.entries()){
  if(m.layer!=='apron'||!m.vertices?.length)continue;
  if(m.kind==='brownHorn'||m.kind==='brassBell'){
   const x=m.vertices.map(p=>p[0]),y=m.vertices.map(p=>p[1]);
   buttons[id]=[(max(...x)+min(...x))*.5,(max(...y)+min(...y))*.5,(max(...x)-min(...x))*.5];
   continue;
  }
  if(m.kind!=='wax'||m.vertices.length%7)continue;
  let prev;
  for(let i=0;i<m.vertices.length;i+=7){
   const p=[0,0,0];
   for(let j=i;j<i+7;j++)for(let k=0;k<3;k++)p[k]+=m.vertices[j][k]/7;
   if(prev){
    const delta=p.map((x,j)=>x-prev[j]),length2=delta.reduce((l,x)=>l+x*x,0);
    const segment=[...prev,...delta,1/(length2||1)];
    const lo=p.map((x,j)=>cell(min(x,prev[j])-10)),hi=p.map((x,j)=>cell(max(x,prev[j])+10));
    for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++)for(let x=lo[0];x<=hi[0];x++){
     const k=key(x,y,z);
     if(!bins.has(k))bins.set(k,[]);
     bins.get(k).push(segment);
    }
   }
   prev=p;
  }
 }
 function distance(x,y,z){
  const spans=bins.get(key(cell(x),cell(y),cell(z)));
  if(!spans)return 12;
  let d=144;
  for(const p of spans){
   const u=x-p[0],v=y-p[1],w=z-p[2];
   const f=max(0,min(1,(p[3]*u+p[4]*v+p[5]*w)*p[6]));
   d=min(d,(u-f*p[3])**2+(v-f*p[4])**2+(w-f*p[5])**2);
  }
  return Math.sqrt(d);
 }
 return {distance,buttons};
}

export function mairHideFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured)return;
 const {sin,cos,atan2,abs,max,min,floor,PI,exp}=Math;
 const m=mairHideMaps(sheets),{distance,buttons}=mairHideDetails(meshes);
 const types={hide:1,hidePocket:2,hideBand:3,wax:4,brassBell:5,brownHorn:6,buffLinen:7};
 const cloth=meshes.map(o=>o.layer==='apron'?types[o.kind]||0:0);
 const tile=(x,n)=>(1-abs(x-2*floor(x*.5)-1))*(n-1);
 const bell=t=>exp(-t*t);
 const ramp=x=>min(1,max(0,x));
 const a=[],b=[],c=[];
 for(let i=0;i<ids.length;i++){
  const kind=cloth[ids[i]],j=4*i;
  if(!kind||!pixels[j+3])continue;
  const x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],ax=abs(x);
  const light=pixels[j]/128;
  const hash=sin(45.72*floor(1.3*x)+67.51*floor(1.2*y)+37.15*floor(1.34*z))*7219;
  const grain=hash-floor(hash)-.5;
  if(kind===5||kind===6){
   const brass=kind===5,base=brass?m.brass.base:m.horn.base;
   const specular=bell((light-1.06)/.124);
   let tint=brass?.13+.91*light+.2*specular:.19+1.06*light+.093*specular;
   const button=buttons[ids[i]];
   if(button){
    const dx=(x-button[0])/button[2],dy=(y-button[1])/button[2];
    const d=Math.hypot(dx,dy);
    tint*=1-.22*bell((d-.72)/.082)+.2*bell((d-.86)/.07);
    if(!brass){
     // The two dark stitch holes read as one short vertical opening
     // in body-1. A thin bridge of thread lies above the shadow.
     const hole=Math.hypot(dx,abs(dy)-.095);
     tint*=1-.72*ramp((.227-hole)*10)-.14*bell(d/.34);
     tint+=.073*bell(dy/.027)*bell(dx/.09);
    }
   }
   for(let k=0;k<3;k++)pixels[j+k]=base[k]*(tint+.061*grain);
   continue;
  }
  if(kind===7){
   // Narrow worn linen folds run down into the folded top of the bib.
   const u=x+.07*y+.22*z,v=y-.37*z;
   const fold=sin(u*.32+.77*sin(y*.05))+sin(x*.14-.03*v);
   pigmentAt(m.shirt,tile((u+2*fold)/31,m.shirt.w),tile(v/24,m.shirt.h),a);
   const placket=1-.26*bell((x-2.5)/2.6)+.13*bell((x+1.4)/2.3);
   const contact=placket*(1-.34*bell((y-1298)/8)-.24*bell((ax-64)/9)*bell((y-1334)/49));
   const weave=1+.072*fold+.019*sin(4.8*u)*cos(4.35*v)+.11*grain;
   const shade=(.31+.82*light)*weave*contact;
   for(let k=0;k<3;k++)pixels[j+k]=shade*(.68*m.shirt.base[k]+.32*a[k]);
   continue;
  }
  // Use a continuous angular grain on the skirt and planar grain on
  // the breast and shoulder loops. The rear slit lies on the wrap seam.
  const angle=atan2(x,1.23*(z-12)),t=abs(angle);
  const u=y>1076?x+.56*z:angle*(620/PI);
  const warp=sin(.045*x+.016*y)+.81*sin(.037*z-.023*y);
  const grit=sin(.14*x+.061*y-.074*z)*sin(.091*y+.074*x);
  if(kind===4){
   const stitch=1.01+.41*sin((u+.97*y+.46*z)*1.25);
   const shade=(.34+.72*light)*stitch*(1+.13*grain);
   for(let k=0;k<3;k++)pixels[j+k]=m.belt.base[k]*1.39*shade;
   continue;
  }
  const patch=kind===2?m.patch:m.back;
  pigmentAt(patch,tile((u+.23*y+.36*z+.061*x+7.4*warp)/124,patch.w),tile((y+.24*x-.29*z+2.1*grit)/195,patch.h),a);
  pigmentAt(m.skirt,tile((x+.72*z-.17*y+4.7*warp)/152,m.skirt.w),tile((y+.37*z-.12*x)/191,m.skirt.h),b);
  pigmentAt(m.belt,tile((u-.26*y)/69,m.belt.w),tile((y+z*.48)/23,m.belt.h),c);
  let shade=1,worn=0,cut=0;
  if(kind===1&&z>95&&y>=1070){
   // Taper the cast shadows just beyond the closed edges of the pocket,
   // then broaden the falloff where the work cloth hangs clear of it.
   const dx=abs(x+2)-62,dy=abs(y-1172)-64;
   const d=max(dx,dy);
   shade-=.52*bell(max(0,d)/6)+.21*bell((x+74)/20)*bell((y-1173)/78);
   shade-=.21*bell((ax-73)/13)*bell((y-1274)/18)+.17*bell((y-1076)/7);
   shade-=.43*bell((x-45)/6)*bell((y-1245)/20)+.37*bell((x+32)/6)*bell((y-1240)/18);
   shade-=.18*bell(x/40)*bell((y-1235)/15);
   worn=.19*bell((y-1295)/4);
  }else if(kind===1&&y<1076){
   const distance=max(max(.279-t,t-1.349)*198,abs(y-903)-102);
   shade-=.42*bell(max(0,distance)/5.5)+.22*bell((y-1032)/6)*ramp((t-.98)*10);
   const vent=(PI-.006-.305*ramp((1074-y)/628)-t)*200;
   worn=.25*bell((y-454)/7)+.34*bell((vent-4)/6);
   shade-=.22*bell((y-474)/2.8)+.29*bell((vent-12)/3.1);
   if(z>100&&y>600&&y<634){
    const scuff=mairScuff(x,y);
    cut=scuff[0];worn+=.84*scuff[1];
   }
  }else if(kind===2){
   const rear=z<0;
   const foot=rear?778:803,lip=rear?953:986;
   worn=.24*bell((y-foot)/6)+.17*bell((t-(rear?2.29:.31))/.026);
   shade-=.33*bell((y-lip)/5.4);
   const edge=rear?t-2.3:t-.299;
   shade-=.2*bell((y-foot-8)/8)*bell((edge-.28)/.23);
  }
  // Long rubbed streaks and pale nicks in the scraped leather. Their
  // spacing is irregular and locked to the panel throughout a turn.
  const streak=bell((sin(.038*x-.009*y)+.45*cos(.027*z+.007*y))/.19);
  const du=.38*x+.18*z+.095*y+.18*warp,dv=.23*y-.091*x+.074*z+.27*grit;
  const dust=sin(16.43*floor(du)+77.26*floor(dv))*564;
  const speckle=bell((du-floor(du)-.5)*5)*bell((dv-floor(dv)-.5)*3.9);
  const fleck=ramp((dust-floor(dust)-.907)*12)*speckle;
  const gritLine=.102*streak+.77*fleck*(.54+streak);
  const ds=distance(x,y,z);
  const seamBed=1-.44*bell(ds/3.4)+.2*bell((ds-5.2)/1.93);
  const glint=bell((light-1.064)/.095)*(.08+.091*streak+.09*grit);
  const patina=1+.073*sin(.062*x+.012*y+.025*z)+.061*cos(.027*y-.024*x)+.065*grit;
  const gain=max(.31,shade+worn+gritLine)*(.345+.77*light+glint)*patina*
   seamBed*(1+.126*grain+.041*warp);
  for(let k=0;k<3;k++){
   const tone=kind===3?.54*c[k]+.36*a[k]+.17*b[k]:.86*a[k]+.61*b[k]-.47*patch.base[k];
   pixels[j+k]=max(0,tone*gain)*(1-cut)+cut*m.nick.base[k];
  }
 }
}
export const mairHideHelpers=[pigmentIsland,pigmentAt,mairHideMaps,mairScuff,mairHideDetails];
