// All maps use the orderly's own six 512-square portrait paintings.
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {strandAxes,strandLight} from './cast-strands.mjs';
import {orderlyEdge} from './orderly-hair.mjs';
import {patternRow} from './cast-pattern.mjs';
import {resolveCoverage} from './hair-coverage.mjs';

export const orderlyColors={skin:'#858585',eye:'#99847c',limbus:'#241810',iris:'#593517',
 irisCore:'#392417',pupil:'#140f0f',mouth:'#361512',wool:'#3a312d',coil:'#2c2422',
 silver:'#7e7673',brow:'#322420',lash:'#231914',stubble:'#332825'};

export function orderlyMaps(sheet,views){
 const skin=(r,g,b)=>r>g+13&&g>b+3;
 const crop=(i,loop,test=skin,holes=[])=>pigmentIsland(sheet,views['face-'+i].cell,[loop],holes,test);
 const warm=(r,g,b)=>r>g+5&&r>b+10;
 const dark=(r,g,b)=>r<111&&r-g<21&&g-b<16;
 const lips=[[214,300],[241,286],[258,280],[266,282],[275,280],[292,286],[315,300],[293,311],[268,316],[248,314],[235,310]];
 const front=crop(1,[[158,153],[172,110],[201,79],[230,65],[275,69],[317,64],[345,87],[369,129],
  [375,178],[371,233],[354,278],[334,282],[307,260],[287,256],[268,258],[248,255],[220,264],
  [194,280],[169,271],[152,217]],warm,[
  [[177,188],[196,178],[212,176],[226,179],[241,193],[214,195],[196,193]],
  [[288,193],[304,180],[318,176],[336,179],[354,188],[337,194],[318,195]],
  [[161,174],[175,153],[196,146],[227,149],[252,157],[248,171],[201,162]],
  [[282,170],[286,154],[320,146],[350,149],[370,173],[325,162]]
 ]);
 const sides=[
  crop(3,[[268,166],[290,144],[312,114],[341,103],[368,114],[387,142],[344,165],
   [328,189],[372,204],[388,222],[362,258],[348,276],[313,264],[279,246],[271,211]]),
  crop(5,[[130,138],[148,112],[182,102],[213,133],[236,151],[244,204],[225,241],[205,256],
   [161,271],[122,242],[125,205],[168,195],[189,182],[174,164]])
 ];
 const noseWing=[
  crop(3,[[383,245],[389,230],[402,220],[414,225],[425,233],[429,245],[425,252],[404,259],[389,256]],warm),
  crop(5,[[84,239],[94,228],[105,220],[120,218],[134,231],[129,253],[112,258],[93,255],[85,248]],warm)
 ];
 const ears=[
  crop(3,[[165,205],[170,187],[185,177],[198,177],[218,187],[232,201],[233,257],[229,270],
   [219,273],[196,264],[176,244],[168,225]],warm),
  crop(5,[[283,245],[291,208],[303,188],[321,175],[335,177],[349,188],[350,209],[345,229],
   [331,251],[308,266],[291,269],[284,264]],warm)
 ];
 const throat=crop(1,[[166,337],[204,372],[236,386],[284,387],[322,377],[357,335],[359,389],
  [339,411],[272,458],[189,410],[167,395]],warm);
 const nape=crop(4,[[170,332],[189,328],[226,322],[282,316],[336,323],[353,334],[352,355],[275,345],[207,349],[171,353]]);
 const neck=[
  crop(3,[[153,313],[188,274],[223,283],[248,273],[278,326],[316,382],[303,422],[231,385],[155,351]]),
  crop(5,[[197,391],[231,331],[267,284],[293,280],[322,273],[359,314],[358,348],[283,377],[217,414]])
 ];
 const lip=crop(1,lips,(r,g,b)=>r>g+6&&g<b+15);
 const brow=crop(1,[[175,162],[193,153],[221,154],[240,161],[237,165],[193,160]],(r,g,b)=>r<85&&r-g<27);
 const beard=crop(1,[[215,360],[228,348],[266,354],[308,344],[316,364],[285,377],[247,377]],(r,g,b)=>r<88&&r-g<21);
 const iris=crop(1,[[200,183],[217,182],[215,188],[210,192],[204,190]],(r,g,b)=>r-g>7&&r<115);
 const scalp=[
  [[139,126],[151,85],[194,43],[229,22],[262,16],[297,22],[336,42],[372,86],[382,140],[362,95],[318,58],[277,54],[239,52],[197,54],[161,83]],
  [[97,139],[113,83],[152,44],[203,22],[244,15],[290,22],[324,37],[336,48],[253,35],[201,53],[182,97],[164,143],[146,181],[130,173],[100,181]],
  [[68,166],[73,121],[101,71],[140,39],[193,20],[239,15],[293,28],[335,53],[279,38],[241,46],[247,108],
   [236,159],[218,176],[184,170],[159,188],[154,222],[167,263],[143,290],[119,284],[87,223]],
  [[139,136],[155,86],[193,45],[228,27],[266,19],[309,29],[334,50],[364,85],[381,134],[374,191],
   [347,247],[328,287],[289,294],[258,299],[222,293],[195,306],[171,263],[149,201]],
  [[305,14],[347,25],[386,47],[423,92],[439,143],[433,191],[409,242],[392,281],[368,286],[348,244],[358,204],
   [344,170],[306,173],[267,148],[248,92],[257,41],[227,34],[177,52],[205,32],[256,18]],
  [[179,50],[218,23],[261,14],[304,21],[344,43],[380,82],[401,124],[402,172],[374,175],[350,198],
   [330,151],[318,92],[303,60],[265,42],[233,44]]
 ].map((p,i)=>crop(i+1,p,dark));
 return {front,sides,noseWing,ears,lip,throat,nape,neck,brow,beard,iris,scalp};
}

export function orderlyUV(v,x,y,z){
 const k=8000/(8000-x*v.sin-z*v.cos),h=v.center-256+v.scale*(z*v.sin-x*v.cos),t=v.scale*(v.level-y);
 return [255.5+k*(h*v.rollCos-t*v.rollSin),255.5+k*(t*v.rollCos+h*v.rollSin)];
}

export function orderlySkinTone(maps,views,x,y,z,light,out,brows,beard){
 const {abs,max,min,sin,cos,exp,floor}=Math;
 const ramp=(v,a,b)=>{const t=max(0,min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
 const bell=(d,w)=>exp(-((d/w)**2));
 const fold=(u,n)=>abs(u-2*n*floor(u/(2*n)+.5));
 const [f,g]=orderlyUV(views['face-1'],x,y,z);
 const side=x<0?1:0,a=abs(x+1.53);
 const [u,v]=orderlyUV(views[side?'face-5':'face-3'],x,y,z);
 const [b,h]=orderlyUV(views['face-4'],x,y,z);
 const patch=[];
 const dab=(map,p,q,w,range=20)=>{
  if(w<=0)return;
  const d=pigmentAt(map,p,q,patch);
  const s=w*(1-ramp(d,2,range));
  for(let i=0;i<3;i++)out[i]+=s*(patch[i]-out[i]);
 };
 const wave=1.97*sin(.17*x+.08*z+.11*y);
 // Fallback is a small temple sample, away from hairs and the brow.
 pigmentAt(maps.sides[0],292+fold(x*.97-z*.69+y*.29+wave,29),209+fold(y-x*.41+wave,23),out);
 for(let c=0;c<3;c++)out[c]=.55*out[c]+.45*[140,93,71][c];
 const n=ramp(z,78,31)*ramp(y,1603,1553);
 const behind=ramp(z,2,-49);
 const profile=ramp(z,95,65)*ramp(a,12,36);
 const ear=ramp(a,60,68)*ramp(z,34,17)*ramp(z,-42,-13)*ramp(y,1580,1595)*ramp(y,1654,1642);
 const lip=ramp(a,30,16)*ramp(g,277,285)*ramp(g,322,316)*ramp(z,96,111);
 const nose=bell(a,19)*bell(y-1603,12)*ramp(z,87,112);
 const jaw=ramp(y,1592,1557)*ramp(z,19,71);
 const temple=ramp(y,1663,1703);
 const orbital=bell(a-31,17)*bell(y-1636,11)*ramp(z,50,89);
 const face=ramp(z,44,94)*ramp(y,1539,1571)*ramp(a,70,51);
 dab(maps.sides[side],u,v,profile*ramp(z,29,73),26);
 dab(maps.front,f,g,face,19);
 dab(maps.noseWing[side],u,v,ramp(z,99,117)*bell(y-1603,11.9)*ramp(a,11,18),8);
 dab(maps.throat,f,g,n*ramp(z,-20,14),15);
 dab(maps.neck[side],u,v,n*ramp(a,10,37)*ramp(z,-52,-24),14);
 dab(maps.nape,b,h,behind*n*.48,9);
 dab(maps.lip,266+(f-266)*.98,300+(g-300)*.891,lip,8);
 dab(maps.ears[side],u,v,ear,11);
 const pores=sin(77.48*x-61.36*y+14.86*z)*31722;
 const grain=(pores-floor(pores)-.5)*8.2;
 const taper=1-(.26*behind+.15*temple+.062*n+.19*jaw)*(1-.95*ear);
 const under=bell(y-1530,23)*ramp(z,24,62)*ramp(z,110,63);
 const philtrum=bell(y-1590,6)*bell(a,22)*ramp(z,101,119);
 const trough=bell(y-1629,3.2)*bell(a-31,17)*ramp(z,61,85);
 const arch=bell(y-1654+.0063*(a-33)**2,3.26)*bell(a-31,18)*ramp(z,60,87);
 const fuzz=ramp(z,11,54)*ramp(a,23,36)*ramp(y,1591+.51*(a-37),1562+.78*(a-37));
 const tuft=ramp(z,66,98)*ramp(y,1551,1531);
 const upper=bell(y-1590+.012*a*a,5.51)*ramp(a,36,22)*ramp(z,88,109);
 const around=bell(a-32,6)*ramp(y,1583,1572)*ramp(y,1540,1557)*ramp(z,73,91);
 const patchShade=bell(a,9.45)*bell(y-1558,4)*ramp(z,94,109);
 const shadow=(brows?.37*arch:0)+(beard?.179*fuzz+.52*tuft+.36*upper+.24*around+.34*patchShade:0);
 const bridge=bell(y-1599,6)*bell(a-19,5)*ramp(z,96,111);
 const crease=bell(y-1645+.022*(a-31)**2,1.2)*bell(a-31,16)*ramp(z,56,84);
 const shadowLid=bell(y-1642+.026*(a-31)**2,1.6)*bell(a-31,16)*ramp(z,56,84);
 const shade=(1-shadow)*(.81+.255*light)*taper*(1-.22*under+.014*orbital-.21*philtrum-.044*trough+.023*nose+.073*bridge-.126*crease-.22*shadowLid);
 for(let j=0;j<3;j++)out[j]=out[j]*shade*(1+.058*lip)+grain;
}

export function orderlyEye(mesh,maps,x,y,z,out){
 const {atan2,hypot,exp,sin,min,max,abs}=Math;
 const sat=v=>max(0,min(1,v)),[cx,cy,cz]=mesh.center;
 const dx=x-cx,dy=y-cy+.19,r=hypot(dx,dy),theta=atan2(dy,dx);
 const radial=sin(51*theta+1.5*r)*6+sin(71*theta-2*r)*5;
 const sample=[];
 pigmentAt(maps.iris,208+dx,185-dy,sample);
 const hoop=sat((r-4.5)*1.3),iris=sat((r-5.09)*1.8),pupil=sat((r-2.04)*2.9);
 const upper=sat((dy+1.4+.024*dx*dx-.046*dx*Math.sign(cx))/6.15);
 const lower=sat((-dy-2.79+.013*dx*dx)/2.54);
 const spot=(a,b,w,h)=>exp(-(((dx-a)/w)**2+((dy-b)/h)**2));
 const shine=232*spot(1.87,1.66,.94,.83)+155*spot(.32,1.88,.52,.43)+33*spot(-1.93,-3.8,.54,.19);
 for(let j=0;j<3;j++){
  const base=([71,41,19][j]*.51+.49*sample[j]+radial)*(1-.56*hoop);
  const white=[164,145,132][j]-[47,52,48][j]*sat((abs(dx)-6.4)/5.8);
  const fill=[17,10,8][j]*(1-pupil)+pupil*base;
  out[j]=(fill*(1-iris)+white*iris)*(1-.147*sat((15.7-z+cz)/3.71))*(1-.71*upper**2)*(1-.27*lower)+shine*sat((z-cz-11)/3);
 }
}

export function orderlyFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,on,S,C){
 if(!on||!sheets.face)return;
 const maps=sheets.orderly??=orderlyMaps(sheets.face,views);
 const rgb=[],axes=new Map();
 const brows=meshes.some(m=>m.control==='brows'),beard=meshes.some(m=>m.kind==='stubble');
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const m=meshes[ids[i]],x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],p=i*4;
  if(m.kind==='eye')orderlyEye(m,maps,x,y,z,rgb);
  else if(m.kind==='skin')orderlySkinTone(maps,views,x,y,z,pixels[p]/133,rgb,brows,beard);
  else if(m.layer==='hair')orderlyFibre(m,maps,views,x,y,z,pixels[p]/45,S,C,rgb,axes);
  else continue;
  for(let j=0;j<3;j++)pixels[p+j]=rgb[j];
 }
}
export const orderlyHelpers=[patternRow,orderlyEdge,pigmentIsland,pigmentAt,resolveCoverage,strandAxes,strandLight,orderlyMaps,orderlyUV,orderlyEye,orderlySkinTone,orderlyFibre];

export function orderlyFibre(m,maps,views,x,y,z,l,S,C,out,axes){
 const {floor,abs,max,min,sin,cos,atan2}=Math;
 const fold=(a,b)=>abs(a-2*b*floor(.5+a/(2*b)));
 if(m.kind==='brow'||m.kind==='lash'||m.kind==='stubble'){
  const beard=m.kind==='stubble',q=m.tone;
  if(beard) pigmentAt(maps.beard,230+fold(x*.55+z*1.8,72),355+fold(y+z,14),out);
  else pigmentAt(maps.brow,187+fold(x+y,39),155+fold(z,6),out);
  const gain=m.kind==='lash'?.43:beard?.98:.87;
  for(let j=0;j<3;j++)out[j]*=gain*(.55+.76*q+.065*l);
  return;
 }
 const a=atan2(x-2,z-11)*180/Math.PI;
 const nodes=[4,5,6,1,2,3,4];
 let i=0;
 while(i<5&&a>views['face-'+nodes[i+1]].camera[0])i++;
 const angle=k=>k===0?-180:views['face-'+nodes[k]].camera[0];
 const t=(a-angle(i))/(angle(i+1)-angle(i)),patch=[];
 let w=0;
 out[0]=out[1]=out[2]=0;
 for(const k of [i,i+1]){
  const n=nodes[k],[u,v]=orderlyUV(views['face-'+n],x,y,z);
  const d=pigmentAt(maps.scalp[n-1],u,v,patch);
  const s=(k===i?1-t:t)*max(0,1-d/21);
  for(let j=0;j<3;j++)out[j]+=s*patch[j];
  w+=s;
 }
 pigmentAt(maps.scalp[3],165+fold(1.12*x-.38*z,185),110+fold(y+z,114),patch);
 const thinning=max(0,1-((x-6)**2+(z+47)**2)/1880)*min(1,max(0,(y-1693)/25));
 let gain=.89+.126*l,shine=0;
 if(m.fibre){
  const lobes=[];
  if(!axes.has(m))axes.set(m,strandAxes(m));
  strandLight(axes.get(m),x,y,z,S,C,lobes);
  gain=(.48+.63*m.tone+.11*l);
  shine=(lobes[0]*14+9*lobes[1])*(.42+.67*m.tone+.29*sin(lobes[2]*10));
  if(m.kind==='silver')shine+=22+29*m.tone;
 }
 for(let j=0;j<3;j++){
  const base=out[j]+patch[j]*(1-w);
  out[j]=base*gain+shine+[23,16,14][j]*thinning;
 }
 if(m.kind!=='silver'){
  const p=abs(a),r=180/Math.PI*atan2(Math.hypot((x-2)/72,(z-11)/99),(y-1635)/101);
  const ramp=(u,h,k)=>{const t=max(0,min(1,(u-h)/(k-h)));return t*t*(3-2*t)};
  const cheek=ramp(p,46,60)*ramp(p,100,82);
  const edge=min(orderlyEdge(a),orderlyEdge(a+4)+7,orderlyEdge(a-4)+7);
  // The sharpest change lies immediately behind the ear. Check the
  // transverse falloff as well as the downward gradient at each angle.
  const pinna=ramp(p,137,112)*ramp(p,96,108)*ramp(r,74,107);
  const rear=ramp(p,109,116)*ramp(p,145,120)*ramp(r,84,126);
  const temple=ramp(p,70,82)*ramp(p,97,85)*ramp(r,66,93);
  const burn=ramp(p,65,74)*ramp(p,96,78)*ramp(r,46,89);
  const noise=sin(61*x+23*y+49*z)*71143;
  const blend=min(1,.38*burn+.85*pinna+.28*temple+.39*rear+ramp(r+.6*sin(.72*x+.33*y)+8*(noise-floor(noise)-.5),edge-10-5*cheek,edge+.4));
  if(blend>0){
   const skin=[];
   orderlySkinTone(maps,views,x,y,z,.91,skin,false,false);
   for(let j=0;j<3;j++)out[j]+=blend*(m.fibre?.63:1)*(skin[j]-out[j]);
  }
 }
}
