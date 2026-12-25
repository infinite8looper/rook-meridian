import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

// Native rectangles inside the painted panels, avoiding the pocket
// welts, boot hardware, floor and the second tail of the flapDrill rag.
export function guardLegFabric(sheets){
 const cells={
  thigh:['rear',268,764,38,72],stack:['rear',307,1013,45,72],seat:['rear',232,626,67,55],
  knee:['body',154,505,31,28],hip:['body',169,322,28,43],flap:['rear',387,793,16,57],
  quarter:['rear',319,1246,28,32],counter:['rear',319,1308,20,18],
  sole:['rear',296,1353,35,6],toe:['rear',443,1319,12,13]
 };
 const maps={};
 for(const [name,[key,x,y,w,h]] of Object.entries(cells))
  maps[name]={...pigmentIsland(sheets[key],[x,y,w,h],[[[0,0],[w,0],[w,h],[0,h]]]),rect:[key,x,y,w,h]};
 return maps;
}
export const guardLowerColors=Object.fromEntries([
 'drill','liningDrill','binding','topstitch','patch','reinforced','trouserZip','flapDrill','darkSnap',
 'bootSole','bootTread','bootWelt','bootHide','bootSeam','bootFacing','bootTongue','bootRim','bootLace','bootBrass'
].map(k=>[k,'#808080']));

export function guardLowerFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured||!sheets.body||!sheets.rear)return;
 const maps=sheets.guardLegFabric??=guardLegFabric(sheets);
 const {abs,floor,min,max,sin,cos,exp}=Math;
 const wrap=x=>abs(2*(x-floor(x))-1);
 const sat=x=>min(1,max(x,0)),g=x=>exp(-x*x);
 const face=(x,l,r)=>sat((x-l)/(r-l));
 const hash=(x,y,z)=>{
  const q=sin(floor(x)*41.47+floor(y)*73.91+floor(z)*27.121)*58323.878;
  return q-floor(q)-.5;
 };
 const tap=[],extra=[],rgb=[];
 function sample(map,x,y,out=tap){
  pigmentAt(map,(map.w-1)*wrap(.5*x/map.w),(map.h-1)*wrap(.5*y/map.h),out);
 }
 function tint(q,r,b){rgb[0]=q+r;rgb[1]=q;rgb[2]=q-b}
 for(let i=0;i<ids.length;i++)if(depth[i]){
  const m=meshes[ids[i]];
  if(m.layer!=='lower')continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],a=abs(x);
  const kind=m.kind,k=4*i;
  const light=pixels[k]/128,hot=sat(1.33*light-.53);
  const speck=hash(x*1.56,y*1.56,z*1.56),grain=hash(x*.63,y*.63,z*.63);
  const u=x+.34*z+2.46*cos(.051*z+.031*y),v=y+.19*z+3*sin(.04*x+.02*z);
  const warp=1.76*cos(.067*x+.037*y+.036*z)+1.15*sin(.057*y+.11*z+.045*x);
  const scratch=sin(.119*u+.044*v+warp)+.79*cos(.137*v-.082*z-1.16*warp)+.59*sin(.18*y-.235*x)+.44*cos(.57*u+.38*v)+.5*grain;
  const dirt=sat(.94*scratch-.97+.53*speck);
  const fuzz=14*speck+9*grain+2.3*cos(4.8*v+3.9*u);
  const shine=.31+.74*light;
  if(kind==='darkSnap'||kind==='trouserZip'||kind==='bootBrass'){
   const brass=kind==='bootBrass'||kind==='darkSnap';
   const sheen=.51+.39*sin(.53*y+.69*z+.11*x+S*2.1);
   tint(brass?54*shine+71*hot*sheen+fuzz:26*shine+12*sheen+9*speck,brass?7:1,brass?7:-2);
  }else if(kind==='binding'||kind==='topstitch'||kind==='bootSeam'){
   const dash=sin(1.2*y+.59*z+.28*x)+.71*cos(.32*y+.66*z+1.31*x);
   const thread=kind!=='binding';
   const q=(thread?(dash<-.8?34:72+12*dash):33+7*dash)*shine+fuzz;
   tint(kind==='bootSeam'?q*.85:q,thread?1:0,thread?1:-4);
  }else if(kind.startsWith('boot')){
   const rubber=kind==='bootSole'||kind==='bootTread',welt=kind==='bootWelt';
   const braid=kind==='bootLace'||kind==='bootRim',tongue=kind==='bootTongue';
   const out=(a-164)*.98085-(z+54)*.19475,along=(z+54)*.98085+(a-164)*.19475;
   const toe=face(along,110,178)*face(y,106,68),heel=face(-along,13,60);
   const field=rubber||welt?maps.sole:maps.quarter;
   sample(field,.72*along+.56*x+.28*y,.9*y+.22*x+.16*z);
   sample(toe>heel?maps.toe:maps.counter,.56*x-.44*z,.42*y+.19*z,extra);
   const buff=rubber||welt?0:.72*toe+.37*heel;
   const cuff=1-.56*g((y-207)/17);
   const press=g(out/31)*face(along,132,68)*face(along,7,52);
   const contact=(tongue?.73:kind==='bootFacing'?.88:1)*(1-.23*press);
   const sand=dirt*(.13+.22*toe+.13*heel+.25*g((y-24)/22));
   const thread=sin(1.9*x-.62*z+2.33*y);
   const scuff=sat((cos(.28*x+.62*y+.11*z+sin(.122*u))-.89)*8)*sat(scratch-.53);
   const flash=hot**3*(.47+.29*cos(.087*x+.047*z+2.7*S)+.19*sin(.216*y+.072*z-1.2*C));
   const gloss=rubber?3:welt?6:braid?11:23;
   for(let j=0;j<3;j++){
    const raw=(rubber||welt?24:27)+.36*(tap[j]+buff*(extra[j]-tap[j]))+6*toe;
    const base=braid?48+12*thread:rubber?.76*raw:welt?.87*raw:.78*raw+3;
    const lug=kind==='bootTread'&&m.name.includes('lug');
    const edge=rubber?(lug?1.04:1-.55*face(y,18,6)):1;
    const q=(base+[24,21,16][j]*(sand+.38*scuff))*edge+(lug?6*face(y,8,1):0);
    rgb[j]=((q*shine+gloss*flash)*contact+fuzz*.56)*cuff;
   }
  }else{
   const patch=kind==='patch',knee=kind==='reinforced';
   const region=kind==='flapDrill'?maps.flap:patch?(z<0?maps.seat:maps.hip):knee?maps.knee:maps.thigh;
   sample(region,.66*u+.19*y+.29*z,.62*v-.14*x-.21*z);
   const fade=face(y,598,369)*(!knee?.73:.19);
   if(fade){
    sample(maps.stack,.91*z-.37*x+.17*y,.77*y+.15*z,extra);
    for(let j=0;j<3;j++)tap[j]+=fade*(extra[j]-tap[j]);
   }
   const fore=face(z,0,67);
   const shade=g((y-986)/16)+.75*g(a/18)*face(y,855,766)+.7*g((y-811)/9)*face(-z,71,130);
   const flap=face(a,122,166)*g((y-743)/16)*face(abs(z),117,84);
   const stain=sat(.59*sin(.051*u+.031*v)+.63*cos(.038*x-.047*v)+.48*sin(.089*x+.111*y)+.27*grain-.78);
   const abrasion=sin(.046*y+.057*z)+cos(.027*u-.018*y)+.53*cos(.027*x+.022*v);
   const wear=dirt*(.17+.16*fore+.37*g((y-479)/117)+.21*g((y-291)/46)+.31*g((y-715)/62))*(.93+.32*abrasion+.78*grain);
   const tone=(m.inner?.49:1)*(1-.31*shade-.36*flap-.25*stain)*shine*(knee?1.02:patch?1.02:1.03);
   for(let j=0;j<3;j++){
    const base=27+.42*tap[j]+(j===2?4.35:0);
    rgb[j]=(base+[20,17,14][j]*wear)*tone+.76*fuzz;
   }
  }
  for(let j=0;j<3;j++)pixels[k+j]=min(255,max(0,rgb[j]));
 }
}
export const guardLowerHelpers=[pigmentIsland,pigmentAt,guardLegFabric];
