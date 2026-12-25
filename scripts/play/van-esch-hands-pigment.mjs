import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {nailSpace,dorsum,bell,fade} from './van-esch-hands.mjs';

// Individual Van Esch cell coordinates. The rear sheets have nearly
// twice the linear resolution. Exclude both sleeve edges and clothing.
const patches={
 backR:['body-3',[[204,377],[233,372],[240,385],[239,393],[211,394]]],
 backL:['body-5',[[124,371],[151,377],[149,391],[119,391]]],
 veinR:['rear-1',[[416,728],[450,719],[462,752],[449,761],[427,755]]],
 veinL:['rear-2',[[88,725],[126,731],[115,757],[88,765],[79,751]]],
 palmR:['body-6',[[49,373],[60,372],[61,389],[54,386],[48,406],[42,397]]],
 palmL:['body-2',[[316,369],[331,369],[335,383],[328,399],[321,402],[322,388]]],
 sideR:['rear-1',[[430,766],[454,765],[446,788],[414,815],[407,808],[427,787]]],
 sideL:['rear-2',[[86,764],[103,767],[111,793],[129,811],[121,820],[92,794]]],
 nailR:['body-1',[[154,402],[157,402],[158,406],[155,406],[153,404]]],
 nailL:['body-1',[[309,402],[313,402],[311,406],[307,406],[307,404]]]
};
export function handSamples(sheets,views){
 const maps={},audit={};
 for(const [k,[id,outline]] of Object.entries(patches)){
  const [l,t]=views[id].cell;
  const x=Math.min(...outline.map(q=>q[0])),y=Math.min(...outline.map(q=>q[1]));
  const w=Math.max(...outline.map(q=>q[0]))-x,h=Math.max(...outline.map(q=>q[1]))-y;
  const map=pigmentIsland(sheets[id.split('-')[0]],[x+l,y+t,w,h],
   [outline.map(([a,b])=>[a-x,b-y])],[],(r,g,b)=>r>g+14&&r>b+21&&b>=26);
  const mean=[0,1,2].map(c=>{
   let sum=0;
   for(let i=0;i<w*h;i++)if(!map.distance[i])sum+=map.rgb[3*i+c];
   return Math.round(sum/map.count);
  });
  maps[k]={...map,mean};
  audit[k]={id,outline,taps:map.count,mean};
 }
 return {maps,audit};
}

// Relative position along a phalanx and distance to the closest other
// finger. Shadows follow the actual separation of the 04 curled chain.
export function fingerFields(digits){
 const out={right:[],left:[]};
 for(const [key,path] of Object.entries(digits)){
  const parts=[];
  for(let j=0;j<3;j++){
   const p=path[j],d=path[j+1].map((x,i)=>x-p[i]),len=Math.hypot(...d);
   parts.push({p,v:d.map(x=>x/len),len});
  }
  out[key.split('-')[0]].push({parts,thumb:key.endsWith('thumb')});
 }
 return out;
}

export function detail(chains,x,y,z){
 let near=1e6,other=1e6,articulation=0,crease=0,thumb=false;
 for(const f of chains){
  let dist=1e6,h=0;
  for(const [i,{p:[a,b,c],v:[u,v,w],len}] of f.parts.entries()){
   const t=(x-a)*u+(y-b)*v+(z-c)*w,d=Math.max(0,Math.min(len,t));
   const r=(x-a-u*d)**2+(y-b-v*d)**2+(z-c-w*d)**2;
   if(r<dist){dist=r;h=i<2&&t>len*.5?t-len:t}
  }
  if(dist<near){
   other=near;near=dist;thumb=f.thumb;
   const q=h+.5*Math.sin(z*.27+y*.14)+.61*Math.cos(.21*x+z*.17);
   const local=fade((17.4-Math.sqrt(dist))/6.8);
   articulation=local*bell(h/5.3);
   crease=local*(bell(q/.57)+.57*bell((q+2.24)/.49)+.43*bell((q-2.72)/.61));
  }else if(dist<other)other=dist;
 }
 return {occlusion:fade((17.85-Math.sqrt(other))/8)*fade((809-y)/29),thumb,articulation,crease};
}
export function graze(x,y,z){
 return fade((grain(.67*x,.47*y,.42*z)-.58)/.26);
}
export function grain(x,y,z){
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
 const a=fade(x-i),b=fade(y-j),c=fade(z-k);
 const seed=(u,v,w)=>{
  let h=Math.imul(u,73856093)^Math.imul(v,19349663)^Math.imul(w,83492791);
  h=Math.imul(h^(h>>>15),0x1b873593);
  return ((h^(h>>>13))>>>0)/4294967296;
 };
 const blend=(p,q,t)=>p+(q-p)*t;
 const row=(v,w)=>blend(seed(i,v,w),seed(i+1,v,w),a);
 const slice=w=>blend(row(j,w),row(j+1,w),b);
 return blend(slice(k),slice(k+1),c);
}
export function handsFinish(meshes,pixels,ids,xyz,depth,w,h,material){
 const {maps,chains,digits}=material;
 const a=[],b=[],c=[],palmColor=[];
 const repeat=(x,n)=>Math.abs(x-2*n*Math.floor((x+n)/(2*n)));
 const sample=(m,x,y,out)=>pigmentAt(m,repeat(x,m.w-1),repeat(y,m.h-1),out);
 for(let i=0;i<ids.length;i++){
  const m=meshes[ids[i]];
  if(!depth[i]||m.layer!=='hands')continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  const right=x>0,key=right?'R':'L',l=pixels[4*i]/128;
  const seed=Math.sin(12.9898*x+78.233*y+37.71*z)*6758.211;
  const noise=seed-Math.floor(seed)-.5;
  const fleck=Math.sin(x*.61+z*.76+y*.19)*Math.cos(.46*y-.52*z+.43*Math.sin(.7*x-.44*y));
  const h0=850+.22*(z-(right?42:27))+.045*(Math.abs(x)-246);
  const shadow=1-.44*fade((y+32-h0)/29)-.18*fade((y+8-h0)/8);
  let shade=0;
  for(const delta of [-4*w,5*w,-4,5,3*w-3,-4*w+3]){
   if(depth[i+delta]){
    const distance=1/depth[i]-1/depth[i+delta];
    if(distance>1.6&&distance<37)shade+=fade((distance-1.6)/9.2);
   }
  }
  const light=(.255+.855*l)*shadow*(1-.095*shade);
  if(m.kind==='nail'){
   const [u,v,r]=nailSpace(m.frame,x,y,z);
   const root=fade((1.025-r)*4.8),moon=fade((-v-.53-.32*u*u)/.24);
   const tip=fade((v-.69+.08*u*u)/.215);
   const stripe=bell((u+.28)/.19)*bell((v-.22)/.66);
   for(let q=0;q<3;q++){
    const plate=maps['nail'+key].mean[q],fold=maps['back'+key].mean[q];
    const value=fold+(plate-fold)*(.26+.63*root+.14*moon+.42*tip);
    pixels[4*i+q]=(value+21*stripe+noise+1.9*Math.sin(u*25))*light;
   }
   continue;
  }
  const back=fade((Math.abs(x)-221)/43),palm=1-back;
  const {occlusion,thumb,articulation,crease}=detail(right?chains.right:chains.left,x,y,z);
  const [ridge,dip,joint]=dorsum(digits,x,y,z);
  const bend=bell((y-798+.39*(z-(right?72:56))+.6*fleck)/1.14)+
   .66*bell((y-815-.17*z-.43*fleck)/.91);
  const r=.498*z+.17*x;
  sample(maps['back'+key],r,.41*y-.23*z,a);
  sample(maps['vein'+key],.85*z+.26*x,y*.72+.11*z+fleck,b);
  sample(maps['side'+key],x*.39+z*.46,y*.41,c);
  sample(maps['palm'+key],x*.32+.48*z,y*.43,palmColor);
  const web=bell((y-(right?769:773))/29);
  const valleys=web*bell(Math.sin((z-(right?28:13))*.161)/.29)*back;
  const shift=grain(x*.13,y*.14,z*.12);
  const spots=fade((grain(x*.28+.43*shift+.12*z,y*.32-.11*x,z*.32-.065*y+shift)-.812)/.173)
   *back*fade((y-734)/68)*(1-.8*bell((y-779)/6));
  const lines=graze(x,y,z)*fade((y-730)/62);
  const palmShadow=fade((z-(right?19:6))/24)*palm*fade((833-y)/39);
  const pressure=.34*occlusion+.118*crease+.132*bend*palm+.153*valleys+.158*spots+.067*lines+.145*palmShadow;
  const gain=light*Math.max(.34,1-pressure+.132*ridge-.105*dip+.134*joint);
  for(let q=0;q<3;q++){
   const base=maps['back'+key].mean[q],dorsal=.35*a[q]+.35*b[q]+.3*base;
   const inner=.26*c[q]+.24*palmColor[q]+.24*b[q]+.26*base;
   const tone=inner+(dorsal-inner)*back;
   const flush=(thumb?.39:.51)*articulation*[14,-3,-6][q];
   pixels[4*i+q]=(tone+flush+14*noise+4.3*fleck)*gain;
  }
 }
}

// Only the exposed collar area receives this dressing shadow. Keep
// the portrait pigments and beard above it exactly as in study 03.
export function neckContact(meshes,pixels,ids,xyz,depth){
 for(let i=0;i<ids.length;i++){
  if(!depth[i]||meshes[ids[i]].kind!=='skin')continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(y>=1550||Math.abs(x)>80)continue;
  const below=fade((1550-y)/28),back=fade((17-z)/30);
  const collar=fade((1535-y)/31)*(1-.38*fade((z-7)/34));
  const nape=back*fade((y-1510)/28);
  const stubble=fade((z-18)/25)*bell((y-1512)/14);
  const fleck=grain(x*.58,y*.55,z*.54)-.5;
  const gain=1-below*(.15+.23*collar+.28*nape+.17*stubble-.041*fleck);
  for(let c=0;c<3;c++)pixels[4*i+c]*=gain*(1-below*[.022,.044,.018][c]);
 }
}
