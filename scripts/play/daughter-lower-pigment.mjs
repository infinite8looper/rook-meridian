import {readShirtArt} from './cast-garment-sheet.mjs';
import {daughterArt} from './daughter-measure.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {bell,ramp} from './daughter-knit.mjs';
import {cuff,legRow,kneeLine} from './daughter-jeans.mjs';
import {pocketLow} from './daughter-jean-details.mjs';
import {bootCentre} from './daughter-boots.mjs';

// Isolated source patches, including the visible bottom of one
// back pocket and a separate strip of the turned trouser cuff.
export function lowerMaps(){
 const sheets=readShirtArt(daughterArt);
 const samples={
  denim:['body',193,443,33,54],rear:['rear',298,827,63,84],shin:['rear',304,1104,46,106],
  pocket:['rear',283,741,40,5],hem:['rear',302,1252,62,10],seam:['body',891,582,7,43],
  leather:['rear',357,1290,23,26],toe:['body',939,683,23,7],counter:['rear',314,1298,25,22],
  welt:['rear',356,1334,24,2],sole:['rear',314,1340,41,10],lace:['body',192,664,17,11],
  bronze:['body',914,663,12,9]
 };
 return Object.fromEntries(Object.entries(samples).map(([k,rect])=>{
  const [file,x,y,w,h]=rect,poly=[[0,0],[w,0],[w,h],[0,h]];
  const blue=['denim','rear','shin','pocket','hem','seam'].includes(k);
  const mask=blue?(r,g,b)=>b>r+5&&b>g:k==='bronze'?(r,g,b)=>r>105&&r>b+5:(r,g,b)=>r>b-4;
  const map=pigmentIsland(sheets[file],[x,y,w,h],[poly],[],mask);
  const base=[0,0,0];
  for(let i=0;i<w*h;i++)if(!map.distance[i])for(let j=0;j<3;j++)base[j]+=map.rgb[3*i+j]/map.count;
  return [k,{...map,base,rect}];
 }));
}
const tile=(x,n)=>Math.abs((x%(2*n)+2*n)%(2*n)-n);
const hash=(x,y)=>{
 let s=Math.imul(x,1602763)^Math.imul(y,77893013);
 s=Math.imul(s^(s>>>12),7790771);
 return ((s^(s>>>15))>>>0)/2147483648-1;
};
function noise(x,y){
 const a=Math.floor(x),b=Math.floor(y),u=ramp(x-a),v=ramp(y-b);
 return (1-v)*((1-u)*hash(a,b)+u*hash(a+1,b))+v*((1-u)*hash(a,b+1)+u*hash(a+1,b+1));
}
function thread(distance,t,strength=1){
 if(Math.abs(distance)>7)return 0;
 const glint=.43+.57*Math.sin(1.49*t);
 return strength*(-.39*bell(distance/1.8)+.14*bell((distance-1.9)/2)+(.25+.44*glint)*bell((distance-3.7)/.92));
}
function denim(m,x,y,z){
 const a=Math.abs(x),b=y-cuff(x,z);
 const [inner,outer,back,front]=legRow(y),mid=(inner+outer)/2;
 const line=z-(back+front)/2-12-4*Math.sin(y*.015+.8*Math.sign(x));
 const d=a<mid?-line:line;
 const u=Math.atan2(a-mid,z-(back+front)/2);
 let value=1+thread(d,y)+thread(-d-6,y,.8)-.12*bell((d+3)/7);
 let brass=0;
 const outseam=ramp((a-mid)/20);
 value+=.17*bell((d-6)/5)*outseam-.14*bell((d+12)/5)*(1-outseam);
 const q=kneeLine(a,y,Math.sign(x));
 if(z>0){
  value+=.215*bell((q-4)/11)-.27*bell((q+9)/9)+.086*bell((y-509)/64);
  value-=.41*bell((y-185-.16*(a-129))/8)*bell((a-124)/46);
  value+=.13*bell((y-226-.32*(a-131))/8)*bell((a-141)/26);
  value+=.08*bell((a-mid)/45)*bell((y-555)/166)-.09*bell((a-inner)/22);
 }else{
  value+=.14*bell((y-737-.34*(a-84))/6)-.22*bell((y-730-.34*(a-84))/6);
 }
 if(y>690){
  const h=y-874;
  value+=thread(h,a+.5*z)+thread(h-9,a+.5*z,.72);
  if(m.kind==='pocket'){
   const edge=y-pocketLow(a);
   value+=thread(edge-3,x)+thread(edge-9,x,.8)+thread(a-54,y)+thread(143-a,y);
   brass=.32*bell((edge-6)/2)+.24*bell((edge-12)/2);
  }else if(m.kind==='fly'){
   const d=x+10-13*bell((y-803)/15);
   value=.78+thread(11-x,y)+thread(d,y)+thread(d-5,y,.75);
  }else if(m.kind==='scoop')value+=thread(903-67*((a-81)/66)**.78-y,x);
  else if(m.kind==='loop')value+=thread(a-53,y)+thread(65-a,y);
  if(z>0&&m.kind==='denim')value+=thread(15-a,y)-.38*bell(x/8);
  if(z<0)value+=thread(a-1,y)-.19*bell((y-pocketLow(a)+3)/4);
  value*=1-.34*ramp((y-769)/65);
 }
 const band=b-22;
 value+=thread(-band,u*63)+thread(b-1,u*63,.7);
 if(b<23){
  value+=.19*Math.sin(u*42+.19*b)+.10*Math.cos(u*66+.1*b);
  brass+=.23*bell((band+4)/1.55);
 }
 return [m.kind==='pocket'?'pocket':b<21?'hem':Math.abs(d+3)<6?'seam':'denim',value,brass];
}
function boot(m,x,y,z){
 const a=Math.abs(x)-bootCentre(z),s=Math.abs(a);
 const t=.6*y-.8*z;
 if(m.kind==='eyelet')return ['bronze',.57,0];
 if(m.kind==='brass')return ['bronze',.64,0];
 if(m.kind==='sole'){
  const wear=.15*bell((y-16)/.86)+.11*bell((y-9)/4);
  return [y>=18?'welt':'sole',.81+wear+.18*ramp((y-4)/8)-.35*bell((y-17)/1.3),0];
 }
 if(m.kind==='lace'||m.kind==='cross')return ['lace',.58+.07*Math.sin(3.1*x-.87*z),0];
 if(m.kind==='tongue')return ['leather',.53,0];
 if(m.kind==='facing'){
  const q=s-14;
  return ['leather',.85+thread(q,t,.69)+thread(t+53,a,.6),.25*bell((q-4)/1.34)];
 }
 const rear=z+14+.012*(y-33)**2;
 const toe=z-123+.011*(y-72)**2;
 let value=1-.32*bell((y-26)/4)+.15*bell((y-34)/8)+.15*bell((z-164)/18);
 let bright=0;
 if(z>112){
  value+=.08*bell((y-63)/9)*Math.sin(.22*y+.047*a)-.095*bell((z-135)/13);
 }
 if(z>68){
  value+=thread(toe,y+.71*a,.85)+thread(toe+5,y+.71*a,.72);
  bright+=.21*bell((toe-3.6)/1.51);
 }
 if(z<13){
  value+=thread(rear,y-.49*z,.89)+thread(rear+6,y-.49*z,.75);
  bright+=.29*bell((rear-3.65)/1.4);
  if(z< -52)value+=thread(s-6,y,.9)-.17*bell(a/5);
 }
 const side=y-68+.0027*(z-94)**2;
 if(rear>0&&toe<0&&s>27){
  value+=thread(-side,z,.86);
  bright+=.15*bell((side+3.5)/1.3);
 }
 value*=1-.36*ramp((y-112)/32);
 return [rear<0?'counter':toe>0?'toe':'leather',value,bright];
}

export function lowerDye(maps){
 const sample=[0,0,0],other=[0,0,0];
 return (m,x,y,z,light,pixels,i)=>{
  const cloth=m.layer==='jeans'&&m.kind!=='brass';
  const [key,value,bright]=cloth?denim(m,x,y,z):boot(m,x,y,z);
  const map=maps[key];
  const u=.74*x+.48*z,v=.79*y-.19*z,w=.6*z-.31*x;
  const wash=noise(u*.06+.009*v,v*.033+w*.019);
  const speck=noise(.96*u-.19*v,.74*v+.53*w);
  const fleck=noise(.31*u+.14*v,.38*v-.22*w);
  const twill=Math.sin(1.23*u+1.08*v-.36*w+1.7*fleck);
  const leg=ramp((y-287)/289),rear=ramp((24-z)/70);
  pigmentAt(map,tile(u+3.5*wash,map.w-1),tile(v+2*fleck,map.h-1),sample);
  pigmentAt(map,tile(w-.17*v+2*wash,map.w-1),tile(.63*v+.31*u+fleck,map.h-1),other);
  const grain=cloth?1+.039*wash+.165*speck+.059*fleck+.027*twill:
   1+.04*wash+.052*speck+.039*fleck;
  const oxidation=noise(u*.15+.02*v,.18*v+w*.094);
  const wear=key==='toe'||key==='counter'||key==='leather'?
   (.42*bell((z-158)/35)*bell((y-50)/22)+.27*bell((z+70)/31)*bell((y-42)/19))*
   (.43+oxidation+.36*speck+.26*Math.sin(.69*y+.22*x+.34*z+wash)):0;
  const shade=key==='bronze'?.32+.37*light+.46*light**4:cloth?.26+.73*light:.144+.67*light+.095*light**4;
  for(let c=0;c<3;c++){
   let mean=map.base[c];
   if(key==='denim'){
    const top=(.66-.58*rear)*maps.denim.base[c]+(.34+.58*rear)*maps.rear.base[c];
    mean=(1-leg)*maps.shin.base[c]+leg*top;
   }
   const base=mean+.17*(sample[c]-map.base[c])+.105*(other[c]-map.base[c])+
    wear*(.6*maps.welt.base[c]-.33*mean);
   pixels[i+c]=(base*grain*value+bright*maps.bronze.base[c])*shade;
  }
 };
}
