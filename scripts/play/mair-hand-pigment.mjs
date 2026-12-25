import {pigmentAt,pigmentIsland} from './cast-islands.mjs';

export const mairHandColors={mairNail:'#808080',hand:'#808080',throat:'#808080'};

// Native 01 cell coordinates. Deliberately stop short of the cuffs,
// grey between adjacent fingertips, the apron and the open thumb gap.
export function mairHandMaps(sheets,views){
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
 patch('right','rear-1',[[414,655],[438,651],[443,670],[448,702],[466,735],[462,752],[429,748],[421,723],[418,696]]);
 patch('left','rear-2',[[98,653],[124,656],[118,687],[112,701],[106,729],[99,744],[70,747],[71,729],[88,692]]);
 patch('outerR','body-3',[[151,354],[171,352],[176,371],[185,387],[180,396],[156,395],[153,379]]);
 patch('outerL','body-5',[[159,353],[179,354],[175,373],[173,397],[145,396],[147,379]]);
 patch('innerR','body-1',[[116,345],[130,346],[131,366],[136,378],[127,391],[113,389],[115,371]]);
 patch('innerL','body-1',[[332,346],[347,346],[347,371],[350,387],[336,388],[326,377],[332,363]]);
 patch('digitR','rear-1',[[434,748],[444,750],[437,767],[426,782],[420,782],[429,767]]);
 patch('digitL','rear-2',[[76,750],[86,749],[90,766],[98,779],[89,785],[80,767]]);
 patch('nailR','body-1',[[138,402],[143,402],[143,407],[140,406]]);
 patch('nailL','body-1',[[321,402],[325,402],[324,406],[320,407]]);
 patch('throat','face-1',[[224,361],[263,368],[316,360],[317,389],[301,414],[270,447],[244,418],[220,393]]);
 return result;
}

export function mairHandAxes(skin){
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
export function mairCreases(axes,x,y,z){
 const {min,max,exp,sin,abs}=Math;
 let best=1e9,tip=0,joint=0,u=0,stem=0;
 for(let k=0;k<5;k++)for(let j=0;j<3;j++){
  const [a,b,c,i,l,m,length]=axes[k][j];
  const px=x-a,py=y-b,pz=z-c;
  const t=px*i+py*l+pz*m,d=max(0,min(length,t));
  const metric=(px-i*d)**2+(py-l*d)**2+(pz-m*d)**2;
  if(metric>=best)continue;
  best=metric;
  const f=t<length*.5?t:t-length;
  const at=t<length*.5?j:j+1;
  joint=at===3?100:f;
  stem=at===0;
  u=t;
  tip=k;
 }
 const w=joint+.53*sin(.43*x+.29*z)+.19*sin(.86*z+.46*y);
 const line=exp(-1.88*w*w)+.53*exp(-1.57*(w+2.08)**2)+.32*exp(-1.63*(w-2.42)**2);
 const flush=exp(-.029*w*w);
 const rise=exp(-1.19*(w-1.02)**2);
 const ridge=.007*sin(3.8*u+sin(z*.34)+.8*sin(.28*x));
 return [(.071*rise-.14*line)*(stem?.37:1)+ridge,flush,tip];
}

export function mairHandFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured)return;
 const {abs,max,min,floor,cos,sin,exp,hypot}=Math;
 const maps=sheets.mairHands??=mairHandMaps(sheets,views),a=[],b=[],d=[];
 const fade=(l,r,x)=>{const t=max(0,min(1,(x-l)/(r-l)));return t*t*(3-2*t)};
 const tile=v=>1-abs(v-2*floor(v*.5)-1);
 const bell=x=>exp(-x*x);
 const kinds=meshes.map(m=>m.kind==='hand'?1:m.kind==='mairNail'?2:
  m.kind==='skin'?3:m.kind==='buffLinen'?4:0);
 const limb=meshes.find(m=>m.kind==='hand')?.axes;
 for(let i=0;i<ids.length;i++){
  const kind=kinds[ids[i]];
  if(!kind||!depth[i])continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(kind===3&&y>1500)continue;
  const index=4*i,light=pixels[index]/128;
  const raw=sin(77*floor(x*2.94)+31*floor(y*2.67)+9*floor(z*3.17))*7516;
  const noise=raw-floor(raw)-.5;
  if(kind===4){
   // Wear on the tips and narrow contact shadows below each leaf.
   const ax=abs(x),a=meshes[ids[i]].name;
   const under=a.endsWith('turned collar');
   const bend=y-(1451-.7*(ax-39));
   const drop=under?1-.39*bell((bend+2)/8)*fade(30,48,ax):1;
   const seam=a.endsWith('edge stitch')||a.endsWith('opening edge');
   const hem=seam?.67+.27*sin(.97*x+.91*y+.28*z):1;
   const thread=.062*sin(.67*x+.22*z+.05*y)+.028*cos(.84*y-.17*x);
   const crease=1-.23*bell((ax-17+.21*(y-1344))/3.8)*fade(1410,1360,y);
   const worn=1-.21*fade(1410,1315,y)-.09*fade(1400,1485,y);
   for(let c=0;c<3;c++)pixels[index+c]*=drop*hem*crease*worn*(1+thread+.18*noise);
   continue;
  }
  if(kind===3){
   const shade=1-.27*fade(1492,1390,y)-.18*fade(1497,1465,y)*fade(23,61,abs(x));
   if(y<1458){
    const p=maps.throat;
    pigmentAt(p,268-x*.83-p.x,395+(1459-y)*.525-p.y,a);
    const dip=bell(x/8)*bell((y-1428)/9);
    const f=.99-.15*dip+.085*noise;
    const k=fade(1458,1410,y)*.65;
    for(let c=0;c<3;c++)pixels[index+c]+=(f*(.75*a[c]+.25*p.mean[c])-pixels[index+c])*k;
   }
   for(let c=0;c<3;c++)pixels[index+c]*=shade;
   continue;
  }
  const left=x<0,ax=abs(x),side=left?'left':'right';
  if(kind===2){
   const bed=meshes[ids[i]].bed;
   const rel=v=>(x-bed.origin[0])*v[0]+(y-bed.origin[1])*v[1]+(z-bed.origin[2])*v[2];
   const u=rel(bed.u)/bed.w,v=rel(bed.v)/bed.h;
   const p=left?maps.nailL:maps.nailR;
   const root=bell((v+.69+.28*u*u)/.22);
   const edge=fade(.65,.81,v+.11*u*u+.03*sin(u*7));
   const dirt=fade(.72,1,abs(u))+.38*bell((v-.61)/.13);
   const streak=.013*sin(21*u+v)+.009*sin(u*41);
   const soft=.77+.275*light+.08*root-.18*dirt+.09*noise+streak;
   const gleam=24*bell((u-.3)/.19)*bell(v/.77)*light**3;
   for(let c=0;c<3;c++){
    const tint=.43*p.mean[c]+.57*[178,126,106][c];
    pixels[index+c]=(tint+edge*[26,39,43][c])*soft+gleam;
   }
   continue;
  }
  const q=left?z+21:z,py=y-(left?4:0);
  const skin=maps[side],outside=left?maps.outerL:maps.outerR;
  const inside=left?maps.innerL:maps.innerR,finger=left?maps.digitL:maps.digitR;
  const span=.72+.28*fade(875,800,py);
  const across=(q-34-18*fade(876,803,py))/(span*78)+.5;
  const along=(904-py)/116;
  const pos=(left?1-across:across);
  const t=tile(pos*.82+.09+.022*sin(.08*py)),r=tile(.08+along*.84);
  pigmentAt(skin,t*(skin.w-1),r*(skin.h-1),a);
  pigmentAt(outside,t*(outside.w-1),r*(outside.h-1),b);
  pigmentAt(inside,tile(x*.031+q*.008)*(inside.w-1),r*(inside.h-1),d);
  const palm=fade(287,248,ax)*fade(768,810,py);
  for(let c=0;c<3;c++)a[c]=(.65*a[c]+.35*b[c])*(1-palm)+d[c]*palm;
  const low=fade(816,779,py);
  let fold=0,flush=0;
  if(py<852){
   const [crease,red,k]=mairCreases(limb[side],x,y,z);
   fold=crease*fade(842,812,py);
   flush=red*fade(842,792,py);
   const v=tile((791-py)/41+.13*k);
   pigmentAt(finger,(.33+.28*v+.17*sin(q*.17))*(finger.w-1),v*(finger.h-1),b);
   for(let c=0;c<3;c++)a[c]+=(b[c]-a[c])*low*.4;
  }
  // Tendons follow the four fingers. The small transverse branch
  // near the ulnar edge appears only on the left wrist in rear-2.
  let veins=0;
  for(const root of [24,45,65,86]){
   const target=(root-51)*(1-.004*(py-796))+51-.164*(py-796)+1.25*sin(.12*py+root);
   veins+=.074*bell((q-target)/2.35)-.061*bell((q-target-2.6)/1.66);
  }
  if(left){
   const dv=py-809-.52*(q-33)+2*sin(q*.15);
   veins+=(.093*bell(dv/2.4)-.081*bell((dv-2)/1.2))*bell((q-36)/14);
  }
  veins*=fade(789,810,py)*fade(878,840,py)*(1-palm);
  const wrist=.055*bell((py-861-1.2*sin(q*.23))/1.5);
  const shade=(.57+.54*light)*(1+veins-wrist+fold+.143*noise)*(.99-.36*fade(870,914,py));
  for(let c=0;c<3;c++)pixels[index+c]=shade*(a[c]+flush*[7,-3,-5][c]);
 }
}
export const mairHandHelpers=[pigmentIsland,pigmentAt,mairHandMaps,mairCreases];
