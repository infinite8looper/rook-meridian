// Rest-space pigment for Kade only. Swatch bounds are local to her own
// reference crops. Keep skin, hair, garment and gear lookups disjoint.
import {kadeAtlas} from './kade-atlas.mjs';

import {kadeLandmarks} from './kade-portrait.mjs';

export function kadeFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,skin){
 if(!sheets.face||!sheets.body)return;
 const {abs,sin,cos,floor,min,max}=Math;
 const clamp=(x,l=0,h=1)=>max(l,min(h,x));
 const blend=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])];
 const hash=(a,b)=>{const q=sin(a*12.9898+b*78.233)*43758.5453;return q-floor(q)};
 const repeat=t=>abs(2*(t-floor(t)) - 1);
 const {regions}=kadeAtlas(sheets,views);
 let material;
 function read(key,x,y,under){
  const {pixels:p,w}=regions[material][key];
  const i=floor(x),j=floor(y),q=(j*w+i)*4;
  const a=x-i,b=y-j;
  const c=k=>(1-b)*(p[k]*(1-a)+p[k+4]*a)+b*(p[k+4*w]*(1-a)+p[k+4*w+4]*a);
  const color=[c(q),c(q+1),c(q+2)];
  return under?blend(under,color,c(q+3)/255):color;
 }
 function swatch(key,l,t,r,b,u,v){
  return read(key,l+(r-l)*repeat(u/(2*(r-l))),t+(b-t)*repeat(v/(2*(b-t))));
 }
 // Use the measured joints on this hand, including the bend of the
 // terminal phalanx, for nail beds, cuticles and knuckle creases.
 const fingers=Object.entries(meshes[0]?.digits||{}).map(([id,[root,mid,end,tip]])=>{
  const unit=a=>{const n=Math.hypot(...a);return a.map(x=>x/n)};
  const cross=([a,b,c],[i,j,k])=>[b*k-c*j,c*i-a*k,a*j-b*i];
  const longitudinal=unit(tip.map((x,j)=>x-end[j]));
  const sign=Math.sign(tip[0]),thumb=id.endsWith('thumb');
  const lateral=unit(cross(longitudinal,thumb?[-.22*sign,0,1]:[sign,-.44,.15]));
  return {longitudinal,lateral,out:cross(lateral,longitudinal),root,mid,end,tip,
   width:thumb?5.6:id.endsWith('pinky')?3.8:4.45};
 });
 function hand(x,y,z){
  const mark=swatch('body-1',146,358,159,377,.67*x+.47*z,.73*y);
  let base=blend([165,111,85],mark,.61);
  for(const {longitudinal,lateral,out,root,mid,end,tip,width} of fingers){
   if(x*tip[0]<0)continue;
   const dot=(p,d)=>(x-p[0])*d[0]+(y-p[1])*d[1]+(z-p[2])*d[2];
   const d=-dot(tip,longitudinal),a=dot(tip,lateral),h=dot(tip,out);
   if(d>-2&&d<18&&h>1&&h<12){
    const contour=(a/width)**2+((d-7.2)/6.55)**4;
    if(contour<1.22)return blend([152,97,78],d<2.3?[210,173,146]:[188,128,109],clamp((1.18-contour)*4));
   }
   for(const p of [root,mid,end]){
    const r=Math.hypot(x-p[0],y-p[1],z-p[2]);
    if(r>15)continue;
    const next=p===root?mid:p===mid?end:tip;
    const axis=next.map((x,j)=>x-p[j]);
    const along=dot(p,axis)/Math.hypot(...axis);
    const fold=clamp(1-abs(along+.66*sin(a*.4))/1.36);
    base=blend(base,[117,57,46],(.105+.185*fold)*clamp((15-r)/8));
   }
  }
  return base;
 }
 function pigment(x,y,z,style){
  const a=abs(x-1.68);
  if(y<1410){
   return hand(x,y,z);
  }
  // Wrap the throat along the neck. Repeating a narrow rectangular
  // patch produces horizontal bands across the tendons under the jaw.
  const across=Math.atan2(x-1.68,z+11),span=clamp((y-1421)/80);
  const throatU=267-(14+47*span)*sin(across);
  const throatV=354+clamp((1508-y)/88)*(89-43*abs(sin(across)));
  const throatBase=swatch('face-1',226,360,303,388,.91*x+.82*z,.66*y-.72*x-.53*z);
  const neck=blend(throatBase,read('face-1',throatU,throatV,throatBase),
   .95*clamp((z+32)/46)*clamp((1523-y)/26));
  if(y<1498)return neck;
  const scalp=blend(neck,[162,108,82],.62);
  if(z< -18)return blend(neck,scalp,clamp((y-1498)/91));
  const [tx,ty,tz]=kadeLandmarks([x,y,z],true);
  const k=8000/(8000-tz);
  const u=267.2-1.5627*(tx-1.68)*k;
  const v=255.5+(1575.416-ty)*1.5627*k;
  const cheek=blend(swatch('face-1',288,232,341,267,x*1.6-z*.8,y*1.6+z*.61),
   swatch('face-1',286,141,319,167,1.4*z-.35*x,1.52*y+.09*z),clamp((y-1593)/20));
  const top=clamp((y-1628)/26),jaw=clamp((1534-y)/25);
  const width=min(87-55*top,81-.47*max(0,v-270)-.58*max(0,v-317));
  const inside=clamp((width-abs(u-267))/15)*clamp((z-66)/24)*clamp((350-v)/12)*clamp((v-129)/8);
  const tone=blend(cheek,neck,jaw*.58);
  const brow=read('face-1',clamp(534-u,287,342),clamp(v,164,216),tone);
  const bridge=clamp((227-u)/18)*clamp((v-159)/13)*clamp((219-v)/18);
  const face=blend(tone,read('face-1',clamp(u,173,361),clamp(v,125,352),blend(tone,brow,bridge)),inside);
  const right=x>0;
  const sx=right?232+1.31*z:299-1.35*z,sy=(right?254:252)+(1572-y)*1.42;
  const side=read(right?'face-3':'face-5',clamp(sx,right?212:170,right?370:326),clamp(sy,186,306),blend(cheek,neck,.4));
  const ear=clamp((a-50)/10)*clamp((53-z)/17)*clamp((1616-y)/12)*clamp((y-1552)/17)*clamp((z-20)/16);
  if(style==='ear'){
   const rim=read(right?'face-3':'face-5',right?234+clamp(z,-18,18)*1.32:305-clamp(z,-18,18)*1.30,
    clamp((right?232:217)+(1588-y)*1.25,185,268),blend(cheek,[142,85,68],.42));
   return rim;
  }
  const lateral=clamp((103-z)/23)*clamp((y-1512)/20)*clamp((1624-y)/26)*clamp((z-32)/27)*clamp((sy-185)/20);
  const hinge=clamp((y-1510)/19)*clamp((1560-y)/22)*clamp((a-20)/28);
  const mandible=read(right?'face-3':'face-5',right?298+z*.59:246-z*.63,288+clamp((1545-y)*.72,-18,26),cheek);
  const jawTint=blend(face,mandible,hinge*.8);
  const edge=blend(neck,scalp,clamp((y-1498)/91));
  const forehead=blend(edge,jawTint,clamp((z+13)/62)*clamp((y-1499)/22));
  return blend(blend(forehead,side,max(ear,lateral)),scalp,clamp((y-1634)/39));
 }
 function fibres(x,y,z){
  const v=256+(1575-y)*1.56;
  const frontArc=Math.atan2(x,z-15),backArc=Math.atan2(x,15-z);
  const u=266-138*frontArc;
  // Interior limits follow the painted hairline, including the part.
  // Feather the four projections in the overlap between adjacent locks.
  function fall(d){const a=clamp(d);return a*a*(3-2*a)}
  const frontTop=19+.0078*(u-255)**2;
  const frontBase=clamp(109+.0043*(u-292)**2+.012*max(0,u-300)**2,102,198);
  const through=fall((v-frontTop+6)/18)*fall((frontBase-v)/15)*fall((u-112)/28)*fall((392-u)/25);
  const near=read('face-1',clamp(u,119,383),clamp(v+4,21,199));
  const backU=270+125*backArc,backV=v+9;
  const nape=fall((backV-24-.007*(backU-267)**2)/18)*fall((305-.009*(backU-268)**2-backV)/26)*fall((127-abs(backU-270))/23);
  const back=read('face-4',clamp(backU,149,391),clamp(backV,19,305));
  const side=x>0;
  const radius=Math.hypot(x*1.17,z-16)||1;
  const azimuth=Math.atan2(z-16,abs(x)*1.17);
  const horizontal=azimuth*min(1,radius/81);
  const a=side?253+118*horizontal:280-118*horizontal;
  const profile=read(side?'face-3':'face-5',clamp(a,113,413),clamp(v-2,27,270));
  const base=side?177+.48*max(0,208-a)-.7*max(0,a-334):clamp(94+.43*(a-183),87,180)+max(0,a-329);
  const mask=fall((base-v)/22)*fall((v-17-.004*(a-255)**2)/21)*fall((a-120)/24)*fall((390-a)/25);
  const flow=6*sin(.041*x+.034*z+.025*y);
  const arc=118*azimuth;
  const under=blend(swatch('face-3',158,64,339,147,arc*.82+.31*y,1.48*y+.26*arc+flow),
   swatch('face-4',210,83,323,209,arc*1.3-.16*y,1.42*y+.23*x),.41);
  const sideLocks=blend(under,profile,mask*fall((abs(x)-21)/42));
  return blend(blend(sideLocks,back,nape*fall((19-z)/63)),near,through*fall((z-47)/55));
 }
 const metal={ink:[38,43,63],rivet:[135,130,122],scored:[99,78,65],lining:[22,21,26],
  rubber:[33,29,32],brass:[113,93,78],lace:[85,66,55],piping:[98,83,75]};
 function dye(m,x,y,z,grain){
  const style=m.finish;
  // A worn overdyed twill with edge abrasion and weave on two scales.
  const a=abs(x),sleeve=m.layer==='jacket'&&/sleeve|utility|cuff/.test(m.name);
  const leg=m.layer==='trousers'&&!m.name.includes('seat');
  const axis=sleeve?clamp(226-(y-880)*.102,157,226):leg?clamp(139-(y-250)*.082,84,139):0;
  const cy=sleeve?clamp(34-(y-880)*.15,-33,34):leg?-37*clamp((620-y)/155):0;
  const arc=Math.atan2((a-axis),z-cy)*(sleeve?42:leg?66:108);
  const u=.68*arc+sin(y*.04)*2+sin(.028*arc-.013*y)*6+(x<0?23:0),v=y*.55+3*sin(arc*.09);

  if(style==='ceramic'){
   const p=swatch('face-3',157,452,248,482,(a+z*.39)*1.06,v*2.54);
   const chip=hash(floor(u*1.1),floor(v*.9));
   return blend(p,[58,48,51],chip<.025?.66:.045);
  }
  if(metal[style])return metal[style];
  if(style==='leather')return swatch('face-4',214,461,291,482,u*1.71,v*1.8);
  if(style==='boot'){
   const toe=clamp((z-36)/57)*clamp((y-24)/18);
   return blend(swatch('body-3',113,625,133,665,u,v),[137,108,89],.33*toe);
  }
  const patch=style==='denim'?
   swatch('body-1',207,371,232,430,u,v):
   sleeve?swatch('body-1',154,244,173,282,u,v):
   swatch('face-4',227,406,269,444,2*u,2*v);
  const scuff=swatch('body-1',216,223,233,292,u*.76+grain,v*.57);
  const dust=clamp((scuff[0]-52)/47)*.31;
  const cloth=blend(blend(patch,scuff,.21),[129,105,87],dust);
  return m.name.includes('flap')?blend(cloth,[93,72,58],.15):cloth;
 }
 for(let i=0;i<w*h;i++){
  if(!depth[i])continue;
  const k=4*i,m=meshes[ids[i]],x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2];
  const body=m.kind==='body'||m.kind==='eye',hair=m.layer==='hair',style=m.finish;
  if(m.finish==='liner'){
   const lamp=pixels[k]/67;
   for(let c=0;c<3;c++)pixels[k+c]=[32,42,56][c]*lamp;
   continue;
  }
  if(body&&!skin)continue;
  material=body?'skin':hair?'hair':style==='ceramic'||style==='leather'?style:'fabric';
  const ref={body:128,hair:119,eye:167,hardware:237,thread:170,cloth:67}[m.kind];
  const light=pixels[k]/ref,grain=hash(floor(x*2.9+z*1.76),floor(y*3.17+z*.9))-.5;
  let value,tint;
  if(body){
   tint=pigment(x,y,z,style);
   const face=clamp((y-1470)/38);
   const jaw=clamp((y-1495)/9)*clamp((1536-y)/13)*clamp((z-18)/24)*clamp((97-z)/28);
   value=.38+.7*light+face*(.46-.52*light)-.086*clamp((93-z)/26)*clamp((y-1540)/28)*clamp((1640-y)/19)+grain*.038-jaw*clamp(.93-light)*.48;
     if(style==='ear')value=.55+.61*light+grain*.05;
   // The jaw shades the throat and the overlapping locks break up
   // the light at the temples even where they sit on another surface.
   const throat=clamp((1513-y)/18)*clamp((y-1418)/55)*clamp((z-15)/16);
   const hollow=clamp((59-abs(x))/32)*clamp((y-1435)/48);
   value*=1-.13*throat*hollow;
   if(y>1420&&y<1509)value+=.073*clamp((z-12)/24)*clamp((1509-y)/16);
   if(y>1600&&z>50){
    const line=1651-18*Math.sin((x-1)*.048)-.006*x*x;
    value*=1-.22*clamp((y-line+21)/24);
   }
  }else if(hair){
   tint=fibres(x,y,z);
   value=.57+.42*light+grain*.071+(style==='wisp'?.23:0);
   if(style==='wisp')tint=blend(tint,[174,121,77],.16);
   if(style==='silk')tint=blend(tint,[165,112,72],.11);
  }else{
   tint=dye(m,x,y,z,grain);
   if(style==='twill'&&m.name==='Outer jacket'&&z>0&&y>1390)
    tint=blend(tint,metal.lining,clamp((y-1390-abs(x)*2.5)/12));
   const bright=['rivet','brass'].includes(style);
   const teeth=m.name.includes('lapel tooth')||m.name.includes('zip tooth');
   const fibre=sin(y*4-x*2+z*2.2)*.036;
   value=.32+.83*light+grain*.13+fibre+(bright?.33*light**8:0)+(teeth?.37:0);
  }
  // Soft contact shading around raised seams and overlapping equipment.
  let shadow=0;
  const here=1/depth[i];
  for(const d of [1,3,6])for(const j of [i-d,i+d,i-w*d,i+w*d]){
   if(!depth[j]||ids[j]===ids[i]||(hair&&meshes[ids[j]].layer==='hair'))continue;
   const step=here-1/depth[j];
   if(step>1&&step<52)shadow+=.105*(1-step/60);
  }
  for(let c=0;c<3;c++)pixels[k+c]=tint[c]*value*(1-min(.44,shadow));
 }
}
