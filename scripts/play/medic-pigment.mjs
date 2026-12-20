import {medicEdge} from './medic-hair.mjs';
import {patternRow} from './cast-pattern.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {strandAxes,strandLight} from './cast-strands.mjs';

export const medicColors={skin:'#858585',mouth:'#38181a',eye:'#9e8a7f',iris:'#603822',
 limbus:'#251a17',pupil:'#100b0a',irisCore:'#482918',scalp:'#302a28',weave:'#453733',
 knot:'#362823',stray:'#342a27',silver:'#8c8482',brow:'#392f28',lash:'#261613'};

export function medicMaps(sheet,views){
 const warm=(r,g,b)=>r>g+13&&g>b+5;
 const dark=(r,g,b)=>r<91&&r<g+25;
 const crop=(n,row,filter=warm,gaps=[])=>pigmentIsland(sheet,views['face-'+n].cell,[row],gaps,filter);
 const scalp=[
  [[143,131],[145,93],[178,46],[221,19],[254,11],[304,17],[352,56],[374,104],[370,147],[349,101],[318,68],[261,58],[216,66],[174,87]],
  [[116,176],[143,90],[188,43],[236,17],[302,17],[350,40],[297,62],[252,76],[207,153],[186,181],[156,166]],
  [[82,194],[99,100],[149,42],[201,16],[288,14],[357,59],[315,78],[296,134],[259,177],[218,161],[188,173],[152,212],[132,278],[65,236]],
  [[145,184],[147,103],[192,38],[256,14],[320,26],[374,72],[381,169],[348,267],[292,299],[198,282]],
  [[149,56],[211,22],[298,14],[351,29],[411,96],[432,196],[423,265],[379,269],[362,197],[330,164],[283,173],[237,117],[230,84]],
  [[158,47],[228,15],[292,24],[361,61],[396,159],[367,178],[337,168],[311,147],[276,82],[221,59]]
 ].map((loop,i)=>crop(i+1,loop,dark));
 const lip=[[218,296],[230,291],[249,282],[260,285],[271,282],[290,290],[302,297],[282,309],[258,315],[239,311]];
 const brow=[[169,164],[181,155],[199,153],[231,162],[236,170],[193,160]];
 const rim=crop(1,[[129,183],[138,181],[146,193],[155,240],[154,260],[144,256],[131,232]],warm);
 const backRim=crop(4,[[136,188],[141,186],[148,190],[165,250],[156,260],[139,230]]);
 const angleCheek=[
  crop(2,[[214,179],[232,114],[273,122],[288,138],[248,172],[270,205],[298,207],[304,247],[270,312],[205,277]]),
  crop(6,[[237,202],[269,156],[299,152],[328,192],[310,241],[249,301],[215,281],[197,214]])];
 const mouth=crop(1,lip,(r,g,b)=>r>g+8&&g<b+12);
 const front=crop(1,[[154,169],[170,127],[202,91],[251,77],[303,83],[345,119],[358,166],[348,232],
   [337,277],[301,329],[277,353],[249,356],[219,344],[177,288],[161,234]],warm,[
   [[174,192],[194,178],[213,177],[237,194],[218,196],[195,195]],
   [[282,195],[296,183],[308,178],[331,182],[337,190],[315,196]],
   [[166,168],[187,150],[209,151],[243,159],[240,172],[192,162]],
   [[271,174],[283,158],[321,149],[350,162],[325,158],[298,169]],lip,brow]);
 const cheek=[
  crop(3,[[271,195],[307,145],[352,112],[376,137],[341,177],[349,196],[383,215],[378,257],[375,286],[320,315],[276,261]]),
  crop(5,[[131,133],[169,115],[201,136],[236,181],[252,257],[205,297],[148,267],[139,205],[179,192],[163,169]])];
 const ears=[
  crop(3,[[192,182],[214,173],[231,182],[243,201],[252,248],[245,264],[230,263],[204,246],[193,226]]),
  crop(5,[[263,242],[266,214],[277,189],[293,175],[309,173],[325,190],[322,214],[308,245],[281,264],[269,259]])];
 const nose=[
  crop(3,[[389,222],[404,218],[422,229],[430,242],[411,252],[394,252]]),
  crop(5,[[83,240],[102,217],[121,225],[124,249],[104,251]])];
 const neck=crop(1,[[181,337],[224,362],[273,372],[337,337],[336,373],[307,411],[258,424],[202,403],[183,377]]);
 const templeSide=[
  crop(3,[[262,181],[282,146],[314,109],[335,91],[314,141],[291,186],[276,209]],(r,g,b)=>r<146&&r<g+49),
  crop(5,[[174,93],[209,104],[233,132],[253,181],[241,202],[224,160]],(r,g,b)=>r<146&&r<g+49)];
 const neckSide=[crop(3,[[189,304],[208,288],[237,288],[288,344],[284,395],[230,371],[187,350]]),
  crop(5,[[215,387],[234,344],[268,289],[301,289],[326,311],[330,341],[250,368]])];
 const nape=crop(4,[[196,323],[263,332],[332,319],[334,351],[263,345],[192,353]]);
 const iris=crop(1,[[201,185],[216,184],[214,190],[209,194],[202,191]],(r,g,b)=>r>g+4&&r<117);
 const brows=crop(1,brow,dark);
 const bun=crop(4,[[214,229],[238,201],[276,198],[312,227],[307,274],[268,290],[225,267]],dark);
 const braid=crop(3,[[100,138],[126,78],[180,39],[243,21],[313,32],[276,48],[197,69],[144,116],[108,174]],dark);
 return {front,templeSide,rim,backRim,angleCheek,cheek,ears,nose,neck,neckSide,nape,iris,brows,mouth,scalp,bun,braid};
}

export function medicUV(v,x,y,z){
 const s=8000/(8000-x*v.sin-z*v.cos),p=v.center-256+(z*v.sin-x*v.cos)*v.scale,q=(v.level-y)*v.scale;
 return [255.5+s*(v.rollCos*p-v.rollSin*q),255.5+s*(v.rollSin*p+v.rollCos*q)];
}
export function medicFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,on,S,C){
 if(!on||!sheets.face)return;
 const maps=sheets.medic??=medicMaps(sheets.face,views);
 const {sin,cos,hypot,abs,atan2,exp,min,max,floor}=Math;
 const bell=(d,width)=>exp(-((d/width)**2));
 const fade=(x,a,b)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
 const tile=(x,n)=>abs(x-2*n*floor(x/(2*n)+.5));
 const out=[],dab=[],axis=new Map(),lobes=[];
 const brush=(map,x,y,t,range=8)=>{
  if(!t)return;
  const k=t*fade(pigmentAt(map,x,y,dab),range,1);
  for(let i=0;i<3;i++)out[i]+=k*(dab[i]-out[i]);
 };
 const hair=meshes.some(m=>m.control==="mass");
 const brows=meshes.some(m=>m.control==='brows');
 const azimuth=maps.angles??=Array.from({length:6},(_,i)=>views['face-'+(i+1)].camera[0]);
 const hairChart=maps.margin??=Array.from({length:721},(_,i)=>medicEdge(i/2-180));
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const m=meshes[ids[i]],k=i*4,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  const a=abs(x),side=x<0?1:0,light=pixels[k]/133;
  const fleck=sin(x*173.91+y*46.57+z*76.12)*1459,grain=fleck-floor(fleck)-.5;
  if(m.kind==='eye'){
   const [cx,cy,cz]=m.center,u=x-cx,v=y-cy+.24,r=hypot(u,v),angle=atan2(v,u);
   pigmentAt(maps.iris,209+u,187-v,out);
   const upper=fade(v+.022*u*u-.04*u*Math.sign(cx),-1.05,4.12);
   const lower=fade(v-.014*u*u,-2.63,-5.39);
   const tear=bell(v+4.17-.017*u*u,.86);
   const shine=206*bell(u-1.3,.86)*bell(v-1.49,.82)+112*bell(u-.17,.55)*bell(v-2.02,.73);
   const ray=sin(31*angle+r*3.1)*6+cos(41*angle-r*1.3)*4;
   for(let c=0;c<3;c++){
    const iris=([54,31,24][c]+.28*out[c]+ray)*(1-.54*fade(r,4.94,6.01));
    const white=[154,132,124][c]-[44,55,54][c]*fade(abs(u),6.51,12);
    const pigment=([13,9,9][c]+(iris-[13,9,9][c])*fade(r,1.97,2.74));
    const color=pigment+(white-pigment)*fade(r,5.64,6.09);
    out[c]=color*(1-.68*upper-.33*lower)+shine*fade(z-cz,12,15)+tear*(c===0?27:11);
   }
  }else if(m.kind==='skin'){
   const f=medicUV(views['face-1'],x,y,z),p=medicUV(views[side?'face-5':'face-3'],x,y,z);
   const rear=medicUV(views['face-4'],x,y,z);
   pigmentAt(maps.cheek[0],283+tile(.81*z+.45*y,53),198+tile(.82*y-.83*x,49),out);
   const neck=fade(y,1595,1539)*fade(z,88,41);
   const ear=fade(a,57,68)*fade(z,35,15)*fade(z,-28,-12)*fade(y,1577,1590)*fade(y,1652,1638);
   const front=fade(z,51,91)*fade(y,1520,1551);
   const lips=fade(a,29,17)*fade(z,93,111)*fade(f[1],278,286)*fade(f[1],321,312);
   const orbit=bell(a-30,17)*bell(y-1631,10)*fade(z,58,86);
   brush(maps.cheek[side],...p,fade(a,14,39)*fade(z,15,49)*fade(y,1544,1584),10);
   brush(maps.front,...f,front,12);
   const oblique=fade(a,29,54)*fade(z,22,68)*fade(y,1547,1570)*fade(y,1631,1613);
   brush(maps.angleCheek[side],...medicUV(views[side?'face-6':'face-2'],x,y,z),oblique*.88,11);
   brush(maps.nose[side],...p,fade(z,104,124)*bell(y-1598,11)*fade(a,5,14)*.67);
   brush(maps.neck,...f,neck*fade(z,-47,14),13);
   brush(maps.nape,...rear,neck*fade(z,17,-34),18);
   brush(maps.ears[side],...p,ear,8);
   brush(maps.neckSide[side],...p,fade(z,75,28)*fade(y,1581,1555),12);
   // Interpolate the three ear projections using a local rest-space
   // normal. The profile contains the concha. The front and rear rims
   // cannot use that map because those surfaces turn nearly edge on.
   const auricle=fade(a,59,68)*fade(y,1579,1590)*fade(y,1651,1634)*fade(z,36,19)*fade(z,-24,-10);
   if(auricle>0){
    const l=i*3;
    let weight=0,area=0;
    for(const h0 of [-1,1])for(const v0 of [-w,w]){
     if(ids[i+h0]!==ids[i]||ids[i+v0]!==ids[i])continue;
     const dx=xyz[l+h0*3]-x,dy=xyz[l+h0*3+1]-y,dz=xyz[l+h0*3+2]-z;
     const rx=xyz[l+v0*3]-x,ry=xyz[l+v0*3+1]-y,rz=xyz[l+v0*3+2]-z;
     const nx=dy*rz-dz*ry,ny=dz*rx-dx*rz,nz=dx*ry-dy*rx;
     const len=hypot(nx,ny,nz);
     if(!len||len>3)continue;
     weight+=nz*Math.sign(h0*v0)/len;
     area++;
    }
    const normal=weight/(area||1);
    const near=fade(normal,.16,.77),back=fade(normal,-.15,-.76);
    const earU=side?298+(p[0]-292)*.89:216+(p[0]-228)*.89;
    const earV=222+(p[1]-223)*.94;
    brush(maps.ears[side],earU,earV,auricle,7);
    const canal=bell(z-12,4.2)*bell(y-1608,7.2)*auricle;
    for(let c=0;c<3;c++)out[c]*=1-.39*canal;
    brush(maps.rim,143-(a-68)*1.61,187+1.52*(1632-y),near*auricle*.84,9);
    brush(maps.backRim,152-(a-68)*1.72,189+1.35*(1632-y),back*auricle*.94,8);
   }
   brush(maps.mouth,258+(f[0]-258)*.95,296+(f[1]-298)*1.08,lips,7);
   const temple=hair?fade(a,48,63)*bell(y-1649+.028*(z-39)**2,25)*bell(z-39,23):0;
   const border=hair?fade(z,28,71)*fade(y,1688-.013*a*a,1704-.013*a*a):0;
   if(hair&&y>1543&&(z<37||y>1620)){
    const theta=atan2(x/69,(z-15)/95)*180/Math.PI;
    const idx=Math.round(360+theta*2);
    const phi=atan2(hypot(x/69,(z-15)/95),(y-1629)/99)*180/Math.PI;
    const q=phi-hairChart[idx];
    const w=(1-fade(q,-5,9))*(1-auricle);
    if(w>0){
     brush(maps.scalp[side?4:2],...p,.71*w,10);
     for(let c=0;c<3;c++)out[c]*=1-.46*w;
    }
   }
   if(hair){
    const q=fade(a,48,63)*bell(z-47,27)*fade(y,1611,1630)*fade(y,1691,1672);
    brush(maps.templeSide[side],...p,q*.61,9);
   }
   const socket=bell(y-1632.8+.008*(a-31)**2,2.6)*fade(a,35,45)*fade(a,59,47)*fade(z,55,85);
   const hood=bell(y-1636+.026*(a-30)**2,1.32)*orbit;
   const crease=bell(y-1640+.021*(a-30)**2,1.09)*orbit;
   const arch=bell(y-1648.6+.016*(a-37)**2,3.02)*bell(a-29,16)*fade(z,76,93);
   const jaw=bell(y-1531+.31*(z-77),14)*fade(z,33,67)*fade(z,116,84);
   const under=bell(y-1588,4.33)*bell(a,17)*fade(z,102,119);
   const head=.779+.237*light-.143*fade(z,5,-51)-.09*neck-.23*jaw-.19*under;
   if(brows){
    const line=bell(y-1649.1+.0143*(a-38)**2,2.16)*fade(a,6,16)*fade(a,53,45)*fade(z,61,94);
    brush(maps.brows,172+tile(1.84*a,59),156+tile(.89*y,5),.57*line,9);
   }
   const duct=bell(y-1590.8+.045*(a-10)**2,1.46)*bell(a-9.18,4.1)*fade(z,105,115);
   const wing=bell(a-16,6.7)*bell(y-1598,7.83)*fade(z,101,118);
   const value=(head+.085*wing-.42*duct)*(1-.43*hood-.18*crease-.24*socket-(brows?.34:0)*arch-.14*temple-.09*border+.05*lips);
   for(let j=0;j<3;j++)out[j]=value*out[j]+grain*8+(j===0?15:2)*wing;
  }else if(m.layer==='hair'){
   if(m.kind==='brow'||m.kind==='lash'){
    pigmentAt(maps.brows,177+tile(1.71*x,56),157+tile(y,6),out);
    for(let c=0;c<3;c++)out[c]*=(m.kind==='lash'?.4:.63)+.13*m.tone;
   }else{
    const angle=atan2(x,z-15),bundle=m.kind==='weave'||m.onBundle;
    const bun=m.kind==='knot'||m.name.startsWith('Wrapped knot');
    const isFibre=m.fibre;
    if(bun)pigmentAt(maps.bun,263+x*1.12,245+(1595-y)*1.17,out);
    else pigmentAt(maps.braid,186+tile(.78*x+.66*z,59),48+tile(.88*y+.77*x,14),out);
    const mix=[0,0,0];let total=0;
    for(let j=0;j<6;j++){
     const weight=fade(cos(angle-azimuth[j]*Math.PI/180),.43,1)**3;
     if(!weight)continue;
     const loc=medicUV(views['face-'+(j+1)],x,y,z);
     const q=weight*fade(pigmentAt(maps.scalp[j],...loc,dab),13,1);
     for(let c=0;c<3;c++)mix[c]+=q*dab[c];
     total+=q;
    }
    let glint=0;
    if(isFibre){
     if(!axis.has(m))axis.set(m,strandAxes(m));
     strandLight(axis.get(m),x,y,z,S,C,lobes);
     glint=(lobes[0]*11+lobes[1]*9)*(.39+m.tone);
     if(m.kind==='silver')glint+=22+37*m.tone;
    }
    const lit=pixels[k]/(bundle?65:48);
    const wave=sin(.71*x+.64*y+.47*z+.77*sin(.431*x+.46*z));
    for(let c=0;c<3;c++){
     const blend=fade(total,.02,.53)*(bun?.36:bundle?.68:.89);
     const fiber=out[c]+blend*(mix[c]/(total||1)-out[c]);
     const gain=isFibre?.78+.44*m.tone:bundle?.21+1.18*lit:.39+.55*lit;
     out[c]=gain*fiber+glint+wave*2.32+grain*6;
    }
   }
  }else continue;
  for(let j=0;j<3;j++)pixels[k+j]=out[j];
 }
}
export const medicHelpers=[patternRow,medicEdge,pigmentIsland,pigmentAt,resolveCoverage,strandAxes,strandLight,medicMaps,medicUV];
