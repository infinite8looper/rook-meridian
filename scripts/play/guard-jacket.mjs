import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
const {abs,exp,hypot,min,max,atan2,sin,cos,PI}=Math;
const g=t=>exp(-t*t);
const ease=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};

// Guard 01, standing and rear profiles, in 04 millimetres. Vest
// half-width, rear depth, front depth and superellipse exponent.
const core=[
 [944,182,-121,139,2.43],[992,179,-126,140,2.41],[1020,180,-127,142,2.52],
 [1052,172,-128,145,2.52],[1104,171,-124,143,2.47],[1157,172,-122,142,2.41],
 [1218,177,-120,140,2.46],[1272,183,-119,141,2.51],[1312,186,-122,136,2.48],
 [1354,198,-122,124,2.47],[1390,207,-114,99,2.41],[1413,201,-106,84,2.36],
 [1430,170,-98,74,2.24],[1444,126,-91,66,2.16],[1464,108,-84,67,2.21],
 [1484,97,-72,67,2.12],[1508,86,-65,70,2.13],[1533,78,-62,67,2.09]
];
// Inner, outer, back, front. The wrist sections follow the two
// individual forearm axes. The high armhole rolls onto the vest.
const arm=[
 [848,208,310,3,121],[890,215,307,2,113],[919,213,312,-9,106],
 [943,209,319,-23,96],[984,202,320,-51,84],[1027,195,317,-71,73],
 [1074,192,313,-90,64],[1113,187,309,-99,62],[1147,181,305,-103,59],
 [1190,172,295,-109,57],[1226,158,286,-111,53],[1264,136,277,-115,60],
 [1303,123,269,-120,82],[1347,102,260,-120,95],[1375,92,252,-113,91],
 [1403,85,240,-108,77],[1422,81,221,-100,66],[1437,74,183,-84,55],
 [1452,68,132,-67,43],[1475,66,85,-50,16],[1495,65,79,-31,8]
];
export function guardSleeve(y,side){
 const [lo,hi,rear,front]=patternRow(arm,y);
 const fore=side<0?ease(1180,900,y):0;
 return [(lo+hi)/2+5*fore,(hi-lo)/2,(rear+front)/2+5*fore,(front-rear)/2];
}
export const guardWaist=(x,z)=>990+3.6*cos(x/105)+3.4*ease(22,-100,z);
export const guardCuff=(x,z)=>879-.148*(abs(x)-263)+.24*(z-60)+(x<0?2:0);
export const guardNeckline=(x,z)=>1518-54*(.5+.5*z/Math.hypot(x,z||.0001))**3.5+1.25*sin(.079*x);
export function guardSection(y){
 const [w,rear,front,p]=patternRow(core,y),rz=(front-rear)/2,center=(front+rear)/2;
 const arms=[guardSleeve(y,-1),guardSleeve(y,1)];
 const gather=g((y-967)/61),elbow=g((y-1105)/84),loose=ease(912,961,y)*ease(1417,1357,y);
 return (x,z)=>{
  const a=abs(x),theta=atan2(x,z-center);
  const body=rz*((abs(x/w)**p+abs((z-center)/rz)**p)**(1/p)-1);
  const roll=1.25*sin(.037*y+17*theta)+.87*sin(.073*y+8*theta)+.65*cos(.053*y+22*theta);
  const belt=2.01*sin(theta*29+.1*y)*g((y-1019)/24);
  const torso=body-belt-roll*ease(1517,1438,y)*(.18+.82*ease(10,91,a));
  if(a<54||y>=1475)return torso;
  const [cx,rx,cz,zr]=arms[+(x>0)],u=(a-cx)/rx,v=(z-cz)/zr;
  const angle=atan2(u,v);
  const bias=sin(2.7*u+.133*y+1.25*sin(3*angle))+.72*sin(3.75*v-.086*y+3*u);
  const twist=2.08*cos(.051*y+5*angle)+1.2*sin(.102*y-.91*v+3*angle)+1.83*sin(.022*y+11*angle);
  const bend=loose*(twist+(4.23*gather+3.26*elbow)*bias)*ease(164,220,a);
  const sleeve=rx*(hypot(u,v)-1)-bend;
  const join=1.8+12*ease(1130,1198,y)+16*ease(1198,1290,y);
  return min(torso,sleeve)-max(0,join-abs(torso-sleeve))**2/(4*join);
 };
}
export function guardJacket(){
 const rows=new Map();
 const field=skinSurface([[-344,344],[809,1552],[-158,180]],4.4,(x,y,z)=>{
  if(!rows.has(y))rows.set(y,guardSection(y));
  return max(822-y,y-1535,rows.get(y)(x,z));
 });
 const mesh=trimPanel(field,(x,y,z)=>{
  const hem=abs(x)<190?guardWaist(x,z):guardCuff(x,z);
  return min(y-hem,guardNeckline(x,z)-y);
 });
 return {...mesh,name:'Guard · tactical jacket',kind:'canvas',layer:'coat'};
}
