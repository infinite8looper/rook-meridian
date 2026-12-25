// Trace the warm linen insert from the standing apron up to the collar
// of face-1. Its curled point rolls over the outer edge in profile.
import {folded,seam,snap} from './mair-wrap.mjs';
import {grid} from './tailor-coat.mjs';
import {patternRow} from './cast-pattern.mjs';
const {sin,cos,PI}=Math;
// station, height, forward projection, inside x, outer x, fall at fold
const line=[
 [0,1310,155,.24,60,0],[.12,1342,142,.34,64,0],[.28,1390,121,.67,66.5,1],
 [.38,1414,106,13,69,2],[.47,1433,96,26,71,6],[.55,1452,86,37,73,14],
 [.62,1470,74,44,72,21],[.71,1489,55,49,68,15],
 [.8,1504,31,54,63,9],[.9,1509,3,58,66,17],[1,1505,-31,55,64,12]
];
export function mairKeep(m){
 return !(m.kind==='buffLinen'&&!m.name.endsWith('shirt yoke'));
}
export function mairFacing(){
 const parts=[];
 for(const s of [1,-1]){
  const label=s>0?'right':'left';
  const point=(u,v,d=0)=>{
   const [y,z,a,b,drop]=patternRow(line,v);
   const rise=Math.min(1,Math.max(0,(v-.2)*3));
   const turn=Math.min(1,Math.max(0,(v-.52)*3.1));
   const x=s*(Math.max(.28,a)*(1-u)+b*u);
   const crease=1.8*sin(3.1*PI*u+v*4)+1.12*cos(.17*x+v*9);
   const ridge=sin(PI*u);
   const h=y-drop*u*u+4*rise*ridge;
   const depth=z+6*rise*ridge+crease*(1-turn);
   return [x,h+d*turn,depth+d*(1-turn)];
  };
  const wing=(u,v,d=0)=>{
   const t=.493+.229*v+.094*(1-u)*(1-v);
   const [x,y,z]=point(.19+.78*u,t);
   const turn=Math.max(0,(t-.59)/.145);
   return [x,y+turn*(6+d),z+8+4.3*sin(PI*u)+d];
  };
  // Return the outer edge toward the knitted breast. The upper
  // portion rolls downward across the back of the shoulder.
  const back=(u,v)=>{
   const [x,y,z]=point(1,v);
   const drop=patternRow([[0,19],[.18,18],[.32,16],[.48,10],[.63,10],[.71,3],[.78,1],[.8,1],[.9,7],[1,5]],v)[0];
   const t=Math.min(1,Math.max(0,(v-.66)/.15));
   return [x+s*(.06+1.1*sin(PI*u)),y-u*drop*t,z-u*drop*(1-t)];
  };
  const fold=grid(label+' linen return','buffLinen','apron',8,146,back,s<0);
  parts.push(fold);
  parts.push(folded(label+' collar leaf','buffLinen',16,40,wing,1.8,s<0),
   seam(label+' edge stitch',u=>wing(u,.058,2.04),40,.83,'buffLinen'));
  parts.push(folded(label+' turned collar','buffLinen',27,146,point,1.62,s<0),
   seam(label+' opening edge',v=>point(.07,.065+.886*v,1.84),137,.84,'buffLinen'));
 }
 const nape=(u,v,d=0)=>{
  const t=(u-.5)*PI;
  const r=63-6*v+sin(PI*v)*1.3+d;
  return [r*sin(t),1491+14*v+2*cos(t),-31.2-(35-3*v+d)*cos(t)];
 };
 parts.push(folded('nape return','buffLinen',68,12,nape,2,true));
 parts.push(snap('small horn collar button',(_x,y)=>155-.4*(y-1324),10,1324,6,1,'brownHorn'));
 return parts;
}
