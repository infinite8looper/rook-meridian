import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {dyeCoat} from './patient-coat-pigment.mjs';
const {abs,sin,cos,floor,min,max}=Math;
const clamp=t=>max(0,min(1,t));
const reflect=(x,n)=>abs(x-2*n*floor(.5+x/(2*n)));
const grit=(x,y,z)=>{
 const n=sin(17.62*x+103.1*y+69.86*z)*17149;
 return n-floor(n)-.5;
};
export function lowerSwatches(sheets,views){
 const cloth=(r,g,b)=>r>23&&r<121&&r>=b+1&&r-g<22;
 const leather=(r,g,b)=>r>20&&r<175&&r>=b+3;
 const cut=(id,paths,test=cloth)=>pigmentIsland(sheets[id.split('-')[0]],views[id].cell,paths,[],test);
 return {
  front:cut('body-1',[[[100,473],[164,474],[163,530],[142,619],[141,763],[96,768],[90,690],[96,618],[89,578]],
   [[181,476],[240,473],[252,571],[249,606],[252,659],[254,755],[203,768],[198,613]]],(r,g,b,x,y)=>cloth(r,g,b)&&!(x>221&&x<251&&y>594&&y<617)),
  side:cut('body-3',[[[81,474],[107,477],[133,533],[153,540],[155,603],[135,692],
   [119,775],[70,773],[67,739],[72,653],[84,594]]]),
  back:cut('body-4',[[[68,490],[143,491],[135,570],[119,650],[119,769],[65,760],[72,639]],
   [[161,495],[230,494],[228,632],[236,733],[228,773],[182,769],[180,631]]]),
  grain:cut('rear-1',[[[278,787],[374,770],[369,1108],[368,1235],[286,1237],[280,1105],[296,999]]]),
  folds:cut('rear-2',[[[172,1178],[242,1178],[225,1292],[151,1289],[155,1250]],
   [[331,1178],[409,1176],[405,1287],[340,1288]]]),
  patch:cut('rear-1',[[[250,732],[335,733],[334,750],[301,768],[251,751]]]),
  cuff:cut('rear-2',[[[150,1291],[231,1296],[232,1314],[159,1311]]]),
  seam:cut('rear-2',[[[149,845],[160,845],[151,967],[142,972]]]),
  vamp:cut('body-3',[[[76,819],[112,816],[143,828],[168,833],[173,844],[117,842],[77,835]]],leather),
  quarter:cut('rear-1',[[[326,1325],[374,1316],[390,1339],[361,1350],[333,1349]]],leather),
  toe:cut('body-3',[[[154,834],[172,829],[180,837],[181,845],[153,845]]],leather),
  heel:cut('rear-1',[[[132,1315],[191,1316],[196,1347],[126,1344]],[[296,1324],[339,1320],[354,1349],[295,1348]]],leather),
  cap:cut('rear-2',[[[79,1336],[113,1331],[123,1357],[76,1354]]],leather),
  welt:cut('rear-1',[[[291,1354],[357,1357],[355,1367],[291,1367]],[[372,1363],[435,1364],[436,1371],[372,1371]]],leather),
  laces:cut('rear-1',[[[379,1316],[391,1309],[412,1336],[390,1333]]],leather),
  metal:cut('body-1',[[[173,371],[179,371],[179,377],[173,377]]],leather)
 };
}
export function dyeLower(parts,pixels,ids,xyz,depth,w,h,sheets,views){
 const maps=sheets.patientLower??=lowerSwatches(sheets,views);
 const lower=m=>m.layer==='trousers'||m.layer==='boots';
 // The existing coat pigment sees only its own materials.
 dyeCoat(parts.map(m=>lower(m)?{kind:'body'}:m),pixels,ids,xyz,depth,w,h,sheets,views);
 const a=[],b=[];
 const paint=(name,u,v)=>pigmentAt(maps[name],u,v,a);
 const mix=(name,u,v,f)=>{
  const d=pigmentAt(maps[name],u,v,b),t=clamp(f)*(1-clamp((d-4)/14));
  for(let c=0;c<3;c++)a[c]+=t*(b[c]-a[c]);
 };
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const m=parts[ids[i]];
  if(!lower(m))continue;
  const x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],r=abs(x),kind=m.kind;
  const index=i*4;
  const fine=grit(x,y,z),rough=grit(floor(x*.72),floor(y*.72),floor(z*.72));
  let light=.62+.41*pixels[index]/128,wear=5*fine+6*rough;
  const dash=sin(.91*y+.86*x+.82*z);
  if(kind==='reverse') {
   paint('side',110,549);light=.4;
  }else if(m.layer==='trousers'){
   const row=861-.487*y;
   const rx=277+reflect(.76*x+.53*z-60,86),ry=780+reflect(565-.79*y+.137*x,434);
   paint('grain',rx,ry);
   const centre=-59+74*clamp((y-365)/375);
   const f=clamp(.5+(z-centre)/84);
   if(kind==='denim'||kind==='facingDenim'){
    const axis=clamp(1-abs(z-centre)/57);
    mix('front',174-.49*x,row,.79*f);
    mix('back',151+.49*x,row,.71*(1-f));
    mix('side',127+.488*z,row,.58*axis);
    mix('folds',x>0?208+.5*(x-128)+.28*z:371+.54*(x+120)+.21*z,1380-.785*y,.81*clamp((244-y)/87));
    wear-=9*clamp((y-769)/64);
    const backFold=.093*y-.063*r+.3*Math.sign(x);
    wear+=clamp(1-abs(y-772)/91)*(1-f)*11*sin(backFold);
    const aFold=.127*y-.034*x+.021*z;
    wear+=clamp(1-abs(y-162)/71)*10*sin(aFold+1.1*cos(.046*x));
    wear+=clamp(1-abs(y-439)/56)*7.4*cos(.084*y+.053*x+.068*z);
    wear+=clamp((r-151)/23)*3.6;
    const rolled=clamp(1-abs(y-153)/44);
    wear+=rolled*(8.8*sin(.126*y+.053*z+.043*x)-6.4*cos(.091*y-.036*x));
    wear+=clamp(1-abs(y-655)/113)*4.5*sin(.032*y+.017*z);
    const aged=clamp((r-118)/60)*clamp((y-146)/40);
    wear+=aged*clamp(1-abs(.48*r+.07*z-83+4*cos(.04*y))/1.5)*12;
    mix('grain',rx,ry,.14);
    wear+=9*clamp(1-abs(y-553)/113)*f;
    wear+=3.4*sin(.041*y+.05*z+.017*x)*sin(.046*x+.033*y);
    if(kind==='facingDenim')wear-=5;
   }else if(kind==='seatPatch'){
    mix('patch',253+.78*(r-55),767-.44*(y-774),.78);
    wear-=8*clamp((y-799)/27);
   }else if(kind==='trouserBand'){
    mix('cuff',154+reflect(.71*x+.54*z,74),1294+reflect(.62*y-.15*z,14),.85);
    wear+=6;
   }else if(kind==='fastener'){
    paint('metal',174+reflect(x*.28,4),372+reflect(y*.3,4));wear+=19;
   }else if(kind==='rip')light=.2;
   else{
    mix('seam',147+reflect(1.03*x+.61*z,9),966-reflect(y+x,116),.57);
    wear+=kind==='piping'?-4:kind==='fray'?52:dash>-.12?38:2;
   }
  }else{
   const dx=r-126-.157*(z+60),e=abs(dx),scuff=sin(.22*x+.17*z+sin(y*.39));
   paint('vamp',86+reflect(.46*z-.24*x,61),827+reflect(.54*y+.16*z+.05*x,12));
   wear+=6*rough+9*fine;
   if(kind==='tread'||kind==='heel'||kind==='heelBlock'||kind==='rubber'||kind==='weltBoot'){
    paint('welt',292+reflect(.73*z+.75*x,61),1356+reflect(.74*y-.067*x,9));
    light*=kind==='weltBoot'?1.18:kind==='rubber'?.74:kind==='heelBlock'?.76:.51;
    wear+=(kind==='heel'?9:0)+6*scuff;
    if(kind==='heel'||kind==='tread')wear-=9;
    if(kind==='heelBlock')wear+=8*rough;
    if(kind==='rubber')wear+=clamp(1-abs(y-13)/6)*11;
    if(kind==='weltBoot')wear-=3+clamp(1-abs(y-18)/1.2)*13;
   }else if(kind==='counter'||kind==='hide'||kind==='quarter'||kind==='cap'||kind==='tongue'){
    mix('heel',133+reflect(.57*dx+.25*z,56),1344-reflect(.55*y-.16*x,26),clamp((-z+36)/112));
    mix('cap',82+reflect(.51*x+.5*z,31),1350-reflect(.62*y+.05*z,13),clamp((z-37)/51));
    light*=.89;
    if(kind==='quarter'){
     mix('quarter',333+reflect(.71*z+.41*x,42),1324+reflect(.67*y+.039*z,15),.71);
     wear-=7;
     wear+=clamp((51-y)/24)*12;
    }
    if(kind==='cap'){
     mix('toe',155+reflect(.51*x+.19*z,18),834+reflect(.68*y+.05*x,10),.48);
     wear-=5;
    }
    if(kind==='counter'){
     wear-=8;
     wear+=clamp((40-y)/19)*23;
    }
    if(kind==='hide')wear-=8;
    if(kind==='cap')wear+=9*clamp((y-26)/21)-3;
    if(y<34)wear+=9*clamp((z-91)/41);
    if(kind==='tongue')wear-=19;
    if(kind==='cap')wear-=6;
    wear+=max(0,scuff-.58)*clamp((e+abs(z)-53)/69)*33;
    wear+=max(0,1-abs(y-26)/11)*11;
    wear-=28*clamp((y-68-.16*z)/25);
   }else{
    paint('laces',383+reflect(1.15*x+.73*z,11),1319+reflect(y*.7,8));
    wear+=kind==='bootThread'?dash>0?35:6:kind==='grommet'?21:kind==='lace'?5+9*sin(1.63*x+.94*y):-20;
    if(kind==='grommet'){
     const mid=m.vertices[0],cx=(mid[0]+m.vertices[9][0])/2,cy=(mid[1]+m.vertices[9][1])/2;
     wear+=abs(x-cx)<2.7&&abs(y-cy)<2.6?-32:7;
    }
    if(kind==='lace')wear+=6*sin(2.4*x+1.1*y)+8*clamp((89-y)/11);
   }
  }
  for(let j=0;j<3;j++)pixels[index+j]=a[j]*light+wear*(1-.17*j);
 }
}
