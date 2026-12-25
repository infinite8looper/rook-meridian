import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

// Cell-local cuts in orderly 01. The small painted thumbnails and
// knuckles are enclosed separately from the longer finger strips.
export function orderlyHandMaps(sheets,views){
 const warm=(r,g,b)=>r>61&&r>g+20&&g>b+7&&r-g<72;
 const light=(r,g,b)=>r>118&&r>g+19&&g>b+5;
 const cut=(id,points,test=warm)=>pigmentIsland(sheets[id.split('-')[0]],views[id].cell,[points],[],test);
 const rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
 return {
  rightWrist:cut('body-1',[[122,348],[139,348],[142,359],[125,364]]),
  leftWrist:cut('body-1',[[317,348],[334,348],[336,363],[315,361]]),
  rightBack:cut('rear-1',[[408,688],[441,677],[455,713],[448,731],[421,722]]),
  leftBack:cut('rear-2',[[87,680],[117,690],[109,723],[80,732],[73,711]]),
  rightKnuckle:cut('body-3',[[181,367],[209,367],[215,381],[185,383]]),
  leftKnuckle:cut('body-5',[[103,368],[131,367],[130,382],[103,381]]),
  rightFinger:cut('rear-1',[[424,742],[456,734],[453,765],[435,789],[411,798],[416,786],[429,768]]),
  leftFinger:cut('rear-2',[[76,738],[99,743],[105,766],[119,790],[113,799],[85,777]]),
  rightPalm:cut('rear-2',[[401,682],[433,683],[427,737],[399,769],[397,753]]),
  leftPalm:cut('rear-1',[[105,683],[139,682],[139,747],[129,754],[105,740]]),
  rightNail:cut('body-1',rect(145,381,152,393),light),
  leftNail:cut('body-1',rect(309,381,315,393),light),
  rightThumb:cut('body-1',[[139,365],[146,367],[150,379],[146,380],[142,373]]),
  leftThumb:cut('body-1',[[317,363],[322,366],[316,379],[310,379]]),
  throat:cut('face-1',[[178,364],[224,388],[290,395],[346,360],[349,394],[265,452],[180,397]]),
  nape:cut('face-4',[[175,333],[271,319],[349,333],[348,352],[273,344],[176,350]])
 };
}
export function registerHands(skin,nails){
 const frame={};
 for(const side of ['right','left']){
  const chains=['thumb','index','middle','ring','pinky'].map(name=>skin.digits[side+'-'+name]);
  const bones=[];
  for(const [digit,chain] of chains.entries())for(let joint=0;joint<3;joint++){
   const p=chain[joint],d=chain[joint+1].map((v,k)=>v-p[k]),length=Math.hypot(...d);
   bones.push({digit,joint,p,axis:d.map(v=>v/length),length});
  }
  const beds=nails.filter(m=>m.bed.key.startsWith(side)).map(m=>m.bed);
  frame[side]={chains,bones,beds};
 }
 return frame;
}

export function finishOrderlyHands(parts,pixels,ids,xyz,depth,w,h,sheets,views){
 const maps=sheets.orderlyHands??=orderlyHandMaps(sheets,views);
 const {exp,cos,sin,min,max,floor,hypot,abs}=Math;
 const clamp=t=>max(0,min(1,t)),bell=(x,r)=>exp(-((x/r)**2));
 const tile=(x,w)=>abs(x-2*w*floor(.5+x/(2*w)));
 const dot=(x,y,z,n)=>x*n[0]+y*n[1]+z*n[2];
 const rgb=[],tmp=[],dist=[];
 for(let q=0;q<depth.length;q++){
  if(!depth[q])continue;
  const m=parts[ids[q]];
  if(m.kind!=='hand'&&m.kind!=='nail')continue;
  const x=xyz[3*q],y=xyz[3*q+1],z=xyz[3*q+2],k=4*q;
  const side=x>0?'right':'left',sign=x>0?1:-1,r=abs(x);
  const {bones,beds}=sheets.handFrame[side];
  const uv=(suffix,u,v,t)=>{
   pigmentAt(maps[side+suffix],u,v,tmp);
   for(let c=0;c<3;c++)rgb[c]+=t*(tmp[c]-rgb[c]);
  };
  const light=pixels[k]/151,jitter=sin(134.18*x+54.93*y+24.42*z)*994;
  const noise=jitter-floor(jitter)-.5;
  let gain=.476+.633*light,detail=noise*9;
  if(m.kind==='nail'){
   const {origin:[u,v,d],w,h,key}=m.bed;
   const i=dot(x-u,y-v,z-d,m.bed.u)/w,j=dot(x-u,y-v,z-d,m.bed.v)/h;
   pigmentAt(maps[side+'Nail'],(sign>0?148:312)+i*1.98,387+j*4,rgb);
   const edge=clamp((abs(i)**2.7+abs(j)**2.7-.58)*2.9);
   gain=(.76+.223*light)*(key.endsWith('thumb')?1.14:1.037);
   detail+=21*clamp((j-.64-.092*i*i)*6.6)-9*edge+13*bell(i+.32,.18)*bell(j,.76)+9*bell(j+.65+.17*i*i,.155);
  }else{
   let nearest=Infinity,bone,t=0;
   for(let j=0;j<5;j++)dist[j]=Infinity;
   for(const b of bones){
    const dx=x-b.p[0],dy=y-b.p[1],dz=z-b.p[2];
    const projection=dot(dx,dy,dz,b.axis);
    const along=min(b.length,max(0,projection)),distance=Math.sqrt(max(0,dx*dx+dy*dy+dz*dz-along*(2*projection-along)));
    if(distance<nearest){nearest=distance;bone=b;t=along}
    dist[b.digit]=min(dist[b.digit],distance);
   }
   const {joint,digit}=bone;
   const thumb=clamp((28-dist[0])/14)*clamp((875-y)/38)*clamp((z-35)/20);

   const finger=clamp((813-y)/25),palm=clamp((254-r+.29*(44-z))/23)*clamp((r-204)/16);
   const fromCuff=902-.14*(r-246)+.13*(z-32)-y;
   const tx=tile(.57*z+.33*x+.131*y,21),ty=tile(.57*y-.22*z+.039*x,29);
   pigmentAt(maps[side+'Back'],(sign>0?419:82)+tx,691+ty,rgb);
   uv('Wrist',(sign>0?124:317)+tile(.34*x+.41*z,14),349+tile(.49*y,9),.88*clamp((y-858)/38));
   uv('Palm',(sign>0?403:109)+tx,688+tile(.64*y+.11*x,43),palm*clamp((y-799)/24));
   uv('Knuckle',(sign>0?185:104)+tx,370+tile(y*.35+x*.14,10),bell(y-817,13)*(1-thumb));
   uv('Thumb',(sign>0?141:314)+tx*.27,367+ty*.31,thumb*.67);
   uv('Finger',(sign>0?426:83)+tx,745+ty,clamp((814-y)/33)*(1-thumb)*.58);
   let gap=Infinity;
   for(let j=0;j<5;j++)if(j!==digit)gap=min(gap,dist[j]);
   const web=bell(gap-nearest,5.7)*clamp((840-y)/22)*clamp((23-gap)/8);
   const jointEdge=min(t,bone.length-t);
   const fold=bell(jointEdge,1.21)+.61*bell(jointEdge-2.91,.82);
   gain*=1-.275*bell(fromCuff,10.5)-.102*bell(fromCuff,23)-.51*web-.038*palm;
   gain*=1+.057*bell(y-815,13)*(1-thumb)-.086*fold*finger;
   gain*=1+.062*sin(.31*z+.021*y+.041*x)*bell(y-856,33)*(1-palm);
   detail+=3.4*sin(.84*x+.37*z+.79*y)*bell(y-816,14);
   const vein=z-37-.44*(y-837)-6.4*sin(.138*y+.044*x);
   const vein2=z-46+.54*(y-836)-4.4*sin(.117*y+.049*x);
   detail+=bell(y-848,28)*(1-palm)*clamp((r-233)/17)*
    (21*bell(vein,2.5)-9*bell(vein+3.1,1.81)+15*bell(vein2,2)-7*bell(vein2-3,1.65));
   detail-=11*bell(y-877+.09*z,1.33)*clamp((256-r)/15);
   detail+=1.21*sin(1.57*y+.141*z+.33*sin(x));
   if(joint<2)detail-=5.5*finger*bell(t-bone.length+1.7,.68);
   if(palm>0)detail-=12*palm*bell(y-843-.22*(z-44)+.012*(z-44)**2,1.28);
   for(const bed of beds){
    const dx=x-bed.origin[0],dy=y-bed.origin[1],dz=z-bed.origin[2];
    const u=dot(dx,dy,dz,bed.u)/bed.w,v=dot(dx,dy,dz,bed.v)/bed.h;
    const d=dot(dx,dy,dz,bed.n);
    if(abs(d)<3.8&&abs(u)<1.5&&abs(v)<1.5)detail-=10*bell(abs(u)**2.58+abs(v)**2.58-.95,.28);
   }
  }
  for(let i=0;i<3;i++)pixels[k+i]=gain*rgb[i]+detail;
 }
}

export function finishOrderlyNeck(parts,pixels,ids,xyz,depth,w,h,sheets,views){
 const maps=sheets.orderlyHands??=orderlyHandMaps(sheets,views);
 const {min,max,abs,exp,sin}=Math,clamp=v=>max(0,min(1,v)),bell=(x,w)=>exp(-((x/w)**2));
 const rgb=[];
 for(let i=0;i<depth.length;i++)if(depth[i]&&parts[ids[i]].kind==='skin'){
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(y>1581||abs(x)>66)continue;
  const seam=1537-.32*z-26*bell(x,31)*clamp(z/47),rise=y-seam;
  const t=clamp((1558-y)/39)*clamp((67-abs(x))/18);
  const gain=1-.39*bell(rise,9.7)-.13*bell(rise,23.1)-.12*bell(y-1531,9)*clamp(z/53)*t;
  if(z>0)pigmentAt(maps.throat,261-x*1.17,392+(1541-y)*.81,rgb);
  else pigmentAt(maps.nape,265+x*1.21,331+(1573-y)*.44,rgb);
  for(let j=0;j<3;j++)pixels[4*i+j]=gain*(pixels[4*i+j]+t*.33*(rgb[j]-pixels[4*i+j]))+t*1.3*sin(y*2+x*.83);
 }
}
