import {project} from './reference-tailor.mjs';
import {bell,clamp} from './medic-lower.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

// The larger rear sheet resolves the plain weave, stone cargo pleats,
// double welt, scuffed counters and the stay running up each shaft.
export function lowerSwatches(sheets,views){
 const box=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]];
 const cut=(id,loops,filter,holes=[])=>pigmentIsland(sheets[id.split('-')[0]],views[id].cell,loops,holes,filter);
 const green=(r,g,b)=>g>b+6&&r<g+12&&r>27&&r<149;
 const stone=(r,g,b)=>r>b+19&&r>60&&r>g+6&&r<205;
 const leather=(r,g,b)=>r<91&&r>12&&r<b+16;
 const maps={
  front:cut('body-1',[[[193,316],[246,316],[245,393],[232,468],[198,467],[196,380]],
   [[256,316],[306,316],[304,401],[307,466],[269,467],[257,387]]],green),
  seat:cut('rear-1',[[[192,586],[355,587],[362,710],[348,859],[297,864],[269,699],[237,764],[179,802],[182,686]]],green,
   [box(174,581,219,689),box(265,581,361,690)]),
  rearPocket:cut('rear-1',[[[268,589],[354,591],[353,667],[317,682],[278,672]]],green),
  leg:cut('rear-1',[[[284,885],[378,881],[392,984],[412,1055],[397,1165],[324,1168],[307,1045]]],green,[box(285,1023,421,1057)]),
  cuff:cut('rear-1',[[[329,1163],[395,1162],[398,1171],[328,1173]]],green),
  grain:cut('rear-2',[[[164,899],[249,891],[235,1024],[153,1023]]],green),
  knee:cut('body-1',[[[186,475],[228,474],[216,547],[177,548],[184,517]],
   [[274,475],[314,474],[326,545],[285,546]]],stone),
  cargo:cut('rear-2',[[[118,778],[176,772],[179,869],[124,869]]],stone),
  flap:cut('rear-1',[[[354,720],[416,724],[418,762],[361,753]]],stone),
  shaft:cut('rear-1',[[[330,1182],[398,1180],[399,1257],[419,1287],[376,1316],[326,1272]]],leather),
  toe:cut('rear-1',[[[421,1315],[457,1309],[475,1317],[473,1333],[427,1336]]],leather),
  heel:cut('rear-2',[[[328,1299],[390,1285],[401,1330],[330,1331]]],leather),
  sole:cut('rear-1',[[[324,1336],[408,1341],[471,1336],[472,1347],[325,1349]]],leather),
  grip:cut('rear-1',[box(324,1350,396,1363),box(431,1348,470,1358)],r=>r<65),
  lace:cut('body-1',[box(181,617,195,676)],leather),
  eye:cut('body-3',[[[175,620],[179,621],[181,650],[199,671],[193,677],[174,657]]],r=>r>47&&r<123)
 };
 for(const map of Object.values(maps)){
  const {rgb,distance,count}=map,mean=[0,0,0];
  for(let i=0;i<distance.length;i++)if(!distance[i])for(let c=0;c<3;c++)mean[c]+=rgb[3*i+c];
  map.mean=mean.map(v=>v/count);
 }
 return maps;
}

export function dyeMedicLower(parts,rgba,ids,xyz,depth,width,height,sheets,views){
 const maps=sheets.medicLower??=lowerSwatches(sheets,views);
 const {abs,sin,cos,atan2,max,min,floor}=Math;
 const tile=(x,r)=>abs(x-2*r*floor(.5+x/(r*2)));
 const a=[],b=[],p=[];
 function sample(id,u,v,w){
  const map=maps[id];
  const d=pigmentAt(map,u,v,a);
  const keep=(1-w)*clamp(1-d/9);
  for(let j=0;j<3;j++)a[j]=keep*a[j]+(1-keep)*map.mean[j];
 }
 function add(id,cam,x,y,z,w){
  if(w<=0)return;
  const [u,v]=project(views[cam],[x,y,z]),d=pigmentAt(maps[id],u-.5,v-.5,b);
  for(let j=0;j<3;j++)a[j]+=w*clamp(1-d/7)*(b[j]-a[j]);
 }
 function weave(u,v){
  pigmentAt(maps.grain,u,v,p);const c=p[0];
  pigmentAt(maps.grain,u+1.29,v-1.53,p);const d=p[0];
  pigmentAt(maps.grain,u-1.29,v+1.53,p);
  return max(-12,min(12,c-.5*(p[0]+d)));
 }
 for(let q=0;q<depth.length;q++){
  if(!depth[q])continue;
  const m=parts[ids[q]],k=q*4;
  if(m.layer==='blue'){
   rgba[k]=65;rgba[k+1]=154;rgba[k+2]=218;continue;
  }
  if(m.layer!=='trousers'&&m.layer!=='boots')continue;
  const {kind}=m,x=xyz[3*q],y=xyz[3*q+1],z=xyz[3*q+2],r=abs(x),light=rgba[k]/128;
  const value=sin(13.262*x+31.745*y+91.21*z)*39864,noise=value-floor(value)-.5;
  const g=weave(169+tile(.68*x+.54*z+.24*y,51),909+tile(.75*y+.17*z+.037*x,99));
  let gain=.664+.384*light,wear=.7*g+noise*10;
  if(m.layer==='trousers'){
   if(kind==='drill'){
    if(y<250){
     const yaw=atan2(z+41,r-146);
     sample('cuff',331+tile(yaw*23,61),1164+tile(.308*y,6),.62);
     gain*=.94+.085*sin(yaw*39+.09*y);
    }else{
     sample('grain',165+tile(.48*x+.595*z+.077*y,57),906+tile(.57*y+.27*x,104),.67);
     add('seat','rear-1',r,y,z,.62*clamp(-z/58)*clamp((y-654)/118));
     add('leg','rear-1',r,y,z,.69*clamp((24-z)/124)*clamp((660-y)/81));
     add('front','body-1',x,y,z,.72*clamp((z+26)/98)*clamp((y-583)/89));
     gain*=1+.109*bell(y-752,85)*sin(.091*y+.071*x+.033*z)-.25*bell(y-611,9)*clamp((r-129)/39);
     gain*=1-.112*bell(y-586,5)-.151*bell(y-368,4);
     gain*=1+.136*bell(y-480,76)*clamp(-z/48)*sin(.113*y+.072*r+.047*z);
     gain*=1+.137*bell(y-751,82)*clamp(-z/65)*sin(.083*y+.078*r+.034*z);
     gain*=1+.203*bell(y-276,49)*sin(.146*y+.037*x+.027*z)+.042*cos(.052*y+.074*x+sin(.051*z));
     gain*=1-.42*clamp((y-946)/36)-.28*bell(x,23)*bell(y-823,79);
     gain*=1-.18*bell(y-583,9)*clamp(z/48);
    }
   }else if(kind==='seat'){
    sample('rearPocket',281+tile(.665*r+.31*z,64),595+tile(.59*y,66),.52);
    gain*=1-.19*bell(y-955,4)-.37*clamp((y-948)/29);
   }else if(kind==='knee'){
    sample('knee',186+tile(x*.56+z*.257,29),476+tile(y*.51,64),.55);
    add('knee','body-1',x,y,z,.66*clamp((z+17)/69));
    gain*=1+.15*sin(.079*y+.072*r+.048*z);
   }else if(kind==='flap'){
    sample('flap',387+.29*(18-z),722+(.48*(810-y)),.38);
    gain*=1.013-.23*bell(y-755,4)-.17*bell(y-813,4);
   }else if(kind==='pouch'||kind==='hip'){
    sample('cargo',127+tile(.52*z+.14*x,46),783+tile(.55*y,79),.34);
    gain*=1-.53*bell(y-747,13)-.16*bell(z-25,4);
    if(kind==='hip')gain*=.92;
   }else{
    const cream=/^(Cargo|Flap|Knee (?!seam)|Hip)/.test(m.name);
    if(cream)sample('cargo',131+tile(.65*x+.44*z,39),781+tile(.55*y,76),.46);
    else sample('leg',311+tile(.63*x+.32*z,60),891+tile(.62*y,218),.61);
    gain*=kind==='thread'?1.245+.33*cos(1.41*y+.94*x+.65*z):.37+.3*light;
    if(kind==='reverse')gain*=.52;
   }
  }else{
   const d=r-(153+.135*(z+60));
   gain=.434+.659*light;
   wear=.32*g+noise*9;
   if(['heel','weltSole','edgeSole','lug'].includes(kind)){
    if(kind==='lug')sample('grip',328+tile(.55*x+.43*z,59),1352+tile(y*.66,9),.36);
    else sample('sole',328+tile(.59*z+.21*x,129),1341+tile(y*.48,5),.42);
    gain*=kind==='edgeSole'?1.375:kind==='heel'?.92:kind==='lug'?.55:.94;
    wear+=10*bell(y-29,1.54)-10*bell(y-13,3.1)*bell(z+19,19)+5*bell(y-11,1.28);
   }else if(kind==='lace'||kind==='eye'){
    if(kind==='eye')sample('eye',175+tile(.46*x,5),629+tile(.53*y,23),.36);
    else sample('lace',182+tile(.46*d,11),621+tile(.61*y,49),.42);
    gain*=kind==='eye'?1.28:1.03;
    wear+=kind==='eye'?76*max(0,light-.73):5.4*sin(3.46*y+2.1*x);
   }else{
    if(kind==='counter')sample('heel',336+tile(.51*x+.54*z,52),1304+tile(.57*y,24),.42);
    else if(kind==='toe')sample('toe',431+tile(.537*d+.115*z,37),1316+tile(.395*y+.167*x,16),.35);
    else sample('shaft',336+tile(.48*z+.52*x,55),1188+tile(.55*y,78),.63);
    if(kind==='toe')gain*=.915;
    if(kind==='shoeThread')gain*=1.637+.48*sin(1.6*y+.77*x+.95*z);
    if(kind==='shoeEdge')gain*=.7;
    if(kind==='tongue')gain*=.62;
    if(kind==='reverse')gain*=.43;
    wear+=18*max(0,light-.9)+2.3*sin(.116*y+.15*z+.066*x);
    wear+=bell(y-61,14)*bell(z-131,32)*(10+22*noise+5*cos(.212*d));
    wear+=10*bell(y-141,31)*sin(.184*y+1.4*sin(.078*z+.082*d));
    wear+=12.9*bell(y-89,10)*bell(z+74,43)-9*bell(y-33,2.78);
    gain*=1-.34*clamp((y-201)/35);
   }
  }
  for(let i=0;i<3;i++)rgba[k+i]=gain*a[i]+wear;
 }
}
