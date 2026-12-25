// Leave room for a layer of work cloth before cutting the wardrobe.
// The thigh centre is a ray origin, not an approximation of its surface.
import {clothRay} from './tailor-twill.mjs';

export function settleHands(body,joints){
 const leg=clothRay({...body,triangles:body.triangles.filter(t=>t.every(i=>!body.areas[i].endsWith('arm')))});
 body.wristAngles={};
 for(const side of ['right','left']){
  const s=side==='right'?1:-1,[u,v]=joints[side+'-wrist'].xyz;
  const indices=body.vertices.flatMap((p,i)=>body.areas[i]===side[0]+'arm'&&p[1]<v+12?[i]:[]);
  const check=indices.filter(i=>body.vertices[i][1]<v-50);
  function turn([x,y,z],angle){
   // Blend at the carpal bones. Keep every phalanx rigid.
   const t=Math.min(1,(v+12-y)/25)*angle*s,c=Math.cos(t),d=Math.sin(t);
   return [u+(x-u)*c-(y-v)*d,v+(x-u)*d+(y-v)*c,z];
  }
  function clear(angle){
   for(const i of check){
    const [x,y,z]=turn(body.vertices[i],angle),ox=95*s,r=Math.hypot(x-ox,z);
    const [a,,b]=leg(ox,y,0,(x-ox)/r,z/r);
    if(r-Math.hypot(a-ox,b)<11)return false;
   }
   return true;
  }
  let low=0,high=.08;
  if(!clear(0)){
   if(!clear(high))throw Error('Review '+side+' hand placement before dressing');
   for(let k=0;k<10;k++){
    const mid=(low+high)/2;
    if(clear(mid))high=mid;
    else low=mid;
   }
   for(const i of indices)body.vertices[i]=turn(body.vertices[i],high);
   for(const [name,chain] of Object.entries(body.digits)){
    if(name.startsWith(side+'-'))body.digits[name]=chain.map(p=>turn(p,high));
   }
  }else high=0;
  body.wristAngles[side]=s*high;
 }
 return body;
}
