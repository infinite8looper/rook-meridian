import {depthField,radialField,strand} from './cast-strands.mjs';
import {grid} from './tailor-coat.mjs';
import {patternRow} from './cast-pattern.mjs';
const {sin,cos,PI,abs,max,min}=Math;
// Tight fade. Follow the measured scalp above the helix and turn
// the hairline inward below the occiput. Never paint the cap on skin.
export function watchHair(head){
 const meshes=[],o=[0,1602,16],r=[86,112,111],surface=radialField(head,o,r);
 const line=[[0,1.007],[.48,1.014],[.84,1.10],[1.12,1.34],[1.39,1.381],
  [1.68,1.42],[1.84,1.692],[2.1,1.985],[2.55,2.14],[PI,2.215]];
 function scalp(a,v,h){
  const t=v*patternRow(line,abs(Math.atan2(sin(a),cos(a))))[0],b=sin(t);
  const d=[b*sin(a),cos(t),b*cos(a)],scale=surface(d)+(h+.92-.56*v**10)/105;
  return o.map((x,j)=>x+r[j]*d[j]*scale);
 }
 const roots=grid('Close crop','root','hair',144,56,(u,v)=>scalp(2*PI*u,1-.999*v,0));
 meshes.push({...roots,control:'mass'});
 let seed=31942;
 const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let i=0;i<6000;i++){
  const a=2*PI*roll(),v=i<2700?.11+.89*Math.sqrt(roll()):.84+.166*roll(),d=.005+roll()*.014;
  const path=Array.from({length:5},(_,j)=>{
   const t=j/4;
   return scalp(a+.008*sin(t*4)+t*d,v+.012*t,-.35+sin(t*PI)*.98+.39*t);
  });
  meshes.push({...strand('Cropped curl','coil',path,.16+.18*roll(),roll()),control:'mass'});
 }
 const front=depthField(head,p=>p[1]>1609&&p[2]>42);
 for(const s of [-1,1])for(let i=0;i<178;i++){
  const u=roll(),x=8+43*u,y=1616.7+5.25*sin(PI*u)-.6*u+(roll()-.43)*4.8;
  const path=Array.from({length:5},(_,j)=>{
   const t=j/4,a=s*(x+(2.9+4.1*u)*t),b=y+3.2*sin(t*1.95)-3.8*t*u;
   return [a,b,front(a,b)+.1+.64*sin(t*2.5)];
  });
  meshes.push({...strand('Eyebrow','brow',path,.08+.112*roll(),roll()),control:'brows'});
 }
 return meshes;
}
