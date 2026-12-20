import {patternRow,trimPanel} from './cast-pattern.mjs';
import {skinSurface} from './tailor-surface.mjs';
import {guardWaist} from './guard-jacket.mjs';

// Guard 01 in the fixed 04 frame. The twin cargo bags, kneecaps and
// cuffs sit outside this shell. Rows read inner, outer, back and front.
// The wide waistband is hidden behind the lower facing of the jacket.
const rows=[
 [171,99,226,-131,17,2.23],[206,99,227,-130,15,2.21],[220,96,231,-131,18,2.21],
 [243,94,230,-134,21,2.23],[274,90,232,-137,24,2.3],[312,78,236,-142,28,2.36],
 [346,75,234,-141,28,2.35],[388,72,231,-142,31,2.37],[422,71,227,-143,38,2.32],
 [452,70,225,-141,46,2.28],[484,65,218,-131,59,2.34],[510,57,213,-123,70,2.38],
 [545,51,209,-114,77,2.37],[577,40,205,-112,86,2.42],[612,30,203,-110,93,2.42],
 [647,22,202,-108,102,2.43],[685,13,203,-106,107,2.41],[714,7,202,-103,115,2.46],
 [748,4,202,-100,126,2.48],[773,0,201,-103,130,2.53],[800,-10,199,-110,133,2.52],
 [835,-41,197,-125,135,2.59],[870,-112,194,-133,139,2.57],
 [917,-186,186,-129,138,2.56],[957,-180,180,-121,135,2.42],
 [976,-173,173,-115,133,2.37],[995,-168,168,-110,132,2.31],
 [1016,-163,163,-106,128,2.24],[1030,-161,161,-105,126,2.23]
];
const {sin,cos,min,max,abs,atan2,exp}=Math;
const ease=(a,b,t)=>{const f=max(0,min(1,(t-a)/(b-a)));return f*f*(3-2*f)};
const bell=t=>exp(-t*t);
export const guardAnkle=(x,z)=>209+5.72*sin(.034*z+.019*x)+1.13*cos(.052*z-.041*x);
export function guardLeg(y){
 const [lo,hi,b,f,n]=patternRow(rows,y);
 return [(lo+hi)/2,(hi-lo)/2,(b+f)/2,(f-b)/2,n];
}
export function guardPantField(y){
 const [c,r,b,h,n]=guardLeg(y);
 const pooled=bell((y-269)/74),knee=bell((y-493)/67),fork=bell((y-775)/73);
 const easeOut=ease(202,236,y)*ease(989,926,y),combine=ease(790,880,y);
 return (x,z)=>{
  const a=abs(x),v=(z-b)/h,u=(a-c)/r,t=atan2(u,v);
  const tubular=r*((abs(u)**n+abs(v)**n)**(1/n)-1);
  const seat=r*((abs(x/(c+r))**n+abs(v)**n)**(1/n)-1);
  const stack=sin(.134*y-1.36*cos(t*4)+.029*x+.039*z)+.46*sin(.288*y+3*t+.051*x);
  const pull=cos(.064*y-.051*x+.061*z+2*t)+sin(.106*y+.023*x+.019*z);
  const creases=sin(9*t+.016*y-1.32*cos(.019*x))+.65*sin(12*t-.032*y+.041*z);
  const bias=sin(.126*y+.048*a+.041*z+.68*cos(.052*x))+.54*sin(.202*y+.039*a);
  const seam=bell((a-57)/49)*(z<0?1:.72)*fork;
  const relief=(3.4*pull*knee+pooled*(5.4*stack+2.65*pull)+2.3*creases)*ease(0,46,a)+4.43*seam*bias;
  return tubular+(seat-tubular)*combine-easeOut*relief;
 };
}
export function guardTrousers(){
 const sections=new Map();
 const shell=skinSurface([[-273,273],[167,1040],[-166,164]],4.48,(x,y,z)=>{
  if(!sections.has(y))sections.set(y,guardPantField(y));
  return max(184-y,y-1034,sections.get(y)(x,z));
 });
 const panel=trimPanel(shell,(x,y,z)=>min(y-guardAnkle(x,z),guardWaist(x,z)+16-y));
 return {...panel,name:'Guard · field trousers',kind:'drill',layer:'lower'};
}
