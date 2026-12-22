import {apronShadow} from './apron-shadow.mjs';
// Fit the two 08 standing assets independently. All positions in metres.
// The gurney clock drives distance, which determines the planted foot.
import {deserialize} from 'node:v8';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const plus=(a,b)=>a.map((v,i)=>v+b[i]),minus=(a,b)=>a.map((v,i)=>v-b[i]);
const times=(a,s)=>a.map(v=>v*s),mag=a=>Math.hypot(...a),unit=a=>times(a,1/mag(a));
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const mix=(a,b,t)=>a+(b-a)*t;
const ramp=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const tilt=a=>[1,0,0,0,Math.cos(a),-Math.sin(a),0,Math.sin(a),Math.cos(a)];
// Rotate pelvis and chest in opposition about the loaded hip. Keep head
// roll small so that gaze and the hands stay stable against the trolley.
function orient(lean,roll,yaw){
 const a=Math.sin(lean),b=Math.cos(lean),c=Math.sin(roll),d=Math.cos(roll);
 const e=Math.sin(yaw),f=Math.cos(yaw);
 return [d*f,c*-b+d*e*a,c*a+d*e*b,c*f,d*b+c*e*a,-d*a+c*e*b,-e,f*a,f*b];
}
const softLow=(a,b,s)=>(a+b-Math.hypot(a-b,s))*.5;
const turn=(R,a,i)=>a[0]*R[i]+a[1]*R[i+1]+a[2]*R[i+2];
const apply=(R,a)=>[turn(R,a,0)+R[9],turn(R,a,3)+R[10],turn(R,a,6)+R[11]];
const rigid=(R,p,q)=>[...R,q[0]-turn(R,p,0),q[1]-turn(R,p,3),q[2]-turn(R,p,6)];
const identity=[[1,0,0],[0,1,0],[0,0,1]];
function align(a,b,start,end){
 const u=unit(minus(b,a)),v=unit(minus(end,start));
 const x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0];
 const c=dot(u,v),k=1/(1+c);
 return rigid([c+k*x*x,k*x*y-z,k*x*z+y,k*x*y+z,c+k*y*y,k*y*z-x,k*x*z-y,k*y*z+x,c+k*z*z],a,start);
}
function hinge(start,end,pole,a,b){
 const axis=minus(end,start),L=mag(axis),d=unit(axis),out=unit(minus(pole,times(d,dot(d,pole))));
 if(L>a+b||L<Math.abs(a-b))throw Error('Unreachable grip or foot '+[L,a,b]);
 const f=(L*L+a*a-b*b)/(2*L);
 return plus(plus(start,times(d,f)),times(out,Math.sqrt(Math.max(0,a*a-f*f))));
}
// Heel strike and toe off bound each stance. A cubic joins these two
// positions through the swing with a matching horizontal velocity.
export function step(along,distance,near,porter){
 const stride=porter?1.08:1.19;
 const u=((along-2.65625)/stride+(near===porter?.053:.553)+3)%1;
 const v=Math.max(0,(u-.56)/.44);
 const active=ramp(Math.min(along,distance-along)/.39);
 // Hold the boot behind the passing knee until the loaded leg
 // approaches midstance. Preserve stance velocity at both joins.
 const follow=v-(porter?.061:.041)*Math.sin(Math.PI*v)**2;
 return {u,active,z:active*stride*(.27-u+ramp(follow)),
   lift:active*(porter?.074:.065)*Math.sin(Math.PI*v)**2,
   angle:active*(.73*(ramp((u-.405)/.155)-ramp((u-.672)/.27))
    -.120*(1-ramp(u/.125)+ramp((u-.84)/.16)))};
}
function body(cast){
 const {marks,role,layers,xyz}=cast,porter=role==='porter';
 const sides=[-1,1].map(side=>{
  const key=side<0?'left-':'right-';
  const [S,E,W,H,K,A]=['shoulder','elbow','wrist','hip','knee','ankle'].map(k=>marks[key+k]);
  const sole=[];
  for(let i=0;i<layers.length;i++)if(layers[i]===4&&side*xyz[3*i]>0&&xyz[3*i+1]<.12)
   sole.push([xyz[3*i+1]-A[1],xyz[3*i+2]-A[2]]);
  return {side,S,E,W,H,K,A,sole,upper:mag(minus(E,S)),lower:mag(minus(W,E)),
   thigh:mag(minus(K,H)),shin:mag(minus(A,K))};
 });
 return {cast,porter,sides};
}
function solve({cast,porter,sides},actor){
 const origin=[0,0,actor.pos[2]+(porter?-.034:.029)];
 const {u,active}=step(actor.along,actor.distance,true,porter);
 const phase=(u-.031)*Math.PI*2;
 const load=active*Math.sin(phase),reach=active*Math.cos(phase);
 const pivot=[0,.92,0],sway=load*(porter?.036:.033);
 const shift=[sway,0,-.006*active*Math.sin(2*phase)];
 const pelvic=orient(0,.037*load,-.066*reach);
 const level=rigid(pelvic,pivot,plus(pivot,shift));
 const gait=sides.map(({A,side,sole,H,thigh,shin})=>{
  const {z,lift,angle}=step(actor.along,actor.distance,side>0,porter);
  const rot=tilt(angle);
  let lo=Infinity;
  for(const [y,z] of sole)lo=Math.min(lo,y*rot[4]+z*rot[5]);
  const ankle=[side*(porter?.097:.105),lift-lo,z-.024];
  const hip=apply(level,H);
  const dy=ankle[1]-hip[1]+Math.sqrt((thigh+shin-.002)**2-(ankle[0]-hip[0])**2-(ankle[2]-hip[2])**2);
  return {ankle,dy,lift,shoe:rigid(rot,A,ankle),angle};
 });
 // Soften loading onto the supporting knee, peaking slightly after
 // heel strike. Stay below both hard extension limits, even at toe-off.
 const bounce=-.008-.029*active*Math.cos(phase-.27)**2;
 shift[1]=softLow(bounce,softLow(gait[0].dy,gait[1].dy,.009),.010);
 const hip=rigid(pelvic,pivot,plus(pivot,shift));
 // Limit the forward lean to the range of each actor’s bent arms.
 // The four grip centres stay fixed to the handles throughout.
 const wristFor=side=>plus(minus(actor.grips(side),origin),[0,porter?.047:.072,porter?-.043:.057]);
 const bend=theta=>rigid(orient(theta,-.017*load,.052*reach),pivot,apply(hip,pivot));
 const tiltLimit=(porter?.163:.073)+.008*active*Math.sin(2*phase-.66);
 const acceptable=theta=>sides.every(({side,S,upper,lower})=>
   mag(minus(wristFor(side),apply(bend(theta),S)))<(porter?.978:.962)*(upper+lower));
 let target=tiltLimit;
 if(!acceptable(target)){
  let far=tiltLimit+(porter?.20:-.20);
  for(let i=0;i<18;i++){
   const middle=(far+target)/2;
   if(acceptable(middle))far=middle;
   else target=middle;
  }
  target=far;
 }
 const torso=bend(target);
 const nape=[0,1.496,-.016],skull=rigid(orient(porter?.032:.02,-.006*load,.021*reach),nape,apply(torso,nape));
 const limbs=sides.map(({side,S,E,W,H,K,A,upper,lower,thigh,shin},i)=>{
  const {ankle,shoe,lift,angle}=gait[i],shoulder=apply(torso,S),pelvis=apply(hip,H);
  const knee=hinge(pelvis,ankle,[side*.03,0,1],thigh,shin);
  const wrist=wristFor(side);
  const elbow=hinge(shoulder,wrist,porter?[side*.12,-1,-.47]:[side*1.28,-.19,-.79],upper,lower);
  return {side,shoulder,elbow,wrist,pelvis,knee,ankle,shoe,lift,angle,
   thigh:align(H,K,pelvis,knee),shin:align(K,A,knee,ankle),
   upper:align(S,E,shoulder,elbow),lower:align(E,W,elbow,wrist)};
 });
 return {origin,hip,torso,skull,head:apply(skull,[0,1.612,.008]),limbs,porter,page:cast.page};
}

function skin({xyz,layers,colors8,tri},{torso,skull,hip,limbs,porter}){
 const p=new Float32Array(xyz.length),n=new Float32Array(p.length),c=new Float32Array(p.length);
 for(let i=0;i<layers.length;i++){
  if(!layers[i])continue;
  const j=3*i,x=xyz[j],y=xyz[j+1],z=xyz[j+2],l=limbs[+(x>0)];
  let a,b,d,m=0,t=0;
  switch(layers[i]){
   case 1:a=skull;break;
   case 5:a=l.upper;b=l.upper;d=l.lower;t=1;m=ramp((1.22-y)/.16);break;
   case 6:a=torso;break;
   case 2:{
    // Keep the chest and side panels on the spine. Falloff follows
    // the slanted sleeve seam, broad only high in the armhole.
    const top=ramp((y-1.16)/.27),cut=(porter?.173:.194)-.026*ramp((y-1)/.21);
    a=torso;b=l.upper;d=l.lower;
    t=ramp(.5+(Math.abs(x)-cut+.013*top)/(.018+.092*top));
    m=ramp((1.219-y)/.155);break;
   }
   case 3:
    a=hip;b=l.thigh;d=l.shin;
    t=ramp((.995-y)/.19)*ramp(Math.abs(x)/.09+( .82-y)/.12);
    m=ramp((.612-y)/.168);break;
   case 4:a=l.shoe;b=l.shin;t=ramp((y-.126)/.091);break;
  }
  for(let k=0;k<3;k++){
   const u=3*k;
   let q=x*a[u]+y*a[u+1]+z*a[u+2]+a[9+k];
   if(t){
    const b0=x*b[u]+y*b[u+1]+z*b[u+2]+b[9+k];
    const d0=m?x*d[u]+y*d[u+1]+z*d[u+2]+d[9+k]:b0;
    q=mix(q,mix(b0,d0,m),t);
   }
   p[j+k]=q;c[j+k]=colors8[4*i+k]/255;
  }
 }
 for(let i=0;i<tri.length;i+=3){
  const a=tri[i]*3,b=tri[i+1]*3,d=tri[i+2]*3;
  const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2];
  const x=p[d]-p[a],y=p[d+1]-p[a+1],z=p[d+2]-p[a+2];
  for(const k of [a,b,d]){
   n[k]+=v*z-w*y;n[k+1]+=w*x-u*z;n[k+2]+=u*y-v*x;
  }
 }
 for(let i=0;i<p.length;i+=3){
  const len=Math.hypot(n[i],n[i+1],n[i+2])||1;
  for(let k=0;k<3;k++)n[i+k]/=len;
 }
 return {p,n,c,e:new Float32Array(layers.length),castIndex:tri,castRevision:1};
}
export function fitWalk(cast){
 const skeleton=body(cast);
 return actor=>solve(skeleton,actor);
}
export function walkers(dir,draw=true){
 const crew=Object.fromEntries(['porter','orderly'].map(role=>{
  const data=deserialize(readFileSync(join(dir,role+'.bin')));
  if(data.role!==role)throw Error('Wrong walking asset');
  return [role,{cast:data,pose:fitWalk(data)}];
 }));
 const fits={},shadow=draw&&apronShadow();
 function pose(a){
  if(crew[a.role])fits[a.role]=crew[a.role].pose(a);
 }
 function adjust(m){
  if(shadow)shadow.floor(m);
  if(shadow&&m.key==='Hearth ambulance trolley')shadow.trolley(m.pos[2]);
  const fit=fits[m.role];
  if(!fit||m.key.startsWith('arrival forearm '))return;
  m.skip=!m.key.startsWith('arrival uniform ');
  Object.assign(m,{pos:fit.origin,basis:identity,centre:fit.head,scale:1,dynamic:true,rest:[24]});
  if(!m.skip)m.build=()=>{
   const cast=crew[m.role].cast,mesh=skin(cast,fit);
   if(shadow)shadow.person(mesh.p,cast.layers,fit.origin);
   return mesh;
  };
 }
 function wrist(role,side){
  const fit=fits[role];
  return plus(fit.origin,fit.limbs[+(side>0)].wrist);
 }
 const rest=Object.fromEntries(Object.entries(crew).map(([role,{cast}])=>[role,cast.marks]));
 return {pose,adjust,wrist,fits,rest};
}
