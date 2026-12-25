// Fitter 06. Continue the elastic casing down the hips and divide
// into two legs at the painted fork. The 04 surface remains fixed.
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {skinSurface} from './tailor-surface.mjs';
import {waistLevel} from './fitter-overall.mjs';

const {min,max,abs,sin,cos,exp,atan2}=Math;
const g=t=>exp(-t*t);
const ease=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
// y, inside and outside edges, rear/front depth, shape exponent
const rows=[
 [180,80,212,-130,28,2.18],[205,80,213,-130,29,2.18],
 [216,73,218,-129,29,2.18],[240,64,219,-135,33,2.24],
 [265,60,213,-136,39,2.31],[292,54,222,-140,41,2.37],
 [337,43,217,-145,46,2.38],[400,43,218,-143,67,2.37],
 [438,43,218,-137,78,2.32],[483,40,211,-130,84,2.39],
 [519,37,209,-131,94,2.39],[555,32,205,-128,100,2.45],
 [603,19,207,-122,106,2.44],[657,8,214,-117,118,2.48],
 [689,4,216,-121,125,2.55],[721,-6,217,-125,130,2.56],
 [751,-15,215,-130,133,2.58],[795,-25,213,-134,137,2.63],
 [842,-49,210,-151,142,2.64],[903,-109,202,-166,148,2.61],
 [951,-177,197,-158,151,2.49],[985,-184,184,-150,146,2.38],
 [1000,-174,174,-145,145,2.37],[1016,-152,152,-119,135,2.22],
 [1038,-149,149,-110,133,2.19],[1055,-147,147,-109,133,2.19]
];

export const legHem=(x,z)=>201.07+3.3*cos(.073*x+.016*z)+2.3*sin(.068*z-.017*x);
export function fitterLeg(y){
 const [lo,hi,back,front,p]=patternRow(rows,y);
 return [(lo+hi)*.5,(hi-lo)*.5,(front+back)*.5,(front-back)*.5,p];
}
function section(y){
 const [cx,rx,cz,rz,p]=fitterLeg(y);
 const knee=g((y-489)/81),gather=g((y-289)/74);
 const slack=ease(214,243,y)*ease(1011,981,y);
 return (x,z)=>{
  const a=abs(x),u=(a-cx)/rx,v=(z-cz)/rz,t=atan2(u,v);
  const tube=rx*((abs(u)**p+abs(v)**p)**(1/p)-1);
  const fork=ease(743,849,y);
  const base=rx*((abs(a/(cx+rx))**p+abs(v)**p)**(1/p)-1);
  const fold=2.4*sin(9*t+.016*y+.91*cos(.035*x))+1.92*sin(6*t-.021*y+.03*z);
  const bias=1.15*sin(.066*y+.032*x+.061*z)+1.4*sin(.12*y+.041*x-.026*z);
  const stretch=sin(.068*y+.063*z+2*t)+.52*cos(.093*y+.067*x);
  const stack=sin(.109*y+.028*x-.051*z+1.22*sin(4*t))+.41*cos(.19*y+2.3*t-.057*z);
  const ridge=(z>0?1:.55)*g((a-43)/25)*g((y-756)/71);
  const ripple=ease(0,52,a)*(fold+2.4*gather*bias+(5*gather+1.8*knee)*stack+3.48*knee*stretch)+2.91*ridge*bias;
  return tube+(base-tube)*fork-ripple*slack;
 };
}
export function fitterTrousers(){
 const fields=new Map();
 const surface=skinSurface([[-248,248],[172,1064],[-192,184]],4.5,(x,y,z)=>{
  if(!fields.has(y))fields.set(y,section(y));
  return max(183-y,y-1052,fields.get(y)(x,z));
 });
 const m=trimPanel(surface,(x,y,z)=>min(y-legHem(x,z),waistLevel(x,z)+10-y));
 return {...m,kind:'pants',name:'Fitter · lower coveralls',layer:'lower'};
}
