import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {bell,step,handRelief,nailAt} from './doctor-hands.mjs';

// Pixel coordinates on doctor-01. The rear views give the largest
// uninterrupted stretches of hand. The front thumbs show both nails.
// Keep nape, collar and thumb-web shadows out of the knuckle chart.
export const handSwatches={
 right:['rear',417,712,46,40,[[1,3],[30,0],[43,33],[37,39],[11,36]]],
 left:['rear',624,712,46,40,[[6,3],[40,0],[42,32],[38,39],[2,35]]],
 pad:['rear',118,711,31,43,[[8,0],[28,1],[17,29],[12,40],[5,36],[3,24]]],
 thumb:['body',69,473,8,21,[[1,0],[6,0],[7,20],[2,20]]],
 nailRight:['body',72,495,5,6,[[1,0],[5,0],[5,6],[2,6],[0,2]]],
 nailLeft:['body',257,495,5,6,[[0,0],[5,1],[4,5],[0,6]]],
 throat:['face',216,350,105,53,[[0,0],[98,0],[102,34],[53,52],[4,30]]],
 side:['face',743,322,44,38,[[1,3],[22,0],[42,14],[42,37],[12,30]]],
 nape:['face',193,851,112,18,[[1,2],[34,3],[99,10],[110,14],[103,17],[8,17]]]
};
export function handMaps(sheets,trace=false){
 return Object.fromEntries(Object.entries(handSwatches).map(([key,[source,x,y,w,h,mask]])=>{
  const island=pigmentIsland(sheets[source],[x,y,w,h],[mask],[],trace?undefined:(r,g,b)=>r>76&&r-g>15&&g-b>2);
  const base=[0,0,0];
  for(let i=0;i<island.rgb.length;i++)if(!island.distance[Math.floor(i/3)])base[i%3]+=island.rgb[i]/island.count;
  return [key,{...island,base}];
 }));
}

function grain(x,y,z){
 const n=47.132*x+51.622*y+75.213*z;
 const v=Math.sin(n)*46210;
 return v-Math.floor(v)-.5;
}
// Two scales of pores and fine lines. Sample from the fitted surface
// rather than a screen-space tile that would slide under a turn.
function texture(x,y,z=0){
 const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z),u=step(x-a),v=step(y-b),w=step(z-c);
 const hash=(i,j,k)=>{
  let q=Math.imul(i,711691)^Math.imul(j,585463)^Math.imul(k,332833);
  q=Math.imul(q^(q>>>13),2747636419);
  return ((q^(q>>>16))>>>0)/2147483648-1;
 };
 const plane=k=>(1-v)*((1-u)*hash(a,b,k)+u*hash(a+1,b,k))+v*((1-u)*hash(a,b+1,k)+u*hash(a+1,b+1,k));
 return plane(c)*(1-w)+plane(c+1)*w;
}
function pores(x,y,z){
 return 9.6*texture(x*1.25,y*1.29,z*1.23)+5.1*texture(x*.43,y*.39,z*.45)
  +4.45*texture(x*.126,y*.13,z*.13)+10*grain(x,y,z);
}
const clamp=x=>Math.min(1,Math.max(0,x));
function swatch(map,u,v,weight,out){
 pigmentAt(map,(map.w-1)*clamp(u),(map.h-1)*clamp(v),out);
 for(let i=0;i<3;i++)out[i]=map.base[i]+weight*(out[i]-map.base[i]);
}
function blend(rgb,other,t){
 for(let i=0;i<3;i++)rgb[i]+=t*(other[i]-rgb[i]);
}

// Shading in the fitted hand frame. The two index fingers rest closer
// to the forward face of each palm than their adjacent middle fingers.
export function shadeHand(maps,skin,x,y,z,light,nails,out,tmp){
 const right=x>0,side=right?'right':'left',a=Math.abs(x);
 const fore=z-(right?43:25),back=step((a-219)/18);
 const bend=handRelief(skin.digits,x,y,z);
 const thumb=step((225-a)/26)*step((fore-15)/16)*step((y-751)/22);
 const wrist=step((y-811)/31),finger=step((781-y)/34);
 const noise=grain(x,y,z);
 if(nails&&y<778)for(const f of skin.plates){
  const coords=nailAt(f,x,y,z);
  if(!coords||coords.r>=1)continue;
  const {s,v,r}=coords;
  swatch(right?maps.nailRight:maps.nailLeft,.5+.48*s,.5+.49*v,.51,out);
  const free=step((v+.32*s*s-.54)/.35);
  const cut=bell((v+.89-.17*s*s)/.115);
  const gloss=bell((s+.27)/.145)*bell((v+.09)/.7);
  const bevel=1-.17*step((r-.63)/.32)-.145*cut;
  for(let i=0;i<3;i++)out[i]=(out[i]+[16,24,27][i]*free+19*gloss+6*noise)*bevel*(.61+.43*light);
  return f.key;
 }
 const offset=right?1:-1;
 const u=.52+offset*(fore*.009+.006*(a-230));
 const v=.13+.57*step((847-y)/62)+.138*Math.sin(.064*y+.05*z);
 swatch(maps[side],u,v,.67-.31*finger,out);
 swatch(maps.pad,.4+.29*Math.sin(.048*z+.019*x),.42+.23*Math.cos(.053*y),.42,tmp);
 blend(out,tmp,.71*(1-back));
 swatch(maps.thumb,.54+.28*Math.sin(.18*x),.47+.31*Math.cos(.15*y),.32,tmp);
 blend(out,tmp,.59*thumb);
 let joint=0,crease=0,pads=0,web=0;
 for(const name of ['thumb','index','middle','ring','pinky']){
  const [base,pip,dip,tip]=skin.digits[side+'-'+name];
  const f=bell((z-base[2])/6.5)*bell((a-Math.abs(base[0]))/12);
  web+=f*bell((y-base[1]+4)/7);
  pads+=bell((x-tip[0])/7.6)*bell((z-tip[2])/7.3)*bell((y-tip[1])/8);
  for(const p of [pip,dip]){
   const dx=a-Math.abs(p[0]),dz=z-p[2],h=y-p[1]+(name==='thumb'?.11:.37)*dx+.17*dz+.29*Math.cos(.66*dz);
   const k=bell(dx/10.7)*bell(dz/7.24);
   crease+=k*(bell((h-.5)/.91)+.56*bell((h+1.91)/.56)+.37*bell((h-2.84)/.53));
   joint+=k*bell(h/6.2);
  }
 }
 const inside=step((217-a)/9)*(1-thumb);
 const palm=inside*bell(fore/35)*(
  bell((y-806-.18*fore-.006*fore**2)/1.2)+.79*bell((y-796+.16*fore-.006*fore**2)/1.1)
  +.82*bell((fore-4-.018*(y-815)**2)/1.34)*bell((y-815)/24));
 const ripple=texture(.15*fore,.21*y);
 const path=fore+.42*(y-806)-1.34*Math.sin(.26*y)-ripple;
 const vein=back*bell((y-811)/24)*(bell((path-4)/1.25)+.66*bell((fore+.39*(821-y)+11-ripple)/1.12));
 const detail=texture(.6*fore+.23*x,1.37*y+.13*z+ripple);
 const lines=bell((y-840+.18*fore)/1.8)+.49*bell((y-844+.18*fore)/1.6);
 const shade=1-.25*step((y-834-.086*fore)/23);
 const relief=1+.060*bend.cord-.083*bend.edge+.123*bend.joint-.055*web-(.22+.08*detail)*crease-.17*palm-.039*lines;
 const speckle=.64*pores(x,y,z)+5.1*detail*(joint+bend.joint);
 const flush=7*pads-4*joint+1.6*wrist;
 for(let i=0;i<3;i++)out[i]=(out[i]+speckle+flush-[0,5,6][i]*(joint+pads)-[10,4,3][i]*vein)*(.385+.658*light)*shade*relief;
}

// Retain the 04 face all the way through the jawline. Fade a short
// band at the collar into actual 04 throat pigment above it.
export function shadeNeck(maps,x,y,z,light,rgb,tmp){
 const front=step((z+17)/56),nape=step((-z-33)/49);
 const t=step((1535-y)/33)*(1-step((z-56)/16));
 const neck=step((1546-y)/23)*(1-step((z-51)/15));
 if(!neck)return;
 const relief=pores(x,y,z)*.69;
 for(let i=0;i<3;i++)rgb[i]+=relief*neck;
 if(!t)return;
 const sample=[0,0,0];
 const v=.22+.57*step((1526-y)/46);
 swatch(maps.side,.47+.27*Math.sin(z*.063),v,.44,sample);
 swatch(maps.throat,.51-.0084*x,v,.71,tmp);
 blend(sample,tmp,front);
 swatch(maps.nape,.45+.006*x,v,.43,tmp);
 blend(sample,tmp,nape);
 const tendon=bell((Math.abs(x)-20-.46*(y-1475))/5)*front;
 const fold=bell((y-1494+.004*x*x+.56*Math.sin(x*.32))/1.25)*front;
 const factor=(.67+.35*light)*(1+.145*tendon-.089*fold)*(1-.26*step((1501-15*front-y)/14));
 for(let i=0;i<3;i++)sample[i]=(sample[i]+relief)*factor;
 blend(rgb,sample,t);
}
