// Tobin's leather apron. Sections follow the free edge of the leather
// across the chest and then around the hips. Distances are in mm in
// stance 04. The front and rear cameras share a single piece of hide.
import {patternRow} from './cast-pattern.mjs';
import {grid} from './tailor-coat.mjs';

const {sin,cos,abs,sign,exp,max,min,PI}=Math;
const smooth=x=>{const t=min(1,max(0,x));return t*t*(3-2*t)};
const bell=q=>exp(-q*q);

// Height, front depth, half width at side, side depth, rear height
// in plan, perimeter endpoint. The back cutaway clears the shirt tail.
const rows=[
 [480,153,221,-1,-145,1.007],[555,153,216,-2,-144,1.01],
 [635,152,210,-3,-143,1.01],[697,151,205,-3,-141,1.01],
 [755,150,200,-3,-139,1.016],[798,149,200,-6,-142,1.023],
 [851,147,194,-6,-145,1.046],[909,145,183,-5,-145,1.075],
 [971,140,168,-4,-131,1.126],[995,136,162,-3,-119,1.156],
 [1012,132,157,-2,-114,1.213],[1026,129,155,-1,-115,1.225],
 [1034,128,155,0,-115,1.204],[1046,127,157,-1,-118,.88],
 [1068,129,162,-2,-120,.695],[1100,132,168,-5,-139,.59],
 [1160,136,173,-8,-143,.514],[1210,134,177,-12,-146,.478],
 [1260,130,176,-17,-152,.446],[1298,123,175,-19,-157,.437]
];

function section(y){
 const [depth,w,side,back,end]=patternRow(rows,y);
 const hip=smooth((y-602)/174)*(1-smooth((y-906)/150));
 // At the thumb a gap of a few mm separates skin from the skirt.
 const thumb=bell((y-750)/44);
 const upper=smooth((y-987)/105);
 const q=depth-(upper*31+(1-upper)*14);
 const controls=[
  [0,0,depth],[.16,.24*w,depth-1.5-1.4*upper],[.31,.467*w,depth-5-3*upper],
  [.46,.663*w,q+3],[.58,.795*w,q-8-10*upper],
  [.69,.9*w-4.8*thumb,q-27-16*upper],
  [.76,.959*w-14*thumb,side+70+11*hip-18*upper],
  [.858,w+3.7*bell((y-833)/62),side],[.937,.968*w+5.7*bell((y-833)/62),side-52],[1,.912*w,side-81],
  [1.092,.807*w,back+34],[1.161,.699*w,back+18],[1.243,.514*w,back+8]
 ];
 return {controls,end,w};
}

function point(section,t,y,h=0){
 const u=abs(t),s=sign(t)||1;
 let [x,z]=patternRow(section.controls,u);
 const mask=smooth((y-780)/140)*(1-smooth((y-1085)/130));
 const slack=sin(13*t+.006*y+.86*sin(11*t+.024*y))+.68*cos(21*t-.014*y)+.37*sin(38*t+.031*y);
 const buckle=bell((y-1030-5*sin(13*t))/19);
 const noise=1.11*slack*(1-.83*smooth((y-1050)/135))+.72*mask*sin(.072*y+11*t+.8*cos(.061*y-14*t));
 const mark=mask*.94*cos(27*t+.12*y+1.56*sin(.031*y-12*t))+1.94*buckle*cos(23*t+.064*y);
 const angle=PI*.5*(smooth((u-.32)/.55)+.76*smooth((u-.84)/.43));
 const d=noise+mark+h;
 return [s*(x+sin(angle)*d),y,z+cos(angle)*d];
}
export function apronPoint(t,y,h=0){return point(section(y),t,y,h)}
export function apronWidth(y){return section(y).end}
export function tobinBib(x,y){
 const row=section(y);
 let a=0,b=.76;
 for(let j=0;j<14;j++){
  const t=(a+b)*.5;
  if(point(row,t,y)[0]<abs(x))a=t;else b=t;
 }
 return point(row,sign(x)*(a+b)*.5,y)[2];
}

// Trace a perimeter in grid winding so each raised edge shares a
// continuous rim with the reverse of its own piece.
export function edgePath(w,h,fn){
 return t=>{
  const i=t*(2*w+2*h);
  return i<w?fn(i/w,0):i<w+h?fn(1,(i-w)/h):
   i<2*w+h?fn((2*w+h-i)/w,1):fn(0,(2*w+2*h-i)/h);
 };
}
export function leather(out,name,kind,w,h,fn,lift,flip=false){
 const face=grid(name,kind,'apron',w,h,fn,flip);
 const inner=grid(name+' underside','suede','apron',w,h,(u,v)=>fn(u,v,-lift),!flip);
 const ring=edgePath(w,h,(u,v)=>[fn(u,v),fn(u,v,-lift)]);
 const n=2*w+2*h;
 const vertices=[],triangles=[];
 for(let i=0;i<n;i++){
  vertices.push(...ring(i/n));
  const k=2*i,j=(k+2)%(2*n);
  triangles.push([k,k+1,j],[j,k+1,j+1]);
 }
 if(flip)for(const t of triangles)t.reverse();
 out.push(face,inner,{name:name+' cut edge',kind:'edge',layer:'apron',vertices,triangles});
}

export function tobinApronPanel(){
 const parts=[];
 const cache=new Map();
 const fn=(u,v,h=0)=>{
  const q=u*2-1;
  const hem=510+10*q*q+1.84*sin(7*q);
  const y=hem+(1290-hem)*v;
  if(!cache.has(y))cache.set(y,section(y));
  const row=cache.get(y);
  return point(row,q*row.end,y,h);
 };
 leather(parts,'Cut hide','apronHide',126,248,fn,2.3);
 return parts;
}
