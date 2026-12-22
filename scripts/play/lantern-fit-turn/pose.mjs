// The ratchet sets the wrist target. The elbow stays on the intersection
// of the radius and humerus spheres for the entire stroke.
const {sin,cos}=Math;
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const scale=(a,t)=>a.map(x=>x*t);
const mix=(a,b,t)=>add(a,scale(sub(b,a),t));
const smoother=x=>x<=0?0:x>=1?1:x*x*x*(10+x*(-15+6*x));
export function around([x,y,z],a){
 return [x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)];
}
export function schedule(start,loaded,pivot){
 return phase=>{
  const nod=smoother(phase/.85),t=smoother((phase-.12)/.88);
  const rotation=loaded.stroke*t,compression=rotation/(.30*Math.PI)/15;
  const point=add(pivot,[0,-.018*compression,0]);
  const fit={...start,head:mix(start.head,loaded.head,nod),neck:mix(start.neck,loaded.neck,nod)};
  return {fit,rotation,point,compression};
 };
}
