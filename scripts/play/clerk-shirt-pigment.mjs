import {readShirtArt} from './cast-garment-sheet.mjs';
import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {clerkArt} from './clerk-measure.mjs';
import {clerkBell as g,clerkEase as s} from './clerk-head.mjs';
import {cuff,collar,hem,channel,armCentre} from './clerk-shirt.mjs';

export function clerkClothAtlas(data){
 const sheets=readShirtArt(clerkArt);
 const colors={},swatches={};
 const navy=(r,g,b)=>r>=21&&r<78&&b>=r&&b<86;
 function pick(key,id,a,b,w,h,accept=navy){
  const [x,y]=data.views[id].cell;
  const m=pigmentIsland(sheets[id.split('-')[0]],[x+a,y+b,w,h],[[[0,0],[w,0],[w,h],[0,h]]],[],accept);
  const mean=[0,1,2].map(c=>{
   let total=0;
   for(let i=0;i<w*h;i++)if(!m.distance[i])total+=m.rgb[3*i+c];
   return Math.round(total/m.count);
  });
  colors[key]={...m,mean};
  swatches[key]={id,cell:[a,b,w,h],count:m.count,mean};
 }
 pick('quilt','body-1',218,228,27,42);
 pick('rear','body-4',120,160,60,127);
 pick('sleeve','body-1',161,221,15,83);
 pick('collar','body-4',136,91,37,7);
 pick('stripe','body-4',136,84,39,7,(r,g,b)=>r>160&&r>g&&g>b);
 pick('pocket','body-1',211,191,29,26);
 pick('flap','body-1',211,164,27,9);
 pick('snap','body-1',216,172,6,6,(r,g,b)=>r>86&&r>g&&g>b);
 pick('metal','rear-1',315,588,20,16,(r,g,b)=>r>68&&r-g>5&&g>b);
 pick('alloy','body-1',257,179,4,42,(r,g,b)=>r>74&&r>b);
 pick('yoke','body-4',136,105,45,30);
 pick('guard','body-3',165,235,12,35);
 pick('cuff','body-3',194,344,20,11);
 pick('band','body-4',111,301,74,14);
 pick('binding','body-1',195,237,9,37);
 pick('tab','body-4',89,302,15,11);
 pick('tape','body-1',252,197,4,72);
 pick('welt','body-1',204,217,38,6);
 pick('seam','body-1',192,169,7,46,(r,g,b)=>r>39&&r>b);
 const patches=[];
 function patch(i,polygon,holes=[]){
  const view=data.views['body-'+i];
  patches.push({map:pigmentIsland(sheets.body,view.cell,[polygon],holes,navy),view});
 }
 patch(1,[[151,226],[163,165],[179,148],[193,184],[183,242],[171,327],[148,325]]);
 patch(1,[[326,229],[320,184],[339,145],[351,173],[365,227],[365,324],[341,324]]);
 patch(1,[[197,146],[250,132],[248,288],[196,289],[207,228]],[[[196,157],[246,157],[246,222],[196,222]]]);
 patch(1,[[270,132],[316,149],[310,213],[318,287],[267,287]],[[[269,153],[324,153],[322,221],[269,221]]]);
 patch(3,[[158,143],[189,131],[210,172],[194,248],[213,327],[182,335],[153,266]]);
 patch(4,[[101,162],[148,111],[198,142],[210,227],[207,292],[106,292]]);
 patch(5,[[125,145],[155,119],[161,223],[144,283],[133,333],[99,329],[117,248]]);
 return {colors,patches,swatches};
}
export function clerkCloth(meshes,pixels,ids,xyz,depth,w,h,atlas){
 const {colors,patches}=atlas,src=[],extra=[];
 function thread(d,t){
  const light=10.4+19.26*s(2.5*Math.cos(1.42*t));
  return light*g(d/.88)-8*g((Math.abs(d)-1.59)/1.08);
 }
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],k=m.kind;
  if(m.layer!=='coat')continue;
  const x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],a=Math.abs(x),sign=Math.sign(x);
  const [u,v]=armCentre(y,sign);
  const edge=183-37*s((y-973)/232)+35*s((y-1290)/104);
  const arm=a>edge,blend=s(.5+(a-edge)/33);
  const theta=Math.atan2(z-v,a-u),circumference=Math.atan2(x,z)*138;
  const l=pixels[4*i]/128;
  const surface=k==='quilt'?(arm?'sleeve':z<0?'rear':'quilt'):k==='patina'?'metal':k==='lining'?'quilt':k;
  const patch=colors[surface];
  const q=x+.48*z,r=y+.22*x;
  const grain=Math.sin(x*24.72+y*19.79+z*57.17)*32872.96;
  const sx=(patch.w-1)*(.5+.3*Math.asin(Math.sin((1.74*q-.13*r)/patch.w)));
  const sy=(patch.h-1)*(.5+.3*Math.asin(Math.sin((1.32*r+.36*z)/patch.h)));
  pigmentAt(patch,sx,sy,src);
  let gain=.41+.76*l,detail=7.4*(grain-Math.floor(grain)-.5);
  detail+=1.16*Math.sin(q*1.51+r*1.74)*Math.cos(1.8*r-1.81*q);
  if(k==='quilt'){
   for(let c=0;c<3;c++){
    const base=z<0?colors.rear.mean[c]:colors.quilt.mean[c];
    src[c]=base+blend*(colors.sleeve.mean[c]-base);
   }
   const {mask,distance:d}=channel(y,x,z);
   if(!arm){
    detail+=mask*(-13.8*g(d/2.85)+4.92*g((d-5.42)/3.4));
    const line=(z<0?121+(y-1030)*.048:136);
    detail+=thread(a-line,y)*s((y-999)/51)*s((1424-y)/54)*s((Math.abs(z)-40)/26);
    const backSeam=y-1424+.00066*a*a;
    detail+=thread(z>0?y-1408+.00039*a*a:backSeam,circumference)*s((Math.abs(z)-36)/27)*(1-blend);
    if(z<0)detail+=thread(backSeam-4.6,circumference)*s((-z-36)/27)*(1-blend);
    detail-=10*g((a-15)/8)*s((z-78)/15);
    detail-=17*g((y-1228)/7)*s((a-31)/20)*s((164-a)/21)*s((z-37)/25);
   }else{
    detail+=thread(47*(theta+.69),y)+thread(47*(theta+.69)-4.1,y);
    detail+=thread(y-1218+.193*z,theta*62);
    detail+=thread(y-1393+.42*z,theta*65)*s((a-180)/46);
   }
   for(const {map,view} of patches){
    const {sin:S,cos:C}=view,f=8000/(8000-x*S-z*C);
    const xx=view.width/2+f*(view.center-view.width/2+view.scale*(z*S-x*C));
    const yy=view.height/2+f*view.scale*(view.level-y);
    const weight=S?blend*s(sign*S*Math.cos(theta)):(1-blend)*s((C*z-25)/64)+blend*s(Math.sin(theta)*C);
    if(weight<.01)continue;
    const e=pigmentAt(map,xx,yy,extra);
    for(let c=0;c<3;c++)src[c]+=(extra[c]-src[c])*.9*weight*s((6-e)/6);
   }
   if(arm){
    const t=theta+.45;
    const load=y+23*t+5*Math.sin(t*2+.042*y);
    detail+=-9*g((load-1091)/6)+7*g((load-1101)/8)-10*g((load-1142)/7)+7*g((load-1150)/9);
   }
  }else if(k==='flap'||k==='pocket'){
   const edge=Math.abs(a-98),base=k==='flap'?1313+13*edge/61:1227;
   detail+=thread(y-base-5,x)+thread(edge-54.3,y);
   if(k==='pocket')detail-=17*g((y-1314-13*edge/61)/7);
   else gain*=.847;
  }else if(k==='guard'){
   const t=(theta+.694)/1.05,b=(y-1109-11*t)/88;
   detail+=thread((Math.hypot(t,b)-.922)*57,Math.atan2(t,b)*72)+thread((Math.hypot(t,b)-.851)*57,Math.atan2(t,b)*68);
  }else if(k==='band'||k==='cuff'){
   const band=k==='band',dy=y-(band?hem:cuff)(x,z);
   detail+=thread(dy-5,band?circumference:theta*36)+thread(dy-49,band?circumference:theta*36);
  }else if(k==='yoke'){
   gain*=.86;
   detail+=thread(y-(1500-.51*a)-4,x)+thread(z+22,x)+thread(a-192,z);
  }else if(k==='collar'||k==='stripe'){
   const d=collar(x,z)-y;
   detail+=k==='stripe'?5*Math.sin(5.67*circumference):thread(d-33,circumference)+thread(d-5,circumference);
  }else if(k==='welt'||k==='tape'||k==='lining')gain*=k==='lining'?.55:.718;
  else if(k==='seam')gain*=.97+.47*s(Math.cos(.92*(y+a)));
  else if(k==='metal'||k==='snap'||k==='patina'||k==='alloy'){
   gain=(k==='patina'?.47:.96)*(.69+.49*l);
   detail+=k==='patina'?0:46*s((l-.94)/.26);
  }
  for(let c=0;c<3;c++)pixels[i*4+c]=gain*(k==='quilt'?.79*src[c]+.21*patch.mean[c]:.32*src[c]+.68*patch.mean[c])+detail;
 }
}
