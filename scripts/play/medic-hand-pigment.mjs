import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {neck,wrist} from './medic-shirt.mjs';

// Skin-only regions in the individual medic cells. The thumb beds
// occupy just a few pixels in the original 724 px standing sheet.
export function medicHandMaps(sheets,views){
 const skin=(r,g,b)=>r-g>23&&g-b>5&&r>52&&r-g<71;
 const cut=(id,p)=>pigmentIsland(sheets[id.split('-')[0]],views[id].cell,[p],[],skin);
 const box=(id,l,t,r,b)=>cut(id,[[l,t],[r,t],[r,b],[l,b]]);
 return {
  rightWrist:box('body-3',189,354,207,365),
  leftWrist:box('body-5',105,352,119,364),
  rightBack:cut('rear-1',[[427,672],[450,667],[467,709],[460,730],[433,722]]),
  leftBack:cut('rear-2',[[77,682],[110,677],[104,721],[79,727]]),
  rightPalm:cut('rear-2',[[378,681],[396,685],[390,733],[381,747],[376,719]]),
  leftPalm:cut('rear-1',[[136,682],[160,676],[152,721],[137,735],[131,712]]),
  rightKnuckle:box('body-3',193,372,219,381),
  leftKnuckle:box('body-5',92,370,117,380),
  rightThumb:box('body-1',159,369,167,384),
  leftThumb:box('body-1',333,367,340,384),
  rightFinger:cut('rear-1',[[438,728],[461,735],[450,758],[429,772],[425,762]]),
  leftFinger:cut('rear-2',[[80,728],[101,727],[112,767],[96,773],[86,754]]),
  rightNail:box('body-1',162,386,167,394),
  leftNail:box('body-1',332,385,337,394),
  throat:cut('face-1',[[203,358],[250,374],[309,362],[311,393],[260,418],[212,403]]),
  nape:box('face-4',215,333,314,344)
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

export function finishMedicHands(parts,pixels,ids,xyz,depth,w,h,sheets,views){
 const maps=sheets.medicHands??=medicHandMaps(sheets,views);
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
   const d=pigmentAt(maps[side+suffix],u,v,tmp);
   for(let c=0;c<3;c++)rgb[c]+=t*clamp(1-d/6)*(tmp[c]-rgb[c]);
  };
  const light=pixels[k]/151,jitter=sin(117.21*x+63.87*y+52.99*z)*1784;
  let gain=.464+.668*light,detail=(jitter-floor(jitter)-.5)*12.1;
  if(m.kind==='nail'){
   const {origin:[u,v,d],w,h,key}=m.bed;
   const i=dot(x-u,y-v,z-d,m.bed.u)/w,j=dot(x-u,y-v,z-d,m.bed.v)/h;
   pigmentAt(maps[side+'Nail'],(sign>0?164:334)+i*1.69,389+j*3.1,rgb);
   gain=(.743+.249*light)*(key.endsWith('thumb')?1.107:1.023);
   detail+=19*clamp((j-.69-.074*i*i)*6.86)-7*clamp((abs(i)**2.88+abs(j)**2.88-.62)*2.71)
    +11*bell(i+.27,.174)*bell(j,.82)+8*bell(j+.68+.18*i*i,.124);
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
   const thumb=clamp((26-dist[0])/14)*clamp((881-y)/34)*clamp((z-49)/18);
   const finger=clamp((828-y)/21);
   const palm=clamp((247-r+.227*(51-z))/25)*clamp((r-196)/17);
   const fromCuff=wrist(x,z)-y;
   const tx=tile(.53*z+.33*x+.147*y,19),ty=tile(.54*y-.21*z+.073*x,31);
   pigmentAt(maps[side+'Back'],(sign>0?436:82)+tx,684+ty,rgb);
   uv('Wrist',(sign>0?190:106)+tx*.61,354+ty*.24,.88*clamp((y-848)/26));
   uv('Palm',(sign>0?379:136)+tx*.61,687+tile(.57*y+.152*x,32),.77*palm*clamp((y-802)/21));
   uv('Knuckle',(sign>0?195:95)+tx,373+ty*.2,bell(y-818,12)*(1-thumb));
   uv('Thumb',(sign>0?160:334)+tx*.231,371+ty*.33,thumb*.76);
   uv('Finger',(sign>0?436:86)+tx*.75,736+ty*.77,clamp((817-y)/29)*(1-thumb)*.74);
   let gap=Infinity;
   for(let j=0;j<5;j++)if(j!==digit)gap=min(gap,dist[j]);
   const web=bell(gap-nearest,5.2)*clamp((845-y)/21)*clamp((22-gap)/8);
   const jointEdge=min(t,bone.length-t);
   const fold=bell(jointEdge,1.2)+.62*bell(jointEdge-2.66,.81);
   gain*=1-.355*bell(fromCuff,8.8)-.166*bell(fromCuff,22)-.571*web-.049*palm;
   const sideLight=clamp((light-.76)*2.1);
   gain*=1+.051*sideLight-.079*finger*clamp((r-223)/19);
   detail+=7.2*bell(nearest-8,2.3)*finger-7.4*bell(gap-13.8,3.3)*finger;
   detail-=18*palm*bell(y-825+.28*(z-56),1.73);
   detail+=5.5*palm*bell(y-822+.28*(z-56),2.41);
   detail-=8.2*palm*bell(y-853-.51*(z-43),1.51);
   gain*=1-.061*bell(y-819,7)*(1-thumb)-.116*fold*finger;
   gain*=1+.071*sin(.28*z+.036*y+.031*x)*bell(y-851,26)*(1-palm);
   detail+=3.59*sin(.96*x+.34*z+.68*y)*bell(y-817,16)+15*(1-palm)*bell(y-828,5.4)*bell(z-bone.p[2],6.8);
   const vein=z-41-.36*(y-841)-5.8*sin(.123*y+.04*x);
   const tendon=z-56+.41*(y-836)-2.8*sin(.104*y+.042*x);
   detail+=bell(y-846,29)*(1-palm)*clamp((r-230)/19)*
    (15*bell(vein,2.16)-6*bell(vein+2.74,1.63)+11*bell(tendon,2.21)-5*bell(tendon-2.91,1.51));
   detail-=9*bell(y-874+.083*z,1.21)*clamp((251-r)/16);
   detail+=1.38*sin(1.69*y+.152*z+.41*sin(x));
   if(joint<2)detail-=5*finger*bell(t-bone.length+1.55,.68);
   detail-=12*palm*bell(y-839-.196*(z-48)+.01*(z-48)**2,1.15);
   for(const bed of beds){
    const dx=x-bed.origin[0],dy=y-bed.origin[1],dz=z-bed.origin[2];
    const u=dot(dx,dy,dz,bed.u)/bed.w,v=dot(dx,dy,dz,bed.v)/bed.h;
    const d=dot(dx,dy,dz,bed.n);
    if(abs(d)<3.7&&abs(u)<1.5&&abs(v)<1.5)detail-=8*bell(abs(u)**2.9+abs(v)**2.9-.96,.33);
   }
  }
  for(let i=0;i<3;i++)pixels[k+i]=gain*rgb[i]+detail;
 }
}

export function finishMedicNeck(parts,pixels,ids,xyz,depth,w,h,sheets,views){
 const maps=sheets.medicHands??=medicHandMaps(sheets,views);
 const {min,max,abs,exp,sin}=Math,clamp=v=>max(0,min(1,v)),bell=(x,w)=>exp(-((x/w)**2));
 const rgb=[];
 for(let i=0;i<depth.length;i++)if(depth[i]&&parts[ids[i]].kind==='skin'){
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(y>1564||abs(x)>63)continue;
  const rise=y-neck(x,z),t=clamp((1550-y)/38)*clamp((65-abs(x))/18);
  const gain=1-.223*bell(rise,8.7)-.116*bell(rise,21.2)-.071*bell(y-1524,11)*clamp(z/49)*t;
  const d=z>0?pigmentAt(maps.throat,257-x*1.11,382+(1526-y)*.72,rgb):pigmentAt(maps.nape,261+x*.94,334+(1555-y)*.41,rgb);
  for(let j=0;j<3;j++)pixels[4*i+j]=gain*(pixels[4*i+j]+t*.37*clamp(1-d/11)*(rgb[j]-pixels[4*i+j]))+t*1.45*sin(y*1.98+x*.79);
 }
}
