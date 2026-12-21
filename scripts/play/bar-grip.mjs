// Fit a local correction to the listening fist. Only the pads near the
// curved strap change. The arm, palm heel and the steel keep their form.
export function grip(m,arm,cup,handle,V){
 const [right,up,ahead]=V.basis(arm.aim,arm.pitch,arm.roll);
 const {w}=m.bones[1],p=m.support.rest;
 const c=Math.cos(cup.angle),s=Math.sin(cup.angle),frame=[[c,0,s],[0,1,0],[-s,0,c]];
 const axes=[up,V.mul(ahead,-1),V.mul(right,-1)].map(a=>frame.map(q=>V.dot(a,q)));
 const offset=V.sub(arm.wrist,[cup.x,.78,cup.z]);
 const origin=frame.map(v=>V.dot(offset,v));
 for(const j of m.handPoints){
  if(p[j]<0||p[j+1]>w[1]-.027)continue;
  const [x,y,z]=origin.map((v,i)=>1000*(v+axes.reduce((sum,a,k)=>sum+a[i]*(p[j+k]-w[k]),0)));
  let best=Infinity,delta;
  for(let i=1;i<handle.length;i++){
   const [a,b]=handle[i-1].map(v=>1000*v),u=1000*handle[i][0]-a,v=1000*handle[i][1]-b;
   const t=Math.min(1,Math.max(0,((x-a)*u+(y-b)*v)/(u*u+v*v)));
   const dx=x-a-u*t,dy=y-b-v*t,d=Math.hypot(dx,dy,z*.48);
   if(d<best){delta=[dx,dy,z];best=d}
  }
  // The strap has elliptical sections of radii 4.8 and 10 mm.
  // Use a rounded skin response that decays with distance.
  if(best<.0001)throw Error('Hand vertex inside the steel strap. Refit the wrist.');
  const f=.5*(5.62-best+Math.hypot(5.62-best,1.05))/best;
  const radial=Math.hypot(x,z);
  const wall=Math.max(0,Math.min(60,51+y*.067)+1.2-radial)/radial;
  const d=[f*delta[0]+x*wall,f*delta[1],f*delta[2]+z*wall];
  for(let k=0;k<3;k++)p[j+k]+=.001*V.dot(d,axes[k]);
 }
}
