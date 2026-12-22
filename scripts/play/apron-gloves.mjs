// Each rescuer controls a different end of the trolley. The old generic
// glove put the palm centre ON the axis of the rubber handgrip. Keep the
// arm IK, move its target up to the dorsal surface and bend the digits
// around the cylinder rather than allowing the palm to intersect the shaft.
export function trolleyGloves(fittedWrist){
 const mounts={};
 function pose(a){
  if(!['porter','orderly'].includes(a.role))return;
  const grip=a.grips;
  a.grips=side=>{
   const [x,y,z]=mounts[a.role+side]=grip(side);
   return [x,y+.040,z];
  };
 }
 function adjust(m){
  if(!['porter','orderly'].includes(m.role)||!m.key.startsWith('arrival forearm '))return;
  const side=m.key.endsWith('-1')?-1:1;
  const mesh=wrap(m,mounts[m.role+side],side,m.role==='porter'?1:-1,fittedWrist?.(m.role,side));
  m.dynamic=true;m.build=()=>mesh;m.rest=[24];
 }
 return {pose,adjust};
}

function wrap(arm,goal,side,forward,fitted){
 const old=arm.build(),end=old.palmStart;
 const p=Array.from(old.p.slice(0,end)),n=Array.from(old.n.slice(0,end)),c=Array.from(old.c.slice(0,end));
 const castIndex=Array.from({length:end/3},(_,i)=>i);
 const dot=(axis,q)=>axis[0]*q[0]+axis[1]*q[1]+axis[2]*q[2];
 const local=q=>arm.basis.map(axis=>dot(axis,q)/arm.scale);
 const wrist=fitted?fitted.map((x,i)=>x-goal[i]):goal.map((x,i)=>arm.pos[i]-x-arm.basis[1][i]*.245*arm.scale);
 const centre=goal.map((x,i)=>x-arm.pos[i]);
 // The palm is a short tapered shell. The outside rolls across the
 // knuckles and the inside flattens against the rubber.
 const roll=Math.atan2(forward*wrist[2],wrist[1]);
 let cuff;
 function ring(x,angle,r,halfWidth,depth,band,prev,color){
  const co=Math.cos(angle),si=forward*Math.sin(angle),start=p.length/3;
  if(!cuff)cuff=local([centre[0]+x,centre[1]+r*co,centre[2]+r*si]);
  for(let i=0;i<band;i++){
   const u=i*Math.PI*2/band,a=Math.cos(u),b=Math.sin(u),d=r+b*depth;
   p.push(...local([centre[0]+x+a*halfWidth,centre[1]+d*co,centre[2]+d*si]));
   const normal=local([a*depth,b*co*halfWidth,b*si*halfWidth]);
   const length=Math.hypot(...normal);
   n.push(...normal.map(v=>v/length));
   c.push(...color);
   if(prev!==null){
    const j=(i+1)%band;
    castIndex.push(prev+i,prev+j,start+i,start+i,prev+j,start+j);
   }
  }
  return start;
 }
 const leather=[.29,.202,.14],seam=[.19,.123,.087];
 let prev=null;
 const palmStart=p.length;
 for(let i=0;i<=19;i++){
  const t=i/19,edge=t*t*(3-2*t),r=Math.hypot(...wrist.slice(1))*(1-edge)+.048*edge;
  // Pivot about the actual wrist centre. The knuckle angle stays fixed
  // around the rubber even as the forearm changes inclination.
  prev=ring(wrist[0]*(1-edge),roll+t*(.72-roll),r,
   .031+.011*Math.sin(t*2.44),.023-.010*edge,24,prev,i===2?seam:leather);
 }
 const fingers=[];
 for(let digit=0;digit<5;digit++){
  prev=null;
  fingers.push(p.length);
  const thumb=digit===4;
  const span=thumb?-1.66:[1.84,2,1.9,1.61][digit];
  const radius=thumb?.0117:.0105-.00048*digit;
  for(let i=0;i<=24;i++){
   const t=i/24,tip=Math.max(0,(t-.88)/.12);
   const x=side*(thumb?-.041-.007*Math.sin(t*Math.PI):-.029+.0196*digit);
   const depth=radius*Math.sqrt(Math.max(.001,1-tip*tip));
   const angle=(thumb?roll+.36:.47)+t*span;
   prev=ring(x,angle,.03416+radius,.95*depth,depth,16,prev,i===8||i===16?seam:leather);
  }
 }
 return {p:Float32Array.from(p),n:Float32Array.from(n),c:Float32Array.from(c),
  e:new Float32Array(p.length/3),castIndex:Uint32Array.from(fitted?castIndex.slice(end/3):castIndex),castRevision:1,
  palmStart,thumbStart:fingers[4],fingers,cuff};
}
