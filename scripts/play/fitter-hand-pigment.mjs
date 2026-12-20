import {pigmentAt,pigmentIsland} from './cast-islands.mjs';

export const fitterHandColors={fitterNail:'#808080',hand:'#808080',innerDrill:'#808080'};

// Native 01 cell coordinates. Deliberately stop short of the cuffs,
// grey between adjacent fingertips, the pockets and the open thumb gap.
export function fitterHandMaps(sheets,views){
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
 patch('right','rear-1',[[417,698],[456,685],[461,703],[470,735],[460,755],[436,761],[421,738]]);
 patch('left','rear-2',[[78,696],[112,699],[112,721],[106,748],[82,764],[69,740]]);
 patch('outerR','body-3',[[202,367],[225,362],[234,379],[233,394],[207,393]]);
 patch('outerL','body-5',[[122,361],[147,369],[142,394],[115,395],[116,378]]);
 patch('innerR','body-1',[[98,365],[112,364],[118,374],[113,386],[97,388]]);
 patch('innerL','body-1',[[329,363],[345,366],[347,389],[337,394],[327,384]]);
 patch('palmR','rear-2',[[421,704],[446,700],[447,729],[441,743],[416,747],[414,738]]);
 patch('palmL','rear-1',[[89,702],[117,704],[119,733],[112,748],[90,739],[86,727]]);
 patch('digitR','rear-1',[[450,757],[457,763],[451,779],[430,795],[426,791],[442,776]]);
 patch('digitL','rear-2',[[77,766],[84,761],[96,781],[114,790],[111,797],[92,788]]);
 patch('nailR','body-1',[[125,401],[128,401],[129,405],[125,405]]);
 patch('nailL','body-1',[[315,400],[318,401],[318,404],[315,405]]);
 patch('throat','face-1',[[200,357],[251,377],[312,364],[337,351],[334,411],[309,446],[260,451],[219,428]]);
 return result;
}

export function fitterHandAxes(skin){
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
export function fitterCreases(axes,x,y,z){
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

export function fitterHandFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured)return;
 const {abs,max,min,floor,cos,sin,exp,hypot}=Math;
 const maps=sheets.fitterHands??=fitterHandMaps(sheets,views),a=[],b=[],d=[];
 const fade=(l,r,x)=>{const t=max(0,min(1,(x-l)/(r-l)));return t*t*(3-2*t)};
 const tile=v=>1-abs(v-2*floor(v*.5)-1);
 const bell=x=>exp(-x*x);
 const kinds=meshes.map(m=>m.kind==='hand'?1:m.kind==='fitterNail'?2:
  m.kind==='skin'?3:m.kind==='innerDrill'?4:m.kind==='wiping'||m.kind==='clothHem'?5:0);
 const limb=meshes.find(m=>m.kind==='hand')?.axes;
 for(let i=0;i<ids.length;i++){
  const kind=kinds[ids[i]];
  if(!kind||!depth[i])continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(kind===3&&y>1525)continue;
  const index=4*i,light=pixels[index]/128;
  const raw=sin(77*floor(x*2.94)+31*floor(y*2.67)+9*floor(z*3.17))*7516;
  const noise=raw-floor(raw)-.5;
  if(kind===5){
   // Accentuate the fold over the lip and the darker corrugations
   // between the two stains. Use the same location in every view.
   const f=meshes[ids[i]].name.startsWith('Short')?1:0;
   const edge=990-27*fade(124,168,-x)-y;
   const room=z-(145-.55*(-x-135)+18.5*f);
   const fold=1+.18*bell((edge-7)/6.5)-.21*bell(edge/3)-
    .22*fade(3,-7,room)+.14*fade(9,16,room);
   for(let c=0;c<3;c++)pixels[index+c]*=fold;
   continue;
  }
  if(kind===4){
   const q=y-(855.4-.14*(abs(x)-282)+.057*(z-46)+(x<0?3:0));
   const contact=.78-.66*fade(0,9.8,q);
   for(let c=0;c<3;c++)pixels[index+c]*=contact;
   continue;
  }
  if(kind===3){
   const shade=1-.13*fade(1492,1403,y)-.28*fade(1521,1486,y)*fade(30,59,abs(x))-
    .17*bell((y-1390-.007*x*x)/6)*fade(10,63,z)-.18*bell((abs(x)-48-.26*(y-1450))/8)*fade(1525,1480,y);
   if(y<1467&&z>0){
    const p=maps.throat;
    pigmentAt(p,266-x*1.33-p.x,397+(1464-y)*.61-p.y,a);
    const tendon=bell((abs(x)-15-.32*(y-1430))/5.1);
    const f=.96-.16*bell(x/9)*bell((y-1423)/9)+.085*noise+.12*tendon;
    const k=fade(1467,1415,y)*.73;
    for(let c=0;c<3;c++)pixels[index+c]+=(f*(.68*a[c]+.32*p.mean[c])-pixels[index+c])*k;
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
   const soft=.69+.32*light+.123*root-.33*dirt+.153*noise+streak;
   const gleam=24*bell((u-.25)/.24)*bell(v/.77)*light**2;
   for(let c=0;c<3;c++){
    const tint=.55*p.mean[c]+.45*[152,98,77][c];
    pixels[index+c]=(tint+edge*[25,28,28][c])*soft+gleam;
   }
   continue;
  }
  const q=z+(left?24:0),py=y+(left?3:0);
  const skin=maps[side],outside=left?maps.outerL:maps.outerR;
  const inside=left?maps.innerL:maps.innerR,finger=left?maps.digitL:maps.digitR;
  const knuckle=fade(867,797,py),span=73+26*knuckle;
  const across=(q-59-17*knuckle)/span+.5;
  const pos=(left?1-across:across);
  const t=tile(pos*.89+.06+.023*sin(.089*py)+.047*cos(.16*q+.06*x));
  const r=tile(.061+(861-py)*.0119+.074*sin(.081*x+.12*q+.09*y));
  pigmentAt(skin,t*(skin.w-1),r*(skin.h-1),a);
  pigmentAt(outside,t*(outside.w-1),r*(outside.h-1),b);
  pigmentAt(inside,tile(x*.029+q*.011)*(inside.w-1),r*(inside.h-1),d);
  const thumb=fade(90,113,q)*fade(291,258,ax);
  const palm=fade(281,249,ax)*fade(763,809,py)*(1-thumb);
  for(let c=0;c<3;c++)a[c]=(.58*a[c]+.42*b[c])*(1-thumb)+d[c]*thumb;
  if(palm>0){
   const p=left?maps.palmL:maps.palmR;
   pigmentAt(p,t*(p.w-1),r*(p.h-1),d);
   for(let c=0;c<3;c++)a[c]+=(d[c]-a[c])*palm;
  }
  const low=fade(811,769,py);
  let fold=0,flush=0;
  if(py<850){
   const [crease,red,k]=fitterCreases(limb[side],x,y,z);
   fold=crease*fade(844,800,py);
   flush=red*fade(850,792,py);
   const v=tile((793-py)/46+.115*k);
   pigmentAt(finger,(.36+.22*v+.27*sin(q*.12))*(finger.w-1),v*(finger.h-1),b);
   for(let c=0;c<3;c++)a[c]+=(b[c]-a[c])*low*.43;
  }
  let veins=0;
  for(const root of [43,67,86,105]){
   const target=(root-73)*(1-.0053*(py-797))+72-.18*(py-797)+1.84*sin(.116*py+root);
   veins+=.143*bell((q-target)/2.48)-.144*bell((q-target-2.61)/2.1);
  }
  veins*=fade(784,800,py)*fade(863,839,py)*(1-palm);
  // A dark grease smear runs down the right metacarpals in body-1.
  const fleck=sin(.262*x+.41*y)+.72*cos(.26*y+.19*z)+.31*sin(.53*q-.4*x)+.87*noise;
  const band=q+.32*(py-834)-83+2.11*sin(.41*y);
  const grease=(left?.19:.46)*bell(band/9)*bell((py-830)/28)*fade(271,289,ax);
  const wrist=.073*bell((py-846-1.2*sin(q*.23))/1.5);
  const cuff=y-(855.4-.14*(ax-282)+.057*(z-46)+(left?3:0));
  const crack=sin(.69*q+.33*x+.57*y+.89*sin(.38*x+.21*q));
  const drag=bell((py-813+.28*(q-87)+2.14*cos(.35*x))/2.4)*bell((q-72)/22);
  const wrinkle=bell((py-802-.29*(q-72)+1.52*sin(.29*z))/1.33)*bell((q-65)/38);
  const palmLine=(.23*drag+.17*wrinkle)*palm;
  const web=bell((py-782-.12*(q-76))/6.5)*(.53+.47*cos(.31*q))*fade(245,286,ax);
  const rim=bell((py-814+.37*(q-64))/15)*(.36+.64*max(0,crack))*bell((q-63)/30);
  const thumbWeb=bell((py-814)/19)*bell((q-97)/17)*bell((ax-251)/11);
  const softLight=light+(.76-light)*.43*thumbWeb;
  const shade=(.34+.713*softLight)*(1+veins-wrist+fold+.211*noise-.077*max(0,fleck)-grease-
   palmLine-.13*thumbWeb-.18*web+.12*rim+.029*crack)*

   (1-.77*fade(-9.8,4.8,cuff)-.11*fade(-24,0,cuff));
  for(let c=0;c<3;c++)pixels[index+c]=shade*(a[c]*1.16-[10,10,8][c]+flush*[10,-1,-2][c]+[5,1,0][c]);
 }
}
export const fitterHandHelpers=[pigmentIsland,pigmentAt,fitterHandMaps,fitterCreases];
