// Port watch 01. Work in the common 1743 mm frame. Widths come from
// body 1/4, depths from the profiles after subtracting the external rig.
import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
export const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
export const bell=t=>Math.exp(-t*t);
const s=ease,g=bell;
export const trunkRows=[
 [953,159,-119,129],[984,159,-113,135],[1027,161,-99,141],[1071,157,-105,146],
 [1125,151,-110,143],[1173,154,-119,143],[1228,165,-128,143],[1276,174,-136,138],
 [1321,174,-135,127],[1363,177,-127,105],[1392,174,-119,79],[1412,169,-112,63],
 [1433,134,-97,59],[1450,104,-89,55],[1471,75,-78,58],[1492,69,-65,56],
 [1520,67,-54,60],[1548,65,-58,65]
];
// inner edge, outer edge, back and front of right sleeve
export const sleeveRows=[
 [818,195,273,6,106],[855,202,277,8,102],[879,209,281,4,85],[902,206,286,-8,79],
 [929,199,293,-14,72],[967,190,293,-23,63],[1007,186,289,-37,59],[1054,177,286,-54,56],
 [1090,176,284,-63,50],[1124,171,280,-70,49],[1164,165,273,-76,47],
 [1201,158,266,-87,44],[1230,149,258,-95,46],[1260,142,253,-99,41],
 [1291,132,243,-103,53],[1326,125,240,-99,70],[1353,109,227,-94,74],[1382,101,205,-86,59],
 [1410,94,165,-70,38],[1454,87,118,-50,18],[1500,88,100,-26,-8]
];
export function sleeveAxis(y,side){
 const [i,o,r,f]=patternRow(sleeveRows,y);
 const l=side<0?1:0;
 return [.5*(i+o)+l*6*s((1276-y)/162),.5*(r+f)+l*5.6*s((1308-y)/98)*s((y-866)/165)];
}
export const cuff=(x,z)=>852.6+.202*(z-53)+.073*(Math.abs(x)-235)+1.5*s(x/115);
export const hem=(x,z)=>981.2+.75*Math.sin(.049*x-.0041*z)-3.82*s((z-56)/62);
export const collar=(x,z)=>1454+64*s((74-z)/90)+19*s((Math.abs(x)-13)/48)*s((z+3)/53)-14*s((22-Math.abs(x))/16)*s((z-21)/22);
export const faceSeams=[1038,1080,1119,1157,1195,1231,1269,1305,1343,1381];
export const rearSeams=[1059,1106,1148,1192,1235,1281,1330,1371];
export function padField(x,y,z){
 const front=z>0,a=Math.abs(x),end=front?114+32*s((y-1200)/177):113+23*s((y-1035)/286);
 const w=s((end-a)/11)*s((Math.abs(z)-49)/34)*(front?s((a-11)/7):1);
 let d=200;
 for(const h of front?faceSeams:rearSeams){
  const sag=1.19*Math.sin(.037*x+h*.093)+.00017*a*a*Math.sin(h*.047);
  d=Math.min(d,Math.abs(y-h+sag));
 }
 return [w,d,end];
}
const normals=Array.from({length:56},(_,i)=>[Math.cos(i*Math.PI/28),Math.sin(i*Math.PI/28)]);
function profile(points,x,z,w,d,power){
 const planes=normals.map(([u,v])=>{
  let support=u*x+v*z+(Math.abs(w*u)**power+Math.abs(d*v)**power)**(1/power);
  for(const [i,j,b] of points)support=Math.max(support,i*u+j*v+b);
  return [u,v,support];
 });
 return (a,b)=>{
  let m=-Infinity;
  for(let i=0;i<planes.length&&m<36;i++){
   const [u,v,k]=planes[i];m=Math.max(m,a*u+b*v-k);
  }
  return m;
 };
}
function crossSection(y,[core,right,left]){
 const [w,b,f]=patternRow(trunkRows,y),trunk=profile(core,0,(b+f)/2,w,(f-b)/2,1.59);
 const [i,o,r,t]=patternRow(sleeveRows,y);
 const arms=[right,left].map((p,k)=>{
  const [u,v]=sleeveAxis(y,k?-1:1);
  return {u,v,at:profile(p,u,v,(o-i)/2,(t-r)/2,1.89)};
 });
 const open=s((y-1155)/61),round=4+21*open;
 const divide=191-26*s((y-948)/203);
 const padding=s((y-992)/31)*s((1412-y)/45);
 return (x,z)=>{
  const a=Math.abs(x),{u,v,at}=arms[x>0?0:1];
  let body=y<956||a>240?80:trunk(x,z),sleeve=y>1515||a<56?80:at(a,z);
  if(Math.min(sleeve,body)>29)return 29;
  const angle=Math.atan2(z-v,a-u),h=y-.532*(a-u)+.42*(z-v)+7*Math.cos(.049*z+.047*x);
  const fold=(q,w)=>g(q/w)-.76*g((q-w)/(.69*w));
  sleeve-=s((z-v+51)/63)*(4.4*fold(h-1065,13)+5.2*fold(h-1101,14)+3.74*fold(h-1132,13))
   +s((y-897)/34)*s((1397-y)/68)*(1.36*Math.cos(.050*y+5*angle)+1.82*Math.sin(.038*y-4*angle))
   +(1.13+Math.cos(7*angle-.036*y))*(4.2*g((y-923)/37)+2.49*g((y-967)/51));
  const [mask,d]=padField(x,y,z);
  const stretch=y-.32*a+.26*z;
  body-=padding*(mask*(3.9-6.8*g(d/6.28))+.88*Math.sin(.072*x+.033*y)+
    (1-.8*mask)*(3.71*fold(stretch-1064,12)+1.9*Math.sin(.081*y-.044*z)));
  body=Math.max(body,956-y,a-divide+4.6-120*open);
  sleeve=Math.max(sleeve,divide-a+4.6-120*open,y-1514);
  const shared=Math.max(0,round-Math.abs(body-sleeve));
  return Math.min(body,sleeve)-shared*shared/(4*round);
 };
}
export function watchShell(skin){
 const rows=new Map(),step=4;
 for(let y=796;y<=1552;y+=4)rows.set(y,[[],[],[]]);
 skin.vertices.forEach(([x,y,z],k)=>{
  if(y<790||y>1552||y>1483&&z>71)return;
  const arm=skin.areas[k].endsWith('arm');
  for(let h=Math.ceil((y-17)/4)*4;h<=y+17;h+=4){
   const row=rows.get(h);if(!row)continue;
   const room=6.5+2.3*g((y-848)/43)+8*g((y-1102)/74)+3.9*g((y-952)/59)+3.1*g((y-1365)/68)-.051*(y-h)**2;
   if(!arm||y>1392)row[0].push([x,z,room-(arm?22*s((1450-y)/54):0)]);
   if(arm)row[x>0?1:2].push([Math.abs(x),z,room]);
  }
 });
 const fields=new Map([...rows].map(([y,p])=>[y,crossSection(y,p)]));
 const shell=skinSurface([[-320,320],[796,1552],[-172,176]],step,
  (x,y,z)=>Math.max(802-y,y-1548,fields.get(y)(x,z)));
 const adj=shell.vertices.map(()=>[]);
 for(const [a,b,c] of shell.triangles){adj[a].push(b);adj[b].push(c);adj[c].push(a)}
 for(let pass=0;pass<4;pass++)shell.vertices=shell.vertices.map((p,i)=>p.map((v,j)=>
  v*.47+adj[i].reduce((q,k)=>q+.53*shell.vertices[k][j]/adj[i].length,0)));
 const m=trimPanel(shell,(x,y,z)=>Math.min(collar(x,z)-y,y-(Math.abs(x)>190?cuff:hem)(x,z)));
 return {name:'Port watch padded vest and sleeves',layer:'coat',kind:'quilt',...m};
}
