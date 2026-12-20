// Standing 04 in the lookout's portrait frame, millimetres with +X on
// her right. Keep 03 above the neck and articulate from the donor again.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {stanceMarks} from './cast-stance-audit.mjs';
import {skeleton} from './rook-skeleton.mjs';
import {refineSkin} from './cast-subdivide.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {prepareLookout} from './lookout-measure.mjs';
import {lookoutSkin,neckPlane} from './lookout-skin.mjs';

export const crown=1736.278;
export const landmarks={
 // cell axis, top of hair, right sole, left sole, right pupil, left pupil
 'body-1':[239.6,13,707,707,[227,66],[254,66]],
 'body-2':[226.2,13,707,701,[236,65],[259,65]],
 'body-3':[184.1,13,707,null,[228,65],null],
 'body-4':[165.6,13,706,706,null,null],
 'body-5':[146.6,13,null,707,null,[111,65]],
 'body-6':[122.8,13,701,707,[92,65],[115,65]],
 'rear-1':[255,32,1367,1365,[338,132],null],
 'rear-2':[284,31,1364,1368,null,[205,132]]
};
export const sides=['right','left'];
const sign=side=>side==='right'?1:-1;
const sat=x=>Math.max(0,Math.min(1,x));
const mix=(p,q,t)=>p.map((x,i)=>x+t*(q[i]-x));
const bell=(x,w)=>Math.exp(-((x/w)**2));
function calibrate(v,yaw,x){
 const [,top,r,l]=landmarks[v.name];
 const row=Math.max(r,l);
 const scale=(row-top)/crown,level=(row-v.height/2)/scale;
 const angle=yaw*Math.PI/180;
 return {...v,center:x,level,scale,sin:Math.sin(angle),cos:Math.cos(angle),
  camera:[yaw,x,level/1000,v.height/scale/1000]};
}

// Estimate the oblique yaw and centre from observed axes. Normalise
// the contributions of each digit chain and limit the influence of
// a partially occluded arm. The rear cameras observe a fixed solve.
function oblique(v,marks,axis){
 const items=Object.entries(marks).map(([id,[x]])=>{
  const w=id.includes('-hand-') ? .052 : id.endsWith('wrist') ? 1.32 : id.endsWith('ankle') ? .71 : 1;
  return {x,w,p:axis[id].xyz};
 });
 let best=Infinity,chosen;
 const yaw=v.camera[0];
 for(let a=yaw-23;a<=yaw+23;a+=.25){
  const view=calibrate(v,a,v.center);
  const rows=items.map(({p,x,w})=>({d:project(view,p)[0]-x,w,k:8000/(8000-p[0]*view.sin-p[2]*view.cos)}));
  let dx=0;
  for(let j=0;j<3;j++){
   let top=0,bot=0;
   for(const {d,k,w} of rows){
    const c=w/Math.hypot(1,(d+k*dx)/(view.height*.0075));
    top+=c*d*k;bot+=c*k*k;
   }
   dx=-top/bot;
  }
  const loss=rows.reduce((s,{d,k,w})=>s+w*Math.hypot(d+k*dx,view.height*.0075),0);
  if(loss<best){best=loss;chosen=calibrate(v,a,v.center+dx)}
 }
 return chosen;
}
export function lookoutCameras(data){
 const marks=stanceMarks(data.detections);
 // Rear-1 labels a far hand despite the thumb and tips being hidden
 // by the cargo pocket. Neither far rear hand can constrain fingers.
 for(const k of Object.keys(marks['rear-1']))if(k.startsWith('left-hand-'))delete marks['rear-1'][k];
 const original={},views={};
 for(const [id,[x]] of Object.entries(landmarks)){
  const v=original[id]=data.views[id];
  views[id]=calibrate(v,v.camera[0],x);
 }
 const solve=()=>skeleton(views,{views:data.detections});
 for(let i=0;i<6;i++){
  const axis=solve();
  for(const id of ['body-2','body-6'])views[id]=oblique(original[id],marks[id],axis);
 }
 // Resolve residual drift against the painted cuffs, shoulders and
 // sole axes. Rear joint and fingertip rows sit consistently above
 // the unshifted projection. Preserve scale and split the difference.
 const centre=(id,yaw,x)=>{
  const v=views[id];
  views[id]=calibrate(v,v.camera[0]+yaw,v.center+x);
 };
 centre('body-2',1.75,-1.1);
 centre('body-6',-1.75,-.44);
 const measured=solve();
 for(const id of ['rear-1','rear-2'])views[id]=oblique(original[id],marks[id],measured);
 centre('rear-1',5.5,-3.33);
 centre('rear-2',.5,-5.6);
 for(const id of ['rear-1','rear-2']){
  const v=views[id];
  v.level-=8/v.scale;
  v.camera[2]=v.level/1000;
 }
 return {marks,original,views,measured};
}

export function rounded(mesh){
 return {...mesh,vertices:mesh.vertices.map(p=>p.map(x=>+x.toFixed(3)))};
}

// Balance the two observed chains, retaining the measured differences
// in wrist height and the direction of each finger's three bends.
const digits=['thumb','index','middle','ring','pinky'];
function neutral(registered){
 const pose=structuredClone(registered);
 for(const side of sides){
  const s=sign(side);
  const set=(k,p,w)=>{
   const row=pose[side+'-'+k];
   row.xyz=mix([s*p[0],p[1],p[2]],row.xyz,w);
  };
  set('shoulder',[162,1366,-24],.12);
  set('elbow',[205,1098,-13],.3);
  set('wrist',[226,869,38],.31);
  set('hip',[97,901,8],.22);
  set('knee',[106,522,-11],.45);
  set('ankle',[122,127,-51],.24);
  pose[side+'-hand-0'].xyz=pose[side+'-wrist'].xyz;
  for(let i=1;i<=20;i++){
   const k='hand-'+i,[x,y,z]=registered['left-'+k].xyz;
   const avg=mix(registered['right-'+k].xyz,[-x,y,z],.5);
   set(k,avg,.42);
  }
 }
 return pose;
}
function posture(p,area){
 let [x,y,z]=p;
 const a=Math.abs(x),s=Math.sign(x);
 if(area.endsWith('arm')&&y>1020){
  const arm=bell(y-1170,115)*sat((y-1020)/49);
  x-=s*3.5*arm;
  z-=arm*3;
 }
 if(area.endsWith('leg')){
  const f=sat((210-y)/116);
  x+=s*(.131*(z+50)-.104*(a-143))*f;
  y+=16*f;
  z-=(.131*(a-123)+.024*(z+50))*f;
 }
 if(area.endsWith('arm')&&y<910){
  const f=sat((910-y)/76);
  y+=f*(1+.012*(866-y));
  z-=f;
 }
 return [x,y,z];
}
// A palm transform establishes the thumb metacarpal on the donor.
// Translate the chain with its own weights to place the thumb across
// the palm at the observed offset. The facing indices remain separate.
function adjust(body,basis,weights){
 for(const [key,entries] of Object.entries(weights)){
  const s=key.endsWith('_r')?1:-1;
  for(const [i,w] of entries){
   if(i>=body.vertices.length)continue;
   const p=body.vertices[i],a=Math.abs(p[0]);
   if(key.startsWith('thumb_')){
    p[0]-=s*w*15.6;
    p[2]-=w*4;
   }
   const side=key.startsWith('upperarm')?s*18:key.startsWith('spine')?-Math.sign(p[0])*7:0;
   p[0]+=side*w*bell(p[1]-1291,61)*bell(a-142,31);
  }
 }
 for(const [k,chain] of Object.entries(body.digits))if(k.endsWith('thumb'))for(const p of chain){
  p[0]-=15.6*sign(k.split('-')[0]);
  p[2]-=4;
 }
 body.vertices=body.vertices.map((p,i)=>{
  const rest=basis.vertices[i];
  return mix(posture(p,body.areas[i]),rest,sat((rest[1]-1300)/84));
 });
 // Smooth only the thumb web and toe roots after articulation.
 const neighbors=body.vertices.map(()=>[]);
 for(const [a,b,c] of body.triangles){
  neighbors[a].push(b);neighbors[b].push(c);neighbors[c].push(a);
 }
 const amounts=body.vertices.map(([x,y,z])=>.48*Math.max(
  bell(y-810,24)*bell(Math.abs(x)-210,17)*bell(z-79,19),
  bell(y-46,13)*bell(Math.abs(x)-161,18)*bell(z-78,18)));
 for(let i=0;i<7;i++){
  const last=body.vertices;
  body.vertices=last.map((p,j)=>{
   if(amounts[j]<.01)return p;
   const n=neighbors[j];
   const mean=p.map((_,q)=>n.reduce((t,k)=>t+last[k][q],0)/n.length);
   return mix(p,mean,amounts[j]);
  });
 }
 // The donor end markers extend past the smoothed index, middle
 // and ring pads. Bring the marker inside without changing its bend.
 const retreat={thumb:1,index:2.5,middle:3.25,ring:2,pinky:1};
 for(const [key,chain] of Object.entries(body.digits)){
  const next=body.digits[key]=chain.map(p=>posture(p,'arm'));
  const length=Math.hypot(...next[2].map((x,i)=>x-next[3][i]));
  next[3]=mix(next[3],next[2],retreat[key.split('-')[1]]/length);
 }
}

function contour([x,y,z],area){
 if(y>=neckPlane||(area.endsWith('arm')&&y<=1020))return [x,y,z];
 const a=Math.abs(x),s=Math.sign(x);
 const cap=bell(y-1382,130)*sat((neckPlane-y)/36);
 const deltoid=sat((a-62)/125);
 const shoulderDepth=(z+17)*sat((a-70)/75)*.233*cap;
 const drop=(51+15*sat((-z-22)/48))*cap*sat((a-41)/86);
 const waist=sat((y-625)/185)*sat((1030-y)/93)*sat((a-70)/105)*sat((208-a)/24)*11.5;
 const inset=cap*(17*deltoid+16*sat((a-172)/56));
 const trunk=sat((y-470)/220)*sat((1380-y)/100)*sat((180-a)/46);
 return [x-s*(inset+waist),y-drop,z-shoulderDepth-trunk*(9+.068*z)];
}
// Freeze the 03 neck ring while retaining all donor indices.
function weld(whole){
 const vertices=whole.vertices.map(p=>p.map(v=>+v.toFixed(3)));
 const areas=whole.areas.slice(),triangles=[];
 const ids=new Map(vertices.map((p,i)=>[p.join(),i]));
 for(const direction of [1,-1]){
  const panel=rounded(trimPanel(whole,(_,y)=>direction*(y-neckPlane)));
  const map=panel.vertices.map(p=>{
   if(!ids.has(p.join())){
    if(p[1]!==neckPlane)throw Error('Unexpected seam');
    ids.set(p.join(),vertices.push(p)-1);
    areas.push('core');
   }
   return ids.get(p.join());
  });
  for(const face of panel.triangles)triangles.push(face.map(i=>map[i]));
 }
 return {...whole,vertices,triangles,areas};
}
function rest(joints,pose,body){
 const out=structuredClone(joints);
 for(const [k,j] of Object.entries(out))j.rest=pose[k]?.xyz??j.xyz;
 for(const side of sides){
  if(pose[side+'-wrist'])out[side+'-wrist'].rest=posture(pose[side+'-wrist'].xyz,'arm');
  out[side+'-hand-0'].rest=out[side+'-wrist'].rest;
  for(const [i,name] of digits.entries())for(const [j,point] of body.digits[side+'-'+name].entries())
   out[side+'-hand-'+(i*4+j+1)].rest=point;
 }
 return out;
}
export function prepareLookoutStance(donor){
 const data=prepareLookout(donor);
 const cameras=lookoutCameras(data),pose=neutral(cameras.measured);
 const script=fileURLToPath(new URL('../fit-rook-body.py',import.meta.url));
 const body=JSON.parse(execFileSync(process.env.ROOK_PYTHON||'python3',[script,donor,data.meta.sex,'measured'],
  {input:JSON.stringify({...data.joints,...pose}),maxBuffer:5e6}));
 const weights=readFileSync(join(donor,'weights.game_engine.json'));
 if(digest(weights)!=='9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473')
  throw Error('Unexpected donor rig');
 adjust(body,data.body,JSON.parse(weights).weights);
 const baseline=weld(lookoutSkin(data)[0]);
 const whole=weld(lookoutSkin({...data,body:rounded(body)})[0]);
 whole.vertices=whole.vertices.map((p,i)=>contour(p,whole.areas[i]));
 const skin=rounded(refineSkin(whole,([x,y,z],i)=>{
  if(y<88&&z>33)return .84;
  if(y<885&&whole.areas[i].endsWith('arm'))return .57;
  if(y>1210&&y<1405&&Math.abs(x)>116)return .78;
  return null;
 }));
 return {...cameras,data,skin,baseline,joints:rest(data.joints,pose,body),baseJoints:rest(data.joints,{},data.body)};
}
