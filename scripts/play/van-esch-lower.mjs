import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';

export const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
export const bell=x=>Math.exp(-x*x);
export const mix=(a,b,u)=>a+u*(b-a);
export const tau=2*Math.PI;
export const turnup=(x,z)=>137+.145*(z+48)+.047*(Math.abs(x)-125)+2*Math.sin(.037*x);

// y, inner and outer leg, back and front. Traces at a common standing
// scale through Van Esch's front and two profile turnarounds. The last
// rows tighten to the pelvis inside the coat. The waist stays hidden.
export const legRows=[
 [101,70,183,-134,54],[139,70,183,-132,46],[170,66,183,-133,38],
 [194,59,184,-130,24],[232,54,186,-130,21],[263,51,191,-129,21],
 [313,49,192,-131,23],[367,49,190,-128,30],[404,49,188,-124,39],
 [451,46,184,-117,56],[496,43,182,-112,66],[539,39,182,-100,72],
 [574,34,183,-97,78],[615,28,185,-97,87],[654,19,185,-101,93],
 [693,9,185,-102,101],[730,3,185,-100,105],[757,-6,182,-92,104],
 [790,-18,178,-78,104],[830,-27,171,-77,108],[895,-41,158,-96,110],
 [925,-56,153,-102,116]
];
const angles=Array.from({length:48},(_,j)=>[Math.cos(tau*j/48),Math.sin(tau*j/48)]);
export function legAxis(y){
 const [i,o,b,f]=patternRow(legRows,y);
 return [(i+o)/2,(b+f)/2];
}

// Diagonal compression folds fan out from the knee hollow. The hem
// gathers are shorter and turn forward over the lacing on each boot.
export function wrinkle(x,y,z,cx,cz){
 const s=x<0?-1:1,r=Math.abs(x)-cx,h=z-cz;
 const a=Math.atan2(r,h),k=Math.cos(a);
 const ridge=(d,w)=>bell(d/w)-.79*bell((d+w*1.13)/(w*.68));
 const t=y+2*s;
 const ankle=7.4*ridge(t-183-.28*r*s-6*Math.cos(3*a),12)
  +10.5*ridge(t-232+.37*r*s+14*Math.cos(a*2-.71),18)
  +7.7*ridge(t-273-.27*r+14*Math.sin(a*2+.3),15);
 const knee=4*ridge(t-451+.22*r-.3*h,21)
  +7*ridge(t-501-.52*r*s+11*Math.sin(a*2),13)
  +5.6*ridge(t-541+.44*r*s+6*k,18);
 const thigh=4.5*ridge(t-605+.66*r+10*Math.cos(3*a),19)
  +5.2*ridge(t-684-.38*r+10*k,17);
 return ankle*ease((y-166)/18)+knee*(.59-.31*k)+thigh*(.61-.29*k)
  +1.65*Math.sin(4*a+.017*y)*ease((y-165)/38)*ease((750-y)/60);
}
function plane(points,y){
 const [i,o,b,f]=patternRow(legRows,y),cx=(i+o)/2,cz=(b+f)/2,rx=(o-i)/2,rz=(f-b)/2;
 const wide=ease((y-732)/62),pad=7-3.7*wide;
 const radii=angles.map(([u,v])=>{
  let d=-1e4;
  for(const [x,z,loss] of points)d=Math.max(d,u*x+v*z-loss);
  return [u,v,u*cx+v*cz+Math.hypot(rx*u,rz*v),d+pad];
 });
 return (x,z)=>{
  let desired=-Infinity,limit=-Infinity;
  for(const [u,v,a,b] of radii){
   const dot=x*u+z*v;
   desired=Math.max(desired,dot-a);limit=Math.max(limit,dot-b);
   if(Math.min(desired,limit)>34)return 34;
  }
  const folds=y<758?wrinkle(x,y,z,cx,cz)*ease((758-y)/50):0;
  return Math.min(desired-folds,limit);
 };
}

export function vanTrousers(skin){
 const table=new Map();
 for(let y=92;y<=928;y+=4)table.set(y,[[],[]]);
 skin.vertices.forEach(([x,y,z],i)=>{
  if(skin.areas[i].endsWith('arm')||y<88||y>950)return;
  for(let h=Math.ceil((y-21)/4)*4;h<=y+21;h+=4){
   const row=table.get(h);
   if(!row)continue;
   row[x<0?1:0].push([Math.abs(x),z,(.006+.027*ease((h-687)/97))*(y-h)**2]);
  }
 });
 const sections=new Map();
 for(const [y,group] of table)sections.set(y,group.map(g=>plane(g,y)));
 const mesh=skinSurface([[-228,228],[92,928],[-176,164]],4,(x,y,z)=>{
  const [right,left]=sections.get(y);
  let d=x>=0?right(x,z):left(-x,z);
  if(y>673&&Math.abs(x)<100){
   const a=x>=0?left(-x,z):right(x,z),r=6+26*ease((y-705)/76);
   d=Math.min(d,a)-Math.max(0,r-Math.abs(a-d))**2/(4*r);
  }
  return Math.max(d,105-y,y-918);
 });
 const links=mesh.vertices.map(()=>[]);
 for(const [a,b,c] of mesh.triangles){links[a].push(b);links[b].push(c);links[c].push(a)}
 for(let n=0;n<3;n++)mesh.vertices=mesh.vertices.map((p,i)=>p.map((v,j)=>
  v*.38+.62*links[i].reduce((s,k)=>s+mesh.vertices[k][j],0)/links[i].length));
 const trousers=trimPanel(mesh,(x,y,z)=>Math.min(y-turnup(x,z),905-y));
 return {name:'Survey trousers',kind:'drill',layer:'trousers',...trousers};
}
