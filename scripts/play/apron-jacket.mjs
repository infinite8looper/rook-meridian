// The orderly's standing linen is one continuous isosurface. Under the
// armpit it has no material separating sleeve from shirt. Recut his own
// measured shirt pattern as three panels so that the arms can pull back.
import {armRow,trunkRow,hem,wrist,collarLine} from './orderly-shirt.mjs';
import {trimPanel} from './cast-pattern.mjs';
const {sin,cos,abs}=Math;
const bell=(v,w)=>Math.exp(-((v/w)**2));
function panel(side){
 const vertices=[],triangles=[],rows=202,steps=side?72:152;
 for(let j=0;j<=rows;j++){
  const y=(side?904:950)+j*(side?556:565)/rows;
  const [l,r,tail,front]=armRow(y),[w,back,chest]=trunkRow(y);
  for(let i=0;i<steps;i++){
   const theta=2*Math.PI*i/steps,a=cos(theta),b=sin(theta);
   if(side){
    const lift=bell(y-1124,81)*4.3*sin(.094*y+.94*a+1.2*sin(.051*y+1.1*b))
      +bell(y-973,44)*3.4*sin(.126*y-2.5*a+b)+1.7*cos(.053*y+4*theta);
    const dome=Math.sqrt(1-Math.min(1,Math.max(0,(y-1407)/53))**2);
    vertices.push([side*(l+r)/2+a*((r-l)/2+lift)*dome,y,(tail+front)/2+b*((front-tail)/2+lift)*dome]);
   }else{
    const roll=q=>Math.sign(q)*abs(q)**.759;
    const x=roll(a)*w,z=(back+chest)/2+roll(b)*(chest-back)/2;
    const crease=bell(y-1060,71)*4*sin(.102*y+.043*x+.04*z)+bell(y-1015,22)*3.9*sin(.21*x+.054*y)
      +.91*sin(.058*x+.016*y+.91*sin(.046*z))+.7*sin(.103*x-.024*y);
    vertices.push([x+crease*a,y,z+crease*b]);
   }
   if(j){
    const u=j*steps+i,v=j*steps+(i+1)%steps;
    triangles.push([u-steps,u,v],[u-steps,v,v-steps]);
   }
  }
 }
 const shell={vertices,triangles,name:side?'Reach sleeve':'Uniform',layer:'jacket',kind:'linen',sewn:side?'arm':'trunk'};
 if(side)return trimPanel(shell,(x,y,z)=>y-wrist(x,z)-41);
 return trimPanel(trimPanel(shell,(x,y,z)=>y-hem(x,z)),(x,y,z)=>collarLine(x,z)-y+3);
}
export const orderlyPanels=()=>[-1,0,1].map(panel);
