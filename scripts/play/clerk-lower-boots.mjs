import {patternRow} from './cast-pattern.mjs';
import {tau,mix} from './clerk-lower.mjs';
import {clerkEase as s} from './clerk-head.mjs';

// Working frame sole 29.694, heel 30.685, cuff 131–137.
// Cross sections of the rounded cap, low ankle boot and concealed throat.
const rows=[
 [21,-131,151,1],[30,-132,152,.7],[48,-132,148,.3],[59,-131,141,0],
 [68,-130,128,-.3],[75,-129,110,-1.7],[83,-127,81,-2.1],[91,-126,57,-2.4],
 [104,-123,32,-3.3],[116,-121,15,-4.5],[129,-119,4,-5.5],[146,-118,-3,-6.5],[172,-115,-6,-7]
];
const widths=[[-132,47],[-91,46],[-62,43],[-18,44],[16,48],[58,54],[94,54],[122,52],[152,47]];
export function bootSlice(y,z){
 const [rear,front,adjust]=patternRow(rows,y);
 const taper=(u,r)=>Math.sqrt(Math.max(0,1-Math.max(0,1-u/r)**2));
 const axis=147.5+.081*(z+71)-1.84*s((z-87)/59);
 const radius=(patternRow(widths,z)[0]+adjust)*taper(z-rear,40)*taper(front-z,50);
 return [axis,radius];
}
export function arch(side,y,t,rise=0){
 const [b,f]=patternRow(rows,y),z=mix(b,f,.5+.5*Math.cos(t));
 const [x,r]=bootSlice(y,z),flex=s((y-78)/34)*s((151-y)/31);
 const lift=rise+flex*(.82*Math.sin(2*t+.174*y)+.79*Math.cos(3*t+.22*y));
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
export const rock=z=>6.9*s((z-78)/77);
export function upper(side){
 return cylinder((side>0?'Right':'Left')+' ankle boot','leather',side,128,103,(a,v)=>{
  const p=arch(side,21+149*v,a);
  p[1]+=rock(p[2])*s((.15-v)/.15);
  return p;
 });
}
function sole(side,t,v){
 const [x,,z]=arch(side,21,t,3.47);
 const bridge=10*s((z+55)/19)*s((16-z)/27);
 return [x,mix(7.9+bridge,21,v)+rock(z),z];
}
export function outsole(side){
 const n=128;
 const base=cylinder('Stacked outsole','rubber',side,n,1,(t,h)=>sole(side,t,h));
 for(const offset of [0,n])for(let i=0;i<n/2;i++){
  const a=offset+i,b=a+1,c=offset+n-i-1,d=offset+(n-i)%n;
  for(const t of [[a,b,c],[a,c,d]])if(new Set(t).size===3)
   base.triangles.push(!!offset===(side>0)?t:t.reverse());
 }
 return base;
}
