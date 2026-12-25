'use strict';
// Close, open or straighten the fingers of a fitted person at their own
// joints. Each phalanx turns as a rigid piece, so no finger changes length.
const handPose=(()=>{
 const chains={thumb:[1,2,3,4],index:[5,6,7,8],middle:[9,10,11,12],ring:[13,14,15,16],little:[17,18,19,20]};
 const mean=list=>V.mul(list.reduce((a,b)=>V.add(a,b)),1/list.length);
 function turn(p,at,axis,angle){
  const q=V.sub(p,at),c=Math.cos(angle),s=Math.sin(angle);
  return V.add(at,V.add(V.add(V.mul(q,c),V.mul(V.cross(axis,q),s)),V.mul(axis,V.dot(axis,q)*(1-c))));
 }
 const flat=(v,axis)=>V.sub(v,V.mul(axis,V.dot(v,axis)));
 // Landmarks run from the wrist through the thumb to the little finger.
 function fingers(joints){
  const knuckles=mean([5,9,13,17].map(i=>joints[i])),reach=V.unit(V.sub(knuckles,joints[0]));
  const palm=V.unit(flat(V.sub(mean([8,12,16,20].map(i=>joints[i])),knuckles),reach));
  return Object.fromEntries(Object.entries(chains).map(([name,ids])=>{
   const j=ids.map(i=>joints[i]),way=V.unit(V.sub(j[1],j[0]));
   // The thumb folds across toward the base of the little finger.
   const toward=name==='thumb'?V.unit(V.sub(V.mix(joints[17],joints[9],.35),j[1])):palm;
   return [name,{joints:j,axis:V.unit(V.cross(way,toward)),across:V.unit(V.cross(way,palm))}];
  }));
 }
 // Position along the finger in phalanges, and the distance from its axis.
 function along(p,j){
  let best=Infinity,at=0;
  for(let i=0;i<3;i++){
   const d=V.sub(j[i+1],j[i]),l=V.dot(d,d);
   let t=V.dot(V.sub(p,j[i]),d)/l;
   if(i)t=Math.max(0,t);
   if(i<2)t=Math.min(1,t);
   const gap=dist(p,V.add(j[i],V.mul(d,Math.max(0,Math.min(1.25,t)))));
   if(gap<best){best=gap;at=i+t}
  }
  return [at,best];
 }
 // shape: {left:{index:[knuckle,middle,tip],...,thumb:[base,middle,tip,across]}}
 // in radians. A positive angle closes the finger.
 function pose(model,hands,shape){
  const {xyz,handPoints}=model,out=xyz.slice();
  for(const side of ['left','right']){
   const bend=shape[side];
   if(!bend)continue;
   const sign=side==='right'?1:-1,set=Object.entries(fingers(hands[side]));
   for(const at of handPoints){
    if(xyz[at]*sign<=0)continue;
    let p=[xyz[at],xyz[at+1],xyz[at+2]],near=Infinity,name,finger,u;
    for(const [key,f] of set){
     const [t,gap]=along(p,f.joints);
     if(gap<near){near=gap;name=key;finger=f;u=t}
    }
    const angles=bend[name];
    if(!angles)continue;
    const {joints:j,axis,across}=finger;
    for(let i=2;i>=0;i--){
     const share=smoothStep(clamp((u-i+.22)/.44,0,1));
     if(share)p=turn(p,j[i],axis,angles[i]*share);
    }
    if(angles[3])p=turn(p,j[0],across,angles[3]*smoothStep(clamp((u+.35)/.7,0,1)));
    out[at]=p[0];out[at+1]=p[1];out[at+2]=p[2];
   }
  }
  return out;
 }
 // A copy of a person whose hands blend from one shape to another.
 function shaped(model,hands,from,to=from,name='posed'){
  const {mesh}=model,rest=pose(model,hands,from);
  return {...model,xyz:rest,support:{rest},press:{rest,end:to===from?rest:pose(model,hands,to),side:0},twist:true,throat:true,
   shadowPoints:null,device:undefined,actor:null,
   mesh:{...mesh,p:new Float32Array(mesh.p.length),n:new Float32Array(mesh.n.length),c:mesh.c.slice(),castRevision:0,study:mesh.study+' '+name}};
 }
 // Where the joints themselves end up, for something held between them.
 function landmarks(hand,bend){
  const out=hand.map(q=>q.slice()),set=fingers(hand);
  for(const [name,ids] of Object.entries(chains)){
   const {joints:j,axis,across}=set[name],angles=bend[name];
   if(!angles)continue;
   ids.forEach((id,n)=>{
    let p=hand[id];
    for(let i=Math.min(2,n-1);i>=0;i--)p=turn(p,j[i],axis,angles[i]);
    if(angles[3])p=turn(p,j[0],across,angles[3]);
    out[id]=p;
   });
  }
  return out;
 }
 return {pose,shaped,fingers,landmarks};
})();
