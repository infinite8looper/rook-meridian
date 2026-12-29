'use strict';
// The fitted hair stands well clear of both heads. These trims bring it to the
// outline of the paintings. They work on a copy of the rest pose.
const pilotHair=(()=>{
 const ease=(v,a,b)=>smoothStep(clamp((v-a)/(b-a),0,1));
 const trims={
  // The hair keeps its order from the scalp out, so no strand crosses another.
  // The fringe keeps most of its depth. The nape is cut short above the collar.
  rook(q){
   const c=[-.004,1.602,.014],r=[.078,.112,q[2]>.014?.098:.084],d=V.sub(q,c),reach=Math.hypot(d[0]/r[0],d[1]/r[1],d[2]/r[2]);
   if(reach>1){
    const front=ease(q[2],.035,.085),low=1-ease(q[1],1.53,1.62),keep=mixed(mixed(.52,.30,low),.86,front),scale=(1+(reach-1)*keep)/reach;
    for(let k=0;k<3;k++)q[k]=c[k]+d[k]*scale;
   }
   const nape=1-ease(q[2],-.02,.03);
   if(q[1]<1.585)q[1]+=(1.585-q[1])*.62*nape;
  },
  // Her side hair falls to the top of the ear, over the temple.
  kade(q){
   const side=ease(Math.abs(q[0]),.046,.060)*ease(q[2],-.030,-.010)*(1-ease(q[2],.050,.075));
   q[1]-=.030*side*(1-ease(q[1],1.610,1.690));
  }
 };
 const mixed=(a,b,f)=>a+(b-a)*f;
 function trim(fitted,role){
  const xyz=(fitted.support?.rest||fitted.xyz).slice(),{finish}=fitted;
  for(let i=0;i<finish.length;i++)if(finish[i]===1){
   const q=[xyz[3*i],xyz[3*i+1],xyz[3*i+2]];trims[role](q);xyz.set(q,3*i);
  }
  return {xyz,...(fitted.support?{support:{...fitted.support,rest:xyz}}:{}),normals:undefined};
 }
 return {trim};
})();
