import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

// The rear paintings resolve the pouch weave, belt wrinkles and
// heel creasing. Forefoot, lace and knee seams come from body cells.
export function lowerSwatches(sheets,views){
 const box=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]];
 const cut=(id,loops,filter,holes=[])=>pigmentIsland(sheets[id.split('-')[0]],views[id].cell,loops,holes,filter);
 const cloth=(r,g,b)=>r>b+10&&r>39&&r<g+24&&r<148;
 const boot=(r,g,b)=>r<93&&r>13&&r<b+21;
 return {
  front:cut('body-1',[[[168,325],[224,326],[224,399],[201,548],[159,545],[182,404]],
   [[239,326],[294,325],[283,402],[298,544],[252,549],[239,399]]],cloth,
   [box(150,389,180,472),box(284,388,314,475)]),
  seat:cut('rear-1',[[[154,627],[380,626],[388,748],[258,807],[183,861],[153,819]]],cloth,
   [box(153,625,206,737),box(241,626,343,733)]),
  leg:cut('rear-1',[[[278,927],[380,927],[386,1191],[379,1219],[300,1213],[296,1094]]],cloth),
  knee:cut('body-1',[[[158,474],[204,474],[191,597],[196,623],[151,618],[158,557]]],cloth),
  cuff:cut('rear-2',[[[174,1218],[245,1231],[244,1244],[179,1240]]],cloth),
  rearPocket:cut('rear-1',[[[256,629],[334,625],[338,706],[294,722],[254,708]]],cloth),
  cargo:cut('rear-2',[[[143,810],[218,802],[215,889],[142,894]]],cloth),
  flap:cut('rear-1',[[[337,756],[389,759],[395,796],[342,793]]],cloth),
  grain:cut('rear-2',[[[349,783],[383,781],[393,920],[375,1055],[309,1080],[322,964]]],cloth),
  shaft:cut('rear-1',[[[300,1257],[379,1250],[390,1317],[368,1342],[296,1340]]],boot),
  toe:cut('rear-1',[[[397,1328],[430,1323],[449,1338],[448,1348],[395,1345]]],boot),
  heel:cut('rear-2',[[[339,1257],[399,1255],[406,1338],[354,1347],[322,1339]]],boot),
  sole:cut('rear-1',[[[301,1349],[452,1358],[453,1368],[298,1362]]],r=>r>16&&r<95),
  tread:cut('rear-1',[box(298,1368,359,1374),box(382,1370,450,1376)],r=>r<60),
  lace:cut('body-1',[box(159,646,180,677)],boot),
  eye:cut('body-3',[box(173,651,186,669)],r=>r>=40&&r<112)
 };
}

export function dyeOrderlyLower(parts,rgba,ids,xyz,depth,width,height,sheets,views){
 const maps=sheets.orderlyLower??=lowerSwatches(sheets,views);
 const {abs,sin,cos,atan2,max,min,floor,exp}=Math;
 const clamp=t=>max(0,min(1,t)),bell=(x,w)=>exp(-((x/w)**2));
 const tile=(x,r)=>abs(x-2*r*floor(.5+x/(r*2)));
 const a=[],b=[],p=[];
 // Orderly 01 island means. Attenuate repeated broad source shadows
 // while retaining the measured creases and abrasion at cloth scale.
 const wash=(mean,w)=>{for(let j=0;j<3;j++)a[j]+=w*(mean[j]-a[j])};
 const read=(id,u,v)=>pigmentAt(maps[id],u,v,a);
 function projectTo(map,id,x,y,z,w){
  const v=views[id],k=8000/(8000-x*v.sin-z*v.cos);
  const d=pigmentAt(maps[map],(v.center-v.width*.5+(z*v.sin-x*v.cos)*v.scale)*k+v.width*.5-.5,
   v.height*.5+(v.level-y)*v.scale*k-.5,b);
  for(let i=0;i<3;i++)a[i]+=w*clamp(1-d/13)*(b[i]-a[i]);
 }
 function grain(u,v){
  pigmentAt(maps.grain,u,v,p);const c=p[0];
  pigmentAt(maps.grain,u+1.4,v-2.1,p);const d=p[0];
  pigmentAt(maps.grain,u-1.4,v+2.1,p);
  return max(-13,min(13,c-.5*(p[0]+d)));
 }
 for(let q=0;q<depth.length;q++){
  if(!depth[q])continue;
  const m=parts[ids[q]],k=q*4;
  if(m.layer==='blue'){
   rgba[k]=65;rgba[k+1]=154;rgba[k+2]=218;continue;
  }
  if(m.layer!=='trousers'&&m.layer!=='boots')continue;
  const {kind}=m,x=xyz[3*q],y=xyz[3*q+1],z=xyz[3*q+2],r=abs(x),light=rgba[k]/128;
  const rough=sin(36.2*x+63.14*y+54.72*z)*12173;
  const noise=rough-floor(rough)-.5;
  const grit=grain(337+tile(.78*x+.65*z+.15*y,39),813+tile(.77*y-.12*z+.13*x,199));
  let gain=.715+.334*light,wear=grit*.77+noise*9;
  if(m.layer==='trousers'){
   const t=atan2(z+51,r-141);
   const h=y-171-13*sin(t);
   if(kind==='drill'&&h<35){
    read('cuff',183+tile(27*t+sin(3*t),49),1230+tile(.34*h+.031*x,9));
    wash([85,72,63],.71);gain*=1.035+.113*sin(53*t+.042*y)-.13*bell(h-8,1.1);
   }else if(kind==='drill'){
    read('grain',337+tile(.61*x+.52*z,37),799+tile(.73*y+.081*x+.103*z,190));
    wash([96,80,71],.65);
    if(y>739)projectTo('seat','rear-1',r,y,z,.56*clamp(-z/47)*clamp((y-739)/86)*clamp(r/77));
    if(y<749)projectTo('leg','rear-1',r,y,z,.61*clamp((11-z)/124)*clamp((749-y)/82)*clamp((y-194)/49));
    if(y>447)projectTo('front','body-1',x,y,z,.7*clamp((z+22)/76)*clamp((y-447)/96));
    if(y<560)projectTo('knee','body-1',r,y,z,.62*clamp((z+49)/57)*clamp((560-y)/90));
    const pile=bell(y-241,47),knee=bell(y-504,66);
    gain*=1+.079*bell(y-630,112)*sin(.07*y+.083*x+.028*z)-.154*bell(y-754,7)*clamp((r-156)/32);
    gain*=1+.155*bell(y-684,86)*clamp(-z/58)*sin(.068*y+.059*r+.04*z);
    gain*=1-.27*bell(y-602,9)*clamp((r-144)/32);
    gain*=1+.094*bell(y-234,32)*sin(.138*y+.063*x+.034*z)+.051*cos(.032*y+.08*x+sin(.044*z))+.067*(pile+knee)*sin(.11*y+.054*z+.08*x);
    gain*=1-.27*clamp((y-930)/32)-.18*bell(x,23)*bell(y-813,77);
    gain*=1-.28*bell(y-592,8)*clamp((r-152)/27);
   }else if(kind==='pouch'||kind==='flap'){
    if(m.name.startsWith('Rear'))read('rearPocket',262+tile(.71*x,67),635+tile(.63*y,68));
    else if(kind==='flap')read('flap',364+.193*z,764+.338*(793-y));
    else read('cargo',150+tile(.57*z+.17*x,66),814+tile(.48*y,70));
    wash([99,83,74],.48);
    gain*=1.034-.34*bell(y-721,14);
    if(kind==='flap')gain*=1.017-.16*bell(y-733,5);
   }else{
    read('cargo',152+tile(.58*x+.54*z,54),812+tile(.74*y,74));
    gain*=kind==='thread'?1.17+.22*cos(1.23*y+.79*x+.64*z):.55+.32*light;
    if(kind==='reverse')gain*=.54;
   }
  }else{
   const d=r-(141+.192*(z+49));
   gain=.53+.59*light;
   wear*=.54;
   if(['heel','weltSole','edgeSole','lug'].includes(kind)){
    if(kind==='lug')read('tread',301+tile(.62*x+.45*z,48),1368+tile(y*.61,5));
    else read('sole',312+tile(.59*z+.15*x,128),1356+tile(y*.55,6));
    gain*=kind==='edgeSole'?1.28:kind==='heel'?.91:kind==='lug'?.69:1.01;
    wear-=11*bell(y-11,3.2)*bell(z+23,21);
    wear+=8*bell(y-24.6,1.77)+7*bell(y-12,1.28);
   }else if(kind==='lace'||kind==='eye'){
    if(kind==='eye')read('eye',174+tile(x*.83,11),652+tile(y*.69,13));
    else read('lace',160+tile(d*.57,19),648+tile(y*.55,25));
    gain*=kind==='eye'?1.04:1.11;
    wear+=kind==='eye'?69*max(0,light-.69):5.6*sin(y*3.2+x*1.86);
   }else{
    if(kind==='counter')read('heel',335+tile(.74*x+.54*z,54),1269+tile(.72*y,64));
    else if(kind==='toe')read('toe',402+tile(.48*d+.23*z,35),1332+tile(.47*y+.21*x,12));
    else read('shaft',306+tile(.44*z+.51*x,66),1259+tile(y*.51,70));
    if(kind==='counter')wash([52,48,46],.75);
    if(kind!=='toe'&&kind!=='counter'){
     wash([56,51,50],.76);gain*=.94;
    }
    if(kind==='toe')gain*=.77;
    if(kind==='shoeThread')gain*=1.29+.34*sin(y*1.7+x*.91+.77*z);
    if(kind==='shoeEdge')gain*=.87;
    if(kind==='tongue')gain*=.65;
    if(kind==='reverse')gain*=.4;
    wear+=12*max(0,light-.88)+3.2*sin(.113*y+.129*z+.057*x);
    wear+=bell(y-58,15)*bell(z-137,30)*(5+12*noise+4*cos(.17*d));
    wear+=9*bell(y-149,28)*sin(.213*y+.93*sin(.073*z+.066*d));
    wear+=11*bell(y-54,13)*bell(z-132,29)+9*bell(y-85,7)*bell(z+72,46);
    gain*=1-.246*clamp((y-151)/38);
   }
  }
  for(let i=0;i<3;i++)rgba[k+i]=gain*a[i]+wear;
 }
}
