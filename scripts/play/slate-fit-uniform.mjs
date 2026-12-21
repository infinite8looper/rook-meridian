// Recut the fused marching surface at the axillae. The medic raises
// both sleeves forward while the medical badge stays on her back.
import {armRow,trunkRow,hem,wrist,collarLine} from './medic-shirt.mjs';
import {trimPanel} from './cast-pattern.mjs';
export function medicPanels(){
 return [-1,0,1].map(side=>{
  const vertices=[],triangles=[],steps=side?80:140,rows=171;
  const bell=(y,c,w)=>Math.exp(-(((y-c)/w)**2));
  const round=x=>Math.sign(x)*Math.abs(x)**.77;
  for(let j=0;j<=rows;j++){
   const y=side?913+530*j/rows:961+545*j/rows;
   const [l,r,back,front]=armRow(y),[a,b,c]=trunkRow(y);
   for(let i=0;i<steps;i++){
    const angle=2*Math.PI*i/steps,u=Math.cos(angle),v=Math.sin(angle);
    const fold=3.2*bell(y,side?1118:1035,63)*Math.sin(.119*y+5.9*u+2*Math.sin(.043*y+2*v))+
      2.9*bell(y,side?964:996,27)*Math.sin(.162*y+12*u)+1.48*Math.sin(.064*y+7*v+3*u);
    if(side){
     const dome=Math.sqrt(1-Math.max(0,(y-1372)/71)**2);
     vertices.push([side*(r+l)*.5+u*((r-l)*.5+fold)*dome,y,(back+front)*.5+v*((front-back)*.5+fold)*dome]);
    }else vertices.push([round(u)*(a+fold),y,(c+b)*.5+round(v)*((c-b)*.5+fold)]);
    if(j){
     const p=j*steps+i,q=j*steps+(i+1)%steps;
     triangles.push([p-steps,p,q],[p-steps,q,q-steps]);
    }
   }
  }
  const shell={name:'Medical drill',kind:'linen',layer:'jacket',sewn:side?5:6,vertices,triangles};
  return side?trimPanel(shell,(x,y,z)=>y-wrist(x,z)-38):
   trimPanel(trimPanel(shell,(x,y,z)=>y-hem(x,z)),(x,y,z)=>collarLine(x,z)-y+4);
 });
}
