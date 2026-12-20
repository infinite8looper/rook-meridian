import {patternRow} from './cast-pattern.mjs';
import {tau,mix} from './porter-lower.mjs';
import {porterBell as g,porterEase as s} from './porter-head.mjs';

// 04 feet are level at y30.03 and centred near |x|136,z−40. The two
// profiles agree on a softly rounded toe, deep rear bite and high shaft.
// Height, back, forward reach, width correction and ankle wrinkles.
const rows=[
 [24,-100,155,0],[35,-101,156,1.1],[55,-102,153,1.82],
 [67,-101,148,1.5],[76,-101,136,1],[86,-100,106,-.6],[99,-98,80,-1.2],
 [116,-94,57,-2.1],[135,-94,37,-3.8],[146,-97,31,-1.7],
 [161,-93,25,-3],[178,-95,22,-2.2],[200,-98,21,-1.8],
 [233,-101,19,-.9],[274,-103,17,0]
];
const widths=[[-102,45],[-74,44],[-34,42],[0,47],[44,55],[81,56],[123,54],[155,52]];
export function bootSlice(y,z){
 const [back,toe,adjust]=patternRow(rows,y);
 const edge=(x,r)=>Math.sqrt(Math.max(0,1-Math.max(0,1-x/r)**2));
 const tread=s((z+35)/97);
 const u=136+.112*(z+43)+.7*g((z+80)/18);
 const radius=(patternRow(widths,z)[0]+adjust-4*s((y-61)/38)*tread)*edge(z-back,36)*edge(toe-z,47);
 return [u,radius];
}
export function arch(side,y,t,lift=0){
 const [b,f]=patternRow(rows,y);
 const z=mix(b,f,.5+.5*Math.cos(t)),[x,r]=bootSlice(y,z);
 const h=s((y-80)/52)*s((209-y)/44)*(1.7*Math.sin(3*t+.102*y)+1.4*Math.sin(.166*y+Math.sin(t)));
 return [side*(x+Math.sign(Math.sin(t))*r+(lift+h)*Math.sin(t)),y,z+(lift+h)*Math.cos(t)];
}
export function cylinder(name,kind,side,n,m,at){
 const vertices=[],triangles=[];
 for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
  vertices.push(at(i*tau/n,j/m));
  if(!j)continue;
  const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
  triangles.push([a,b,b+n],[a,b+n,a+n]);
 }
 if(side<0)for(const t of triangles)t.reverse();
 return {name,kind,layer:'boots',vertices,triangles};
}
const roll=z=>7*s((z-91)/69);
export function upper(side){
 return cylinder((side>0?'Right':'Left')+' service boot','leather',side,112,112,(t,v)=>{
  const p=arch(side,mix(24,274,v),t);
  p[1]+=roll(p[2])*s((.16-v)/.16);
  return p;
 });
}
const under=z=>8.6+8*s((z+40)/19)*s((21-z)/23)+roll(z);
function solePoint(side,t,h){
 const [x,,z]=arch(side,24,t,3.3);
 return [x,mix(under(z),24+roll(z),h),z];
}
export function outsole(side){
 const sole=cylinder('Stacked outsole','rubber',side,112,1,(t,v)=>solePoint(side,t,v));
 // Triangulate the true foot plan in transverse strips to keep the
 // underside of the raised arch clear of the ground.
 for(const k of [0,112])for(let i=0;i<56;i++){
  const a=k+i,b=a+1,c=k+(111-i),d=k+(112-i)%112;
  for(const tri of [[a,b,c],[a,c,d]])if(new Set(tri).size===3)
   sole.triangles.push((k>0)===(side>0)?tri:tri.reverse());
 }
 return sole;
}
