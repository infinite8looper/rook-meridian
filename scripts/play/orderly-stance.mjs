// The orderly's 04 measurements. The frozen portrait is fitted in mm,
// with +X on his right, +Z forward and the future boot soles at Y=0.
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
import {prepareOrderly} from './orderly-measure.mjs';
import {orderlySkin,neckPlane} from './orderly-skin.mjs';

export const crown=1738.947;
export const landmarks={
 // Axis, crown, right sole, left sole, right pupil and left pupil.
 'body-1':[230,10,711,711,[218,49],[244,49]],
 'body-2':[223,10,711,705,[230,49],[249,49]],
 'body-3':[182,11,710,null,[216,47],null],
 'body-4':[182,10,710,710,null,null],
 'body-5':[139,10,null,710,null,[103,47]],
 'body-6':[132,10,707,711,[114,49],[137,49]],
 'rear-1':[263,33,1377,1375,[358,119],null],
 'rear-2':[285,34,1374,1378,null,[193,120]]
};
export const sides=['right','left'];
const sign=side=>side==='right'?1:-1;
const sat=x=>Math.max(0,Math.min(1,x));
const mix=(p,q,t)=>p.map((x,i)=>x+t*(q[i]-x));
const bell=(x,w)=>Math.exp(-((x/w)**2));
function camera(v,yaw,x,y=0){
 const [,hair,r,l]=landmarks[v.name],bottom=Math.max(r,l);
 const scale=(bottom-hair)/crown,level=(bottom-v.height/2+y)/scale,a=yaw*Math.PI/180;
 return {...v,center:x,level,scale,sin:Math.sin(a),cos:Math.cos(a),
  camera:[yaw,x,level/1000,v.height/scale/1000]};
}
// Estimate orientation from torso landmarks before accounting for
// fingers. Constrain near/far wrists as two points, never 42 votes.
function register(v,marks,body){
 const rows=Object.entries(marks).filter(([id])=>!id.includes('-hand-'));
 const initial=v.camera[0],pivot=v.center;
 let best,loss=Infinity;
 for(let yaw=initial-18;yaw<=initial+18;yaw+=.25){
  const trial=camera(v,yaw,pivot);
  const terms=rows.map(([id,[obs]])=>{
   const p=body[id].xyz,offset=project(trial,p)[0]-obs;
   const k=8000/(8000-p[0]*trial.sin-p[2]*trial.cos);
   return [offset,k,id.endsWith('ankle')?.57:1];
  });
  let dx=0;
  for(let j=0;j<5;j++){
   let numerator=0,denominator=0;
   for(const [offset,k,w] of terms){
    const influence=w/Math.hypot(offset+dx*k,v.height*.006);
    numerator+=offset*k*influence;denominator+=k*k*influence;
   }
   dx=-numerator/denominator;
  }
  const score=terms.reduce((s,[d,k,w])=>s+w*Math.hypot(d+k*dx,v.height*.006),0);
  if(score<loss){best=camera(v,yaw,pivot+dx);loss=score}
 }
 return best;
}
export function orderlyCameras(data){
 const marks=stanceMarks(data.detections),original={},views={};
 for(const [id,[x]] of Object.entries(landmarks)){
  const v=original[id]=data.views[id];
  views[id]=camera(v,v.camera[0],x);
 }
 const solve=()=>skeleton(views,{views:data.detections});
 for(let j=0;j<5;j++){
  const pose=solve();
  for(const id of ['body-2','body-6'])views[id]=register(original[id],marks[id],pose);
 }
 // Centre each result on the painted zip, cuffs and boot shafts.
 // The high rear cuffs sit slightly above their projection.
 const correction=(id,yaw,dx,dy=0)=>{
  const v=views[id];
  views[id]=camera(v,v.camera[0]+yaw,v.center+dx,dy);
 };
 correction('body-1',0,.7);
 correction('body-2',-.5,-2.32);
 correction('body-4',0,.74);
 correction('body-5',0,-1.12);
 correction('body-6',-1,-2.3);
 const measured=solve();
 for(const id of ['rear-1','rear-2'])views[id]=register(original[id],marks[id],measured);
 correction('rear-1',1,-1.25,-1.5);
 correction('rear-2',-3.25,-3.6,-1.75);
 return {measured,marks,views,original};
}
export function rounded(mesh){
 return {...mesh,vertices:mesh.vertices.map(p=>p.map(x=>+x.toFixed(3)))};
}
const digits=['thumb','index','middle','ring','pinky'];
function neutral(registered){
 const pose=structuredClone(registered);
 for(const side of sides){
  const s=sign(side);
  const set=(k,p,w)=>{
   const row=pose[side+'-'+k];
   row.xyz=mix([s*p[0],p[1],p[2]],row.xyz,w);
  };
  // Pair the detected centres, retaining the measured right/left
  // offsets. Ankles in profile partly land on the boot shaft.
  set('shoulder',[170,1408,-17],.22);
  set('elbow',[218,1137,-31],.22);
  set('wrist',[249,895,29],.47);
  set('hip',[106,907,17],.48);
  set('knee',[118,527,-7],.49);
  set('ankle',[140,125,-43],.41);
  pose[side+'-hand-0'].xyz=pose[side+'-wrist'].xyz;
  for(let i=1;i<=20;i++){
   const k='hand-'+i,[x,y,z]=registered['left-'+k].xyz;
   set(k,mix(registered['right-'+k].xyz,[-x,y,z],.5),.31);
  }
 }
 return pose;
}

// Keep the already fitted pelvis centre and portrait as a smooth
// boundary. Relax the thumb web and underarm after weight transport.
function adjust(body,basis,weights){
 // Oppose the thumbs with the observed inward displacement while
 // preserving the original attachment at the base of the palm.
 for(const [name,entries] of Object.entries(weights))if(name.startsWith('thumb_')){
  const s=name.endsWith('_r')?1:-1;
  for(const [i,w] of entries){
   const p=body.vertices[i];
   if(!p)continue;
   p[0]-=s*w*18;p[2]-=w*4;
  }
 }
 for(const [key,chain] of Object.entries(body.digits))if(key.endsWith('-thumb'))for(const p of chain){
  p[0]-=18*sign(key.split('-')[0]);p[2]-=4;
 }
 for(const [key,entries] of Object.entries(weights)){
  if(!key.startsWith('upperarm')&&!key.startsWith('spine'))continue;
  for(const [i,w] of entries){
   const p=body.vertices[i];
   if(!p)continue;
   const a=Math.abs(p[0]),dx=key.startsWith('upperarm')?16:-7.25;
   p[0]+=Math.sign(p[0])*dx*w*bell(a-144,42)*bell(p[1]-1328,67);
  }
 }
 body.vertices=body.vertices.map((p,i)=>{
  const [x,y,z]=basis.vertices[i];
  const gap=bell(x,27)*bell(y-841,31)*bell(z,37);
  return mix(p,basis.vertices[i],Math.max(gap,sat((y-1345)/72)));
 });
 const ring=body.vertices.map(()=>[]);
 for(const [a,b,c] of body.triangles){
  ring[a].push(b);ring[b].push(c);ring[c].push(a);
 }
 const blend=body.vertices.map(([x,y,z])=>.53*Math.max(
  bell(Math.abs(x)-221,21)*bell(y-834,27)*bell(z-71,28),
  bell(Math.abs(x)-143,30)*bell(y-1328,53)*bell(z+31,61)));
 for(let pass=0;pass<8;pass++){
  const last=body.vertices;
  body.vertices=last.map((p,i)=>{
   if(blend[i]<.003)return p;
   const n=ring[i];
   const average=p.map((_,k)=>n.reduce((s,j)=>s+last[j][k],0)/n.length);
   return mix(p,average,blend[i]);
  });
 }

}

function palm([x,y,z]){
 const t=sat((969-y)/91);
 const side=Math.sign(x);
 return [x+side*t*(1.3-.05*(Math.abs(x)-252)),y+t*(2.1+.034*(895-y)),z+t*((side<0?-1:-4.89)-.067*(z-39))];
}
function contour([x,y,z],area){
 if(y>=neckPlane)return [x,y,z];
 const side=Math.sign(x),a=Math.abs(x);
 const cap=bell(y-1385,142)*sat((neckPlane-y)/41)*sat((y-1210)/96);
 if(area.endsWith('leg')){
  const sole=sat((211-y)/113);
  const px=x+side*sole*(.204*(z+46)-.198*(a-140)+1.55);
  return [px,y+17*sole,z+sole*(10.4-.204*(a-140)-.077*(z+19))];
 }
 if(area.endsWith('arm')&&y<1306){
  const [u,v,w]=palm([x,y,z]);
  const mid=bell(y-1126,156)*sat((y-885)/93)*sat((1306-y)/102);
  x=u-side*mid*(7.34+.095*(a-221));
  y=v;z=w-mid*(3.6+.19*(z+23));
 }
 const sleeve=cap*sat((a-75)/136);
 const blade=bell(y-1401,82)*sat((a-46)/112)*sat((neckPlane-y)/43);
 const shoulder=18.9*sleeve;
 return [x-side*shoulder,y-40.6*sleeve-13.4*blade,z-(z+18)*sleeve*.196];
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
  if(pose[side+'-wrist'])out[side+'-wrist'].rest=palm(pose[side+'-wrist'].xyz);
  out[side+'-hand-0'].rest=out[side+'-wrist'].rest;
  for(const [i,name] of digits.entries())for(const [j,point] of body.digits[side+'-'+name].entries())
   out[side+'-hand-'+(i*4+j+1)].rest=point;
 }
 return out;
}
export function prepareOrderlyStance(donor){
 const data=prepareOrderly(donor);
 const cameras=orderlyCameras(data),pose=neutral(cameras.measured);
 const script=fileURLToPath(new URL('../fit-rook-body.py',import.meta.url));
 const body=JSON.parse(execFileSync(process.env.ROOK_PYTHON||'python3',[script,donor,data.meta.sex,'measured'],
  {input:JSON.stringify({...data.joints,...pose}),maxBuffer:5e6}));
 const weights=readFileSync(join(donor,'weights.game_engine.json'));
 if(digest(weights)!=='9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473')
  throw Error('Unexpected donor rig');
 adjust(body,data.body,JSON.parse(weights).weights);
 // The donor end markers sit beyond compressed pads in the
 // closed neutral hand. Recess them along their own last bone.
 const inset={thumb:.9,index:2.72,middle:4.22,ring:2.16,pinky:.79};
 for(const [key,chain] of Object.entries(body.digits)){
  const next=body.digits[key]=chain.map(palm);
  const l=Math.hypot(...next[2].map((c,i)=>c-next[3][i]));
  next[3]=mix(next[3],next[2],inset[key.split('-')[1]]/l);
 }
 const baseline=weld(orderlySkin(data)[0]);
 const whole=weld(orderlySkin({...data,body:rounded(body)})[0]);
 whole.vertices=whole.vertices.map((p,i)=>contour(p,whole.areas[i]));
 // The deltoid turns under a padded jacket. Relax the lateral
 // transition without disturbing the frozen neck seam above it.
 const shoulderRing=new Map();
 for(const t of whole.triangles)for(const [j,i] of t.entries()){
  const [x,y]=whole.vertices[i];
  if(y<1198||y>1463||Math.abs(x)<100)continue;
  if(!shoulderRing.has(i))shoulderRing.set(i,[]);
  shoulderRing.get(i).push(t[(j+1)%3]);
 }
 for(let j=0;j<6;j++){
  const before=whole.vertices.slice();
  for(const [i,n] of shoulderRing){
   const [x,y]=before[i];
   const t=.48*sat((Math.abs(x)-100)/71)*sat((y-1198)/68)*sat((1463-y)/47);
   const p=before[i].map((_,k)=>n.reduce((s,q)=>s+before[q][k],0)/n.length);
   whole.vertices[i]=mix(before[i],p,t);
  }
 }
 const skin=rounded(refineSkin(whole,([x,y,z],i)=>{
  if(y<105&&z>24)return .84;
  if(y<913&&whole.areas[i].endsWith('arm'))return .57;
  if(y>1228&&y<1447&&Math.abs(x)>97)return .78;
  return null;
 }));
 return {...cameras,data,skin,baseline,joints:rest(data.joints,pose,body),baseJoints:rest(data.joints,{},data.body)};
}
