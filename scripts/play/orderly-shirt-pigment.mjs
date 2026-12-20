import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

// Interior pixels, local to the orderly's cells. Avoid the cross, welt,
// piping and tab outlines when sampling the chest, back and shoulders.
export function orderlySwatches(sheets,views){
 const box=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]];
 const cut=(id,loops,filter,holes=[])=>pigmentIsland(sheets[id.split('-')[0]],views[id].cell,loops,holes,filter);
 const linen=(r,g,b)=>r>73&&r>b+13&&r<g+32;
 const olive=(r,g,b)=>r>41&&r<148&&r<g+17&&r>b+5;
 return {
  chest:cut('body-1',[[[172,157],[225,130],[226,302],[189,301],[186,227]],
   [[242,135],[295,155],[275,241],[276,302],[242,302]]],linen,
   [box(187,148,214,176),box(245,165,293,178)]),
  back:cut('body-4',[[[126,153],[182,140],[239,153],[228,297],[128,299]]],
   linen,[box(169,142,198,173),box(132,146,150,301),box(218,146,231,301),box(180,171,187,298)]),
  sleeve:cut('rear-1',[[[322,315],[370,271],[392,292],[412,494],[442,633],
    [407,655],[369,571],[340,427]]],linen),
  arm:cut('body-3',[[[145,171],[173,132],[194,145],[190,258],[199,317],
    [170,328],[147,279],[141,213]]],linen),
  twill:cut('rear-1',[[[169,352],[247,353],[256,572],[184,580],[170,466]]],linen),
  shoulder:cut('rear-1',[[[139,296],[221,224],[281,225],[344,265],[319,302],[241,278],[182,281]]],olive),
  side:cut('body-2',[[[177,204],[201,232],[209,294],[166,295],[170,255]]],olive),
  collar:cut('rear-2',[[[228,211],[251,191],[276,186],[314,186],[319,202],[270,207],[224,222]]],linen),
  band:cut('rear-1',[box(169,595,303,617)],linen),
  orange:cut('rear-1',[[[194,303],[224,302],[221,342],[193,342]]],(r,g,b)=>r>g+43),
  ivory:cut('rear-1',[box(195,318,218,326),box(203,307,211,337)],(r,g,b)=>r>142&&g>117&&r<g+38),
  zipper:cut('body-1',[box(230,145,236,298)],r=>r<119),
  metal:cut('body-1',[box(229,115,236,135)])
 };
}

export function dyeOrderlyShirt(parts,rgba,ids,xyz,depth,width,height,sheets,views){
 const maps=sheets.orderlyUniform??=orderlySwatches(sheets,views);
 const {sin,cos,abs,min,max,floor,atan2,exp}=Math;
 const clamp=x=>max(0,min(1,x)),bell=(x,w)=>exp(-((x/w)**2));
 const tile=(x,w)=>abs(x-2*w*floor(.5+x/(2*w)));
 const a=[],b=[],c=[];
 const sample=(id,x,y)=>pigmentAt(maps[id],x,y,a);
 const grain=(u,v)=>{
  const x=182+tile(u,58),y=360+tile(v,187);
  pigmentAt(maps.twill,x,y,c);
  const centre=c[0];
  pigmentAt(maps.twill,x-1.73,y+1.33,c);
  const upper=c[0];
  pigmentAt(maps.twill,x+1.73,y-1.33,c);
  return max(-24,min(24,centre-.5*(upper+c[0])));
 };
 function projectTo(id,map,x,y,z){
  const v=views[id],k=8000/(8000-x*v.sin-z*v.cos);
  return pigmentAt(maps[map],(v.center-v.width*.5+(z*v.sin-x*v.cos)*v.scale)*k+v.width*.5-.5,
   v.height*.5+(v.level-y)*v.scale*k-.5,b);
 }
 const merge=t=>{for(let i=0;i<3;i++)a[i]+=t*(b[i]-a[i])};
 for(let q=0;q<depth.length;q++){
  if(!depth[q])continue;
  const m=parts[ids[q]];
  if(m.layer!=='jacket')continue;
  const {kind}=m,x=xyz[3*q],y=xyz[3*q+1],z=xyz[3*q+2],r=abs(x),k=q*4;
  const light=rgba[k]/128;
  const f=sin(.043*y+.017*x)*.93;
  const rough=sin(32.41*x+17.15*y+75.43*z)*1865.27;
  const fuzz=rough-floor(rough)-.5;
  const grit=grain(.72*x+.57*z+.131*y,.83*y+.21*x-.23*z);
  let wear=grit*.81+13*fuzz,gain=.74+.313*light;
  const rise=y-963-2.8*sin(.024*x+.88)-1.7*cos(.043*z-.011*x);
  const cap=157+28*clamp((y-1251)/178)-10*sin(Math.PI*clamp((y-1251)/178));
  const line=z<0?1414-39*(r/190)**2:1458-69*(r/173)**.93;
  const side=109+49*clamp((y-1145)/158)**1.38+11*bell(y-1020,71)+8*clamp(-z/70);
  const sleeve=r>(cap+10*clamp((1235-y)/78)+25*clamp((1162-y)/107));
  const shoulder=y>line&&r<cap;
  const panel=!sleeve&&r>side&&y<1303;
  if(kind==='stand'){
   const d=1537-.32*z-26*bell(x,31)*clamp(z/47)-y;
   sample('collar',287+.23*x+.11*z,187+.266*d+.026*x);
   gain*=1+.081*sin(.25*d+.085*x+.047*z)-.41*bell(d-7.1,1.33)-.22*bell(d-10,1);
   gain*=1+.19*bell(d-4,1.68)+.067*bell(d-8,1.13)*cos(.96*x+.87*z);
   if(d>43)gain*=.72;
  }else if(kind==='rib'||kind==='ribEdge'||kind==='linen'&&rise<41&&!sleeve){
   const small=kind!=='linen';
   const u=small?atan2(r-245,z-24)*35:atan2(x,z)*151;
   const v=small?y-902+.14*(r-246)-.13*(z-32):rise;
   sample('band',181+tile(.83*u,114),599+tile(.51*v,14));
   gain*=.99+.119*cos(.82*u+.052*v+f)-.2*bell(v-9,1.47)-.21*bell(v-34,1.17);
   if(panel)gain*=.64;
   if(kind==='ribEdge')gain*=.77;
  }else if(kind==='linen'){
   sample('twill',181+tile(x*.64+z*.53,61),356+tile(y*.63+z*.08,193));
   if(shoulder){
    sample('shoulder',247+.382*x+.142*z,261-.23*(y-1410)-.03*z);
    gain*=.945-.34*bell(y-line,3.2)+.056*sin(.104*x+.047*z);
   }else if(panel){
    sample('side',185+.087*z+.015*x,297-.216*(y-1001));
    gain*=1.015-.35*bell(r-side,5);
   }else if(sleeve){
    const d=projectTo('rear-1','sleeve',r,y,z);
    merge(.83*clamp(1-d/14));
    const j=projectTo('body-3','arm',r,y,z);
    merge(.61*clamp(1-j/8)*clamp((z+46)/82));
    gain*=1.01+.049*cos(.098*z+.073*x+.024*y);
    const elbow=bell(y-1127,73),gather=bell(y-963,29);
    const fold=.095*y+.032*x+.055*z+1.29*sin(.051*z-.038*r);
    gain*=1+elbow*(.123*sin(fold)-.107*cos(fold))+.138*gather*sin(.17*x+.23*z+.09*y);
    const crease=.052*y+.046*z+.109*r+.55*sin(.107*z);
    gain*=1+bell(y-1342,82)*(.074*sin(crease)+.049*sin(crease*2+.3));
    gain*=1-.176*bell(y-944,8)+.079*bell(y-1319,108)*sin(.047*y+.098*x+.067*z);
    gain*=1-.22*clamp((202-r)/33)*clamp((1333-y)/127);
   }else{
    const d=projectTo(z>0?'body-1':'body-4',z>0?'chest':'back',x,y,z);
    merge(.82*clamp(1-d/14));
    gain*=1.023-.17*bell(r-cap,7);
    gain*=1-.16*bell(r-147,18)*bell(y-1270,90);
    if(z>0)gain*=1-.23*bell(r-8,5);
   }
  }else if(['patch','burnt','cross'].includes(kind)){
   sample(kind==='cross'?'ivory':'orange',195+tile(.53*x,24),305+tile(.58*y,34));
   gain*=kind==='burnt'?.81:1.064;
   wear*=.73;
  }else if(['teeth','track','slider'].includes(kind)){
   if(kind==='slider')sample('metal',229+tile(.6*x,6),116+tile(y*.73,17));
   else sample('zipper',230+tile(x*.7,5),147+tile(.61*y,145));
   gain=.36+.65*light;
   if(kind==='teeth')gain*=1.53+.56*sin(1.57*y+.48*x);
   if(kind==='slider')gain*=m.name.startsWith("Stop")?.79:1.41;
   wear*=.41;
  }else{
   sample('band',185+tile(x*.48+z*.43,111),597+tile(y*.56+.11*z,17));
   if(kind==='welt')gain*=.68+.19*light;
   if(kind==='stitch')gain*=1.09+.226*sin(1.28*y+.96*x+.81*z);
   if(panel||shoulder||kind==='olive')gain*=.66;
   if(kind==='shadow')gain*=.41;
   if(kind==='welt'&&m.name.includes('princess'))gain*=.87;
   if(kind==='lining')gain*=.52;
  }
  if(kind==='linen'&&!sleeve&&rise>41){
   gain*=1+bell(y-1021,33)*(.106*sin(.208*x+.059*y)-.085*cos(.145*y+.013*x+.09*z))-.14*bell(r-cap,8);
  }
  for(let i=0;i<3;i++)rgba[k+i]=a[i]*gain+wear;
 }
}
