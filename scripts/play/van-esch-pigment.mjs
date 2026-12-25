import {glaze,fade} from './van-esch-skin.mjs';
import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {strandAxes,strandLight} from './cast-strands.mjs';

// Pixel-centre masks in the six original Van Esch head cells. These
// stay fixed when the lighting, camera, and visible layers change.
export function vanIslands(sheet,views){
 const island=(i,ring,holes=[],keep)=>pigmentIsland(sheet,views['face-'+i].cell,[ring],holes,keep);
 const warm=(r,g,b)=>r>b+13&&r>g+7;
 return {
  face:island(1,[[183,192],[190,162],[204,137],[212,116],[238,106],[270,96],[319,95],[341,108],
    [355,136],[365,167],[371,209],[365,243],[357,261],[340,276],[327,285],[310,275],[276,277],
    [251,277],[236,285],[219,281],[200,263],[182,227]],
   [[[189,198],[193,185],[219,177],[244,182],[263,192],[258,200],[214,192]],
    [[286,196],[293,187],[335,176],[357,181],[360,190],[332,188],[290,201]],
    [[204,213],[214,206],[234,205],[249,214],[239,216],[217,218]],
    [[298,213],[313,202],[331,201],[343,208],[335,214],[312,216]]],warm),
  left:island(5,[[162,126],[187,145],[209,159],[223,186],[214,223],[200,248],[194,266],
   [155,266],[149,252],[163,226],[188,202],[164,185],[143,174]],[],warm),
  right:island(3,[[300,190],[317,169],[334,143],[348,134],[374,165],[370,172],[332,189],
   [345,210],[370,230],[372,255],[359,265],[330,263],[313,228]],[],warm),
  earR:island(3,[[201,212],[214,196],[229,190],[243,194],[246,212],[261,247],
   [257,274],[248,277],[226,267],[208,249]],[],warm),
  earL:island(5,[[260,267],[269,227],[281,191],[290,181],[307,186],[322,205],
   [319,229],[305,248],[276,270]],[],warm),
  lips:island(1,[[239,310],[253,304],[274,301],[291,303],[309,304],[316,308],[304,312],[282,315],[258,315],[242,316]]),
  lower:island(1,[[235,317],[253,316],[268,316],[262,329],[254,333],[236,330]],[],warm),
  underR:island(1,[[202,231],[234,240],[222,277],[214,289],[203,276],[194,253]],[],warm),
  underL:island(1,[[327,236],[354,234],[359,252],[343,283],[328,276]],[],warm),
  neck:island(1,[[207,346],[231,362],[261,374],[293,375],[318,365],[343,351],[330,375],
   [303,399],[286,415],[268,414],[242,395],[217,365]],[],warm),
  throat:island(3,[[219,278],[249,287],[263,300],[269,326],[237,309],[222,298]],[],warm),
  temple:island(1,[[232,126],[259,113],[317,114],[335,149],[314,169],[234,171]],[],warm),
  silk:island(3,[[143,330],[151,312],[191,307],[233,330],[294,379],[348,425],
    [379,477],[388,493],[360,493],[310,448],[235,390],[175,347],[146,335]]),
  fringe:island(1,[[124,159],[161,108],[198,60],[260,28],[309,37],[361,66],[399,129],
   [409,165],[384,189],[362,143],[348,107],[330,87],[300,76],[269,82],[222,94],[180,147],[165,187],[131,188]]),
  crownR:island(3,[[98,197],[128,108],[175,62],[266,29],[335,26],[357,63],[324,107],
   [306,140],[273,180],[234,179],[192,199],[199,266],[170,292],[137,271]]),
  crownL:island(5,[[158,66],[185,31],[254,25],[325,35],[396,73],[428,140],[421,189],
   [381,267],[334,285],[296,277],[332,227],[319,191],[298,175],[260,182],[217,129],[201,80]]),
  sweepR:island(2,[[108,156],[121,115],[166,58],[200,44],[251,16],[300,27],[356,57],
   [383,112],[370,122],[342,81],[303,82],[271,96],[247,131],[213,163],
   [200,200],[145,195],[132,226],[146,254],[169,282],[156,290],[125,254],[102,234]]),
  sweepL:island(6,[[127,131],[135,83],[167,51],[225,18],[309,29],[375,79],
   [402,148],[398,241],[367,285],[347,290],[380,247],[389,198],[376,177],
   [353,179],[332,196],[318,181],[296,131],[278,84],[219,76],[170,86],[140,131]]),
  wave:island(4,[[129,167],[152,96],[203,57],[276,28],[344,45],[393,102],
   [408,171],[376,223],[349,281],[315,297],[195,291],[168,254],[176,222]]),
  beard:island(1,[[185,279],[196,294],[224,321],[244,337],[271,341],[308,335],
   [337,320],[361,286],[366,302],[349,331],[315,359],[265,365],[232,356],[201,327]]),
  moustache:island(1,[[233,299],[251,283],[267,282],[293,280],[311,286],[323,300],[309,298],[283,294],[268,296],[249,300]]),
  cheekR:island(2,[[205,228],[218,227],[242,266],[248,296],[276,291],[302,280],
   [292,311],[325,327],[366,327],[353,349],[320,350],[283,340],[236,320],[214,300]]),
  cheekL:island(6,[[168,319],[199,326],[237,317],[263,291],[307,255],[319,225],[325,283],
   [296,315],[261,328],[214,348],[184,344]]),
  chin:island(1,[[232,341],[274,346],[321,337],[307,356],[270,361],[240,355]])
 };
}

export function vanFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured||!sheets.face)return;
 const maps=sheets.van||(sheets.van=vanIslands(sheets.face,views));
 // Map hair only to neighbouring painted locks. Weight the views by
 // angular distance from each lock in the rest frame. Never sample
 // clothing or skin to fill uncovered hair, including the lower beard.
 const waves=[maps.fringe,maps.sweepR,maps.crownR,maps.wave,maps.crownL,maps.sweepL];
 const bristles=[maps.beard,maps.cheekR,null,null,null,maps.cheekL];
 const frames=waves.map((_,i)=>views['face-'+(i+1)]);
 function tint(x,y,z,whisker,moustache){
  const phi=Math.atan2(x,z-(whisker?30:9));
  const X=Math.sin(phi),Z=Math.cos(phi),field=whisker?bristles:waves;
  let sum=0,r=0,g=0,b=0;
  for(let i=0;i<6;i++){
   const map=moustache?(i===0?maps.moustache:null):field[i];
   if(!map)continue;
   const cam=frames[i],alignment=X*cam.sin+Z*cam.cos;
   if(alignment<.44)continue;
   const k=8000/(8000-x*cam.sin-z*cam.cos);
   const u=k*(cam.center-256+cam.scale*(z*cam.sin-x*cam.cos)),v=k*cam.scale*(cam.level-y);
   const pu=255.5+cam.rollCos*u-cam.rollSin*v,pv=255.5+cam.rollSin*u+cam.rollCos*v;
   const d=pigmentAt(map,pu,pv,swatch);
   const t=alignment**9*(1-fade(d/(whisker?15:19)));
   r+=t*swatch[0];g+=t*swatch[1];b+=t*swatch[2];sum+=t;
  }
  const f=fade(sum*4);
  if(sum>0){
   rgb[0]+=(r/sum-rgb[0])*f;
   rgb[1]+=(g/sum-rgb[1])*f;
   rgb[2]+=(b/sum-rgb[2])*f;
  }
 }
 const axes=[],rgb=[0,0,0],swatch=[0,0,0],light=[0,0,0];
 const silk=meshes.some(m=>m.kind==='scarf'),beard=meshes.some(m=>m.control==='beard');
 const hair=meshes.some(m=>m.control==='mass'),brows=meshes.some(m=>m.control==='brows');
 const mix=(a,t)=>{for(let c=0;c<3;c++)rgb[c]+=t*(a[c]-rgb[c])};
 function stain(map,u,v,blend,fall=8){
  const d=pigmentAt(map,u,v,swatch);
  mix(swatch,blend*(1-fade(d/fall)));
 }
 for(let i=0;i<ids.length;i++){
  const j=i*4;
  if(!pixels[j+3])continue;
  const id=ids[i],m=meshes[id],x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],a=Math.abs(x+1);
  let gain=1,gleam=0;
  if(m.kind==='skin'){
   const n=glaze((y-1614)/8)*glaze((a-31)/14)*fade((z-64)/22);
   const base=fade((y-1500)/61);
   pigmentAt(maps.temple,286+28*Math.sin(x*.047+z*.008),140+22*Math.sin(y*.067+z*.028),rgb);
   if(base<1){
    pigmentAt(maps.neck,278+25*Math.sin(x*.034),390+12*Math.sin(.074*y+z*.011),swatch);
    mix(swatch,1-base);
   }
   mix([146,86,58],.91-.44*fade((z-35)/40)*fade((y-1510)/54));
   const v=views['face-1'],k=8000/(8000-z);
   const u=256+k*(v.rollCos*(v.center-256-v.scale*x)-v.rollSin*v.scale*(v.level-y));
   const t=256+k*(v.rollSin*(v.center-256-v.scale*x)+v.rollCos*v.scale*(v.level-y));
   const front=fade((z-35)/56);
   if(y<1580){
    const cheek=fade((1580-y)/31)*fade((y-1512)/25)*fade((z-22)/46);
    const q=218+8*Math.sin(.087*(x+z)),p=260+11*Math.sin(y*.117+.075*x);
    stain(x>0?maps.underR:maps.underL,x>0?q:555-q,p,.76*cheek,15);
   }
   if(y<1535){
    const b=fade((1535-y)/22);
    const d=fade((z-16)/37);
    stain(maps.neck,276+31*Math.sin((x+2)*.029),392+11*Math.sin(.064*y+.018*z),b*.78,23);
    stain(maps.neck,u,t,b*d,13);
    stain(maps.throat,242+12*Math.cos(z*.092),303-6*Math.cos(y*.128),b*(1-d)*.75,10);
    gain*=1+b*(.12-.30*glaze((y-1496)/16)*d);
   }
   if(front>0){
    stain(maps.face,u,t,front,18);
    const mouth=fade((28-a)/8)*fade((z-86)/21);
    stain(maps.lower,242+.63*a+.53*Math.sin(y),323+6*Math.sin(y*.16+.04*x),front*glaze((y-1539)/10),13);
    stain(maps.lips,u,306.3+(t-307)*1.03,front*mouth,6);
    gain*=1+.29*glaze((y-1544.5)/2.4)*mouth-.20*glaze((y-1540.5)/1.9)*mouth;
    const lips=glaze((y-1549.25-.011*x)/1.25)*fade((28-a)/9)*fade((z-70)/26);
    gain*=1-.24*lips-.04*glaze((y-1548)/7)*fade((25-a)/10)*front;
   }
   if(a>39){
    const right=x>0,P=views[right?'face-3':'face-5'],r=8000/(8000-a);
    const l=256+r*(P.center-256+P.sin*z*P.scale),b=256+r*P.scale*(P.level-y);
    const side=fade((a-39)/25),ear=fade((43-z)/19)*fade((a-52)/17);
    stain(right?maps.right:maps.left,l,b,side*(1-.65*front));
    const offset=(a-77)*(right?-1:1);
    stain(right?maps.earR:maps.earL,l+.44*offset,b+offset*.37,ear*.83,14);
    gain*=1+.065*side-.06*ear;
   }
   if(y<1505){
    const threshold=1419+82*fade((42-z)/70)+17*fade((a-24)/34);
    mix([65,112,135],fade((threshold+3-y)/7));
   }
   gain*=.71+.39*pixels[j]/130;
   gain*=1-.18*n-.12*glaze((a-29)/21)*glaze((y-1626)/6)*front*(brows?1:0);
   gain*=1-.11*glaze((y-1534)/24)*front*(beard?1:0);
   if(hair)gain*=1-.21*fade((y-1664)/36)-.105*fade((a-51)/14)*fade((y-1570)/40);
   if(silk)gain*=1-.26*fade((1510-y)/33);
   if(beard){
    const cheek=fade((a-26)/21)*fade((z-18)/23)*fade((1584-y)/24);
    const chin=fade((1541-y)/12)*fade((y-1505)/16)*front;
    const goatee=glaze(a/10)*glaze((y-1539)/4);
    gain*=1-.12*Math.max(cheek,chin)-.23*goatee-.15*fade((29-a)/12)*glaze((y-1552)/3.4)*front;
    gain*=1-.21*fade((a-15)/8)*fade((36-a)/9)*glaze((y-1548)/8)*front;
   }
   const spot=Math.sin(4.31*x+2.04*y+1.5*z)*Math.sin(1.7*x-5.13*y+z);
   gain*=1+.042*spot;
  }else if(m.kind==='eye'){
   const o=meshes.find(t=>t.kind==='skin').eyes[x>0?0:1];
   const dx=x-o[0],dy=y-o[1],r=Math.hypot(dx,dy);
   const iris=fade((6.15-r)/1.14),pupil=fade((2.85-r)/.96);
   const rays=Math.sin(34*Math.atan2(dy,dx)+r*.58);
   rgb[0]=177;rgb[1]=145;rgb[2]=114;
   mix([64+9*rays,39+5*rays,23+4*rays],iris);
   mix([20,13,11],pupil);
   gain=(.52+.46*pixels[j]/(r<6?65:255))*(1-.49*fade((dy+1)/4))*(1-.56*fade((r-6)/6));
   gain*=1-.43*glaze((r-5.4)/.78);
   gleam=133*glaze((dx-(1.62*C+3.2*S))/.9)*glaze((dy-1.42)/.75)+28*glaze((dx+3)/1.8)*glaze((dy+2)/.5);
  }else if(m.kind==='scarf'){
   const angle=Math.atan2(x,z),f=(1+Math.cos(angle))/2;
   const delta=y-(1498-103*f**3.62);
   const u=257+Math.asin(Math.sin(angle*4.15))*47-.31*delta;
   const v=364+.745*(u-257)+.0016*(u-241)**2+14*Math.asin(Math.sin(delta*.072));
   pigmentAt(maps.silk,u,v,rgb);
   gain=.59+.53*pixels[j]/128;
  }else if(m.fibre||m.kind==='hair'){
   const whisker=m.control==='beard',dark=m.control==='brows';
   if(whisker)pigmentAt(maps.chin,276+25*Math.sin(x*.115-z*.016),351+5*Math.sin(.18*y),rgb);
   else pigmentAt(maps.wave,266+70*Math.sin(.024*x+.016*z),149+55*Math.cos(.017*y+.012*z),rgb);
   if(!dark)tint(x,y,z,whisker,m.name==='Moustache');
   const red=rgb[0],green=rgb[1],blue=rgb[2];
   const lum=.30*red+.48*green+.22*blue;
   const value=(m.tone||1)*(whisker||dark?.86+.14*lum/114:.33+.67*lum/118);
   rgb[0]=value*(dark?48:175);rgb[1]=value*(dark?32:153);rgb[2]=value*(dark?24:141);
   if(dark&&m.tone>2)mix([190,165,151],.74);
   gain=.69+.33*pixels[j]/128;
   if(whisker){
    rgb[0]=rgb[0]*.58+red*.42;rgb[1]=rgb[1]*.58+green*.42;rgb[2]=rgb[2]*.58+blue*.42;
    gain*=.94+.10*glaze((y-1531)/16);
   }
   if(!dark&&!whisker){
    const underlying=m.fibre?.73:.93;
    rgb[0]+=underlying*(red-rgb[0]);
    rgb[1]+=underlying*(green-rgb[1]);
    rgb[2]+=underlying*(blue-rgb[2]);
    gain=.75+.26*pixels[j]/128;
    gain*=1-.13*fade((1604-y)/48);
   }
   if(m.fibre){
    strandLight(axes[id]||(axes[id]=strandAxes(m)),x,y,z,S,C,light);
    gleam=(.46+.54*value)*(dark?6:whisker?9:23)*(light[0]+.53*light[1]);
    if(dark)gain*=.78+.22*fade(light[2]/.25);
    else{
     const root=fade(light[2]/(whisker?.38:.28));
     const low=glaze((Math.abs(x+1)-30)/32)*glaze((y-1695)/12)*fade((z-40)/45);
     const separation=glaze((x+36)/7)*glaze((y-1696)/21)*fade((z-44)/30);
     gain*=(whisker?.53+.47*root:.50+.5*root)*(1-.16*low-.14*separation);
     gain*=1+.09*Math.sin(13*light[2]+.11*x+.06*y);
     gleam*=root;
    }
   }
  }else continue;
  for(let c=0;c<3;c++)pixels[j+c]=rgb[c]*gain+gleam;
 }
}
