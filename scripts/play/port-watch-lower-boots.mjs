import {patternRow} from './cast-pattern.mjs';
import {tau,mix} from './port-watch-lower.mjs';
import {ease as s} from './port-watch-shirt.mjs';

// Backstay, ankle break, vamp and toe box from 3/5. The stance has
// slightly turned-out soles. Keep the shaft axis inside that of the gathers.
const rows=[
 [21,-116,174,1.3],[36,-115,173,.3],[46,-115,171,-.3],[59,-114,165,-.6],
 [68,-114,151,-.6],[76,-113,126,-.6],[88,-112,92,-1.8],[99,-111,69,-3.4],
 [113,-110,50,-4.8],[132,-108,33,-5.7],[150,-105,18,-6.1],
 [173,-103,12,-6.8],[207,-102,8,-6.1],[238,-101,6,-5.9]
];
const widths=[[-116,41],[-83,41],[-52,42],[-12,45],[24,48],[67,53],[109,53],[135,50],[177,46]];
export function bootSlice(y,z){
 const [rear,front,adjust]=patternRow(rows,y);
 const taper=(u,r)=>Math.sqrt(Math.max(0,1-Math.max(0,1-u/r)**2));
 const axis=152+.091*(z+70)+6.48*s((z-75)/66);
 const radius=(patternRow(widths,z)[0]+adjust)*taper(z-rear,41)*taper(front-z,54);
 return [axis,radius];
}
export function arch(side,y,t,rise=0){
 const [b,f]=patternRow(rows,y),z=mix(b,f,.5+.5*Math.cos(t));
 const [x,r]=bootSlice(y,z),flex=s((y-89)/22)*s((208-y)/36);
 const lift=rise+flex*(1.49*Math.sin(1.9*Math.cos(2*t)+.176*y)+1.23*Math.cos(3*t+.213*y));
 return [side*(x+Math.sign(Math.sin(t))*r+lift*Math.sin(t)),y,z+lift*Math.cos(t)];
}
export function cylinder(name,kind,side,n,m,point){
 const vertices=[],triangles=[];
 for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
  vertices.push(point(i*tau/n,j/m));
  if(j===0)continue;
  const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
  triangles.push([a,b,b+n],[a,b+n,a+n]);
 }
 if(side<0)for(const f of triangles)f.reverse();
 return {name,kind,layer:'boots',vertices,triangles};
}
export const rock=z=>6.6*s((z-92)/84);
export function upper(side){
 return cylinder((side>0?'Right':'Left')+' high service boot','leather',side,128,132,(a,v)=>{
  const p=arch(side,21+214*v,a);
  p[1]+=rock(p[2])*s((.15-v)/.15);
  return p;
 });
}
function sole(side,t,v){
 const [x,,z]=arch(side,21,t,3.34);
 const bridge=10.34*s((z+49)/18)*s((25-z)/26);
 return [x,mix(7.74+bridge,21,v)+rock(z),z];
}
export function outsole(side){
 const n=128;
 const base=cylinder('Stacked outsole','outsole',side,n,1,(t,h)=>sole(side,t,h));
 for(const offset of [0,n])for(let i=0;i<n/2;i++){
  const a=offset+i,b=a+1,c=offset+n-i-1,d=offset+(n-i)%n;
  for(const t of [[a,b,c],[a,c,d]])if(new Set(t).size===3)
   base.triangles.push(!!offset===(side>0)?t:t.reverse());
 }
 return base;
}
