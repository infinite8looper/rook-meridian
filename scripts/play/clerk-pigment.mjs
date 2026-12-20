import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {clerkEase,clerkBell} from './clerk-head.mjs';
import {clipEdge} from './clerk-crop.mjs';
import {strandAxes,strandLight} from './cast-strands.mjs';

// Independent islands in local 512 px cells. Keep sclera, vermilion,
// cheek stubble, eyebrows, nape and hair out of the main facial sample.
export function clerkIslands(face,views){
 const maps={},claimed={};
 const skin=(r,g,b)=>r>g+14&&g>b+4&&r>54;
 const hair=(r,g,b)=>r<117&&r-b<43&&g<92;
 function pick(key,n,path,holes=[],accept=skin){
  const used=claimed[n]??=[];
  maps[key]=pigmentIsland(face,views['face-'+n].cell,[path],holes,(r,g,b,x,y)=>
    accept(r,g,b)&&used.every(region=>region.distance[y*512+x]!==0));
  used.push(maps[key]);
 }
 pick('face',1,[[150,199],[157,142],[178,97],[204,73],[259,66],[314,74],[341,98],
  [357,142],[366,185],[357,228],[345,254],[320,281],[307,301],[291,305],[228,305],
  [211,274],[173,236]],[
   [[160,169],[169,143],[197,133],[237,143],[243,161],[214,157],[188,152]],
   [[276,159],[283,143],[325,134],[351,145],[355,164],[325,152],[297,157]],
   [[172,178],[188,164],[209,162],[231,169],[238,183],[204,189],[182,184]],
   [[281,183],[289,170],[315,162],[337,168],[346,180],[319,187],[298,187]],
   [[189,289],[219,256],[261,248],[303,255],[329,286],[305,316],[219,316]]]);
 pick('iris',1,[[198,171],[202,168],[212,169],[215,175],[211,182],[200,181],[197,176]],[],(r,g,b)=>r>=g&&r<86);
 pick('mouth',1,[[212,288],[232,280],[251,271],[263,274],[276,270],[295,278],[310,288],
  [292,298],[276,305],[254,306],[234,302]],[],(r,g,b)=>r>g+11);
 pick('brow',1,[[171,154],[183,144],[212,144],[231,151],[212,153],[191,149]],[],hair);
 pick('cheekR',2,[[204,181],[241,159],[249,183],[278,195],[298,188],[321,197],[298,226],
  [299,250],[257,266],[217,231],[207,213]]);
 pick('cheekL',6,[[216,194],[258,187],[276,156],[326,174],[316,219],[296,245],[259,268],[224,246]]);
 pick('profileR',3,[[272,179],[303,114],[328,88],[370,75],[399,136],[346,165],[343,190],[386,199],
  [388,230],[374,251],[301,224],[271,212]]);
 pick('profileL',5,[[122,147],[136,81],[176,65],[203,112],[243,179],[236,211],[203,224],[135,246],
  [121,209],[158,196],[165,172]]);
 pick('rimR',1,[[115,180],[120,172],[129,174],[143,192],[145,223],[147,254],[138,255],[125,232]]);
 pick('rimL',1,[[376,193],[390,172],[397,171],[396,196],[391,226],[381,246],[373,254],[370,231]]);
 pick('earR',3,[[181,189],[191,174],[207,168],[227,173],[242,189],[245,219],[244,251],[231,258],[211,249],[188,226]]);
 pick('earL',5,[[261,195],[278,174],[301,166],[317,172],[326,187],[322,210],[305,239],[282,254],[266,252]]);
 pick('throat',1,[[164,317],[198,348],[250,370],[278,369],[324,345],[354,316],
  [353,370],[335,396],[275,432],[244,433],[189,398],[164,367]]);
 pick('neckR',3,[[144,261],[184,224],[203,251],[232,268],[257,310],[310,352],[301,387],[255,378],[148,326]]);
 pick('neckL',5,[[208,349],[255,277],[301,255],[331,225],[366,288],[366,323],[217,394]]);
 pick('nape',4,[[173,265],[219,291],[280,297],[345,261],[347,334],[171,333]]);
 pick('scruff',1,[[157,234],[191,255],[218,284],[216,310],[260,316],[299,309],[326,266],[354,244],
  [352,298],[325,337],[289,358],[247,365],[195,342],[170,316]],[],(r,g,b)=>r>g+6&&r<155);
 pick('bristleR',3,[[268,220],[292,230],[366,257],[395,270],[385,293],[415,318],[414,350],[395,361],
  [324,345],[287,318],[253,292]],[],(r,g,b)=>r>g+6&&r<157);
 pick('bristleL',5,[[91,315],[116,290],[109,265],[225,224],[238,229],[255,282],[218,313],
  [177,343],[107,360],[89,350]],[],(r,g,b)=>r>g+6&&r<157);
 pick('lipHair',1,[[206,285],[222,265],[257,252],[296,263],[315,284],[286,271],[245,270]],[],(r,g,b)=>r<128&&r>g+5);
 pick('crop',1,[[136,137],[143,90],[166,53],[201,25],[238,8],[272,8],[306,19],[344,49],[368,86],[379,124],
  [345,75],[300,58],[256,53],[190,65],[154,99]],[],hair);
 pick('fadeR',3,[[88,168],[99,110],[132,52],[172,20],[225,10],[309,18],[353,41],[370,61],[303,64],
  [272,129],[260,181],[228,161],[200,162],[173,184],[174,219],[136,249],[125,230]],[],hair);
 pick('fadeL',5,[[132,66],[159,37],[215,11],[270,8],[321,18],[380,57],[412,114],[422,172],[368,248],
  [331,224],[336,183],[317,162],[293,156],[249,174],[233,123],[210,85]],[],hair);
 pick('whorl',4,[[140,169],[141,94],[166,51],[224,15],[266,9],[331,32],[372,86],[378,163],[348,217],
  [325,260],[270,274],[196,266],[160,214]],[],hair);
 return maps;
}

export function clerkFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured||!sheets.face)return;
 const g=clerkBell,s=clerkEase,maps=sheets.clerk??=clerkIslands(sheets.face,views);
 const crop=meshes.some(m=>m.control==='mass'),stubble=meshes.some(m=>m.control==='ends'),arch=meshes.some(m=>m.name==='Brow');
 const eye=meshes[0].eyes;
 const axes=[],gloss=[],ink=[],next=[],under=[];
 function base(x,y,z,ink){
  const u=Math.asin(Math.cos(.057*x+.026*y+.039*z)),v=Math.asin(Math.sin(.049*y-.031*z));
  pigmentAt(maps.nape,254+27*u+8*Math.cos(.32*y+.075*x),315+6*v+5*Math.sin(.36*x+.5*z-.26*y),ink);
  const q=clerkEase((y-1563)/67)*clerkEase((z+20)/67);
  if(q){
   pigmentAt(maps.face,251+29*u,101+14*v,next);
   for(let d=0;d<3;d++)ink[d]+=(next[d]-ink[d])*q;
  }
 }
 function sample(key,u,v,strength,reach=12){
  if(strength<=0)return;
  const d=pigmentAt(maps[key],u,v,next);
  const t=strength*s((reach-d)/reach);
  for(let j=0;j<3;j++)ink[j]+=(next[j]-ink[j])*t;
 }
 function measure(n,key,x,y,z,strength,reach=12){
  if(strength<=0)return;
  const view=views['face-'+n],f=8000/(8000-x*view.sin-z*view.cos);
  const u=f*(view.center-256+view.scale*(z*view.sin-x*view.cos));
  const v=f*view.scale*(view.level-y);
  sample(key,255.5+view.rollCos*u-view.rollSin*v,255.5+view.rollSin*u+view.rollCos*v,strength,reach);
 }
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2];
  const a=Math.abs(x),k=x>0?'R':'L',profile=x>0?3:5;
  const offset=i*4,lit=pixels[offset]/(m.control==='mass'?56:128);
  let gain=1,shine=0;
  if(m.kind==='skin'){
   if(y<1453)continue;
   const jaw=s((y-1530)/23),front=s((z-25)/64),side=s((a-24)/34);
   const ear=s((a-61)/8)*s((36-z)/14)*s((y-1591)/13)*s((1659-y)/12);
   base(x,y,z,ink);
   measure(4,'nape',x,y,z,s((-z+2)/28)*s((y-1549)/26),9);
   measure(1,'throat',x,y,z,(1-jaw)*front,10);
   measure(profile,'neck'+k,x,y,z,s((1582-y)/48)*side,10);
   measure(1,'face',x,y,z,front*jaw,18);
   measure(profile,'profile'+k,x,y,z,side*s((z-16)/29)*jaw*(1-.62*front),19);
   measure(x>0?2:6,'cheek'+k,x,y,z,.86*s((a-22)/21)*s((z-33)/31)*jaw,13);
   const cheek=s((a-25)/23)*s((z-14)/20);
   if(stubble){
    measure(1,'scruff',x,y,z,front*s((1617-y)/27)*s((y-1530)/11),16);
    measure(profile,'bristle'+k,x,y,z,cheek*s((1620-y)/27)*s((y-1534)/20),13);
    measure(1,'lipHair',x,y,z,s((z-97)/15)*s((1610-y)/10)*s((y-1581)/10),7);
   }
   measure(1,'mouth',.94*x,1583+.822*(y-1583),z,s((33-a)/8)*s((z-100)/13)*g((y-1583)/22),4);
   const ridge=s((z+18)/17);
   measure(profile,'ear'+k,x,y,z,ear*ridge,17);
   sample('neck'+k,x>0?214+1.2*(a-68):293-1.2*(a-68),294+(y-1623)*.74,ear*(1-ridge),21);
   measure(1,'rim'+k,x,y,z,.31*ear*s((z-2)/12)*s((a-64)/10),11);
   const nose=s((z-110)/13)*s((22-a)/9);
   const pit=g((y-1610-.19*(a-10))/1.84)*g((a-11)/4.57);
   const socket=s((z-76)/14)*g((a-30)/17);
   const arc=s((a-16)/8)*s((48-a)/7)*s((z-70)/15);
   const edge=1649.5-.028*(a-32)**2-1.26*s((a-38)/6);
   const lower=1640.85+.016*(a-31)**2+1.9*s((a-37)/7);
   const lid=arc*(.61*g((y-edge-.38)/.78)+.57*g((y-edge-3.39)/.74)+.42*g((y-lower+.27)/.62));
   const wet=arc*(29*g((y-edge-1.74)/.91)+22*g((y-lower+1.17)/.49));
   const stripe=g((y-1582.9-.51*g(a/6))/1.13)*s((31-a)/9)*s((z-95)/12);
   const t=(a-11)/40,center=1657.9+3.17*Math.sin(t*3.21)-1.33*g((t-.2)/.21)-.54*t;
   const brow=arch?g((y-center)/(3.6-1.6*s(t)))*s((a-9)/11)*s((52-a)/9)*front:0;
   const tip=g((y-1617)/4.8)*nose*g((a-4)/6);
   gain=(.588+.408*lit)*(1-lid-.52*nose*pit-.36*stripe-.29*brow+.066*tip);
   gain*=1-.16*ear*g((y-1622-.7*(a-73))/7)*g((a-71)/4)-.064*ear*g((y-1623)/16)+.124*ear*s((z-7)/6)+.09*ear*g((a-79)/2.6);
   gain*=1-.09*g((y-1535)/14)*s((z-35)/51);
   if(crop)gain*=1-.11*s((clipEdge(x,y,z)+9)/13)*s((y-1568)/26);
   gain*=1-.435*g((y-1639.8-.016*(a-30)**2)/.82)*socket;
   gain*=1+.245*g((y-1638.4-.015*(a-30)**2)/1.14)*socket;
   gain*=1-.109*front*s((28-a)/7)*g((y-1589)/4.2);
   gain*=1+.044*front*s((23-a)/9)*g((y-1576)/3.5);
   gain*=1-.08*s((1665-y)/46)*side*s((z-31)/30);
   const r=Math.sin(19.22*x+74.18*y+33.11*z)*2714.29;
   shine=wet+21*(r-Math.floor(r)-.5);
  }else if(m.kind==='eye'){
   const [u,v]=eye[x>0?0:1],dx=x-u,dy=y-v,r=Math.hypot(dx,dy);
   const iris=s((6.29-r)/.73),pupil=s((2.51-r)/.7);
   pigmentAt(maps.iris,205+4.8*Math.cos(Math.atan2(dy,dx)),175+3.85*Math.sin(Math.atan2(dy,dx)),ink);
   const ray=3.5*Math.sin(51*Math.atan2(dy,dx)+.83*r);
   for(let c=0;c<3;c++){
    const color=ink[c]*.76+[27,15,7][c]+ray;
    const corner=s((25-a)/6);
    const white=[155,134,127][c]*(1-corner)+[124,70,63][c]*corner;
    ink[c]=white*(1-iris)+iris*(color*(1-pupil)+[18,11,9][c]*pupil);
   }
   gain=(.76+.23*lit)*(1-.32*g((r-5.57)/.86)-.23*s((dy+3.24)/4.22)-.38*s((dy-1)/4.6)-.42*s((r-7)/6));
   shine=172*g((dx-.72*C-1.62*S)/.93)*g((dy-1.24)/.72)+124*g((dx+1.67)/.66)*g((dy-.97)/.63)+18*g((dy+4.79)/.65)*g(dx/3);
  }else if(m.layer==='hair'){
   const facial=m.control==='ends',brow=m.control==='brows';
   if(brow) pigmentAt(maps.brow,187+13*Math.sin(.53*x),148+1.9*Math.cos(y*.68),ink);
   else if(facial)pigmentAt(maps.lipHair,236+18*Math.sin(.21*x+.5*z),266+4*Math.cos(.93*y),ink);
   else{
    pigmentAt(maps.whorl,252+62*Math.sin(z*.029+x*.013),104+69*Math.cos(y*.038-x*.03),ink);
    const ang=Math.atan2(x,z-21);
    measure(4,'whorl',x,y,z,s((-z+26)/58),18);
    measure(profile,'fade'+k,x,y,z,Math.abs(Math.sin(ang))**2,12);
    measure(1,'crop',x,y,z,s((z-59)/40),8);
    base(x,y,z,under);
    const root=clipEdge(x,y,z),temple=s((a-46)/19)*s((z+37)/32);
    const fade=s((root+(m.fibre?17:3))/(z>68?19:36))*(1-.18*temple);
    if(root<38&&z<0){
     const [r,g,b]=ink;
     for(let d=0;d<3;d++)ink[d]=under[d];
     measure(4,'nape',x,y,z,s((-z+2)/28)*s((y-1549)/26),9);
     measure(profile,'neck'+k,x,y,z,s((1582-y)/48)*s((a-24)/34),10);
     for(let d=0;d<3;d++)under[d]=ink[d];
     ink[0]=r;ink[1]=g;ink[2]=b;
    }else if(root<38&&z>10&&y>1600){
     const [red,green,blue]=ink;
     for(let d=0;d<3;d++)ink[d]=under[d];
     const front=s((z-25)/64);
     measure(1,'face',x,y,z,front,18);
     measure(profile,'profile'+k,x,y,z,s((a-24)/34)*s((z-16)/29)*(1-.62*front),19);
     for(let d=0;d<3;d++)under[d]=ink[d];
     ink[0]=red;ink[1]=green;ink[2]=blue;
    }
    for(let d=0;d<3;d++)ink[d]=under[d]+fade*(ink[d]-under[d]);
   }
   gain=(m.tone??1)*(brow?.47+.3*lit:facial?.49+.25*lit:.67+.31*lit);
   if(m.control==='mass')gain=(.59+.39*lit)*(1-.136*g(clipEdge(x,y,z)/14)*s((z+26)/52)-.06*g((a-61)/13));
   if(m.fibre){
    strandLight(axes[ids[i]]??=strandAxes(m),x,y,z,S,C,gloss);
    gain*=.72+.28*s(gloss[2]/.36);
    shine=(brow?2.2:facial?3:22)*(gloss[0]+.74*gloss[1]);
   }
  }else continue;
  for(let c=0;c<3;c++)pixels[offset+c]=gain*ink[c]+shine;
 }
}
