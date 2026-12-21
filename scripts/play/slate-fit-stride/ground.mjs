// Slate's .24 m slabs are centred .13 m under the nominal ground.
export const deckY=-.01;

// Build the lower convex envelope of the actual sole in the sagittal
// plane. Each segment boundary gives the pitch where support transfers
// to a new vertex. Integrate the horizontal ankle correction through
// those pivots, so the contact stays still until lift-off.
export function roller(sole){
 const hull=[];
 for(const [y,z]of [...sole].sort(([a,b],[c,d])=>b-d||a-c)){
  if(hull.at(-1)?.z===z)continue;
  let start=-Infinity;
  while(hull.length){
   const p=hull.at(-1);
   start=Math.atan2(y-p.y,z-p.z);
   if(start>p.start)break;
   hull.pop();
  }
  const last=hull.at(-1);
  const edge=last?last.edge+(y-last.y)*Math.sin(start)+(z-last.z)*Math.cos(start):0;
  hull.push({start,edge,y,z});
 }
 const position=angle=>{
  const point=hull.findLast(p=>angle>=p.start);
  return point.edge-point.y*Math.sin(angle)-point.z*Math.cos(angle);
 };
 const neutral=position(0);
 return angle=>position(angle)-neutral;
}
const rollers=new WeakMap();
export function ankleCorrection(sole,angle,step,stride){
 if(!rollers.has(sole))rollers.set(sole,roller(sole));
 const shift=rollers.get(sole);
 if(step.u<=.56)return shift(angle);
 // During swing, use the same cubic as the ankle. Join the two contact
 // solutions without backing up the toe on its way to the next heel.
 const u=step.z/stride-.27+step.u;
 return shift(.73)*(1-u)+shift(-.12)*u;
}

export function wheelVertex(m,p,i){
 return m.pos.map((v,k)=>v+m.scale*(m.basis[0][k]*p[i]+m.basis[1][k]*p[i+1]+m.basis[2][k]*p[i+2]));
}
export function groundWheel(m){
 const {p}=m.build();
 let index=0,y=Infinity;
 for(let i=0;i<p.length;i+=3){
  const v=wheelVertex(m,p,i)[1];
  if(v<y){index=i;y=v}
 }
 m.pos=[m.pos[0],m.pos[1]+deckY-y,m.pos[2]];
 const [x,height,z]=wheelVertex(m,p,index);
 return {index,x:m.pos[0],height,z,rimX:x};
}
