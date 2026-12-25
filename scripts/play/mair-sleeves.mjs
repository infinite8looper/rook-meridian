// Mair 05, millimetres in the fixed 04 frame. Angles run from the front
// toward the outside of either arm. Absolute X, signed Z for each side.
// Body-1 at rows 225/250/270/301 gives half-spans 106/113/118/125 px.
// Profile rows in body-3 and body-5 constrain the bend and oval depth.
import {crossings} from './cast-crossings.mjs';
import {patternRow} from './cast-pattern.mjs';
const {PI,sin,cos,exp}=Math;
const columns=64;

export function mairSleeveSection(s,y){
 const [xr,zr,xl,zl,rx,rz]=patternRow([
  [890,270,26,268,14,48,51],
  [920,266,17,265,5,48,51],
  [960,260,5,260,-8,48,51],
  [982,257,-1,258,-15,49,55],
  [1015,251,-9,253,-22,52,60],
  [1055,244,-16,248,-29,51,63],
  [1085,241,-20,246,-34,49,63],
  [1110,235,-23,239,-36,50,65],
  [1140,227,-25,230,-36,50,66],
  [1160,222,-27,225,-38,50,66],
  [1180,217,-29,220,-40,50,66]
 ],y);
 return s>0?[xr,zr,rx,rz]:[xl,zl,rx,rz];
}

// The seam in profile climbs toward the front and rises on the outer
// edge in body-1. The left turn is slightly lower and more tightly rolled.
export function mairTurn(s,a){
 return 971+1.1*s+11*Math.sin(a)+9*Math.cos(a)+2*Math.sin(3*a+s)
  +5*Math.max(0,-Math.cos(a))*Math.sin(a);
}

function oval(s,a,y,rx,rz){
 const [x,z]=mairSleeveSection(s,y);
 return [s*(x+rx*sin(a)),y,z+rz*cos(a)];
}

export function mairSleeveSlack(s,a,y){
 const {sin,cos,exp}=Math;
 // Stacked bags on the forearm. Stagger the ridge then pull it inward
 // underneath. The two sides meet different amounts of slack at the elbow.
 let fold=0;
 for(const [h,r,w,k] of [[991,3,11,1],[1022,8,12,2],[1066,9,13,4],[1114,6,17,6]]){
  const q=(y-h-8*sin(2*a+.4*s+k)-6*cos(a-k)-2*s*sin(k+3*a))/w;
  fold+=r*(exp(-q*q)-.51*exp(-2.2*(q+1.04)**2))*(.84+.25*cos(3*a+k+s));
 }
 return fold;
}

export function mairSleevePoint(s,a,y){
 const [,,rx,rz]=mairSleeveSection(s,y);
 const d=y-mairTurn(s,a);
 const taper=Math.max(0,Math.min(1,(1170-y)/23,d/20));
 const fold=mairSleeveSlack(s,a,y);
 const rib=.84*cos(32*a+sin(3*a+.044*y)+.48*sin(.126*y+4*a));
 const r=taper*(fold+rib+1.25*sin(5*a+.025*y+s)+.62*cos(7*a-.044*y));
 const seat=Math.max(0,Math.min(1,d/22));
 return oval(s,a,y,47+seat*(rx-47)+r,50+seat*(rz-50)+r);
}

// One continuous cross section from the knitted sleeve over the rolled
// linen lip, across the rumpled turn and back under into the wrist shadow.
// Columns are drop (mm), width radius, depth radius, crease weight.
const roll=[
 [0,47,50,0],[-2,48,51,0],[-3,50,53,0],[-2.5,52,55,.1],
 [-1,53,56,.16],[1,53,56,.23],[3,51.4,54.4,.33],[4,51,54,.4],
 [5,52,55,.5],[8,52.5,55.5,.7],[11,52,55,.9],[14,51.5,54.5,1],
 [17,51,54,1],[20,50.5,53.5,1],[23,50,53,1],[26,50,53,1],
 [29,50,53,1],[32,50,53,1],[35,50,53,1],[38,50,53,.92],
 [41,49,52,.8],[43,48,51,.6],[45,46,49,.36],[46,43,46,.24],
 [46,39,42,.12],[45,36,39,.1],[42,34,37,0],[38,33,36,0],[34,33,36,0]
];
function turned(s,a,[d,rx,rz,f]){
 const y=mairTurn(s,a)-d*(1+.028*s+.026*sin(3*a+s)+.019*sin(7*a-.2*s)+.01*cos(11*a));
 const crease=(d-23+8*sin(3*a+s)+4*sin(a-1))/4.4;
 const seam=2*52*sin((a-1.66-.04*s-.0041*d)*.5);
 const r=f*(1.18*sin(.24*d+1.6*sin(3*a+s))+.52*cos(6*a-.12*d)
  -3.4*exp(-crease*crease)+.93*sin(8*a+.04*d)
  +2.8*exp(-.064*seam*seam)-1.6*exp(-.28*(Math.abs(seam)-5)**2));
 return oval(s,a,y,rx+r,rz+r);
}

function panel(s,label,kind,rows,point){
 const vertices=[],triangles=[];
 for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
  const a=j*columns+i,b=j*columns+(i+1)%columns;
  vertices.push(point(2*PI*i/columns,j));
  if(!j)continue;
  const c=a-columns,d=b-columns;
  if(s>0)triangles.push([a,b,d],[a,d,c]);
  else triangles.push([a,d,b],[a,c,d]);
 }
 return {name:(s>0?'Right ':'Left ')+label,layer:'coat',kind,vertices,triangles};
}

export function mairSleeves(skin){
 // Use the existing arm tags as a frame check. Do not move any wrist or
 // elbow to suit the garment. Intersections are checked on the rounded fit.
 const parts=[];
 for(const s of [1,-1]){
  const tag=s>0?'rarm':'larm';
  if(!skin.vertices.some(([x,y],i)=>skin.areas[i]===tag&&s*x>225&&y>910&&y<960))
   throw Error('Expected Mair 04 forearm at '+tag);
  parts.push(panel(s,'gathered knit','sleeveKnit',81,(a,j)=>
   mairSleevePoint(s,a,j===80?mairTurn(s,a):1180+(mairTurn(s,a)-1180)*(j/80))));
  parts.push(panel(s,'turned linen cuff','cuffBuff',roll.length,(a,j)=>turned(s,a,roll[j])));
 }
 return parts;
}

// Measure the radial distance to the last arm intersection at every
// garment vertex. These samples complement the full triangle crossing
// test. They are horizontal ray lengths, not minimum surface distances.
function armGaps(skin,vertices,side){
 const bins=[];
 for(const t of skin.triangles){
  const pts=t.map(i=>skin.vertices[i]);
  if(!t.some(i=>skin.areas[i]===(side>0?'rarm':'larm')))continue;
  const ys=pts.map(p=>p[1]);
  const lo=Math.floor(Math.min(...ys)/8),hi=Math.floor(Math.max(...ys)/8);
  for(let k=lo;k<=hi;k++)(bins[k]??=[]).push(pts);
 }
 let missed=0,minimum=Infinity;
 for(const [x,y,z] of vertices){
  const [cx,cz]=mairSleeveSection(side,y);
  const dx=x-side*cx,dz=z-cz;
  let last=0;
  for(const tri of bins[Math.floor(y/8)]??[]){
   let first;
   for(let j=0;j<3;j++){
    const a=tri[j],b=tri[(j+1)%3];
    if((a[1]>y)===(b[1]>y))continue;
    const t=(y-a[1])/(b[1]-a[1]);
    const u=a[0]+t*(b[0]-a[0])-side*cx,v=a[2]+t*(b[2]-a[2])-cz;
    if(!first){first=[u,v];continue}
    const du=u-first[0],dv=v-first[1],det=dx*dv-dz*du;
    if(!det)continue;
    const along=(dz*u-dx*v)/det;
    if(along>=-1.000000001&&along<=1e-9)last=Math.max(last,(u*dv-v*du)/det);
   }
  }
  if(!last)missed++;
  else minimum=Math.min(minimum,(1-last)*Math.hypot(dx,dz));
 }
 return {samples:vertices.length,missed,minRadialMm:minimum===Infinity?null:+minimum.toFixed(3)};
}

export function mairSleeveAudit(skin,parts=mairSleeves(skin)){
 const round=p=>p.map(x=>+x.toFixed(3));
 const body={...skin,vertices:skin.vertices.map(round)};
 const vertices=body.vertices.slice(),triangles=body.triangles.slice(),index=new Map();
 const rays={};
 for(const part of parts){
  const v=part.vertices.map(round);
  rays[part.name]=armGaps(body,v,Math.sign(v[0][0]));
  // Join only matching cloth coordinates. Do not weld skin to cloth.
  const map=v.map(p=>{
   const key=p.join();
   if(!index.has(key))index.set(key,vertices.push(p)-1);
   return index.get(key);
  });
  for(const t of part.triangles)triangles.push(t.map(i=>map[i]));
 }
 const result={body:0,self:0,rays};
 const isBody=q=>q.t[0]<body.vertices.length;
 crossings({vertices,triangles},q=>q.hi[1]>=890&&q.lo[1]<=1180,
  (a,b)=>!isBody(a)||!isBody(b),(a,b)=>{result[isBody(a)||isBody(b)?'body':'self']++});
 return result;
}
