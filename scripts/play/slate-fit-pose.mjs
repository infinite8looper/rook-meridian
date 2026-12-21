import {extension,barZ,barY,handleX} from './slate-fit-cart.mjs';
// The moving transfer at 6.0 s. The inspection requires a different
// glove solve as the medic changes from pushing to the valve at 11.1 s.
import {step} from './apron-walk.mjs';
export const roles=['medic','port watch','guard'];
export const guideTime=6;
const plus=(a,b)=>a.map((v,i)=>v+b[i]),delta=(a,b)=>a.map((v,i)=>v-b[i]);
const len=a=>Math.hypot(...a),dist=(a,b)=>len(delta(a,b));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const scale=(a,f)=>a.map(x=>x*f);
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
function orient(pitch,roll=0,yaw=0){
 const a=Math.sin(pitch),b=Math.cos(pitch),c=Math.sin(roll),d=Math.cos(roll);
 const e=Math.sin(yaw),f=Math.cos(yaw);
 return [d*f,-c*b+d*e*a,c*a+d*e*b,c*f,d*b+c*e*a,-d*a+c*e*b,-e,f*a,f*b];
}
function rotate(r,p){
 return [0,3,6].map(i=>p[0]*r[i]+p[1]*r[i+1]+p[2]*r[i+2]);
}
const frame=(R,p,q)=>[...R,...delta(q,rotate(R,p))];
const apply=(T,p)=>plus(rotate(T,p),T.slice(9));
function segment(p,q,a,b){
 const u=scale(delta(q,p),1/dist(q,p)),v=scale(delta(b,a),1/dist(b,a));
 const [x,y,z]=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 const c=dot(u,v),k=1/(1+c);
 return frame([c+k*x*x,k*x*y-z,k*x*z+y,k*x*y+z,c+k*y*y,k*y*z-x,k*x*z-y,k*y*z+x,c+k*z*z],p,a);
}
function link(a,b,pole,U,V){
 const d=dist(a,b);
 if(!(d<U+V&&d>Math.abs(U-V)))throw Error('Unreachable joint '+[d,U,V]);
 const axis=scale(delta(b,a),1/d),normal=delta(pole,scale(axis,dot(pole,axis)));
 const t=(d*d+U*U-V*V)/(2*d);
 return plus(plus(a,scale(axis,t)),scale(normal,Math.sqrt(U*U-t*t)/len(normal)));
}
export function slateRig({marks,xyz,layers,role,page},stride){
 const medic=role==='medic',watch=role==='port-watch';
 const limbs=[-1,1].map(side=>{
  const prefix=side===1?'right-':'left-';
  const [S,E,W,H,K,A]=['shoulder','elbow','wrist','hip','knee','ankle'].map(k=>marks[prefix+k]);
  const sole=[];
  for(let i=0;i<layers.length;i++)if(layers[i]===4&&side*xyz[3*i]>0&&xyz[3*i+1]<.14)
   sole.push([xyz[3*i+1]-A[1],xyz[3*i+2]-A[2]]);
  if(!sole.length)throw Error('Missing sole geometry');
  return {side,S,E,W,H,K,A,sole,U:dist(S,E),L:dist(E,W),T:dist(H,K),B:dist(K,A)};
 });
 const pivot=scale(plus(limbs[0].H,limbs[1].H),.5);
 return (actor,cart,walk,time,check)=>{
  if(time<0||time>11.1||check.reach)throw Error('Slate study ends at the valve reach');
  // The guide's medic position is fixed even when GAME_ROOT points at
  // the old trolley. Its live formation placed her 186 mm farther ahead.
  const origin=[actor.x,cart[1],cart[2]+(medic?-1.88+.046-extension:actor.z+(watch?.20:0))];
  const rate=medic?1.08:1.19;
  // Work in metres relative to the guide's trolley displacement.
  const key=stride?.(actor.role,time);
  const along=walk-4.204928+2.65625+4*rate+(medic?.008:watch?.686:.605)+(key?.phase??0);
  const active=ease(walk/.44);
  const phase=2*Math.PI*(step(along,30,true,medic).u-.031);
  const reach=Math.cos(phase)*active,load=Math.sin(phase)*active;
  const waist=orient(0,.033*load,-.063*reach);
  const shift=[load*.034+(key?.sway??0),0,-.005*Math.sin(phase*2)*active];
  const hips=()=>frame(waist,pivot,plus(pivot,shift));
  const level=hips();
  let drop=-.009-.03*active*Math.cos(phase-.25)**2;
  const gait=limbs.map(({side,sole,H,A,T,B})=>{
   const f=step(along,30,side>0,medic),lift=active*f.lift,shoe=orient(active*f.angle);
   let floor=Infinity;
   for(const [y,z]of sole)floor=Math.min(floor,shoe[4]*y+shoe[5]*z);
   const ankle=[side*(medic?.092:.112),lift-floor,active*f.z-.038];
   if(key?.roll)ankle[2]+=key.roll(sole,active*f.angle,f,rate);
   const hip=apply(level,H);
   const dy=ankle[1]-hip[1]+Math.sqrt((T+B-.003)**2-(ankle[0]-hip[0])**2-(ankle[2]-hip[2])**2);
   drop=(drop+dy-Math.hypot(drop-dy,.007))/2;
   return {ankle,lift,boot:frame(shoe,A,ankle)};
  });
  shift[1]=drop;
  const hip=hips();
  const glance=watch?1:medic?-.23:-1;
  const bend=a=>frame(orient(a,-.019*load,.046*reach+glance*(medic?.035:.097)),pivot,apply(hip,pivot));
  let lean=medic?.165:.049;
  const at=side=>[side*handleX,cart[1]+barY,cart[2]+barZ];
  const push=side=>delta(plus(at(side),[0,.058,-.064]),origin);
  if(medic)for(let i=0;i<12;i++){
   let error=0;
   for(const {S,side,U,L}of limbs)
    error=Math.max(error,dist(apply(bend(lean),S),push(side))-.972*(U+L));
   if(error<.000001)break;
   lean+=error*2.3;
  }
  const chest=bend(lean);
  const neck=[0,1.496,-.012];
  const head=frame(orient(medic?.094:.015,-.009*load,glance*(medic?.77:watch?.55:.39)),neck,apply(chest,neck));
  const bones=limbs.map(({side,S,E,W,H,K,A,U,L,T,B},i)=>{
   const shoulder=apply(chest,S),pelvis=apply(hip,H),{ankle,lift,boot}=gait[i];
   const knee=link(pelvis,ankle,[side*.035,0,1],T,B);
   // Free arms oppose the leg swing. Preserve a small flex even near
   // the bottom of the arc instead of fully straightening the elbow.
   const z=.037-(ankle[2]+.038)*.41,dx=.070*side;
   const wrist=medic?push(side):plus(shoulder,[dx,-Math.sqrt((.976*(U+L))**2-z*z-dx*dx),z]);
   const elbow=link(shoulder,wrist,medic?[side*.61,-.92,-.47]:[side*.065,-.23,-1],U,L);
   return {side,shoulder,elbow,wrist,pelvis,knee,ankle,lift,boot,handle:medic?delta(at(side),origin):null,
    upper:segment(S,E,shoulder,elbow),lower:segment(E,W,elbow,wrist),
    thigh:segment(H,K,pelvis,knee),shin:segment(K,A,knee,ankle)};
  });
  return {origin,bones,chest,hip,head,headPoint:apply(head,[0,1.61,.01]),lean,page,role};
 };
}
