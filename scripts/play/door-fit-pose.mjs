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
// The standing mesh has no individual vertebrae. Use one fixed strut
// inside the skin from the coat end of the blend to the skull end.
export const neckPoint=t=>[0,1375+138*t,-25+25*t];
const neckSpan=Math.hypot(138,25);
export function supportNeck(fit){
 const body=fit.body.slice();
 // Let the whole shoulder and sling rotate together under the jaw.
 body[2]+=7.2;
 const trial=pose({head:fit.head,body});
 const root=trial.posed(neckPoint(0),0),top=trial.posed(neckPoint(1),1);
 const line=top.map((x,i)=>x-root[i]);
 const residual=1-neckSpan/Math.hypot(...line);
 for(let k=0;k<3;k++)body[k+3]+=residual*line[k];
 return {...fit,body,fixedNeck:true};
}
export function pose({head,body,fixedNeck},f){
 const skull=orient(head),tilt=orient([0,0,body[2]]),chest=orient([body[0],body[1],0]),coat=q=>tilt(chest(q));
 const h=axes.map(skull),b=axes.map(coat);
 const turn=Math.acos(Math.max(-1,Math.min(1,(b.reduce((s,v,i)=>s+dot(v,h[i]),0)-1)*.5)));
 const normal=b.map((v,i)=>cross(v,h[i])).reduce((a,v)=>a.map((x,i)=>x+v[i]));
 const axis=normal.map(x=>x/(Math.hypot(...normal)||1));
 // Interpolate on the shortest rotation arc. A straight blend of
 // turned vertex positions collapses the neck under the near ear.
 function transform(q,weight){
  let a=weight===1?skull(q):coat(q);
  if(weight>0&&weight<1){
   const sin=Math.sin(turn*weight),cos=Math.cos(turn*weight);
   const tangent=cross(axis,a),parallel=dot(axis,a);
   a=a.map((v,k)=>v*cos+tangent[k]*sin+axis[k]*parallel*(1-cos));
  }
  return a.map((v,k)=>v+(1-weight)*body[k+3]+head[k+3]);
 }
 const root=fixedNeck&&transform([0,-77,-37],0),top=fixedNeck&&transform([0,61,-12],1);
 function posed(p,weight){
  const point=transform([p[0],p[1]-1452,p[2]-12],weight);
  if(!fixedNeck||weight===0||weight===1)return point;
  // Each ring must meet the centreline, even where the jaw mask turns
  // the front of the throat sooner than the nape. Invert that ring's
  // weight along the rest axis, then translate it without scaling it.
  let lo=0,hi=1;
  for(let i=0;i<42;i++){
   const t=(lo+hi)/2;
   if(skin(neckPoint(t))<weight)lo=t;else hi=t;
  }
  const t=(lo+hi)/2;
  const before=transform([0,-77+138*t,-37+25*t],weight);
  return point.map((x,i)=>x-before[i]+root[i]+t*(top[i]-root[i]));
 }
 function skin([x,y,z]){
  const jaw=ease((z-19)/46)*ease((y-1410)/57);
  const nape=ease((y-1397+Math.min(0,z)*.39)/88);
  // Start at the support, even on the back of the neck. A dead zone at
  // its base left the lowest ring on the torso for the first 30 mm.
  // Keep the deltoids on the torso. Some vertices of the standing
  // shoulder are higher than the lowest neck ring.
  const column=fixedNeck?1-ease((Math.abs(x)-56)/54)*(1-ease((y-1442)/30)):1;
  const neck=ease((y-1375)/138)*(fixedNeck?.15+.85*nape:nape);
  return column*(neck+(1-neck)*jaw);
 }
 function project(p,w){
  const [x,y,z]=posed(p,w);
  return [836+f*x/z,470.5+f*y/z,8000+z];
 }
 return {posed,project,skin,turn:turn/rad};
}
