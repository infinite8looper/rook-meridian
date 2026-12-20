// Senet's field shirt. The two front panels come together at the top
// button. A single continuous shell includes both set-in sleeves.
import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
const {sin,cos,abs,min,max,atan2,exp}=Math;
const clamp=t=>min(1,max(0,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const bell=x=>exp(-x*x);
const mix=(a,b,t)=>a+t*(b-a);

// Height, half-width, back, front and section power. Side seams below
// belt, shoulder seam over the deltoid, neck above the open placket.
// Profiles include the chest pocket and straps, excluded here.
const panels=[
 [821,186,-125,125,2.65],[862,182,-125,125,2.6],
 [920,178,-123,125,2.53],[975,161,-111,127,2.46],
 [1032,144,-94,124,2.39],[1089,125,-78,117,2.43],
 [1120,124,-80,119,2.45],[1176,131,-86,123,2.5],
 [1205,137,-92,125,2.52],[1248,146,-100,138,2.73],
 [1280,147,-103,133,2.8],[1310,153,-105,117,2.8],
 [1340,171,-104,98,2.7],[1375,179,-101,82,2.67],
 [1400,180,-94,63,2.66],[1418,170,-95,55,2.65],
 [1430,153,-95,50,2.56],[1440,132,-90,49,2.45],
 [1454,92,-80,51,2.25],[1474,68,-70,59,2.14],
 [1496,63,-64,65,2.09]
];
// A wrist-length sleeve. The folds converge on an oblique cuff.
// Height, lateral centre, lateral radius, back, front.
const arms=[
 [821,231,28,22,99],[864,230,27,18,92],[906,228,28,10,86],
 [938,225,36,-9,83],[970,220,39,-24,77],[1015,214,43,-40,71],
 [1050,210,47,-50,63],[1090,203,48,-59,53],[1120,198,48,-62,51],
 [1180,189,46,-66,51],[1220,181,45,-64,49],[1270,176,45,-68,53],
 [1310,172,45,-79,63],[1340,168,43,-84,75],[1370,160,44,-85,77],
 [1400,153,37,-77,51],[1416,147,29,-69,32],[1432,135,18,-57,12],
 [1443,119,8,-48,-19],[1451,90,4,-39,-25]
];

function join(a,b,k){
 const t=clamp(.5+.5*(b-a)/k);
 return mix(b,a,t)-k*t*(1-t);
}

function level(y){
 const [width,back,front,power]=patternRow(panels,y);
 const [axis,radius,rear,face]=patternRow(arms,y);
 const mid=(back+front)*.5,depth=(front-back)*.5;
 const axisZ=(face+rear)*.5,armDepth=(face-rear)*.5;
 const waist=bell((y-1083)/37),bust=bell((y-1256)/53);
 const hem=ease((1077-y)/103);
 const smoothTop=ease((1444-y)/64);
 const free=ease((y-899)/48)*ease((1408-y)/93);
 const elbow=bell((y-1068)/112);
 return (x,z)=>{
  const u=abs(x),a=atan2(x,z-mid);
  // Vertical ease at the waist, two shaping darts and shallow folds
  // radiating from the waist toward the side vents.
  const side=ease((u-25)/94);
  const pleat=.85*sin(13*a+.024*y)+1.16*sin(9*a-.019*y)
   +.65*cos(24*a+.012*y)+1.1*sin(7*a-.032*y);
  const pinch=(1-waist)*smoothTop*(pleat+side*hem*(1.5*sin(.085*u+.068*y+.4*cos(a*7))+1.18*sin(.089*y+.06*z+x*.016)));
  const centre=bust*ease((z-20)/74)*(6*bell(x/41)-9.4*bell((u-97)/38));
  const core=min(width,depth)*((abs(x/width)**power+abs((z-mid)/depth)**power)**(1/power)-1)-pinch+centre;
  if(y>1450||u<85)return core;
  const angle=atan2(u-axis,z-axisZ),f=sin(angle*3+.036*y+.024*x);
  const bunch=elbow*(2.65*sin(.134*y+angle*2+f+.015*x)+1.7*cos(.187*y-angle*3-.55*f+.017*x))
    +2.6*bell((y-946)/55)*sin(.119*y-4*angle+1.05*f);
  const crease=free*(bunch+sin(9*angle+.037*y)+1.32*cos(6*angle-.025*y)+.77*sin(11*angle+.026*y));
  const arm=min(radius,armDepth)*(Math.hypot((u-axis)/radius,(z-axisZ)/armDepth)-1)-crease;
  return join(core,arm,2+22*ease((y-1175)/132));
 };
}

export function senetCuff(x,z){
 return 865+.18*(abs(x)-230)+.23*(z-53);
}
export function senetHem(x,z){
 const side=(abs(x)/182)**2.42;
 return 849+6*ease((z+50)/100)+side*(58+14*bell(z/59));
}

export function senetShirt(){
 const rows=new Map();
 const surface=skinSurface([[-284,284],[796,1512],[-148,164]],4,(x,y,z)=>{
  if(!rows.has(y))rows.set(y,level(y));
  return max(812-y,y-1498,rows.get(y)(x,z));
 });
 const cut=trimPanel(surface,(x,y,z)=>{
  if(y>1320){
   const neckline=1461-102*ease((z+4)/57)*ease((48-abs(x))/46);
   return neckline-y;
  }
  return y-(abs(x)>188?senetCuff(x,z):senetHem(x,z));
 });
 return {...cut,name:'Senet • field shirt',kind:'ochre',layer:'shirt'};
}

// A section ray on the isolated cuff below the start of the sleeve
// folds. Project back onto the same cloth field used for the outer mesh.
export function sleevePoint(side,theta,y,offset=0){
 const [axis,,rear,face]=patternRow(arms,y),f=level(y);
 const z=(rear+face)*.5,s=sin(theta),c=cos(theta);
 let a=0,b=76;
 for(let i=0;i<15;i++){
  const mid=(a+b)/2;
  if(f(side*(axis+s*mid),z+c*mid)<0)a=mid;
  else b=mid;
 }
 return [side*(axis+s*(b+offset)),y,z+c*(b+offset)];
}

export function cuffPoint(side,theta,t,offset=0){
 let y=866+46*t,p;
 for(let step=0;step<3;step++){
  p=sleevePoint(side,theta,y,offset);
  y=senetCuff(p[0],p[2])+46*t;
 }
 return p;
}
