// Rest-space pigment for Kade only. Swatch bounds are local to her own
// reference crops. Keep skin, hair, garment and gear lookups disjoint.
import {kadeAtlas} from './kade-atlas.mjs';

import {kadeLandmarks} from './kade-portrait.mjs';
import {jawHeight} from './kade-jaw.mjs';

export function kadeFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,skin){
 if(!sheets.face||!sheets.body)return;
 const {abs,sin,cos,floor,min,max}=Math;
 const clamp=(x,l=0,h=1)=>max(l,min(h,x));
 const blend=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])];
 const hash=(a,b)=>{const q=sin(a*12.9898+b*78.233)*43758.5453;return q-floor(q)};
 const repeat=t=>abs(2*(t-floor(t)) - 1);
 const {regions}=kadeAtlas(sheets,views);
 let material;
 function read(key,x,y,under,edge=1){
  const {pixels:p,w}=regions[material][key];
  const i=floor(x),j=floor(y),q=(j*w+i)*4;
  const a=x-i,b=y-j;
  const c=k=>(1-b)*(p[k]*(1-a)+p[k+4]*a)+b*(p[k+4*w]*(1-a)+p[k+4*w+4]*a);
  const color=[c(q),c(q+1),c(q+2)];
  return under?blend(under,color,min(1,edge*c(q+3)/255)):color;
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
 // Carry the cheek pigment across the ear root. The folded rim above
 // the concha receives its own highlights, the attachment does not.
 function earWeight(x,y,z){
  const t=clamp((abs(x-1.687)-49)/12)*clamp((23-z)/10);
  return t*t*(3-2*t);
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
  if(z< -18&&style!=='ear')return blend(neck,scalp,clamp((y-1498)/91));
  const [tx,ty,tz]=kadeLandmarks([x,y,z],true);
  const k=8000/(8000-tz);
  // Register the vermilion crease to the physical lip seal. Use the
  // rest space of the lips so the contact stays put as the view turns.
  const lip=clamp((30-abs(tx-1.68))/11)*clamp((tz-89)/16)*clamp((12-abs(ty-1545))/8);
  const u=267.2-1.5627*(tx-1.68)*k*(1+.045*lip);
  const v=255.5+(1575.416-ty)*1.5627*k-3.05*lip;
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
  const side=read(right?'face-3':'face-5',clamp(sx,right?212:153,right?378:326),clamp(sy,186,339),blend(cheek,neck,.28));
  const ear=clamp((a-50)/10)*clamp((53-z)/17)*clamp((1616-y)/12)*clamp((y-1552)/17)*clamp((z-20)/16);
  const lateral=clamp((103-z)/23)*clamp((y-1512)/20)*clamp((1624-y)/26)*clamp((z-32)/27)*clamp((sy-185)/20);
  const hinge=clamp((y-1510)/19)*clamp((1560-y)/22)*clamp((a-20)/23);
  // Keep the skin texture moving along both axes under the cheek.
  // Sampling a single row across the chin produces vertical streaks.
  const mandible=read(right?'face-3':'face-5',right?267+z*.99:270-z,
   282+(1546-y)*1.08+.2*(a-30),cheek);
  const jawTint=blend(face,mandible,hinge*.48);
  const edge=blend(neck,scalp,clamp((y-1498)/91));
  const forehead=blend(edge,jawTint,clamp((z+13)/62)*clamp((y-1499)/22));
  const chin=clamp((1544-y)/15)*clamp((z-48)/34);
  let skin=blend(blend(forehead,side,max(ear,lateral*(1-.73*chin))),scalp,clamp((y-1634)/39));
  if(y>1495&&y<1558&&z>12&&a>10){
   const u=right?240.5+1.451*z:294.5-1.411*z;
   const v=256+(right?(1572-y)*1.453:(1570-y)*1.413)+(u-256)*(right?-.019:.019);
   const tone=read(right?'face-3':'face-5',u,v,mandible,1.55);
   const weight=clamp((a-10)/21)*clamp((y-1495)/19)*clamp((1558-y)/17)*clamp((z-12)/18);
   skin=blend(skin,tone,.33*weight);
  }
  // Follow the turn of the lips towards the cheek. The front portrait
  // alone foreshortens the mouth in profile. Sample the same-side
  // painting near the corners, keeping the centre and seal aligned.
  if(y>1526&&y<1564&&z>87&&a<38){
   const fade=clamp((a-8)/11)*clamp((38-a)/10)*clamp((z-87)/9)*clamp((18-abs(y-1545))/8);
   const width=clamp((27-a)/19);
   const depth=z-98-2.8*Math.exp(-((a/17)**2));
   const along=1.36*depth+6*width;
   const pu=right?378+along:163-along;
   const pv=(right?297:291)-1.44*(y-1544)-3.8*width;
   skin=blend(skin,read(right?'face-3':'face-5',pu,pv,skin,2.6),fade*.46);
  }
  if(style!=='ear')return skin;
  // Side portraits disagree about the angle of the lobe. Interpolate
  // the source coordinates along the upper and lower rim independently.
  const syEar=1592-y,lower=clamp((syEar-8)/14);
  const pu=right?240+1.4*z:294-1.4*z;
  const pv=right?227+1.43*syEar:225+1.4*syEar;
  const source=right?'face-3':'face-5';
  const base=blend(cheek,[149,91,67],.5);
  // Metal is a separate mesh. Stop sampling the portrait just
  // above the setting to keep its shadow out of the moving lobe.
  const rim=read(source,pu,min(pv,right?254:241),base,1.45);
  const crease=Math.exp(-(((z-(right?6:9))/3.5)**2+((y-(right?1590:1596))/5.6)**2));
  const tissue=blend(rim,base,.045+lower*.52);
  return blend(skin,blend(tissue,[53,25,19],crease*.68),earWeight(x,y,z));
 }
 function fibres(x,y,z){
  // Wrap the four measured colour islands around the scalp. The
  // overlap uses only pixels from the hair atlas. Surface coordinates
  // stay fixed when the head turns. Reserve the arcs for the poles.
  const azimuth=Math.atan2(z-16,abs(x)*1.17);
  const arc=118*azimuth,flow=5*sin(.041*x+.034*z+.025*y);
  const crown=blend(swatch('face-3',158,64,339,147,arc*.82+.31*y,1.48*y+.26*arc+flow),
   swatch('face-4',210,83,323,209,arc*1.3-.16*y,1.42*y+.23*x),.41);
  const smooth=q=>{const t=clamp(q);return t*t*(3-2*t)};
  // Use fixed rest-space coordinates for all views, including turns
  // between the paintings. A missing swatch fades to hair only.
  function sample(key,base){
   const v=views[key];
   if(!v.scale)return base;
   const k=8000/(8000-x*v.sin-z*v.cos);
   const a=v.center-256+v.scale*(z*v.sin-x*v.cos),b=(v.level-y)*v.scale;
   const px=256+(v.rollCos*a-v.rollSin*b)*k;
   const py=256+(v.rollSin*a+v.rollCos*b)*k;
   return read(key,clamp(px,1,510),clamp(py,1,510),base,1.7);
  }
  const side=sample(x>0?'face-3':'face-5',crown);
  const d=z-13;
  const fall=smooth((1580-y)/26)*smooth(-z/14);
  const low=blend([38,25,19],side,.57);
  const cap=sample(d>0?'face-1':'face-4',side);
  return blend(blend(side,cap,smooth((abs(d)-abs(x)*.72)/38)),low,fall);
 }
 const metal={ink:[38,43,63],rivet:[135,130,122],stud:[151,141,131],'stud inset':[94,90,85],scored:[99,78,65],lining:[22,21,26],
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
   // Two tangents on the shell keep the wear marks from collapsing
   // to horizontal streaks as the surface turns over the shoulder.
   const sweep=Math.atan2(z+16,a-119);
   const drop=Math.atan2(Math.hypot(z+16,a-119),y-1334);
   const p=swatch('face-3',157,452,248,482,137*sweep+21*drop,171*drop-22*sweep);
   const chip=hash(floor(142*sweep+drop*9),floor(150*drop-32*sweep));
   return blend(p,[58,48,51],chip<.028?.72:.069);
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
   tint=style==='oral'?[65,33,37]:pigment(x,y,z,style);
   const face=clamp((y-1470)/38);
   value=.38+.7*light+face*(.46-.52*light)-.086*clamp((93-z)/26)*clamp((y-1540)/28)*clamp((1640-y)/19)+grain*.038;
   if(y>1462&&y<1560&&z>7&&style!=='ear'){
    const width=abs(x-1.69);
    const h=y-jawHeight(x,z)-2.4*clamp((width-31)/16)+2.1*clamp((z-37)/19)*clamp((43-width)/16);
    const roll=clamp((6-h)/12);
    const falloff=clamp((z-7)/18)*clamp((y-1462)/27)*clamp((1560-y)/14);
    const under=roll*roll*(3-2*roll)*Math.exp(-h*h/495);
    const underside=clamp((y-1495)/9)*clamp((1536-y)/13)*clamp((z-18)/24)*clamp((97-z)/28);
    value*=1+falloff*(.067*Math.exp(-((h-8)**2)/106)-under*(.172+.14*clamp(1-light)));
    value-=.24*underside*clamp(.93-light);
   }
   if(style==='ear'){
    const high=clamp((y-1574)/13)*clamp((15-z)/10);
    const back=clamp((abs(x-1.69)-66)/8);
    // Follow the ear's own tilted outline in millimetres, including
    // the narrow scapha between the outer rim and the antihelix.
    const dy=y-(x>0?1590:1595);
    const a=dy/28,b=(z+(x>0?5:6)+.34*dy)/17;
    const r=Math.hypot(a,b),fold=clamp((9-z)/10)*high;
    const bell=t=>Math.exp(-t*t);
    const arc=b+.42-.92*(a-.05)**2;
    const fork=clamp((a+.56)*6)*clamp((.70-a)*6);
    const ridge=.10*bell(arc/.19)-.07*bell((arc-.2)/.14);
    const relief=ridge*fork-.17*clamp((y-1609)/12)+fold*(
     .15*bell((r-.88)/.15)-.16*bell((r-.69)/.112)-.22*clamp((r-.94)/.19));
    const roll=.17*bell((r-.94)/.14)-.19*bell((r-.74)/.11);
    const turn=Math.hypot((dy+2)/19,(z+(x>0?1:3)+.25*dy)/12);
    const concha=clamp((8-z)/6)*clamp((7-dy)/6)*clamp((dy+22)/9);
    const foldLight=concha*(.18*bell((turn-1)/.17)-.20*bell((turn-.77)/.22));
    const shade=clamp((dy-3)/16)*clamp((z+16)/17);
    const outer=clamp((y-1574)/12)*clamp((3-z)/6);
    const groove=clamp((62-abs(x-1.69))/7);
    const lobe=bell((y-1570)/10)*bell((z-5)/10);
    const canal=bell((dy-1)/6.5)*bell((z-(x>0?9:10))/3.9);
    // As the helix turns away it loses the highlight. The diagonal
    // notch below the opening separates the tragus and the lower rim.
    const bevel=clamp((-9-z-.35*dy)/7)*clamp((abs(x)-65)/6);
    const notch=bell((dy+9+.58*(z-6))/2.6)*bell((z-7)/6.5);
    const tip=clamp((1577-y)/11)*clamp((70-abs(x-1.69))/8);
    const edgeShade=bell((z+13+.47*dy)/6)*clamp((67-abs(x-1.69))/7);
    const inner=clamp((z-11)/6)*clamp((y-1577)/6);
    value+=(.82+.17*light+grain*.041+high*(.08*back-.036*groove)+relief+roll*outer+.11*lobe
     -.56*canal-.2*bevel-.21*notch-.27*tip+foldLight-.36*shade-.25*edgeShade-.31*inner-value)*earWeight(x,y,z);
   }else if(y>1530&&y<1635&&abs(x-1.69)>32&&z<40){
    // Local contact shadows where the ear overhangs the jaw and
    // where the sideburns touch the temple. Fixed in head space.
    const under=Math.hypot((y-1566)/8.6,(z-3)/15);
    const root=Math.hypot((y-1595)/26,(z-13)/13);
    value*=1-clamp((abs(x-1.69)-32)/15)*(.60*Math.exp(-under*under)+.19*Math.exp(-root*root));
   }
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
   value=.68+.32*light+grain*.061+(style==='wisp'?.12:0);
   if(style==='wisp')tint=blend(tint,[168,114,75],.115);
   if(style==='silk')tint=blend(tint,[151,102,67],.06);
   if(style==='glint')tint=blend(tint,[175,119,72],.22+.10*light);
   if(m.name.startsWith('Hair guide ')){
    const side=clamp((x+42)/91);
    const ground=blend([42,29,23],[73,47,33],side);
    tint=blend(tint,style==='nape'?[32,22,18]:style==='umber'?[58,37,24]:ground,.62);
    value=.71+.38*light+grain*.052;
   }
   if(style==='shade')value*=.92;
   if(style==='temple'||m.name.startsWith('Temple strand')){
    tint=blend(tint,[123,80,54],.18+.45*clamp((1617-y)/33));
    value=.86+.23*light;
   }
  }else{
   tint=dye(m,x,y,z,grain);
   if(style==='twill'&&m.name==='Outer jacket'&&z>0&&y>1390)
    tint=blend(tint,metal.lining,clamp((y-1390-abs(x)*2.5)/12));
   const bright=['rivet','brass'].includes(style);
   const teeth=m.name.includes('lapel tooth')||m.name.includes('zip tooth');
   const fibre=sin(y*4-x*2+z*2.2)*.036;
   value=.32+.83*light+grain*.13+fibre+(bright?.33*light**8:0)+(teeth?.37:0);
   if(style==='ceramic')value=.57+.42*light+grain*.095;
   if(style==='ink')tint=blend(tint,[186,159,142],.37*clamp((grain-.18)*5));
   if(bright&&!teeth)value=.22+.66*light+grain*.19+.59*light**10;
   if(style==='leather')value=.21+.85*light+.12*grain;
   if(style==='rivet'&&m.name.includes('roller'))tint=[113,95,76];
   if(style==='stud')value=.42+.53*light+.27*light**8;
   if(style==='stud inset')value=.24+.24*light+.52*light**12;
  }
  // Soft contact shading around raised seams and overlapping equipment.
  let shadow=0;
  const here=1/depth[i];
  for(const d of [1,3,6])for(const j of [i-d,i+d,i-w*d,i+w*d]){
   if(!depth[j]||ids[j]===ids[i]||(hair&&meshes[ids[j]].layer==='hair'))continue;
   const step=here-1/depth[j];
   if(step>1&&step<52){
    const join=m.kind==='body'&&meshes[ids[j]].kind==='body'&&
     (style==='ear'||meshes[ids[j]].finish==='ear');
    shadow+=(join?.014:style==='ear'?.066:.105)*(1-step/60);
   }
  }
  for(let c=0;c<3;c++)pixels[k+c]=tint[c]*value*(1-min(.44,shadow));
 }
}
