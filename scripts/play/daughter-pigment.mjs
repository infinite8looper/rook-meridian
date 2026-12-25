import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {strandAxes,strandLight} from './cast-strands.mjs';
import {bell,smooth} from './daughter-skin.mjs';

export function daughterIslands(sheet,views,trace=false){
 const skin=(r,g,b)=>r>85&&r-g>17&&g>b;
 const hair=(r,g,b)=>r<111&&g<95&&b<96;
 const patch=(n,loop,holes=[],accept=skin)=>pigmentIsland(sheet,views['face-'+n].cell,[loop],holes,trace?undefined:accept);
 const mouth=[[235,301],[249,290],[263,284],[274,286],[283,283],[300,289],[313,299],[290,312],[271,316],[252,311]];
 return {
  face:patch(1,[[201,183],[229,152],[245,133],[283,130],[301,119],[323,154],[350,181],
   [365,213],[362,267],[353,304],[332,328],[298,350],[276,357],[251,355],[207,329],[187,289],[182,244]],[
    [[183,190],[203,161],[245,162],[258,172],[257,188],[222,184],[195,191]],
    [[281,187],[294,159],[337,158],[356,170],[360,191],[328,184]],
    [[195,211],[203,198],[221,193],[240,198],[252,216],[219,221]],
    [[289,214],[295,196],[317,191],[340,199],[349,210],[325,218]],mouth]),
  lips:patch(1,mouth,[],(r,g,b)=>r>62&&r-g>17),
  right:patch(3,[[305,270],[325,232],[341,220],[351,201],[368,186],[384,170],[391,166],[395,194],
    [406,219],[418,239],[412,277],[395,284],[382,305],[398,335],[372,350],[320,345],[303,313]],
    [[[345,202],[384,184],[398,197],[390,223],[349,218]],[[339,178],[386,150],[394,181],[362,188]]]),
  left:patch(5,[[117,173],[127,139],[153,122],[177,166],[194,199],[204,219],[216,253],[214,288],
   [170,341],[131,340],[116,329],[139,293],[124,273],[110,247],[106,209]],
    [[[115,185],[125,164],[167,176],[181,199],[133,208]],[[115,164],[139,141],[180,158],[185,173],[139,169]]]),
  earR:patch(3,[[230,231],[240,215],[250,209],[260,221],[259,241],[268,269],[261,284],[244,276],[232,252]]),
  earL:patch(5,[[255,230],[270,214],[286,212],[291,244],[280,264],[259,276],[251,254]]),
  throat:patch(1,[[215,347],[254,362],[288,361],[330,347],[332,399],[295,423],[240,422],[205,397]]),
  crown:patch(1,[[208,40],[284,28],[350,60],[365,128],[337,136],[308,92],[255,107],[187,134]],[],hair),
  bob:patch(4,[[135,149],[233,72],[339,100],[397,232],[353,298],[169,324],[91,260]],[],hair),
  brow:patch(1,[[194,181],[209,172],[231,172],[242,178],[218,176]],[],hair)
 };
}

export function daughterFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S=0,C=1){
 if(!textured||!sheets.face)return;
 const maps=sheets.daughter??=daughterIslands(sheets.face,views);
 const axes=sheets.loops??=new WeakMap();
 const rgb=[0,0,0],temp=[0,0,0],warm=[0,0,0];
 const groom=meshes.some(m=>m.control==='mass'),brows=meshes.some(m=>m.kind==='brow');
 const blend=t=>{for(let k=0;k<3;k++)rgb[k]+=t*(temp[k]-rgb[k])};
 function tap(map,n,x,y,z,out){
  const v=views['face-'+n],q=8000/(8000-x*v.sin-z*v.cos);
  const a=v.center-256+v.scale*(z*v.sin-x*v.cos),b=v.scale*(v.level-y);
  return pigmentAt(map,255.5+q*(v.rollCos*a-v.rollSin*b),255.5+q*(v.rollSin*a+v.rollCos*b),out);
 }
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const j=i*4,m=meshes[ids[i]],x=xyz[i*3],a=Math.abs(x),y=xyz[i*3+1],z=xyz[i*3+2];
  const dark=Math.sin(52.77*x+36.48*y+19.24*z)*53020,noise=dark-Math.floor(dark)-.5;
  const part=bell((x+22+z*.093+1.8*Math.sin(.061*z)+noise)/2.1)*smooth((y-1657)/15)*smooth((z-49)/27);
  if(m.kind==='skin'){
   if(y<1360)continue;
   const light=pixels[j]/130;
   const distance=tap(maps.face,1,x,y,z,rgb);
   const sample=28*Math.sin(.024*y+.052*x)+11*Math.sin(.14*z-.033*x);
   pigmentAt(maps.face,269+sample*.51,151+11*Math.sin(.083*y+.065*z),temp);
   for(let k=0;k<3;k++)temp[k]=temp[k]*.21+[194,138,107][k]*.79;
   const browCut=smooth((a-15)/13)*smooth((y-1590)/7)*smooth((1656-y)/12);
   blend(Math.max(.94*browCut,smooth((distance-1)/8),.59*bell((y-1566)/7)*bell((a-42)/19),smooth((109-z)/40),smooth((y-1614)/18)));
   const side=smooth((a-39)/34)*smooth((z-40)/38)*smooth((1603-y)/17)*smooth((y-1444)/33);
   if(side){
    const d=tap(x>0?maps.right:maps.left,x>0?3:5,x,y,z,temp);
    blend(side*(1-smooth((d-2)/11))*.76);
   }
   const throat=smooth((1481-y)/42)*(1-smooth((z-83)/20));
   if(throat){
    pigmentAt(maps.throat,276-.57*x,389+19*Math.sin(.061*y+.031*z),temp);
    for(let k=0;k<3;k++)temp[k]=temp[k]*.38+[154,107,77][k]*.62;
    blend(throat);
   }
   const ear=smooth((a-79)/11)*smooth((z+16-.013*(y-1541)**2)/12)*smooth((y-1496)/11)*smooth((1582-y)/15)*smooth((34-z)/15);
   if(ear){
    const d=tap(x>0?maps.earR:maps.earL,x>0?3:5,x,y,z,temp);
    blend(.88*ear*(1-smooth(d/9)));
   }
   const dx=a-41,dy=y-1577.8,eye=smooth((z-78)/21)*bell((dx/24)**2);
   const line=1495.15-.0031*a*a;
   const lip=smooth((34-a)/6)*smooth((15-((y-line)-.7)**2/14-.009*a*a)/4)*smooth((z-125)/12);
   if(lip){
    pigmentAt(maps.lips,273-1.11*x,298-.98*(y-1494.8),temp);
    blend(.94*lip);
   }
   const fold=eye*bell((dy-13.5+.021*dx*dx)/1.2),socket=eye*bell((dy-1)/14);
   const lower=eye*bell((dy+7.3-.014*dx*dx)/.74);
   const nostril=bell((a-13)/5)*bell((y-1532)/2.4)*smooth((z-138)/10);
   const bt=(a-17)/47;
   const arch=1599.4+4.9*bell((bt-.59)/.34)-3*bt*bt+1.4*(x<0);
   const brow=bell((y-arch)/(5.6-2.1*Math.min(1,bt)))*smooth((a-13)/10)*smooth((71-a)/18)*smooth((z-77)/18);
   const shade=brows?.53*brow+.195*eye*bell((dy-6)/6):0;
   const fringe=1650+11*bell((x+32)/16)-.027*Math.max(0,a-29)**2;
   const hairline=smooth((y-fringe+18)/30)*smooth((z-35)/48);
   const temple=bell((a-77)/10)*bell((y-1586)/44)*smooth((117-z)/42);
   const under=groom?.36*hairline+.19*temple+.14*smooth((a-63)/37)*smooth((158-z)/54)+.14*smooth((80-z)/45)*smooth((y-1380)/57):0;
   const factor=(.81+.26*light+ear*.41*(light-1))*(1-shade-under+.059*socket-.35*fold-.12*lower-.15*bell((y-1448)/11)*smooth((z-46)/38)-.105*bell((y-1445)/15)-.31*nostril-.43*lip*bell((y-line)/1.34));
   for(let k=0;k<3;k++)rgb[k]=(rgb[k]+9*noise)*factor;
  }else if(m.kind==='eye'){
   const u=a-41,v=y-1578.5,r=Math.hypot(u,v);
   const arc=8.1-.017*u*u;
   const shadow=1-.46*smooth((v-arc+8.6)/6.7)-.16*smooth((Math.abs(u)-9)/9)-.08*smooth((-v-3)/4);
   const grain=7*Math.sin(34*Math.atan2(v,u)+r*.39)+noise*6;
   const spec=205*bell((u+2.6*Math.sign(x)-2*S)/1.33)*bell((v-2.5)/1.29)+172*bell((u-.6*Math.sign(x)-2*S)/.91)*bell((v-2.55)/1.11);
   for(let k=0;k<3;k++){
    const base=r<4.6?[22,15,17][k]:r<8.03?[56,35,26][k]+grain-1.26*v:r<8.84?[37,25,20][k]:[183,167,161][k];
    rgb[k]=base*shadow+spec;
   }
  }else if(m.fibre){
   if(!axes.has(m))axes.set(m,strandAxes(m));
   strandLight(axes.get(m),x,y,z,S,C,warm);
   const shade=.81+.24*warm[0]+.13*warm[1];
   const value=m.tone*shade;
   if(m.kind==='brow'){
    pigmentAt(maps.brow,209+12*Math.sin(.15*x),175,temp);
    for(let c=0;c<3;c++)rgb[c]=(temp[c]*.46+27)*value;
   }else{
    const highlight=bell((warm[2]-.42)/.26);
    const k=value*(.85+.34*highlight)*(.83+.27*smooth((y-1450)/194));
    pigmentAt(y>1640?maps.crown:maps.bob,250+sampleX(x,z),y>1640?82+27*Math.cos(.12*y):194+86*Math.sin(.024*y),temp);
    for(let c=0;c<3;c++)rgb[c]=([33,28,28][c]+temp[c]*.28+15*warm[0]+11*warm[1]+6*noise)*k;
   }
  }else if(m.kind==='hair'){
   pigmentAt(y>1640?maps.crown:maps.bob,250+sampleX(x,z),182+77*Math.sin(.03*y),temp);
   for(let c=0;c<3;c++)rgb[c]=(.5*temp[c]+[15,12,12][c])*(.79+.22*pixels[j]/36);
  }else continue;
  for(let c=0;c<3;c++)pixels[j+c]=rgb[c]+(m.kind==='hair'?[39,23,13][c]*part*(.9+noise*.5):0);
 }
 function sampleX(x,z){return 72*Math.sin(.028*x+.021*z)}
}
