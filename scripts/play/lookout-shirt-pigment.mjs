import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

// Local pixels in the lookout's own body and rear cells. Keep metal,
// reflectors, elbow suede, leather, cloth repairs and knit independent.
export function lookoutSwatches(sheets,views){
 const box=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]];
 const cut=(id,loops,filter,holes=[])=>pigmentIsland(sheets[id.split('-')[0]],views[id].cell,loops,holes,filter);
 const rust=(r,g,b)=>r>b+14&&r>g+8&&r>40&&r<177;
 const grey=(r,g,b)=>r<g+23&&r>47;
 return {
  front:cut('body-1',[[[185,150],[208,138],[236,156],[235,323],[172,323],[183,264]],
   [[246,154],[267,138],[298,154],[293,236],[306,319],[245,322]]],rust,
   [box(181,174,302,184),box(260,184,295,240),box(201,284,225,315)]),
  back:cut('body-4',[[[101,153],[139,132],[188,131],[221,151],[211,245],[229,323],[96,321],[110,232]]],
   rust,[box(97,164,227,182)]),
  grain:cut('rear-1',[[[149,357],[280,346],[288,490],[278,600],[146,602],[170,468]]],rust,[box(247,416,287,472)]),
  yoke:cut('rear-2',[[[254,258],[321,248],[370,254],[401,306],[238,309]]],rust,[box(233,252,272,287)]),
  sleeve:cut('rear-1',[[[313,303],[342,290],[368,323],[381,410],[330,425],[307,387]],
   [[342,538],[395,525],[420,626],[368,639]]],rust),
  elbow:cut('rear-1',[[[332,434],[379,425],[398,508],[347,521],[319,476]]],grey),
  belt:cut('rear-1',[box(159,613,275,631)],rust),
  mend:cut('body-1',[box(205,289,220,308)],rust),
  pouch:cut('body-1',[box(266,208,289,232),box(264,197,269,230)],rust),
  knit:cut('rear-1',[[[215,216],[260,212],[284,228],[220,236]],[[374,653],[414,642],[421,678],[391,686]]]),
  tape:cut('rear-2',[[[253,325],[308,318],[377,320],[405,332],[404,337],[308,330],[255,338]]],(r,g,b)=>g>88&&r<b+33),
  tab:cut('body-1',[[[294,139],[300,141],[313,150],[311,154],[293,143]]],(r,g,b)=>g>119),
  stud:cut('rear-1',[box(296,610,304,621)]),
  pen:cut('body-1',[box(270,186,273,201),box(276,188,279,202)])
 };
}

export function dyeLookoutShirt(parts,rgba,ids,xyz,depth,width,height,sheets,views){
 const maps=sheets.lookoutJacket??=lookoutSwatches(sheets,views);
 const {sin,cos,abs,min,max,floor,atan2}=Math;
 const clamp=x=>max(0,min(1,x));
 const tile=(t,r)=>abs(t-2*r*floor(.5+t/(2*r)));
 const noise=(x,y,z)=>{
  const s=sin(89.317*x+13.77*y+68.183*z)*6871;
  return s-floor(s)-.5;
 };
 const a=[],b=[];
 const detail=[];
 const grain=(u,v)=>{
  pigmentAt(maps.grain,u,v,detail);
  const main=detail[0];
  pigmentAt(maps.grain,u+1.08,v-1.84,detail);
  const high=main-detail[0]*.5;
  pigmentAt(maps.grain,u-1.08,v+1.84,detail);
  return max(-27,min(27,high-detail[0]*.5));
 };
 const fetch=(id,u,v)=>pigmentAt(maps[id],u,v,a);
 const blend=(id,u,v,t)=>{
  const d=pigmentAt(maps[id],u,v,b);
  const weight=t*clamp(1-d/11);
  for(let c=0;c<3;c++)a[c]+=(b[c]-a[c])*weight;
 };
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=parts[ids[i]];
  if(m.layer!=='jacket')continue;
  const kind=m.kind,k=i*4,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  const r=abs(x),jitter=noise(x,y,z),fuzz=noise(floor(x*.88),floor(y*.88),floor(z*.88));
  const light=rgba[k]/128,wx=.39*x+.47*z,wy=.84*y-.16*x;
  let gain=.50+.555*light,wear=10*jitter+8*fuzz;
  const belt=()=>fetch('belt',161+tile(wx,109),614+tile(.39*y+.08*z,14));
  const metal=()=>fetch('stud',297+tile(x+z,5),611+tile(.7*y,8));
  if(kind==='flight'){
   const arm=clamp((r-147-.09*max(0,1165-y))/22);
   const lo=clamp((y-941)/15);
   fetch('grain',183+tile(wx+.19*x,85),370+tile(wy,220));
   if(z>0)blend('front',240-.401*x,711-.404*y,.88*clamp(z/68)*(1-arm));
   else blend('back',165+.401*x,711-.405*y,.85*clamp(-z/71)*(1-arm));
   if(y>1345)blend('yoke',277+tile(wx+.27*x,75),277+tile(.63*y-.28*z,25),.75*clamp((y-1345)/39));
   if(arm){
    const azimuth=atan2(z+12,r-185);
    const cross=(z+12)*.49+.32*x+14*sin(azimuth);
    if(y>1090)blend('sleeve',328+tile(cross,35),326+tile(.63*y-.15*z-.17*x,75),arm*.86*clamp((y-1090)/86));
    if(y<1180)blend('sleeve',367+tile(cross,28),546+tile(wy,80),arm*.91*clamp((1180-y)/86));
    gain*=.92+.09*clamp((y-918)/82);
   }
   if(lo<1&&!arm)blend('belt',165+tile(wx,95),614+tile(y*.43,14),1-lo);
   if(z>76&&r<24)gain*=.74+.26*clamp((r-9)/14);
   if(z>74&&x<-43&&x>-139&&y>1162&&y<1270)
    gain*=.75+.25*clamp(max(-x-129,1170-y,x+55,y-1263)/10);
   const seam=clamp((y-928)/97)*clamp((1375-y)/107)*clamp((z+150)/44);
   gain*=1-.35*seam*clamp(1-abs(r-146)/29);
   gain*=1-.24*clamp((r-102)/46)*clamp((1274-y)/91)*clamp(1-abs(z)/98);
   if(y<965&&r<176)gain*=1+clamp((965-y)/13)*(-.13+.12*sin((y-926)*.33));
   if(y>1374&&r<171)gain*=1-.21*clamp((y-1374)/47);
   const fold=arm*clamp((y-1070)/130)*clamp((1402-y)/45);
   const t=.088*z+sin(.061*y)+.035*r;
   gain*=1+fold*(.084*cos(t)+.073*sin(x*.087+y*.052+.044*z));
   if(y<965&&z<0)gain*=1-.22*clamp((r-111)/9)*clamp((177-r)/6)*clamp((965-y)/19);
   wear+=1.01*grain(223+tile(.84*x+.17*z+.15*y,20),365+tile(.82*y+.24*x-.12*z,228));
  }else if(kind==='rib'||kind==='ribEdge'){
   fetch('knit',389+tile(.4*x+.55*z,22),653+tile(.38*y,22));
   const cuff=y<1000,cx=cuff?Math.sign(x)*228:0,cz=cuff?36-(y-855)*.16:0;
   const v=atan2(x-cx,z-cz)*(cuff?48:84)+.013*y+.17*sin(.09*z);
   gain*=.97+.24*sin(v)+.07*sin(2*v);
   if(kind==='ribEdge')gain*=.73;
  }else if(kind==='guard'){
   fetch('elbow',341+tile(.29*x+.65*z,35),439+tile(.61*y-.04*x,63));
   gain*=.89+.093*cos(y*.11+1.8*sin(z*.037)+x*.078);
   wear+=9*fuzz+5*sin(x*.245+y*.25-z*.211)*sin(.62*y+.6*z);
  }else if(kind==='tape'||kind==='edge'){
   fetch('tape',267+tile(.7*x+.34*z,100),323+tile(.48*y+.04*x,6));
   gain*=kind==='edge'?.76:.93;
   wear+=12*fuzz;
  }else if(kind==='pouch'){
   fetch('pouch',267+tile(.37*x+.39*z,20),210+tile(.47*y,20));
   gain*=1.16;
   wear+=1.05*grain(223+tile(.7*x+.5*z,20),365+tile(.84*y+.16*z,226));
  }else if(kind==='mend'){
   fetch('mend',206+tile(.35*x,12),290+tile(.39*y,15));
  }else if(kind==='tab'){
   fetch('tab',295+tile(.32*x,14),140+tile(z*.35,10));
  }else if(['steel','stud','teeth','nickel','ink'].includes(kind)){
   if(kind==='ink'||kind==='steel')fetch('pen',270+tile(x,7),187+tile(y*.6,14));
   else metal();
   gain=.18+light*.87;
   if(kind==='teeth')gain*=.84+.46*sin(y*1.64+.1*x);
   if(kind==='nickel')gain*=1.51;
   if(kind==='ink'||kind==='steel')gain*=kind==='ink'?.28:.55;
   if(light>1)wear+=42*(light-1);
  }else{
   belt();
   if(kind==='welt')gain*=.65+.24*light;
   if(kind==='flap')gain*=1.1;
   if(kind==='darn')wear+=8;
   if(kind==='stitch'&&m.name.includes('Back dart'))gain*=.69;
   if(kind==='stitch')gain*=1.26+.34*sin(y*1.1+.95*x+z*.69);
   if(kind==='darn')gain*=1.17+.33*noise(floor(x),floor(y),floor(z));
   if(kind==='shade')gain*=.35;
   if(kind==='lining')gain*=.46;
  }
  for(let c=0;c<3;c++)rgba[k+c]=gain*a[c]+wear;
 }
}
