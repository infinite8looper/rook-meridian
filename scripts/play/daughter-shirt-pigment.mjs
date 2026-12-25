import {daughterArt} from './daughter-measure.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {frontGap,coatCuff,coatHem,coatArm} from './daughter-coat.mjs';
import {hoodTop,hoodLow,slotAxis} from './daughter-coat-details.mjs';
import {bell,ramp,ribbing,armDivider} from './daughter-knit.mjs';

// All coordinates are interior samples on daughter-01. Keep small
// areas such as the waistband separate from the brighter chest.
const swatches={
 knit:['body',248,175,15,32],rib:['body',235,159,39,8],waist:['body',250,319,12,21],
 coat:['body',198,211,25,58],back:['rear',204,550,70,94],sleeve:['rear',345,384,36,108],
 cuff:['rear',401,715,30,18],hood:['rear',189,324,36,57],hem:['rear',192,719,98,13],
 trim:['body',225,251,8,20],stud:['body',233,371,4,5]
};
export function daughterShirtMaps(){
 const sheets=readShirtArt(daughterArt);
 return Object.fromEntries(Object.entries(swatches).map(([name,rect])=>{
  const [key,x,y,w,h]=rect,poly=[[0,0],[w,0],[w,h],[0,h]];
  const map=pigmentIsland(sheets[key],[x,y,w,h],[poly],[],
   ['knit','rib','waist'].includes(name)?(r,g,b)=>r>g&&g>b*1.55:name==='stud'?(r,g,b)=>r>147:(r,g,b)=>b>r&&b>g);
  const base=[0,0,0];
  for(let i=0;i<map.rgb.length;i++)base[i%3]+=map.rgb[i]/(w*h);
  return [name,{...map,base,rect}];
 }));
}
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),u=ramp(x-i),v=ramp(y-j);
 const sample=(x,y)=>{
  let s=Math.imul(x,158539337)^Math.imul(y,8847731);
  s=Math.imul(s^(s>>>15),1597334677);
  return ((s^(s>>>11))>>>0)/2147483648-1;
 };
 return (1-u)*((1-v)*sample(i,j)+v*sample(i,j+1))+u*((1-v)*sample(i+1,j)+v*sample(i+1,j+1));
}
const tile=(x,n)=>Math.abs((x%(2*n)+2*n)%(2*n)-n);
function seam(d,t,scale=1){
 if(Math.abs(d)>9)return 0;
 const thread=.47+.53*Math.sin(1.41*t);
 return scale*(-.29*bell(d/1.7)+.12*bell((d-2.5)/1.6)-.16*bell((d-4)/1.12)+
  .28*thread*bell((d-4)/.97)+.09*thread*bell((d+2)/1.1));
}
function finishCoat(m,x,y,z){
 const a=Math.abs(x),s=Math.sign(x);
 if(m.kind==='stud'){
  const [cx,cy]=m.vertices.at(-1);
  const r=Math.hypot((x-cx)/Math.abs(m.vertices[0][0]-cx),(y-cy)/Math.abs(m.vertices[5][1]-cy));
  return ['stud',.24+.79*ramp((r-.39)/.23)+.21*bell((r-.72)/.09)-.35*ramp((r-.86)/.13)];
 }
 if(m.kind==='hood'){
  const h=hoodTop(x/181)-y,d=a-52-.086*(y-1285)-3*Math.sin(.038*y);
  return ['hood',1+seam(h-36,x,1.2)+seam(h-6,x)+seam(d,y)+seam(-d-7,y,.71)-.18*ramp(-h/5)];
 }
 if(m.kind==='lapel'){
  const d=y-1285-37*Math.sin((a-80)/71*1.56);
  return ['trim',1.11+seam(d-3,x)+seam(34-d,x)+seam(149-a,y)];
 }
 const pocket=a-slotAxis(y);
 if(m.kind==='welt')return ['trim',1.04+seam(pocket+30,y)+seam(3-pocket,y)+seam(y-915-(pocket+33)*.84,x)+seam(1062-y-(pocket+33)*.48,x)];
 if(m.kind==='zip')return ['stud',.69];
 const [mid,,lo,hi]=coatArm(y,s),h=y-coatCuff(x,z);
 const angle=Math.atan2(a-mid,z-(lo+hi)/2);
 const arm=a>(y<1100?armDivider(y,z):146);
 const shade=.37*bell((y-1095)/181)*bell((a-(y<1100?armDivider(y,z):146))/24);
 const hem=y-coatHem(x,z),flap=a-frontGap(y,s);
 if(arm){
  const fold=31*angle+.64*Math.sin(5*angle+.083*y)+.57*Math.sin(11*angle-.07*y);
  const line=60*(angle-2.32-.002*(y-1100));
  const crown=y-1289-.29*(a-170)+.0009*z*z;
  if(h<35)return ['cuff',1.02+.22*Math.sin(fold)+.11*Math.cos(2*fold)+seam(h-4,angle*53)];
  return ['sleeve',1.01-shade+seam(h-38,46*angle,1.5)+seam(line,y)+seam(line-8,y,.72)+
   seam(crown,z,.95)+seam(a-151,y,.7)*ramp((y-1200)/90)];
 }
 let tone=1-shade+seam(hem-31,x+.59*z,1.06)+seam(hem-5,x+.59*z,.75);
 if(z<0){
  tone-=.36*bell((y-hoodLow(x/181)+3)/22);
  tone+=seam(y-1085+.00028*x*x,x,1.22)+seam(y-1250,x)+seam(a-114,y,.59)*ramp((y-1090)/70);
  return [hem<31?'hem':'back',tone];
 }
 const dist=flap-40-2.8*Math.sin(.037*y);
 tone+=seam(y-1255-1.7*Math.sin(x*.038),x)*ramp((dist-2)/13)+
  seam(144-a,y,1.12)*ramp((y-1160)/87)+seam(dist,y,1.28)+seam(dist+9,y,.7)+seam(flap-2,y);
 if(flap<5&&y<1274)tone+=.08*Math.cos(1.25*y)-.17;
 if(flap<42)tone+=.067*Math.sin(.37*y+.18*x)+.06*Math.sin(.17*y+.23*x);
 if(hem<33&&flap>38)tone+=.05*Math.sin(x*.19+y*.24);
 if(y>900&&y<1070){
  const open=ramp((y-906)/29)*ramp((1060-y)/24);
  tone-=open*(.79*bell((pocket+33)/4.3)+.24*bell((pocket-5)/6.1));
 }
 if(a>58&&a<156)tone-=.55*bell((y-1281-37*Math.sin((a-80)/71*1.56))/7);
 return [hem<31?'hem':dist<0?'trim':'coat',tone];
}
export function daughterDye(maps){
 const sampled=[0,0,0];
 return (m,x,y,z,light,pixels,i)=>{
  const u=.74*x+.39*z,v=.77*y-.26*z;
  const wash=noise(u*.046+v*.02,v*.047);
  const grit=noise(u*.85-z*.33,v*.9);
  let key=m.kind,gain=1;
  if(m.kind==='knit'){
   const {edge,wale}=ribbing(x,y,z),rib=ramp(.5-edge/2.4);
   const ribTone=Math.sin(wale+.22*Math.sin(.32*wale+.2*y))*.115+.035*Math.cos(wale*2);
   gain=1+.048*wash+.062*grit+.046*Math.sin(1.64*v)*Math.cos(u*2.1)+
    rib*ribTone-.16*bell(edge/2)+.078*bell((edge-3)/1.5);
   if(rib>.5)key=y<1050?'waist':'rib';
  }else{
   [key,gain]=finishCoat(m,x,y,z);
   const grain=noise(.33*u+.51*z,.32*v-.07*u);
   gain*=1+.055*wash+.044*grit+.041*grain+.015*Math.sin(1.5*y+.18*x+.12*z);
  }
  const map=maps[key];
  pigmentAt(map,tile(u+.38*v+3*wash,map.w-1),tile(v-.06*u+wash,map.h-1),sampled);
  const reflect=m.kind==='knit'? .32+.72*light : .185+.79*light+.104*light**4;
  for(let c=0;c<3;c++)pixels[i+c]=(.78*map.base[c]+.22*sampled[c])*gain*reflect;
 };
}
