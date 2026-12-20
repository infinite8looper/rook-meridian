// The eye moves under the lid. Paint in the fitted globe frame so its
// colour no longer includes the baked-in shadow of the neutral brow.
export function paintOrbits(actor,bytes){
 const {xyz,orbits,first}=actor,offset=8+bytes.readUInt32LE(4);
 const rook=actor.role==='rook';
 const iris=rook?[108,83,51]:[82,52,37];
 const ease=(x,a,b)=>{
  const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);
 };
 for(let i=0;i<first.length;i++){
  if(first[i]!==66&&first[i]!==67)continue;
  const {center,radius}=orbits[first[i]-66],j=i*3;
  const x=(xyz[j]-center[0])/radius[0],y=(xyz[j+1]-center[1])/radius[1];
  const r=Math.hypot(x,y)*15;
  if(xyz[j+2]<center[2])continue;
  const a=Math.atan2(y,x);
  const fibers=1+.10*Math.sin(23*a+r)+.08*Math.sin(47*a-.66*r);
  const edge=ease(r,4.4,5.45),white=ease(r,5.35,6.33),pupil=1-ease(r,1.94,2.6);
  const tint=1-.19*ease(r,8,14);
  for(let k=0;k<3;k++){
   const shade=iris[k]*fibers*(1-.66*edge);
   const color=shade*(1-pupil)+[17,12,11][k]*pupil;
   bytes[offset+i*10+6+k]=Math.round(color*(1-white)+[205,190,177][k]*tint*white);
  }
 }
}
