// A folded stand sewn to the top of the 05 collar fills the dark
// throat opening that the rear of the coat showed in the obliques.
import {patternRow} from './cast-pattern.mjs';
import {grid,cord} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {rounded} from './patient-skin.mjs';
const {sin,cos,PI,abs,sign}=Math;
const outer=[[0,1501,-72],[54,1500,-63],[86,1499,-37],[94,1496,4],
 [85,1473,57],[65,1432,78],[58,1393,99]];
const inner=[[0,1506,-54],[42,1505,-48],[64,1503,-32],[66,1499,6],
 [57,1477,51],[46,1441,73],[26,1391,89]];
function edge(path,u){
 const [x,y,z]=patternRow(path.map((p,j)=>[j,...p]),6*abs(u));
 return [x*sign(u),y,z];
}
function stand(u,v){
 const a=edge(inner,u),b=edge(outer,u),fold=sin(v*PI);
 const [x,y,z]=a.map((q,j)=>q+(b[j]-q)*v);
 return [x+1.8*u*fold,y+4.5*fold+1.1*cos(11*u)*fold,z+4.2*fold*abs(u)**3];
}
export function patientStand(body){
 const parts=[];
 const across=(name,kind,n,f,flip=false)=>parts.push(grid(name,kind,'coat',144,n,(u,v)=>f(2*u-1,v),flip));
 across('Folded stand','collar',12,(u,v)=>stand(u,v));
 across('Turn inside neck','collar',6,(u,v)=>{
  const [x,y,z]=stand(u,0);
  return [x*(1+.17*v),y-14*v,z*(1+.17*v)];
 },true);
 across('Fold under collar','lapel',4,(u,v)=>{
  const [x,y,z]=stand(u,1);
  return [x*(1+.016*v),y-5*v,z*(1+.013*v)];
 });
 for(const end of [-1,1])parts.push(grid('Collar fold '+end,'collar','coat',12,5,(u,v)=>{
  const [x,y,z]=stand(end,u);
  return [x,y-20*v,z+8*v];
 },end>0));
 // Continue the fold down behind the collar on each shoulder. The
 // original unlined neck opening shows the far shoulder at 44 degrees.
 for(const end of [-1,1])parts.push(grid('Inside facing '+end,'collar','coat',32,18,(u,v)=>{
  const [x,y,z]=stand(end*(.38+u*.25),.14);
  const [a,b,c]=patternRow([[0,97,1437,28],[.23,82,1425,41],
   [.58,63,1419,48],[.85,54,1420,51],[1,28,1407,61]],u);
  return [x+(end*a-x)*v-end*(7.7*u**4+6.8*sin(PI*u*.92))*sin(PI*v),y+(b-y)*v,z+(c-z)*v+(1.2-7.8*u**3-4.6*sin(PI*u))*sin(v*PI)];
 },end>0));
 // A narrow return fits against the far shoulder. Rays passing
 // under the V at a grazing angle otherwise expose it from behind.
 const front=depthField(body);
 for(const end of [-1,1])parts.push(grid('Shoulder return '+end,'collar','coat',48,32,(u,v)=>{
  const x=end*(63+u*85);
  const y=1414+(1-v)*(55-16*u-23*u**3+4*sin(PI*u)**2);
  const z=front(x,y);
  if(!Number.isFinite(z))throw Error('Missing shoulder');
  const ease=.84*Math.exp(-(((abs(x)-102)/15)**2+((y-1439)/12)**2));
  return [x,y,z+1.1-ease+1.65*u**4+16*(1-v**3)*(1-u)**7+2*(1-v)**9+1.75*v**6];
 },end>0));
 for(const [i,v] of [.14,.69].entries()){
  const points=Array.from({length:145},(_,j)=>stand(j/72-1,v));
  parts.push(cord(i?'Stand sewing':'Stand edge',i?'thread':'welt','coat',points,i?.71:1.27));
 }
 return parts.map(m=>({...rounded(m),stand:true}));
}
