// The portrait shows the rolled edge, dark facing and parted teeth
// that are only one or two pixels wide in the standing cells.
import {panelEdges} from './cast-pattern.mjs';
import {grid,cord} from './tailor-coat.mjs';
import {rounded} from './lookout-stance.mjs';
import {draper} from './lookout-shirt.mjs';
const {abs,hypot,min,max,sin}=Math;
const unit=t=>min(1,max(0,t));
export function lookoutRoll(upper){
 const neck=upper.find(m=>m.name==='Rib neck');
 const edge=panelEdges(neck).find(r=>r.some(p=>p[1]>1483));
 const length=[0];
 for(const [i,p] of edge.entries())length.push(length.at(-1)+hypot(...p.map((v,k)=>edge[(i+1)%edge.length][k]-v)));
 const n=256,vertices=[],triangles=[],parts=[];
 const knots=Array.from({length:n},(_,i)=>{
  const l=i*length.at(-1)/n,j=length.findIndex(t=>t>l)-1;
  const f=(l-length[j])/(length[j+1]-length[j]);
  return edge[j].map((v,k)=>v+(edge[(j+1)%edge.length][k]-v)*f);
 });
 const row=knots.map((p,i)=>p.map((v,k)=>
  (knots[(i-1+n)%n][k]+knots[(i+1)%n][k]+2*v)/4-(k===1?.64:0)));
 const add=mesh=>parts.push(rounded({...mesh,roll:true,layer:'jacket'}));
 // Resample the 05 edge by arc length. The knit stands higher behind the
 // neck and curves back into a narrow lining on the inside.
 for(const [d,v] of [[0,0],[2,.33],[3.4,.66],[3.5,.83],[2.25,.96],[0,1],
  [-2,.954],[-3,.82],[-3.6,.59],[-3.8,.25],[-3.7,-.08]]){
  for(const [j,[x,y,z]] of row.entries()){
   const a=vertices.length,b=a-j+(j+1)%n;
   const fold=.17+.83*unit((y-1438)/48),radius=hypot(x,z);
   const height=fold*max(8.7,16.7-.178*z+.73*sin(.07*x+.08*z));
   vertices.push([x*(1+d*fold*unit((50-z)/16)/radius),y+v*height,z*(1+d*fold/radius)]);
   if(a>=n)triangles.push([a-n,a,b],[a-n,b,b-n]);
  }
 }
 add({name:'Folded neck',kind:'rib',vertices,triangles});
 const {front}=draper(neck);
 // Open zipper emerging from the fixed slider tape. The two dark
 // facings extend back into the V to catch the oblique sight lines.
 for(const s of [-1,1]){
  const line=t=>{
   const y=1387+71*t;
   const x=-3+s*(1.92+18*t*t*(1.84-.84*t)+3.25*sin(t*Math.PI));
   return [x,y,front(x,y)[2]];
  };
  const trace=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
  const base=(u,t)=>{
   const [x,y,z]=line(t),v=unit((y-1393)/23);
   const edge=unit((1459-y)/18);
   return [x+s*(u*6.8*v*edge-1),y,z-u*edge*(7+17*unit((y-1409)/27))];
  };
  add(grid('Fold under zip '+s,'shade','jacket',9,52,base,s<0));
  for(const [kind,d,h,r] of [['shade',1.5,.86,2.56],['welt',4.6,.59,1.47],['teeth',0,2.76,1.08]]){
   add(cord('Upper zip '+kind+' '+s,kind,'jacket',trace(68,t=>{
    const [x,y,z]=line(t);
    return [x+s*d,y,z+h];
   }),r));
  }
 }
 // Two plated shoulders sit over the small 05 pull. Reflective
 // ridges turn toward the centre of the zip on the portrait camera.
 const pull=(u,v,d=0)=>{
  const y=1387+29*v,x=-3+(u-.5)*(9+13*v);
  return [x,y,front(-3+11,y)[2]+3.83+d+1.55*sin(Math.PI*u)];
 };
 add(grid('Slider saddle','stud','jacket',10,18,pull));
 for(const [name,u] of [['Left',.056],['Right',.944],['Catch',.5]]){
  const path=Array.from({length:19},(_,i)=>pull(u,i/18,.31));
  add(cord(name+' pull ridge','nickel','jacket',path,.98));
 }
 return parts;
}
