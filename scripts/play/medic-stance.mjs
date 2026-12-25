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
import {prepareMedic} from './medic-measure.mjs';
import {medicSkin,neckPlane} from './medic-skin.mjs';

// Fitting coordinates in mm. The top of the medic's plaits fixes
// nominal stature at 1675 mm when scaled. Positive X is her right.
export const crown=1738.956;
export const landmarks={
 // Axis, crown, right sole, left sole, right pupil, left pupil
 'body-1':[250.4,7,711,711,[237,55],[264,55]],
 'body-2':[222,7,712,706,[225,52],[246,52]],
 'body-3':[178.3,7,710,null,[215,52],null],
 'body-4':[170.5,7,710,710,null,null],
 'body-5':[135,7,null,710,null,[100,52]],
 'body-6':[114.7,8,706,711,[92,54],[114,54]],
 'rear-1':[283,19,1366,1363,[365,111],null],
 'rear-2':[263,19,1363,1366,null,[178,111]]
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
export function medicCameras(data){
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
 // Small offsets at the zip, cuffs and boot openings. Both rear
 // cameras register the completed pose. Neither contributes to it.
 const align=(name,dyaw,dx,dy=0)=>{
  const v=views[name];
  views[name]=camera(v,v.camera[0]+dyaw,v.center+dx,dy);
 };
 align('body-2',.75,-4.36);
 align('body-6',-.75,3.1);
 align('body-3',0,-3.26);
 align('body-5',0,3.82);
 const measured=solve();
 for(const id of ['rear-1','rear-2'])views[id]=register(original[id],marks[id],measured);
 align('rear-1',-.25,-.32,-3.41);
 align('rear-2',-1.5,-2.37,-2.35);
 return {measured,marks,views,original};
}
export function rounded(mesh){
 return {...mesh,vertices:mesh.vertices.map(p=>p.map(x=>+x.toFixed(3)))};
}
const digits=['thumb','index','middle','ring','pinky'];

function neutral(registered){
 const pose=structuredClone(registered);
 for(const side of sides){
  // Pair the two sides before fitting bones. Retain a quarter of
  // the observed asymmetry, especially the different cuff heights.
  const s=sign(side);
  for(const [id,row] of Object.entries(pose)){
   if(!id.startsWith(side+'-'))continue;
   const key=id.slice(side.length+1);
   const [x,y,z]=registered['left-'+key].xyz;
   const paired=mix(registered['right-'+key].xyz,[-x,y,z],.5);
   paired[0]*=s;
   row.xyz=mix(paired,row.xyz,.25);
  }
  const centre=(k,p,w)=>{
   const bone=pose[side+'-'+k];
   bone.xyz=mix(bone.xyz,[s*p[0],p[1],p[2]],w);
  };
  centre('shoulder',[162,1384,-24],.48);
  centre('elbow',[219,1110,-14],.48);
  centre('wrist',[239,888,47],.82);
  centre('knee',[124,524,20],.67);
  centre('ankle',[142,140,-23],.58);
  pose[side+'-hand-0'].xyz=pose[side+'-wrist'].xyz;
 }
 return pose;
}
// Open the web next to the index and lift the upper arm away from
// the torso. Carry the opposed thumb axes with their donor weights.
function adjust(body,basis,weights){
 for(const [key,entries] of Object.entries(weights)){
  for(const [i,w] of entries){
   const p=body.vertices[i];
   if(!p)continue;
   const a=Math.abs(p[0]),s=Math.sign(p[0]);
   if(key.startsWith('thumb_')){
    p[0]-=s*w*19.89;
    p[2]-=w*4.2;
   }
   if(key.startsWith('upperarm')||key.startsWith('spine')){
    const delta=key.startsWith('upperarm')?17.2:-9.35;
    p[0]+=s*w*delta*bell(a-141,41)*bell(p[1]-1309,58);
   }
  }
 }
 for(const [key,chain] of Object.entries(body.digits))if(key.endsWith('-thumb'))for(const p of chain){
  p[0]-=Math.sign(p[0])*19.89;p[2]-=4.2;
 }
 const ring=body.vertices.map(()=>[]);
 for(const [a,b,c] of body.triangles){
  ring[a].push(b);ring[b].push(c);ring[c].push(a);
 }
 const blend=body.vertices.map(([x,y,z])=>.52*Math.max(
  bell(Math.abs(x)-211,25)*bell(y-831,31)*bell(z-71,31),
  bell(Math.abs(x)-143,29)*bell(y-1307,56)*bell(z+18,53),
  bell(Math.abs(x)-168,25)*bell(y-31,19)*bell(z-74,16)));
 for(let j=0;j<7;j++){
  const before=body.vertices;
  body.vertices=body.vertices.map((p,i)=>{
   if(blend[i]<.002)return p;
   const n=ring[i],avg=p.map((_,k)=>n.reduce((s,j)=>s+before[j][k],0)/n.length);
   return mix(p,avg,blend[i]);
  });
 }

 body.vertices=body.vertices.map((p,i)=>mix(p,basis.vertices[i],sat((basis.vertices[i][1]-1320)/83)));
}
function palm([x,y,z]){
 const side=Math.sign(x),u=sat((975-y)/90);
 return [x+u*side*(1.93-.029*(Math.abs(x)-238)),y+u*(1.67+.028*(870-y)),z+u*(-8.71-.049*(z-46))];
}
function contour([x,y,z],area){
 if(y>=neckPlane)return [x,y,z];
 const side=Math.sign(x),a=Math.abs(x);
 if(!area.endsWith('arm')){
  const hip=bell(y-891,145)*sat((y-566)/216)*sat((1230-y)/62);
  x-=hip*.114*x;
 }
 if(area.endsWith('leg')){
  const calf=bell(y-347,152);
  x-=side*calf*(4.55+.081*(a-136));
  z+=calf*(1.16-.104*(z+55));
  const u=sat((196-y)/105);
  return [x+side*u*(.095*(z+34)-.092*(a-151)-.76),y+19.2*u,z+u*(-11.7-.095*(a-151)-.025*(z+13))];
 }
 if(area.endsWith('arm')&&y<1250){
  const [u,v,w]=palm([x,y,z]);
  const mid=bell(y-1112,113)*sat((1250-y)/137);
  x=u+side*mid*2.83;
  z=w-.105*mid*(z+10);
  y=v;
 }
 const cap=bell(y-1386,144)*sat((neckPlane-y)/32)*sat((y-1162)/126);
 const taper=cap*sat((a-68)/140);
 x-=side*19.6*taper;
 x+=side*bell(y-1410,83)*sat((a-139)/79)*sat((neckPlane-y)/64)*10.11;
 x-=side*bell(y-1127,103)*sat((a-148)/67)*10.91;
 y-=41*taper+11*cap*sat((a-35)/84)+bell(y-1450,50)*sat((neckPlane-y)/24)*sat((a-57)/82)*27;
 z+=cap*(12-.097*(z+18));
 return [x,y,z];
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
  for(const face of panel.triangles){
   const t=face.map(i=>map[i]);
   if(new Set(t).size===3)triangles.push(t);
  }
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
export function prepareMedicStance(donor){
 const data=prepareMedic(donor);
 const cameras=medicCameras(data),pose=neutral(cameras.measured);
 const script=fileURLToPath(new URL('../fit-rook-body.py',import.meta.url));
 const body=JSON.parse(execFileSync(process.env.ROOK_PYTHON||'python3',[script,donor,data.meta.sex,'measured'],
  {input:JSON.stringify({...data.joints,...pose}),maxBuffer:5e6}));
 const weights=readFileSync(join(donor,'weights.game_engine.json'));
 if(digest(weights)!=='9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473')
  throw Error('Unexpected donor rig');
 adjust(body,data.body,JSON.parse(weights).weights);

 // Keep each endpoint within the rounded pad by moving the marker
 // back along the last measured bone without moving the pad.
 const inset={thumb:2.32,index:3.43,middle:4.85,ring:2.75,pinky:1.25};
 for(const [key,chain] of Object.entries(body.digits)){
  const next=body.digits[key]=chain.map(palm);
  const len=Math.hypot(...next[3].map((v,j)=>v-next[2][j]));
  next[3]=mix(next[3],next[2],inset[key.split('-')[1]]/len);
 }
 const baseline=weld(medicSkin(data)[0]);
 const whole=weld(medicSkin({...data,body:rounded(body)})[0]);
 whole.vertices=whole.vertices.map((p,i)=>contour(p,whole.areas[i]));

 // Blend the shoulder into the fixed neck collar.
 const ring=whole.vertices.map(()=>[]);
 for(const [a,b,c] of whole.triangles){ring[a].push(b);ring[b].push(c);ring[c].push(a)}
 const strength=whole.vertices.map(([x,y])=>.62*sat((Math.abs(x)-69)/70)*sat((neckPlane-y)/23)*sat((y-1195)/101));
 for(let j=0;j<12;j++){
  const before=whole.vertices;
  whole.vertices=before.map((p,i)=>{
   if(!strength[i])return p;
   const n=ring[i],avg=p.map((_,k)=>n.reduce((s,j)=>s+before[j][k],0)/n.length);
   return mix(p,avg,strength[i]);
  });
 }
 const skin=rounded(refineSkin(whole,([x,y,z],i)=>{
  if(y<120&&z>19)return .68;
  if(y<923&&whole.areas[i].endsWith('arm'))return .65;
  if(y>1215&&y<1431&&Math.abs(x)>101)return .71;
  return null;
 }));
 return {...cameras,data,skin,baseline,joints:rest(data.joints,pose,body),baseJoints:rest(data.joints,{},data.body)};
}
