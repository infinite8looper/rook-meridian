import {pigmentAt,pigmentIsland} from './cast-islands.mjs';

export const guardHandColors={guardNail:'#808080',hand:'#808080'};

// Native 01 cell coordinates. Deliberately stop short of the cuffs,
// grey between adjacent fingertips, the pockets and the open thumb gap.
export function guardHandMaps(sheets,views){
 const result={};
 function patch(key,id,poly){
  const [left,top]=views[id].cell;
  const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);
  const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
  const shape=poly.map(([a,b])=>[a-x,b-y]);
  const island=pigmentIsland(sheets[id.split('-')[0]],[left+x,top+y,w,h],[shape],[],
   (r,g,b)=>r>g+14&&g>b+4&&r>79);
  const mean=[0,0,0];
  for(let i=0;i<w*h;i++)if(!island.distance[i])
   for(let c=0;c<3;c++)mean[c]+=island.rgb[i*3+c]/island.count;
  result[key]={...island,id,poly,x,y,mean};
 }
 patch('right','rear-1',[[419,694],[458,684],[471,715],[466,730],[452,733],[435,744],[421,713]]);
 patch('left','rear-2',[[85,684],[122,695],[117,722],[106,738],[82,733],[70,727],[74,706]]);
 patch('outerR','body-3',[[181,365],[204,357],[214,366],[216,381],[204,384],[185,381]]);
 patch('outerL','body-5',[[112,355],[137,364],[135,372],[130,382],[103,381],[102,370]]);
 patch('innerR','body-1',[[113,362],[128,356],[139,364],[131,375],[114,381],[110,376]]);
 patch('innerL','body-1',[[314,355],[337,360],[338,378],[324,380],[312,368]]);
 patch('palmR','rear-2',[[405,695],[419,695],[422,717],[417,731],[403,732],[403,710]]);
 patch('palmL','rear-1',[[122,696],[143,694],[141,718],[145,734],[126,739],[120,723]]);
 patch('digitR','rear-1',[[458,740],[468,739],[464,759],[446,777],[433,784],[431,781],[450,761]]);
 patch('digitL','rear-2',[[73,743],[84,744],[89,760],[108,783],[103,785],[83,767],[73,757]]);
 patch('nailR','body-1',[[141,390],[143,390],[145,393],[142,394],[141,392]]);
 patch('nailL','body-1',[[303,391],[306,389],[308,391],[306,393],[303,394]]);
 patch('throat','face-1',[[172,366],[196,385],[239,394],[309,390],[363,365],[356,388],[306,418],[268,438],[207,408],[173,388]]);
 return result;
}

export function guardHandAxes(skin){
 return Object.fromEntries(['left','right'].map(side=>[side,
  ['thumb','index','middle','ring','pinky'].map(k=>{
   const pts=skin.digits[side+'-'+k];
   return pts.slice(1).map((b,i)=>{
    const a=pts[i],v=b.map((p,j)=>p-a[j]),len=Math.hypot(...v);
    return [...a,...v.map(p=>p/len),len];
   });
  })]));
}

// Distances are measured along the fitted segments. A bent finger
// keeps both flexion lines attached to its own joint as the view turns.
export function guardCreases(axes,x,y,z){
 const {min,max,exp,sin,abs}=Math;
 let best=1e9,next=1e9,tip=0,joint=0,u=0,stem=0;
 for(let k=0;k<5;k++){
  let gap=1e9,along=0,at=0;
  for(let j=0;j<3;j++){
   const [a,b,c,i,l,m,length]=axes[k][j];
   const px=x-a,py=y-b,pz=z-c;
   const t=px*i+py*l+pz*m,d=max(0,min(length,t));
   const metric=(px-i*d)**2+(py-l*d)**2+(pz-m*d)**2;
   if(metric<gap){
    gap=metric;
    along=t<length*.5?t:t-length;
    at=t<length*.5?j:j+1;
   }
  }
  if(gap>=best){next=min(next,gap);continue}
  next=best;best=gap;
  joint=at===3?100:along;
  stem=at===0;u=along;tip=k;
 }
 const shade=.37*exp(-.014*max(0,Math.sqrt(next)-8.65)**2);
 const w=joint+.53*sin(.43*x+.29*z)+.19*sin(.86*z+.46*y);
 const line=exp(-1.88*w*w)+.53*exp(-1.57*(w+2.08)**2)+.32*exp(-1.63*(w-2.42)**2);
 const flush=exp(-.029*w*w);
 const rise=exp(-1.19*(w-1.02)**2);
 const ridge=.007*sin(3.8*u+sin(z*.34)+.8*sin(.28*x));
 return [(.076*rise-.192*line)*(stem?.56:1)+ridge-shade,flush,tip];
}

export function guardHandFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured)return;
 const {abs,max,min,floor,cos,sin,exp,hypot}=Math;
 const maps=sheets.guardHands??=guardHandMaps(sheets,views),a=[],b=[],d=[];
 const fade=(l,r,x)=>{const t=max(0,min(1,(x-l)/(r-l)));return t*t*(3-2*t)};
 const tile=v=>1-abs(v-2*floor(v*.5)-1);
 const bell=x=>exp(-x*x);
 const kinds=meshes.map(m=>m.kind==='hand'?1:m.kind==='guardNail'?2:
  m.kind==='skin'?3:m.name?.endsWith(' wrist return')?4:0);
 const limb=meshes.find(m=>m.kind==='hand')?.axes;
 for(let i=0;i<ids.length;i++){
  const kind=kinds[ids[i]];
  if(!kind||!depth[i])continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(kind===3&&y>1525)continue;
  const index=4*i,light=pixels[index]/128;
  const raw=sin(77*floor(x*2.94)+31*floor(y*2.67)+9*floor(z*3.17))*7516;
  const noise=raw-floor(raw)-.5;
  if(kind===4){
   const q=y-(879-.148*(abs(x)-263)+.24*(z-60)+(x<0?2:0));
   const contact=1.16-.81*fade(-2,8.1,q);
   for(let c=0;c<3;c++)pixels[index+c]*=contact;
   continue;
  }
  if(kind===3){
   const neckline=1518-54*(.5+.5*z/hypot(x,z||.0001))**3.5+1.25*sin(.079*x);
   const shade=1-.28*fade(25,-2,y-neckline)-.1*bell((abs(x)-39-.31*(y-1478))/9)*fade(1524,1494,y);
   if(y<1514&&z>0){
    const p=maps.throat;
    pigmentAt(p,268-x*1.49-p.x,426-(y-1464)*.93-p.y,a);
    const tendon=bell((abs(x)-15-.32*(y-1463))/6.1);
    const f=1.04-.11*bell(x/11)*bell((y-1478)/12)+.09*noise+.11*tendon;
    const k=fade(1514,1469,y)*.62;
    for(let c=0;c<3;c++)pixels[index+c]+=(f*(.76*a[c]+.24*p.mean[c])-pixels[index+c])*k;
   }
   for(let c=0;c<3;c++)pixels[index+c]*=shade;
   continue;
  }
  const left=x<0,ax=abs(x),side=left?'left':'right';
  if(kind===2){
   const bed=meshes[ids[i]].bed;
   const rel=v=>(x-bed.origin[0])*v[0]+(y-bed.origin[1])*v[1]+(z-bed.origin[2])*v[2];
   const u=rel(bed.u)/bed.w,v=rel(bed.v)/bed.h+.18;
   const p=left?maps.nailL:maps.nailR;
   const root=bell((v+.69+.32*u*u)/.19);
   const edge=fade(.65,.85,v+.16*u*u+.03*sin(u*7));
   const shift=sin(bed.origin[0]+bed.origin[2]);
   const groove=bell((v-.72+.094*shift*sin(6.7*u+shift)+.06*noise)/.094);
   const dirt=1.18*fade(.75,.98,abs(u))+.92*groove+.67*bell((v+.92)/.15);
   const streak=.013*sin(21*u+v)+.009*sin(u*41);
   const soft=.69+.32*light+.123*root-.185*dirt+.153*noise+streak;
   const gleam=18*bell((u-.25)/.24)*bell(v/.77)*light**2;
   for(let c=0;c<3;c++){
    const tint=.43*p.mean[c]+.57*[145,93,79][c];
    pixels[index+c]=(tint+edge*[25,28,28][c])*soft+gleam;
   }
   continue;
  }
  const q=z-(left?4:0),py=y-15+(left?3:0);
  const skin=maps[side],outside=left?maps.outerL:maps.outerR;
  const inside=left?maps.innerL:maps.innerR,finger=left?maps.digitL:maps.digitR;
  const knuckle=fade(867,797,py),span=73+26*knuckle;
  const across=(q-65-12*knuckle)/span+.5;
  const pos=(left?1-across:across);
  const t=tile(pos*.89+.06+.023*sin(.089*py)+.047*cos(.16*q+.06*x));
  const r=tile(.061+(861-py)*.0119+.074*sin(.081*x+.12*q+.09*y));
  pigmentAt(skin,t*(skin.w-1),r*(skin.h-1),a);
  pigmentAt(outside,t*(outside.w-1),r*(outside.h-1),b);
  pigmentAt(inside,tile(x*.029+q*.011)*(inside.w-1),r*(inside.h-1),d);
  const thumb=fade(83,104,q)*fade(262,234,ax);
  const palm=fade(276,241,ax)*fade(763,809,py)*(1-thumb);
  for(let c=0;c<3;c++)a[c]=(.35*a[c]+.37*b[c]+.28*skin.mean[c])*(1-thumb)+d[c]*thumb;
  if(palm>0){
   const p=left?maps.palmL:maps.palmR;
   pigmentAt(p,t*(p.w-1),r*(p.h-1),d);
   for(let c=0;c<3;c++)a[c]+=(d[c]-a[c])*palm;
  }
  const low=fade(811,769,py);
  let fold=0,flush=0;
  if(py<850){
   const [crease,red,k]=guardCreases(limb[side],x,y,z);
   fold=crease*fade(844,800,py);
   flush=red*fade(850,792,py);
   const v=tile((793-py)/46+.115*k);
   pigmentAt(finger,(.36+.22*v+.27*sin(q*.12))*(finger.w-1),v*(finger.h-1),b);
   for(let c=0;c<3;c++)a[c]+=(b[c]-a[c])*low*.43;
  }
  let veins=0;
  for(const root of [43,67,86,105]){
   const target=(root-73)*(1-.0053*(py-797))+72-.18*(py-797)+1.84*sin(.116*py+root);
   veins+=.061*bell((q-target)/2.56)-.069*bell((q-target-2.61)/2.1);
  }
  veins*=fade(784,800,py)*fade(863,839,py)*(1-palm);
  // The two large rear views resolve faint tendons at the wrist,
  // darker flexion folds and a warm flush over the knuckles.
  const fleck=sin(.269*x+.38*y)+.65*cos(.25*y+.21*z)+.28*sin(.52*q-.39*x)+.74*noise;
  const warm=bell((py-802+.09*(q-85))/14)*fade(245,273,ax);
  const wrist=.09*bell((py-847-1.21*sin(q*.23))/1.71);
  const cuff=y-(879-.148*(ax-263)+.24*(z-60)+(left?2:0));
  const crack=sin(.69*q+.33*x+.57*y+.89*sin(.38*x+.21*q));
  const drag=bell((py-813+.28*(q-87)+2.14*cos(.35*x))/2.4)*bell((q-72)/22);
  const wrinkle=bell((py-802-.29*(q-72)+1.52*sin(.29*z))/1.33)*bell((q-65)/38);
  const palmLine=(.23*drag+.17*wrinkle)*palm;
  const web=bell((py-782-.12*(q-76))/6.5)*(.53+.47*cos(.31*q))*fade(245,286,ax);
  const rim=bell((py-814+.37*(q-64))/15)*(.36+.64*max(0,crack))*bell((q-63)/30);
  const thumbWeb=bell((py-814)/19)*bell((q-97)/17)*bell((ax-236)/13);
  const softLight=light+(.76-light)*.43*thumbWeb;
  const shade=(.34+.713*softLight)*(1+veins-wrist+fold+.148*noise-.042*max(0,fleck)-
   palmLine-.13*thumbWeb-.18*web+.12*rim+.029*crack)*

   (1-.77*fade(-9.8,4.8,cuff)-.11*fade(-24,0,cuff));
  for(let c=0;c<3;c++)pixels[index+c]=shade*(a[c]*1.049-[5,6,6][c]+flush*[10,-1,-2][c]+warm*[8,-2,-2][c]);
 }
}
export const guardHandHelpers=[pigmentIsland,pigmentAt,guardHandMaps,guardCreases];
