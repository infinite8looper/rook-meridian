// The rear paintings show narrow waist ties widening into two loops,
// a wrapped centre and two almost straight tails over the shirttail.
import {leather} from './tobin-apron.mjs';
import {patternRow} from './cast-pattern.mjs';
import {strip} from './senet-stitch.mjs';
import {tobinCord} from './tobin-binding.mjs';

const {PI,hypot,sin,cos,exp,min,max,abs,sign}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=x=>{const v=max(0,min(1,x));return v*v*(3-2*v)};
const bell=x=>exp(-x*x);
const row=(parts,id,n,at,r=.41)=>parts.push(tobinCord(id,'saddle','apron',n,at,r));

// Distance along the loop, lateral offset, height, depth, width,
// twist about the running direction. The return shows a wider face.
const course=[
 [0,5,1017,-147,10,.13],[.09,24,1012,-154,15,.3],
 [.23,58,991,-170,19,-.11],[.36,85,965,-185,21,-.39],
 [.46,91,945,-181,22,-.27],[.54,84,930,-169,23,.03],
 [.6,69,925,-162,23,.27],[.69,49,934,-156,23,.71],
 [.79,34,958,-155,21,1.02],[.91,25,991,-154,17,.85],
 [.963,18,1003,-150,8,.18],[1,6,1008,-147,8,.1]
];
function loop(s){
 const path=t=>patternRow(course,t);
 return (u,t,lift=0)=>{
  const [x,y,z,w,a]=path(t);
  const before=path(t-.0001),after=path(t+.0001);
  const [dx,dy,dz]=before.map((q,i)=>after[i]-q);
  const r=hypot(dx,dy),l=hypot(dx,dy,dz);
  // Two perpendicular axes normal to the centreline. Rotate the
  // ribbon about its tangent to reveal the reverse at the lower turn.
  const across=w*(u-.5),d=lift+.7*sin(PI*u)+.15*cos(4*PI*u+5*t);
  const b=across*cos(a)-d*sin(a),k=across*sin(a)+d*cos(a);
  return [s*(x-b*dz*dx/(r*l)-k*dy/r),y-b*dz*dy/(r*l)+k*dx/r+s*2.3*sin(PI*t),
   z+b*r/l+s*1.8*sin(PI*t)];
 };
}

function waist(s){
 return (u,t,lift=0)=>{
  const q=2*u-1,spread=smooth((t-.16)*2.65);
  const width=mix(5,11,spread);
  const fold=sin(PI*t)*bell(t/.61)*(2.6*cos(5*q+.5*s)-1.2*q);
  const y=1013+8*t+q*width-.95*sin(PI*t);
  return [s*(2+78*t),y,-135+23*t**1.63-lift-fold-.82*sin(PI*u)*sin(PI*t)];
 };
}

function tail(s){
 const course=[
  [0,5,1008,5],[.016,14,1007,7],[.036,22,1001,8.5],
  [.06,23,994,11],[.13,18,974,17],[.23,18,945,23],[1,18,s>0?710:700,24]
 ];
 return (u,t,lift=0)=>{
  const [cx,h,width]=patternRow(course,t);
  const w=smooth(t/.21),q=2*u-1;
  const x=cx+w*1.18*sin(t*7+.4*s)+q*width/2;
  const y=h-q*(.5+s*.5)*sin(t*PI*.5);
  const crease=(1-w)*(.79*cos(5*q+s)+.65*q);
  const z=-140-3*smooth(t/.3)+3*sin(5.43*t-.73*s)*w-6*smooth((t-.88)/.12);
  return [s*x,y,z-lift+crease+1.05*q*sin(8*t+s)-.66*sin(PI*u)];
 };
}

function knot(parts){
 const bend=x=>sign(x)*abs(x)**.82;
 const wrap=(u,v,lift=0)=>{
  const a=2*PI*u;
  const fold=1.46*cos(4*PI*v+.84*sin(a))-.7*cos(6*PI*v+a);
  const roll=fold+1.1*sin(PI*v)+lift;
  return [30*(v-.5)+2.25*cos(a+.46),1011+(13.4+roll)*bend(cos(a))+1.1*(v-.5),
   -143-(17.4+roll)*bend(sin(a))];
 };
 const ring=(name,kind,h,fn,flip)=>parts.push(strip('Bow knot '+name,kind,'apron',56,h,fn,flip));
 ring('wrap','strapWorn',24,wrap,true);
 ring('reverse','suede',24,(u,v)=>wrap(u,v,-2.2),false);
 // The portion tucked inside the wrap is crushed into folds. Leave
 // the two openings clear for the six visible lengths of leather.
 for(const s of [1,-1]){
  parts.push(strip('Knot tuck '+s,'suede','apron',56,10,(u,t)=>{
   const [x,y,z]=wrap(u,.5,-2.25);
   const fold=t*(1-t)*sin(6*PI*u+7*t);
   return [mix(x,s*.92,t)+s*.84*fold,mix(y,1011,t),mix(z,-143,t)];
  },s>0,true));
 }
 for(const v of [0,1]){
  ring('lip '+v,'edge',2,(u,t)=>wrap(u,v,-2.2*t),v===1);
  row(parts,'Knot line '+v,64,t=>wrap(t,.075+.85*v,.29),.4);
 }
}

export function tobinBow(){
 const parts=[];
 for(const [s,side] of [[1,'Right'],[-1,'Left']]){
  for(const [name,kind,n,fn] of [
   ['waist tie','strap',36,waist(s)],['bow loop','strapWorn',105,loop(s)],
   ['hanging tie','strap',94,tail(s)]
  ]){
   const id=side+' '+name;
   leather(parts,id,kind,12,n,fn,2,s<0);
   for(const u of [.095,.905])row(parts,id+' stitch '+u,n,t=>fn(u,t,.23));
   if(name==='hanging tie')row(parts,id+' foot',16,t=>fn(t,.988,.24));
  }
 }
 knot(parts);
 return parts;
}
