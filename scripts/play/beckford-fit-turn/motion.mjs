import {glass,stone} from '../beckford-fit-set.mjs';
import {transform} from './props.mjs';
export const fps=60,last=60;
const smooth=x=>x<=0?0:x>=1?1:x**3*(10+x*(-15+6*x));
function swing(V,axis,angle,p){
 const v=V.unit(axis),a=Math.cos(angle),b=Math.sin(angle);
 return V.add(V.add(V.mul(p,a),V.mul(V.cross(v,p),b)),V.mul(v,(1-a)*V.dot(p,v)));
}
export function sample(V,start,end,index){
 if(!Number.isInteger(index)||index<0||index>last)throw Error('Outside the inspection turn');
 const t=index/last,arm=smooth(t),body=smooth((t-.03)/.97),look=smooth((t-.045)/.935);
 const fit=structuredClone(start),a=start.van,b=end.van,v=fit.van;
 const s=V.mix(stone,end.turn.stone,arm),g=V.mix(glass,end.turn.glass,arm),axis=V.unit(V.sub(g,s));
 const frame=direction=>{
  const x=V.unit(V.cross(direction,[0,0,1]));
  return [x,direction,V.cross(x,direction)];
 };
 const rest=frame(V.unit(V.sub(glass,stone))),now=frame(axis);
 const twist=33*Math.PI/180*smooth((t-.065)/.925);
 const columns=V.basis().map(p=>swing(V,axis,twist,now.reduce((q,u,i)=>V.add(q,V.mul(u,V.dot(rest[i],p))),[0,0,0])));
 const roll=V.basis().map((_,i)=>columns.map(u=>u[i]));
 const yaw=end.turn.yaw*smooth((t-.025)/.95);
 fit.turn={stone:s,glass:g,roll,yaw,guide:end.turn.guide};
 v.head=V.mix(a.head,b.head,look);
 v.chest=V.mix(a.chest,b.chest,body);
 v.origin=V.mix(a.origin,b.origin,body);
 v.jaw=b.jaw*smooth((t-.37)/.6);
 v.gaze=smooth(t/.49);
 const {tilt,yaw:spin,rotate}=transform(fit.turn);
 for(const side of ['left','right']){
  const left=side==='left',hand=v[side],target=a[side];
  hand.wrist=(left?spin:tilt)(target.wrist);
  const orient=left?p=>swing(V,[0,1,0],yaw,p):rotate;
  hand.aim=orient(target.aim);
  hand.thumb=orient(target.thumb);
  hand.pole=V.mix(target.pole,b[side].pole,body);
  if(!left&&b.right.curl){
   // Express the second grasp relative to the lamp, so translation
   // and barrel roll cannot stretch or slide the moving fingertips.
   const flex=smooth((t-.065)/.925);
   const local=p=>end.turn.roll.reduce((u,row,i)=>V.add(u,V.mul(row,p[i])),[0,0,0]);
   const final=V.add(glass,local(V.sub(b.right.wrist,end.turn.glass)));
   // A straight wrist path puts the curling index through the lens.
   // Fit an arc against the barrel hull in its original local frame
   // (mm). The 4x(1-x) envelope keeps both fitted endpoints exact.
   const z=flex-.5;
   const arc=V.add([2.09744,5.91650,.68223],V.mul(V.add([-.23988,-1.50926,-.49386],V.mul([.09852,.19853,-.07032],z)),z));
   hand.wrist=tilt(V.add(V.mix(target.wrist,final,flex),V.mul(arc,.004*flex*(1-flex))));
   for(const k of ['aim','thumb'])hand[k]=rotate(V.mix(target[k],local(b.right[k]),flex));
   hand.curl=b.right.curl.map(angles=>angles.map(a=>a*flex));
  }
 }
 return fit;
}
