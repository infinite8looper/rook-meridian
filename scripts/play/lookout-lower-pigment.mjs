import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {clamp} from './lookout-lower.mjs';

export function lowerSwatches(sheets,views){
 const island=(id,loops,filter)=>pigmentIsland(sheets[id.split('-')[0]],views[id].cell,loops,[],filter);
 const box=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]];
 const canvas=(r,g,b)=>r<89&&r>22&&r-g<19;
 const hide=(r,g,b)=>r>b+3&&r-g<31&&r<155&&r>23;
 return {
  thigh:island('body-1',[[[179,347],[227,345],[232,384],[221,465],[187,465],[182,414]],
   [[248,348],[291,348],[296,425],[288,467],[254,466]]],canvas),
  knee:island('body-1',[[[171,476],[221,476],[220,535],[191,549],[170,537]],
   [[257,478],[305,478],[311,532],[285,548],[258,540]]],canvas),
  shin:island('body-1',[box(168,557,207,598),box(265,559,307,608)],canvas),
  folded:island('rear-1',[[[282,1128],[347,1110],[362,1175],[353,1209],[286,1204],[273,1180]]],canvas),
  seat:island('rear-1',[[[254,652],[323,648],[330,689],[294,703],[259,695]]],canvas),
  rearLeg:island('rear-1',[[[175,748],[228,763],[207,877],[192,1014],[199,1116],[119,1116],[116,1032],[131,923]]],canvas),
  fibre:island('rear-2',[[[349,969],[401,970],[417,1071],[402,1134],[358,1115]]],canvas),
  cargo:island('rear-1',[box(332,785,374,866)],canvas),
  strap:island('rear-1',[[[331,734],[368,734],[381,772],[344,769]]],canvas),
  stud:island('rear-2',[box(201,756,210,770)]),
  leather:island('rear-1',[[[293,1222],[354,1225],[353,1275],[297,1274]]],hide),
  heel:island('rear-1',[[[295,1294],[349,1282],[364,1321],[352,1328],[292,1326]]],hide),
  toe:island('body-1',[[[163,682],[181,678],[196,683],[197,692],[164,691]],
   [[280,686],[296,678],[311,684],[316,692],[282,691]]],hide),
  tongue:island('body-1',[box(178,620,196,632),box(281,622,296,632)],hide),
  side:island('body-3',[[[142,648],[158,633],[172,657],[180,678],[153,684],[139,664]]],hide),
  lace:island('body-1',[box(177,640,193,663),box(283,640,296,661)],hide),
  sole:island('rear-1',[box(288,1339,347,1358)],hide),
  welt:island('rear-1',[box(290,1334,350,1338)],hide)
 };
}

export function dyeLookoutLower(parts,pix,ids,xyz,depth,w,h,sheets,views){
 const maps=sheets.lookoutLower??=lowerSwatches(sheets,views);
 const {floor,abs,sin,max,atan2}=Math;
 const noise=(x,y,z)=>{
  const a=sin(73.157*x+23.58*y+36.28*z)*7451;
  return a-floor(a)-.5;
 };
 const tile=(x,r)=>abs(x-2*r*floor(.5+x/(2*r)));
 const a=[],b=[],c=[];
 const grain=(u,v)=>{
  pigmentAt(maps.fibre,u,v,c);
  const middle=c[0];
  pigmentAt(maps.fibre,u+1.44,v+1.87,c);
  return middle-c[0];
 };
 const get=(id,u,v)=>pigmentAt(maps[id],u,v,a);
 const mix=(id,u,v,t)=>{
  const q=pigmentAt(maps[id],u,v,b),f=t*clamp(1-q/7);
  for(let j=0;j<3;j++)a[j]+=(b[j]-a[j])*f;
 };
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const m=parts[ids[i]],k=4*i;
  if(m.layer==='blue'){
   pix[k]=65;pix[k+1]=154;pix[k+2]=218;
   continue;
  }
  if(m.layer!=='boots'&&m.layer!=='trousers')continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],r=abs(x);
  const kind=m.kind,sun=pix[k]/128;
  const dust=noise(floor(1.2*x),floor(1.2*y),floor(1.2*z));
  const fleck=noise(x,y,z),u=.51*x+.43*z,v=.78*y-.15*x-.07*z;
  let gain=.53+.57*sun,scratch=7*fleck+5*dust;
  if(m.layer==='trousers'){
   const angle=atan2(z+53-64*clamp((y-391)/172),r-126+32*clamp((y-400)/210));
   const weave=grain(363+tile(49*angle+.11*y,35),993+tile(.83*y-.16*x,95));
   scratch+=weave*.49+dust*3;
   const side=clamp((r-123)/51),fx=239.6-.401*x,fy=711-.402*y;
   get('fibre',362+tile(38*angle,36),983+tile(.74*y+.09*z,121));
   mix('fibre',363+tile(46*angle+.13*y,33),986+tile(.91*y+.13*x,111),.46);
   if(kind==='canvas'||kind==='knee'){
    if(y>584)mix('thigh',fx,fy,.8*clamp(z/63));
    if(kind==='knee'){
     mix('knee',fx,fy,.77*clamp(z/46));
     gain*=1.04+.064*clamp(z/60);
    }
    if(y<479)mix('shin',fx,fy,.85*clamp((z+38)/54));
    if(y<287)mix('folded',293+tile(u,47),1146+tile(v,52),.84*clamp((287-y)/45));
    if(z<0)mix('rearLeg',145+tile(.74*x+.1*y,45),1120-(y-294)*.72,clamp(-z/87)*.76);
    if(y>705)gain*=1-.31*clamp((y-837)/77)-.16*side;
    gain*=1-.31*clamp((58-r)/49)*clamp((y-508)/84);
    if(kind==='canvas'&&y>587&&y<821)gain*=1-.28*clamp((r-122)/39)*clamp((821-y)/22)*clamp((y-587)/34);
    if(y<221)gain*=.82+.18*clamp((y-177)/44);
    const seam=clamp((y-241)/56)*clamp((676-y)/84);
    const fray=clamp(.48+.71*sin(.35*x+.24*z+.58*y)+dust);
    if(kind==='knee'){
     scratch+=fray*6;
     gain*=.97+.08*sin(.091*y+.053*x+.037*z);
    }
    gain*=1-.21*clamp((45-r)/32)*clamp((832-y)/77)*clamp((y-678)/51);
    const wrinkle=clamp(1-abs(y-795)/64)*clamp(1-abs(r-85)/61);
    gain*=1+wrinkle*.22*sin(.119*y-.058*r+.51*sin(.062*x));
    gain*=1-.2*clamp((r-113)/49)*clamp((780-y)/26)*clamp((y-557)/47);
    gain*=1-.15*seam*clamp((r-157)/29);
    scratch+=2*dust;
   }else if(kind==='seat'){
    get('seat',264+tile(u,53),653+tile(v,34));gain*=.81;
   }else if(kind==='cargo'||kind==='cargoFold'){
    get('cargo',335+tile(.45*z+.33*x,36),790+tile(.52*y+.12*z,68));
    gain*=.92+.06*sin(z*.159+.009*y);
    if(kind==='cargoFold')gain*=.73;
    if(y>725)gain*=1-.44*clamp((y-725)/26);
   }else if(kind==='flapCargo'||kind==='facing'){
    get('strap',343+tile(.56*z+.18*x,25),739+tile(v,25));
    gain*=kind==='facing'?.57:.94;
    if(kind==='flapCargo')scratch+=clamp(1-abs(y-741)/8)*(.7+dust)*14;
   }else if(kind==='snap'){
    get('stud',202+tile(.88*x+.7*z,7),758+tile(.43*y,9));gain*=1.16+.4*sun;
   }else if(kind==='denimEdge')gain*=.71;
   else if(kind==='denimThread'){
    gain*=1.52+.44*sin(y*1.09+x*.94+z*.68);
    scratch+=m.name.startsWith('Waist')?-9:4;
    if(y>557&&y<608)gain*=.72;
   }
   else gain*=.52;
  }else{
   const heel=clamp((-z-34)/45),toe=clamp((z-80)/49);
   const wear=clamp(.66+.31*sin(.1*z+.73*sin(.16*x))+.19*sin(.15*x-.076*y)+.28*dust);
   get('leather',301+tile(.82*x+.13*z,46),1226+tile(v,42));
   mix('leather',304+tile(.33*x-.84*z,39),1231+tile(.73*y-.08*z,35),.64);
   const angle=atan2(z+44,r-131);
   scratch+=.54*grain(363+tile(47*angle+.27*y,33),988+tile(.89*y-.27*x,97));
   if(kind==='outsole'||kind==='heel'||kind==='lug'||kind==='weltBoot'){
    get('sole',292+tile(.55*z+.37*x,49),1340+tile(.91*y-.042*z,16));
    if(kind==='weltBoot'){
     get('welt',294+tile(.47*x+.53*z,54),1334+tile(.45*y,3));
     gain*=1.03;
    }else{
     gain*=kind==='lug'?.73:kind==='heel'?.99:.94;
     if(y<4)gain*=.69;
     if(kind==='heel')gain*=.89;
     if(kind==='outsole')gain*=.86;
     mix('sole',294+tile(.52*x-.62*z,46),1343+tile(.59*x+.29*z,12),.39);
    }
    scratch+=8*dust+5*fleck+5*wear;
   }else if(kind==='toecap'){
    get('toe',166+tile(.4*x+.091*z,26),681+tile(.24*y+.11*z,9));
    mix('leather',307+tile(.8*x-.17*y,31),1234+tile(v,29),.69-.44*toe);
    gain*=.66+.22*toe+.089*wear;
    const scuff=clamp(.47+.28*sin(x*.146+z*.113)+.71*fleck+.28*wear);
    scratch+=14*dust+9*wear+toe*scuff*21;
   }else if(kind==='heelLeather'){
    get('heel',298+tile(.69*x+.52*z,48),1289+tile(.55*y,34));
    gain*=.8;
    scratch+=9*dust+7*wear;
   }else if(kind==='quarter'||kind==='hide'||kind==='strap'){
    mix('side',145+tile(.38*z+.23*x,17),647+tile(.56*y-.18*z,22),.44*clamp((147-y)/58)*(1-heel));
    gain*=kind==='strap'?1.06:.9;
    scratch+=4*wear+11*dust;
   }else if(kind==='tongue'){
    get('tongue',179+tile(.44*x,15),621+tile(.27*y,9));gain*=.81;
   }else if(kind==='eyelet'){
    get('stud',202+tile(.79*x+.51*z,7),757+tile(y*.53,11));
    gain*=.51+.94*sun;
    scratch+=15*max(0,sun-.84);
   }else if(kind==='lace'){
    get('lace',179+tile(.61*x+.14*z,12),641+tile(v,19));
    gain*=.91+.49*sun+.11*sin(.67*x+.41*z+.93*y);
   }else if(kind==='shoeEdge')gain*=.69;
   else if(kind==='shoeThread')gain*=1.64+.48*sin(y*1.61+x*1.43+z*.89);
   else gain*=.58;
   if(kind==='hide'||kind==='quarter'||kind==='heelLeather'){
    const high=clamp(1-abs(y-43)/26);
    const abrasion=clamp((wear-.34)*1.52+fleck*.65);
    scratch+=high*abrasion*(15+17*dust);
   }
   gain*=1-.24*clamp((y-147)/58);
  }
  for(let c=0;c<3;c++)pix[k+c]=a[c]*gain+scratch;
 }
}
