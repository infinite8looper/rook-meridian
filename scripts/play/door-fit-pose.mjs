// Camera coordinates in millimetres. Positive x is Senet’s right in a
// frontal portrait. Positive y points up, positive z faces the lens.
const rad=Math.PI/180;
export function orient([roll,yaw,pitch]){
 const [a,b,c]=[roll,yaw,pitch].map(v=>Math.sin(v*rad));
 const [A,B,C]=[roll,yaw,pitch].map(v=>Math.cos(v*rad));
 return ([x,y,z])=>{
  const p=y*C-z*c,q=z*C+y*c,h=x*B+q*b;
  return [h*A-p*a,h*a+p*A,q*B-x*b];
 };
}
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const axes=[[1,0,0],[0,1,0],[0,0,1]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function pose({head,body},f){
 const skull=orient(head),tilt=orient([0,0,body[2]]),chest=orient([body[0],body[1],0]),coat=q=>tilt(chest(q));
 const h=axes.map(skull),b=axes.map(coat);
 const turn=Math.acos(Math.max(-1,Math.min(1,(b.reduce((s,v,i)=>s+dot(v,h[i]),0)-1)*.5)));
 const normal=b.map((v,i)=>cross(v,h[i])).reduce((a,v)=>a.map((x,i)=>x+v[i]));
 const axis=normal.map(x=>x/(Math.hypot(...normal)||1));
 // Interpolate on the shortest rotation arc. A straight blend of
 // turned vertex positions collapses the neck under the near ear.
 function posed(p,weight){
  const q=[p[0],p[1]-1452,p[2]-12];
  let a=weight===1?skull(q):coat(q);
  if(weight>0&&weight<1){
   const sin=Math.sin(turn*weight),cos=Math.cos(turn*weight);
   const tangent=cross(axis,a),parallel=dot(axis,a);
   a=a.map((v,k)=>v*cos+tangent[k]*sin+axis[k]*parallel*(1-cos));
  }
  return a.map((v,k)=>v+(1-weight)*body[k+3]+head[k+3]);
 }
 function skin([x,y,z]){
  const jaw=ease((z-19)/46)*ease((y-1410)/57);
  const neck=ease((y-1375)/138)*ease((y-1397+Math.min(0,z)*.39)/88);
  return neck+(1-neck)*jaw;
 }
 function project(p,w){
  const [x,y,z]=posed(p,w);
  return [836+f*x/z,470.5+f*y/z,8000+z];
 }
 return {posed,project,skin,turn:turn/rad};
}
