import {groups,digit,skin} from './kade.mjs';
import {auditSkeleton} from '../skeleton-audit.mjs';
import {crossings} from '../cast-crossings.mjs';

const curl=[null,[27,81,123],[36,97,145],[35,99,153],[36,103,154]];
const thumb=[[.231,.834,.076],[.210,.815,.072],[.204,.798,.054]];
const unit=p=>p.map(v=>v*.001);
const names=['thumb','index','middle','ring','pinky'];
export function mairGrip(s,hand){
 const xyz=hand.vertices.flat().map(v=>v*.001);
 const classes=groups({xyz,mesh:{castIndex:hand.triangles.flat()},handPoints:hand.vertices.map((_,i)=>3*i)},true);
 const keyOf=p=>p.map(x=>Math.round(x*1000)).join();
 const index=new Map(hand.vertices.map((p,i)=>[keyOf(p),i]));
 const joint=k=>unit(s.joints['right-hand-'+k].rest);
 const digits=names.map((_,i)=>{
  const chain=[1,2,3,4].map(j=>joint(4*i+j));
  return {chain,...digit(chain,i,curl,thumb)};
 });
 const cache=new Map();
 function deform(v){
  const key=keyOf(v);
  if(cache.has(key))return cache.get(key);
  const p=unit(v),group=classes.get(index.get(key));
  if(v[0]<0||v[1]>871)return p;
  let w=0,q=[0,0,0];
  for(const [i,chain]of digits.entries()){
   if(group!==undefined&&group!==i)continue;
   const r=skin(p,chain);
   if(!r)continue;
   w+=r.weight;
   for(let k=0;k<3;k++)q[k]+=r.weight*r.point[k];
  }
  const out=w?q.map(x=>x/w):p;
  cache.set(key,out);return out;
 }
 return {deform,digits,classes};
}

export const startLever=.268043;
const radians=[.0439415,-.315923,-.367651];
// A socket on the sternum carries the shoulder on an arc. Reconstruct
// both arm hinges from the fitted adult's original bind distances.
export function ratchet(fitted,V,mount){
 const {add,mul,sub,dot,unit:normalize,cross,len}=V;
 const read=id=>unit(fitted.joints[id].rest);
 const hand=fitted.display(()=>true,()=>[0,0],100,100).find(m=>m.kind==='hand');
 const {deform,digits}=mairGrip(fitted,hand);
 const rest={},edges=[];
 for(const side of ['left','right']){
  for(const key of ['shoulder','elbow','wrist'])rest[side+key]=read(side+'-'+key);
  edges.push([side+'shoulder',side+'elbow'],[side+'elbow',side+'wrist']);
  for(const [d,name]of names.entries())for(let j=0;j<4;j++){
   const id=side+name+j;
   rest[id]=read(side+'-hand-'+(d*4+j+1));
   edges.push([j?side+name+(j-1):side+'wrist',id]);
  }
 }
 rest.sternum=sub(rest.rightshoulder,[.150,.022,-.072]);
 edges.push(['sternum','rightshoulder']);
 const skin={vertices:hand.vertices.map(p=>deform(p).map(x=>x*1000)),triangles:hand.triangles.filter(t=>hand.vertices[t[0]][0]>0)};
 const {hits}=crossings(skin,()=>true,()=>true);
 if(hits.length)throw Error('Mair hand surface crosses itself');
 const frames=[];
 function capture(frame,fit,rotation,t,point){
  const torso=V.basis(...fit.chest),body=p=>mount(sub(p,[0,.93,0]),fit.belt,torso,1);
  const joints={sternum:body(rest.sternum)};
  const angle=startLever+rotation;
  const fwd=-.131269-.30*t,twist=V.basis(-fwd,0,.25);
  const socket=add(rest.sternum,mount(sub(rest.rightshoulder,rest.sternum),[0,0,0],twist,1));
  const posed={...fit};
  for(const side of ['left','right']){
   const right=side==='right',source=right?fit[side]:{wrist:[-.668991094,.978687938,.178744167],angles:[.498500488,-.274296992,.4],elbow:[-.789788176,1.010628298,-.022696972]};
   const [s,e,w]=['shoulder','elbow','wrist'].map(k=>rest[side+k]);
   const shoulder=body(right?socket:s);
   const angles=right?[radians[0]+rotation,...radians.slice(1)]:source.angles;
   const [x,y,z]=V.basis(...angles),orient=[mul(y,right?1:-1),mul(z,-1),mul(x,right?-1:1)];
   // This material-space line passes through the rolled fingers. Carry
   // the hand with the wrench, then solve the elbow, never stretch it.
   const center=add(add(point,[0,.031,0]),mul(V.basis(angle)[0],.207));
   const wrist=right?sub(center,mount(sub([.235563,.797384,.060],w),[0,0,0],orient,1)):source.wrist;
   const D=sub(wrist,shoulder),d=len(D),u=normalize(D),a=len(sub(e,s)),b=len(sub(w,e));
   const along=(a*a-b*b+d*d)/(2*d);
   if(Math.abs(along)>a)throw Error('Mair arm out of reach');
   const pole=right?[1,0,0]:sub(source.elbow,shoulder);
   const v=normalize(sub(pole,mul(u,dot(u,pole)))),spin=right?-.437059-.449765*t:0;
   const axis=add(mul(v,Math.cos(spin)),mul(cross(u,v),Math.sin(spin)));
   const elbow=add(add(shoulder,mul(u,along)),mul(axis,Math.sqrt(a*a-along*along)));
   posed[side]={...source,angles,shoulder,elbow,wrist};
   Object.assign(joints,{[side+'shoulder']:shoulder,[side+'elbow']:elbow,[side+'wrist']:wrist});
   for(const [i,name]of names.entries())for(let k=0;k<4;k++){
    const id=side+name+k;
    joints[id]=mount(sub(right?digits[i].joints[k]:rest[id],w),wrist,orient,1);
   }
  }
  frames.push({frame,joints});
  return posed;
 }
 function finish(){
  const data={name:'Mair',rest,edges,frames,fps:24};
  return {data,audit:auditSkeleton(data)};
 }
 return {capture,finish,hand:p=>deform(p.map(v=>v*1000)),selfCrossings:hits.length};
}

// The irises lead the head. Preserve eyelid silhouettes and sample each
// orbit independently so that both eyes converge on the loaded socket.
export function attend(meshes,xyz,fit,skull,orientation,V,point,weight){
 const eye=new Map();
 for(const m of meshes)if(m.kind==='eye'){
  const center=m.vertices[0],origin=skull(unit(center));
  const ray=V.unit(V.sub(point,origin));
  const [dx,dy]=orientation.map(v=>V.dot(ray,v));
  eye.set(m,[center[0]+weight*11*dx,center[1]+weight*10*dy]);
 }
 function ramp(t){return Math.min(1,Math.max(0,t))}
 return (m,rgba,j)=>{
  if(!weight||!eye.has(m))return;
  const [cx,cy]=eye.get(m),[x,y]=m.vertices[0];
  const X=xyz[3*j],Y=xyz[3*j+1],u=(X-x)*Math.sign(x),v=Y-y;
  const upper=3.05-.043*u*u-.023*u-v,lower=v+4.55-.015*u*u;
  const visible=ramp(upper)*ramp(lower)*ramp((12-Math.abs(u))*.36);
  const dx=X-cx,dy=Y-cy,d=Math.hypot(dx,dy);
  const iris=ramp(5.74-d),pupil=ramp(2.85-d),catchlight=ramp(1.03-Math.hypot(dx-.99,dy-1.56));
  const gloss=1-.34*Math.exp(-((d-4.78)**2))+.06*Math.sin(Math.atan2(dx,dy)*23);
  for(let k=0;k<3;k++){
   const sclera=[146,115,99][k],brown=[86,52,31][k]*gloss;
   const base=sclera+(brown-sclera)*iris;
   const colour=(base+([30,20,17][k]-base)*pupil)*(.6+.4*ramp(upper*.37))+158*catchlight;
   rgba[4*j+k]+=(colour-rgba[4*j+k])*visible*weight;
  }
 };
}

// A padded outrigger on the fixed base takes the weight of the heel of
// Mair’s left hand. Its central arm is bolted to the transverse rail.
export function outrigger({mesh,tube,box}){
 const m=mesh(),steel='#887d69',iron='#453e33',brass='#bb8e59';
 const block=(x,y,z,w,h,d,c)=>box(m,[x,y,z],[w,h,d],c);
 const post=(x,z,y,Y,r,c,n=24)=>tube(m,[x,y,z],[x,Y,z],r,r,c,n);
 block(-.647,.842,.206,.083,.034,.082,iron);
 block(-.647,.861,.206,.079,.004,.078,steel);
 post(-.647,.206,.863,.880,.025,brass);
 post(-.647,.206,.880,.934,.019,steel);
 for(const y of [.882,.918,.922])post(-.647,.206,y,y+.003,.022,iron);
 block(-.617,.889,.179,.070,.015,.026,iron);
 block(-.646,.934,.219,.067,.015,.053,iron);
 block(-.646,.943,.219,.065,.003,.051,brass);
 block(-.646,.949,.221,.058,.009,.038,'#6b402a');
 for(const x of [-.673,-.621])post(x,.18,.863,.867,.005,brass,6);
 return m;
}
