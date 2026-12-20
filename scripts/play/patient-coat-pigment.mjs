import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {clamp,hem,cuff,opening} from './patient-coat.mjs';

export function patientSwatches(sheets,views){
 const cut=(id,loops,holes=[],test)=>pigmentIsland(sheets[id.split('-')[0]],views[id].cell,loops,holes,test);
 const cloth=(r,g,b)=>r>27&&r<116&&r>=b+1&&r-g<24;
 return {
  chest:cut('body-1',[[[104,201],[124,201],[147,228],[145,374],[97,373],[97,275]],
   [[207,211],[248,209],[251,246],[214,247],[211,315],[255,315],[254,371],[204,371]]],[],cloth),
  frontSleeve:cut('body-1',[[[62,250],[82,238],[90,292],[76,396],[74,441],[44,445],[52,321]],
   [[268,251],[281,243],[297,331],[300,434],[272,433],[263,380]]],[],cloth),
  rear:cut('body-4',[[[61,203],[91,168],[144,157],[205,170],[229,194],[229,352],[237,449],[68,449],[79,352]]],[],cloth),
  rearOblique:cut('rear-1',[[[144,327],[218,264],[275,269],[302,314],[303,437],
   [365,698],[145,698],[156,528]]],[],cloth),
  side:cut('body-3',[[[86,225],[101,203],[126,197],[137,241],[148,349],[154,438],[113,449],[96,390]]],[],cloth),
  arm:cut('rear-2',[[[145,351],[165,318],[213,329],[227,416],[203,532],[144,720],[94,704],[117,492]]],[],cloth),
  pocket:cut('body-1',[[[91,404],[123,401],[121,437],[98,441],[92,438]],[[228,399],[258,399],[258,435],[232,435]],
   [[216,270],[251,270],[251,300],[223,304],[216,301]]],[],cloth),
  edge:cut('rear-1',[[[142,704],[347,703],[346,723],[142,727]],[[383,714],[431,705],[433,728],[392,734]]],[],cloth),
  collar:cut('body-1',[[[118,177],[140,146],[140,182],[111,190]],[[209,144],[231,158],[238,188],[211,182]],
   [[137,204],[145,194],[157,225]],[[199,187],[214,202],[191,224]]],[],cloth),
  linen:cut('body-1',[[[169,211],[181,210],[180,348],[166,350]]],[],(r,g,b)=>r>76&&r<183&&r>g&&g>b),
  grain:cut('rear-1',[[[163,346],[294,346],[300,608],[169,612]]],[],cloth),
  yoke:cut('rear-2',[[[236,285],[284,246],[347,241],[408,276],[428,315],[355,309],[276,315]]],[],cloth),
  metal:cut('body-1',[[[154,249],[160,249],[160,255],[154,255]],[[151,318],[157,317],[157,324],[151,324]]])
 };
}

export function dyeCoat(parts,pix,ids,xyz,depth,w,h,sheets,views){
 const maps=sheets.patientCoat??=patientSwatches(sheets,views);
 const {sin,cos,max,min,abs,floor}=Math;
 const reflect=(t,range)=>abs(t-2*range*floor(.5+t/(2*range)));
 const a=[],b=[];
 const get=(map,u,v,target=a)=>pigmentAt(maps[map],u,v,target);
 const texture=[0,0,0];
 const mix=t=>{for(let j=0;j<3;j++)a[j]+=(b[j]-a[j])*t};
 const noise=(x,y,z)=>{
  const t=sin(x*31.828+y*54.61+z*22.336)*79113;
  return t-floor(t)-.5;
 };
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const {kind,name}=parts[ids[i]];
  if(!kind||kind==='skin'||kind==='body'||kind==='hair'||kind==='eye')continue;
  const j=i*4,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],r=abs(x);
  const f=173.5-.49*x,t=862-.487*y;
  const grit=noise(x,y,z),l=pix[j]/128;
  const v=708+reflect(.87*y+.25*z+.14*x,14);
  const salt=noise(floor(x*.8),floor(y*.8),floor(z*.8));
  let light=.67+.38*l,wear=3.6*grit+3.2*salt;
  if(kind==='wax'){
   const waist=clamp((y-1000)/350);
   const arm=clamp((r-172+25*waist)/19);
   const sleeve=clamp((r-156)/17);

   const q=get('chest',f,t);
   if(q>1){
    get('chest',104+reflect(.83*x+.59*z,34),236+reflect(.84*y-.16*x,128),b);
    mix(clamp((q-1)/8));
   }
   if(z<20){
    const dr=get('rear',150.6+.482*x,t,b);mix(clamp((20-z)/54)*clamp(1-dr/9));
   }
   const side=clamp(1-abs(z+5)/71);
   if(side){
    const dp=get('rearOblique',228+.41*z+.21*x,481-(y-1100)*.62,b);mix(side*.81*clamp(1-dp/9));
   }
   if(arm){
    const px=159+.43*(r-212)+.15*z+.061*(1157-y);
    const da=get('arm',px,480+(1160-y)*.72,b);mix(arm*.66*clamp(1-da/9));
    const ds=get('side',124+.43*z,t,b);mix(arm*side*.78*clamp(1-ds/11));
    const df=get('frontSleeve',f,t,b);mix(arm*clamp((z+18)/55)*.76*clamp(1-df/7));
   }
   const high=clamp((y-1275)/77),skinny=clamp((r-133)/54);
   if(high){
    get('yoke',319+.31*x+.11*z,288+15*sin(.054*y+.03*x+.024*z),b);
    mix(.73*high);
    wear+=2*high;
   }
   get('grain',169+reflect(.79*x+.642*z,120),360+reflect(.82*y+.19*z,242),texture);
   const weight=.12+.48*skinny;
   for(let k=0;k<3;k++)a[k]=a[k]*(1-weight)+weight*(texture[k]+2);
   const seam=abs(r-192-.073*(1350-y)+.00009*(1100-y)**2);
   const low=min(sleeve&&r>176?y-cuff(x,z):y-hem(x,z),200);
   const placket=z>72?abs(r-opening(y)):300;
   const scuff=clamp(1-low/104)*.68+clamp(1-seam/15)*.22+clamp(1-placket/25)*.32;
   if(low<20||placket<6){
    get('edge',154+reflect(.91*x-.52*z+.85*y,176),v,b);mix(.42);
    wear+=5+7*grit;
   }
   wear+=scuff*(12+18*salt)+grit*4+1.9;
   light*=1-.18*clamp((175-r)/28)*clamp((r-134)/24)*clamp((1205-y)/160);
  }else if(kind==='calico'||kind==='placket'){
   get('linen',168+reflect(.41*x+.021*y,11),216+reflect(.42*y-.002*x,126));
   const p=sin(.31*y+.07*sin(x))+cos(.39*x+.15*y);
   wear+=(p>1.59?-19:0)+(kind==='placket'?-6:3)+grit*10-26*clamp((r-10)/24);
  }else if(kind==='brass'||kind==='horn'){
   get('metal',154+reflect(.37*x,5.3),249+reflect(.41*y,5.4));
   wear+=(kind==='horn'?20:8)+27*max(0,l-.84);
   light=.34+.6*l;
   const centre=parts[ids[i]].vertices[100];
   const d=Math.hypot(x-centre[0]+(kind==='horn'?1.1:1.8),y-centre[1],z-centre[2]);
   wear+=d<2?-31:d>4.2&&d<6.8?6:0;
  }else if(kind==='hole'||kind==='shadow'||kind==='lining'){
   a[0]=39;a[1]=32;a[2]=28;
   if(name.startsWith('Collar')){get('collar',121+reflect(.41*x,15),173+reflect(.38*y,8));light=.75}
  }else if(kind==='collar'||kind==='lapel'){
   get('collar',122+reflect(.46*x+.32*z,16),172+reflect(.39*y-.085*x,10));
   get('rearOblique',217+.51*x,391+.55*z+.61*(y-1420),b);
   mix(.18);wear+=6+10*salt;
  }else if(kind==='patch'||kind==='band'){
   if(y>1100)get('pocket',218+.44*(r-81),302-.262*(y-1172));
   else get('pocket',x>0?120-.39*(r-91):229+.39*(r-91),434-.247*(y-858));
   if(kind==='band'){get('edge',151+reflect(.92*r+.29*z,178),v,b);mix(.72);wear+=4+13*grit}else wear+=4;
  }else if(kind==='cuff'){
   get('edge',154+reflect(.84*x-.81*z,175),v);
   wear+=4+6*grit;
  }else{
   get('edge',154+reflect(.91*x-.52*z+.85*y,176),v);
   wear+=kind==='thread'?((sin(.79*x+.84*y+.83*z)>.14)?45:-11):-17;
  }
  if(['wax','patch','collar','band','lapel'].includes(kind)){
   get('grain',171+reflect(.97*z-1.04*x+.11*y,115),355+reflect(1.08*y+.33*z+.21*x,236),texture);
   wear+=.83*(texture[0]-52);
   const bright=max(0,salt-.398)*max(0,grit-.18)*1600;
   wear+=bright*(y<980||r>180||kind!=='wax'?1.16:.81);
   if(kind==='wax'&&z>40){
    const lip=y>1100?1169:851;
    const corner=clamp((r-69)/24)*clamp((168-r)/14)*(y>1100&&x>0?0:1);
    const shadow=clamp(1-abs((y-lip)-1)/11)*corner;
    wear-=13*shadow;
    wear-=18*clamp(1-abs((y-1362)-.18*(r-65))/29)*clamp((150-r)/22);
   }
   if(kind==='wax')wear-=13*clamp((y-1310)/55)*clamp((160-r)/40)*clamp((z-31)/30);
  }
  // Broken buff edging is part of the material even away from the lamp.
  if(kind==='thread'){
   const saddle=name.includes('sewing')||name.includes('Shoulder')||name.includes('Yoke')||name.includes('Hem');
   const stitch=sin(.89*x+1.04*y+.84*z+.26*cos(y*.1));
   wear+=stitch>-.36?(saddle?41:22):2;
  }
  if(kind==='patch'||kind==='band'){
   const outer=y>1100?148:159,inner=y>1100?79:89;
   wear+=clamp(1-min(abs(r-inner),abs(r-outer))/5)*(21+12*salt);
   if(kind==='band')wear+=5;
  }
  if(kind==='wax'){
   if(z< -68){
    const raised=(y-828)*.113+.036*r+.8*cos(.089*x);
    wear+=clamp(1-abs(y-913)/112)*(4.3*sin(raised)-3.6*cos(raised));
    wear+=10*clamp(1-abs(y-1359+.00072*x*x)/8);
   }
   if(y>1299&&r>134){
    const turn=1368-.008*(z+19)**2;
    wear+=clamp(1-abs(y-turn)/13)*(18+16*grit);
   }
  }
  for(let k=0;k<3;k++)pix[j+k]=a[k]*light+wear*(1-.14*k);
 }
}
