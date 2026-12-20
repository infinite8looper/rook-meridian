import {coatDetails} from './daughter-coat-details.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {shell,bell,ramp,sleeveLine} from './daughter-knit.mjs';

// Raincoat coordinates in the upright 04 frame. The first profile
// places the bottom corner about 84 px ahead of the measured axis.
// Outer sleeves are measured independently of the front opening.
const body=[
 [784,176,-141,197],[829,178,-139,194],[956,168,-130,181],[1060,157,-123,164],
 [1130,154,-127,147],[1210,156,-134,141],[1280,161,-136,135],[1320,171,-128,127],
 [1348,162,-116,118],[1370,131,-110,108],[1394,106,-100,98],[1412,101,-97,97]
];
const arms=[
 [780,174,257,22,120],[816,179,251,20,111],[845,176,253,14,102],
 [864,167,266,3,116],[912,171,269,-22,107],[995,165,264,-35,99],
 [1060,157,257,-48,97],[1130,141,249,-59,94],[1230,133,232,-72,84],
 [1302,120,214,-81,76],[1330,99,207,-88,72],[1362,84,148,-64,56]
];
export const coatArm=(y,s)=>sleeveLine(arms,y,s);
export const coatNeck=(x,z)=>1401-17*ramp((z+60)/125);
export const coatCuff=(x,z)=>810+.18*(z-56)+.12*(215-Math.abs(x))-2*Math.sign(x);
export const coatHem=(x,z)=>822+8*ramp((z+115)/255)+3*Math.sin(.021*x+.013*z);
const opening=[
 [808,35,-2],[871,30,-2],[976,24,-1],[1085,19,0],[1170,18,0],[1236,25,0],
 [1274,37,1],[1306,57,2],[1358,82,1],[1380,92,1]
];
export function frontGap(y,s){
 const [a,b]=patternRow(opening,y);return a+b*s;
}
function folds(x,y,z){
 const a=Math.abs(x),side=Math.sign(x),[mid,,c,d]=coatArm(y,side);
 const angle=Math.atan2(a-mid,z-(c+d)/2);
 const t=y-1040,top=.078*y+.046*z+side;
 const elbow=bell((t+14)/97)*(7*Math.sin(.084*t+3.2*Math.sin(2*angle+top*.31))+
  5.5*Math.cos(.126*t+2.4*Math.sin(angle*3+.03*t)+side)+1.9*Math.sin(.22*t+4*angle));
 const gather=bell((y-882)/44)*(4.6*Math.sin(7*angle+.028*y+side)+4*Math.cos(12*angle-.017*y));
 const drape=bell((y-1210)/134)*(3.4*Math.sin(7*angle+.015*y+side)+2.1*Math.cos(4*angle-.02*y));
 const pinch=bell((y-1101)/52)*Math.cos(.11*y-.058*x-.062*z+1.4*Math.sin(.04*x));
 const lower=bell((y-894)/47)*Math.cos(.047*x+.047*z+1.9*Math.sin(.06*y-x*.028));
 const tucks=2.5*Math.sin(.054*x-.038*z+.011*y)+1.9*Math.cos(.12*x+.03*z-.017*y);
 const cuff=y-coatCuff(x,z);
 const flutes=(1-ramp((cuff-29)/4))*1.26*Math.sin(angle*31+Math.sin(7*angle+.047*y));
 const limit=1-.97*bell((a-162)/40)*bell((y-991)/175);
 return [(4*pinch+3.4*lower+tucks)*ramp((y-841)/37)*limit,
  (elbow+gather+drape)*ramp((cuff-34)/20)*limit+flutes-3.2*bell((cuff-34)/4)];
}
export function coatShell(skin){
 let m=shell(skin,{waist:body,sleeves:arms,extra:13,fold:folds,neck:coatNeck,cuff:coatCuff,hem:coatHem,layer:'coat'});
 m=trimPanel(m,(x,y,z)=>Math.max(20-z,Math.abs(x)-frontGap(y,Math.sign(x))));
 // Turn back the two lapels over the yoke. The front fastening
 // tape and its folded edge are part of the continuous cloth surface.
 m.vertices=m.vertices.map(([x,y,z])=>{
  const a=Math.abs(x),gap=a-frontGap(y,Math.sign(x));
  const lapel=bell((y-1334+Math.max(0,119-a)*.32)/24)*ramp((166-a)/23);
  const lift=21*lapel+8*bell((gap-5)/18)*bell((y-1294)/50);
  const tape=2.8*ramp((41-gap)/5)*ramp((1264-y)/47)+1.65*bell((gap-2)/3);
  const turn=ramp((z-40)/30);
  const stand=14*ramp((y-1352)/31)*ramp((z+8)/63);
  return [x,y+stand,z+turn*(lift+tape)];
 });
 return m;
}
export function daughterCoat(skin){
 const m=coatShell(skin);
 return [m,...coatDetails(m,frontGap)];
}
