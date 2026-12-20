// Painted landmarks use Tobin's 512-pixel portrait cells. Keep every
// tap inside the same surface. Eyebrows, eyes, curls, lips and leather
// are cut out of the skin samples before padding.
import {senetContact} from './senet-pigment.mjs';
import {strandLight,strandAxes} from './cast-strands.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

export function tobinCharts(sheets,views){
 const warm=(r,g,b)=>r>40&&r-g>12&&g-b>3;
 const patch=(i,p,holes=[],accept=warm)=>pigmentIsland(sheets.face,views['face-'+i].cell,[p],holes,accept);
 const front=patch(1,[
  [171,116],[187,98],[208,87],[226,84],[241,90],[267,94],[289,79],[314,83],
  [332,91],[347,139],[348,168],[346,195],[355,222],[347,249],[343,264],
  [342,300],[326,319],[306,337],[281,353],[265,360],[242,359],
  [207,340],[173,308],[167,271],[162,242],[156,217],[169,176]
 ],[
  [[173,176],[180,163],[201,161],[234,177],[235,185],[211,181],[190,180]],
  [[277,182],[300,166],[327,163],[340,175],[330,180],[308,176],[282,187]],
  [[186,198],[201,187],[219,186],[236,193],[246,200],[224,204],[205,205]],
  [[272,200],[287,187],[307,184],[324,191],[332,200],[309,203],[290,203]],
  [[214,300],[236,289],[260,288],[283,289],[310,294],[299,309],[275,313],[240,313]]
 ]);
 const mouth=patch(1,[[219,298],[237,294],[260,294],[284,293],[301,295],[284,302],
  [267,308],[243,307],[226,303]],[],(r,g,b)=>r>30&&r-g>6);
 const right=patch(3,[
  [255,252],[279,232],[312,214],[325,196],[338,175],[328,116],[331,94],[324,67],
  [357,76],[382,104],[408,157],[400,188],[398,196],[411,218],[427,253],
  [424,262],[395,268],[389,287],[378,289],[373,307],[388,317],[389,346],
  [376,357],[345,354],[303,339],[269,317],[253,291]
 ],[[[330,183],[367,166],[404,164],[408,183],[382,185],[354,192]],
  [[355,201],[373,183],[393,191],[386,202],[369,207]]]);
 const left=patch(5,[
  [115,163],[132,116],[155,86],[182,71],[176,131],[186,173],[202,191],
  [221,211],[237,225],[251,234],[258,252],[255,285],[243,305],[224,321],
  [177,344],[145,354],[123,346],[122,317],[136,305],[137,285],[120,280],
  [114,264],[91,255],[98,239],[117,207],[122,189]
 ],[[[112,178],[135,162],[160,163],[197,182],[186,191],[166,187],[144,179]],
  [[125,189],[149,181],[166,188],[177,198],[145,203],[133,197]]]);
 const rightEar=patch(3,[[181,186],[193,169],[212,162],[231,164],[236,174],[240,186],
  [240,205],[247,220],[253,237],[253,259],[247,268],[234,265],[208,249],[191,224],[181,201]]);
 const leftEar=patch(5,[[263,215],[275,194],[280,171],[293,162],[313,165],[323,178],
  [325,203],[314,225],[294,251],[275,261],[264,258],[263,244]]);
 const throat=patch(1,[[180,333],[213,356],[241,365],[272,366],[304,350],
  [332,328],[333,380],[319,415],[303,434],[257,484],[235,468],[200,422],[179,368]]);
 const nape=patch(4,[[187,283],[222,291],[248,297],[266,312],[284,294],[319,286],
  [340,279],[332,321],[274,328],[190,334]]);
 const rightNeck=patch(3,[[160,302],[195,264],[233,277],[252,304],[281,351],
  [296,385],[283,409],[223,363],[167,329]]);
 const leftNeck=patch(5,[[214,361],[250,313],[275,271],[314,269],[345,293],
  [344,330],[295,352],[237,400]]);
 const cheek=patch(1,[[181,233],[200,237],[188,272],[176,270]]);
 return {front,mouth,left,right,leftEar,rightEar,throat,nape,rightNeck,leftNeck,cheek};
}

// Coordinates stay attached to the rest mesh through a turn. Choose
// between measured near-side charts using local anatomy, never yaw.
export function tobinFlesh(maps,views,x,y,z,light,out,tmp){
 const {sin,cos,abs,exp,min,max,floor}=Math;
 const bell=t=>exp(-t*t);
 function ramp(q,a,b){const k=min(1,max(0,(q-a)/(b-a)));return k*k*(3-2*k)}
 const a=abs(x+1.34),right=x>0;
 function transfer(map,view,k,pad,du=0,dv=0){
  if(k<=0)return;
  const f=8000/(8000-x*view.sin-z*view.cos);
  const u=f*(view.center-256+view.scale*(z*view.sin-x*view.cos));
  const v=f*(view.level-y)*view.scale;
  const edge=pigmentAt(map,255.5+view.rollCos*u-view.rollSin*v+du,
   255.5+view.rollSin*u+view.rollCos*v+dv,tmp);
  const gain=k*ramp(edge,pad,0);
  for(let c=0;c<3;c++)out[c]+=gain*(tmp[c]-out[c]);
 }
 const grain=sin(7.03*floor(x*3)+73.43*floor(y*3)+31.17*floor(z*3))*4123.97;
 const noise=grain-floor(grain)-.5;
 const wide=sin(.61*x+.53*y+.47*z)*sin(.21*y-.46*x);
 const mirror=(q,h)=>h-abs(h-abs(q)%(2*h));
 pigmentAt(maps.cheek,179+mirror(x+.85*z+.35*y+wide*2.1,11),240+mirror(1.22*y+.42*x+wide,21),tmp);
 for(let c=0;c<3;c++)out[c]=[149,94,69][c]*.88+tmp[c]*.12;
 const frontal=views['face-1'],profile=views[right?'face-3':'face-5'];
 const chin=1494+.012*(a-7)**2;
 const jaw=ramp(y,chin-6,chin+4)*ramp(z,16,66);
 const neck=ramp(y,1544,1497);
 transfer(right?maps.rightNeck:maps.leftNeck,profile,ramp(a,14,47)*neck,18);
 transfer(maps.nape,views['face-4'],ramp(z,20,-26)*neck,16);
 transfer(maps.throat,frontal,neck*ramp(z,-10,39)*(1-jaw),23);
 const side=ramp(a,20,57)*ramp(z,1,38);
 const face=ramp(z,28,78)*max(jaw,ramp(y,1524,1550));
 transfer(maps.front,frontal,face*ramp(y,1682,1660),19,.8*ramp(y,1540,1508));
 transfer(right?maps.right:maps.left,profile,side*ramp(y,1683,1654),23);
 const ear=ramp(a,62,76)*ramp(z,24,12)*ramp(y,1544,1557)*ramp(y,1631,1616);
 transfer(right?maps.rightEar:maps.leftEar,profile,ear*.98,10);
 const u=a-29.85,t=y-1604.2;
 const bag=bell((t+9+.18*u)/2.3)*bell(u/15)*face;
 const crease=bell((t+11+.25*u)/1.47)*bell(u/13)*face;
 const lipY=y-1534.2-.0018*a*a;
 const lip=ramp(a,28,21)*ramp(abs(lipY),6.3,2.7)*ramp(z,82,104);
 transfer(maps.mouth,frontal,.89*lip,8,.86,-1);
 const seam=bell(lipY/.94)*ramp(a,28,22)*ramp(z,81,101);
 const socket=bell(u/16)*bell(t/6.9)*face;
 // The upper fold arcs down toward the tear duct. The lower lid
 // catches a thin strip of light before the first crease.
 const upper=3.1-.031*(u-2.3)**2;
 const lower=-4.9+.01*(u+1.3)**2;
 const width=ramp(abs(u-1),16,10)*face;
 const rim=bell((t-upper-.54)/1.27)*width;
 const fold=bell((t-upper-3.57)/.89)*width;
 const wet=bell((t-lower+.61)/.67)*width;
 const lid=bell((t-lower+2.75)/1.06)*width;
 const nose=bell((a-10.1)/4.3)*bell((y-1557-.18*a)/2.07)*ramp(z,99,116);
 const whisker=ramp(1552-y,1,38)*ramp(z,29,75)*jaw*(1-lip);
 const sun=.793+.25*light-.19*socket-.36*rim-.135*fold-.17*lid+.11*wet-.32*seam-.21*nose-.11*crease+.069*bag;
 const stubble=whisker*max(0,noise-.31)*153;
 const speck=noise*10+wide*2.8+stubble*.58;
 for(let c=0;c<3;c++)out[c]=out[c]*sun+speck;
}

export function tobinEye(out,x,y,z,s,S,C){
 const {sin,hypot,exp,atan2,max,min}=Math;
 const bell=t=>exp(-t*t),smooth=x=>{const u=max(0,min(1,x));return u*u*(3-2*u)};
 const u=x+.31*s,v=y-.08,r=hypot(u,v),a=atan2(v,u);
 const fine=sin(67*a+.65*r)+.64*sin(124*a-1.72*r)+.49*sin(41*a);
 const iris=1-smooth((r-5.6)/.64),border=bell((r-5.63)/.63),pupil=1-smooth((r-1.83)/.45);
 const cover=1-.39*bell((v-3.12+.032*(u*s-2.3)**2)/1.56)-.21*bell((v+4.9-.01*(u*s+1.3)**2)/1.1);
 const glow=bell((r-2.19)/.9);
 const shadow=(.685-.29*smooth((v+1.3)/5.6)-.24*smooth((r-7)/6))*(.66+.34*smooth((z-4)/9));
 const sx=14.8*(.17*C+.966*S),sz=16*(.966*C-.17*S);
 const shine=bell(hypot(sx-u,1.54-v,z-sz)/.9)*107+bell(hypot(sx-u+1.35,1.52-v,z-sz)/1.05)*55;
 for(let c=0;c<3;c++){
  const ring=[104,106,91][c]+fine*12+glow*[27,13,-4][c]-47*border;
  const white=[150,124,110][c]-max(0,r-8)*[4,6,7][c];
  out[c]=cover*shadow*((1-iris)*white+iris*((1-pupil)*ring+12*pupil))+shine;
 }
}

export function tobinFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured||!sheets.face)return;
 const atlas=sheets.tobin??=tobinCharts(sheets,views);
 const roots=sheets.roots??=tobinRoots(sheets,views);
 const axes=sheets.fibres??=new WeakMap();
 const bed=meshes.find(m=>m.kind==='roots');
 const shade=bed?(sheets.contact??=senetContact([bed])):null;
 const out=[],tmp=[];
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],j=i*4,x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2];
  if(m.kind==='skin'){
   tobinFlesh(atlas,views,x,y,z,pixels[j]/128,out,tmp);
   if(shade&&y>1510){
    const k=.48+.52*shade(x,y,z);
    for(let c=0;c<3;c++)out[c]*=k;
   }
  }
  else if(m.kind==='roots')tobinCrown(roots,x,y,z,pixels[j]/128,out,tmp);
  else if(m.fibre){
   if(!axes.has(m))axes.set(m,tobinTangent(m));
   tobinStrand(m,axes.get(m),x,y,z,S,C,out,tmp);
  }else if(m.kind==='eye'){
   const [cx,cy,pole]=m.vertices[0];
   tobinEye(out,x-cx,y-cy,z-pole+16,cx>0?1:-1,S,C);
  }else continue;
  for(let c=0;c<3;c++)pixels[j+c]=out[c];
 }
}

// The ginger fringe, cool temples and darker nape use different
// parts of the four neutral sheets. Exclude the visible ear and neck.
export function tobinRoots(sheets,views){
 function crop(i,region){
  return pigmentIsland(sheets.face,views['face-'+i].cell,[region],[],
   (r,g,b)=>r>20&&r<202&&g>12&&r-g>=4&&g-b>2);
 }
 return [
  crop(1,[[140,82],[176,54],[208,41],[256,20],[297,30],[349,48],[366,79],
   [352,107],[343,95],[322,68],[298,54],[259,72],[215,60],[177,80],[153,120]]),
  crop(3,[[94,153],[151,86],[201,45],[288,25],[333,51],[308,84],
   [297,151],[254,170],[218,144],[178,160],[161,210],[132,222],[104,189]]),
  crop(5,[[196,63],[220,38],[314,39],[368,60],[418,142],[391,212],[348,223],
   [326,162],[299,146],[253,163],[222,131]]),
  crop(4,[[155,124],[191,66],[236,41],[315,37],[346,72],[383,141],
   [345,220],[322,260],[274,275],[204,259],[168,205]])
 ];
}

export function tobinCrown(maps,x,y,z,light,out,tmp){
 const {abs,max,min,sin,cos}=Math;
 const u=abs(x+1.34),s=x>0?1:-1;
 const f=max(0,min(1,(z+38)/89)),side=max(0,min(1,(u-29)/49));
 const blend=(i,k,a,b)=>{
  if(!k)return;
  const d=pigmentAt(maps[i],a,b,tmp);
  const t=(.94-.76*Math.min(1,d/13))*k;
  for(let c=0;c<3;c++)out[c]+=t*(tmp[c]-out[c]);
 };
 const v=194-1.49*(y-1604);
 const swirl=sin(.27*y+.32*x+.63*sin(.22*z))*cos(.18*y+.21*z);
 const shift=swirl+sin(.7*x+.34*y+.28*z);
 out[0]=81;out[1]=54;out[2]=39;
 blend(0,f,257-1.48*x+shift,v);
 blend(3,1-f,261+1.46*x,v+shift);
 blend(s>0?1:2,side,(s>0?229:286)+s*1.48*z+shift,v);
 const gloss=(.64+.36*light)+swirl*.082;
 for(let c=0;c<3;c++)out[c]*=gloss;
}
export function tobinTangent(m){
 // Use each tapered triangle's centreline to find the local tangent.
 const vertices=m.vertices.map((p,i,all)=>i%3!==1?p:p.map((v,j)=>(v+all[i-1][j]+all[i+1][j])/3));
 return strandAxes({vertices});
}
export function tobinStrand(m,axes,x,y,z,S,C,out,tmp){
 strandLight(axes,x,y,z,S,C,tmp);
 const {tone:t,silver:g}=m;
 const a=tmp[0],b=tmp[1],k=tmp[2];
 const key=.82+.22*Math.sin(Math.PI*k);
 const fiber=m.kind==='brow'?.94:m.kind==='stubble'?1.09:m.kind==='lash'?.63:1.13;
 const warm=key*(26*a+18*b)*(t+.32);
 const pale=(31*a+14*b)*(.52+.73*t);
 const level=.79+.18*k+.05*Math.sin(x*.49+y*.53+z*.38);
 out[0]=fiber*level*((46+112*t*t+warm)*(1-g)+(81+112*t+pale)*g);
 out[1]=fiber*level*((27+78*t*t+.78*warm)*(1-g)+(67+110*t+pale)*g);
 out[2]=fiber*level*((17+54*t*t+.59*warm)*(1-g)+(58+109*t+pale)*g);
}
