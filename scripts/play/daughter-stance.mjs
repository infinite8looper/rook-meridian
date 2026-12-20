import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {prepareDaughter} from './daughter-measure.mjs';
import {bell,smooth,curve} from './daughter-skin.mjs';
import {project,locate} from './reference-tailor.mjs';
import {stanceMarks,residuals} from './cast-stance-audit.mjs';
import {refineSkin} from './cast-subdivide.mjs';

const round=x=>+x.toFixed(3);
const pair=['right','left'];
const bodyFit=fileURLToPath(new URL('../fit-rook-body.py',import.meta.url));
const python=(args,input)=>JSON.parse(execFileSync(process.env.ROOK_PYTHON||'python3',args,
 {input:input?JSON.stringify(input):undefined,maxBuffer:6e6}));

// Body cameras use the floor and the first opaque curls. The adjacent
// columns have unequal widths. Do not align to the middle of the cell.
const register={
 'body-1':[0,254.4,14,709.5],'body-2':[33,184,15,710],
 'body-3':[90,185,15,710],'body-4':[180,181.5,14,709.5],
 'body-5':[-90,126,15,710],'body-6':[-32,131,14,710],
 'rear-1':[143,264,50,1359],'rear-2':[-143,278,50,1359]
};

function camera(v,[yaw,center,top,bottom]){
 const scale=(bottom-top)/1743,level=(bottom-v.height/2)/scale,a=yaw*Math.PI/180;
 return {...v,sin:Math.sin(a),cos:Math.cos(a),scale,center,level,camera:[yaw,center,level/1000,v.height/scale/1000]};
}
function triangulate(views,marks){
 const rays={};
 for(const [id,picks] of Object.entries(marks))if(id.startsWith('body')){
  for(const [name,p] of Object.entries(picks))(rays[name]??={})[id]=p;
 }
 const points={};
 for(const [name,picks] of Object.entries(rays))points[name]=locate(views,name,picks).xyz;
 return points;
}

// Fit a horizontal shift at every candidate yaw using the projected
// skeleton. Do not let a cluster of 21 detections dominate the wrist.
function solve(v,marks,points){
 const [base,x,top,floor]=register[v.name];
 let best=Infinity,out;
 for(let yaw=base-10;yaw<=base+10;yaw+=.5){
  const view=camera(v,[yaw,x,top,floor]);
  const far=v.name==='rear-1'?'left':v.name==='rear-2'?'right':null;
  const obs=Object.entries(marks).filter(([name])=>!far||!name.startsWith(far+'-hand-')).map(([name,p])=>{
   const pos=points[name],delta=project(view,pos)[0]-p[0];
   const gain=8000/(8000-view.sin*pos[0]-view.cos*pos[2]);
   const w=name.includes('hand-')?.066:/wrist|elbow/.test(name)?1.25:1;
   return {delta,gain,w};
  });
  const sum=fn=>obs.reduce((n,r)=>n+r.w*fn(r),0);
  const shift=-sum(r=>r.delta*r.gain)/sum(r=>r.gain*r.gain);
  const cost=sum(r=>(r.delta+shift*r.gain)**2)+.32*(yaw-base)**2;
  if(cost<best){best=cost;out=camera(v,[yaw,round(x+shift),top,floor])}
 }
 return out;
}

export function daughterCameras(data){
 const {detections}=data;
 // The detector reported a 21-slot array of nulls for the far hand.
 // Keep unknown fingers absent and the original source untouched.
 if(!detections['body-2'].hands.left.every(p=>p===null))throw Error('Recheck body-2');
 detections['body-2'].hands.left=[];
 const marks=stanceMarks(detections),original={},views={};
 for(const id of Object.keys(register)){
  original[id]=data.views[id];
  views[id]=camera(original[id],register[id]);
 }
 for(let iter=0;iter<3;iter++){
  const xyz=triangulate(views,marks);
  for(const id of ['body-2','body-6','rear-1','rear-2'])views[id]=solve(original[id],marks[id],xyz);
 }
 const measured=triangulate(views,marks);
 // The near cuff and its fingers in the left oblique lie right
 // of the detector's best combined axis. Keep this optical offset
 // independent of the arm solution.
 const view=views['body-6'];
 views['body-6']=camera(view,[view.camera[0],view.center+2.6,14,710]);
 return {marks,views,original,measured};
}

export function daughterStanceTargets(data,measured){
 const out=structuredClone(data.joints);
 for(const side of pair){
  const sign=side==='right'?1:-1,other=sign===1?'left':'right';
  const set=(key,xyz)=>out[side+'-'+key].xyz=xyz;
  const mean=(key,f=.5)=>measured[side+'-'+key].map((x,i)=>x*(1-f)+(i===0?-1:1)*f*measured[other+'-'+key][i]);
  set('shoulder',[sign*153.5,1343,-3]);
  set('hip',mean('hip'));
  set('knee',[sign*106.5,478,-6]);
  set('ankle',[sign*127.5,141,-18]);
  const elbow=mean('elbow',.33);
  set('elbow',[elbow[0]-sign*7,elbow[1],elbow[2]-3]);
  for(let i=0;i<=20;i++){
   const [x,y,z]=mean('hand-'+i,.26);
   set('hand-'+i,[x+sign*1.1,y+2.5,z+sign*3]);
  }
  set('wrist',out[side+'-hand-0'].xyz);
 }
 return out;
}

function recorded(marks,body){
 const joints=structuredClone(marks);
 for(const side of pair){
  joints[side+'-hand-0'].rest=joints[side+'-wrist'].xyz;
  for(const [i,key] of ['thumb','index','middle','ring','pinky'].entries()){
   for(const [k,p] of body.digits[side+'-'+key].entries())joints[side+'-hand-'+(4*i+k+1)].rest=p;
  }
 }
 return joints;
}

export function portraitSource(donor,site,data){
 const report=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/daughter-portrait-03.json',import.meta.url)));
 const page=readFileSync(join(site,'index.html'),'utf8');
 if(digest(page)!==report.page)throw Error('Expected exact daughter portrait 03');
 const {model}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 const [head,...details]=model;
 const ids=python(['-c',`import runpy,sys,json
from pathlib import Path
p,_,_,_=runpy.run_path(sys.argv[1])['load'](Path(sys.argv[2]),'child')
print(json.dumps([i for i,q in enumerate(p) if q[1]>1340]))`,bodyFit,donor]);
 const selected=new Set(ids),order=new Set(),lower=[];
 for(const t of data.body.triangles){
  if(t.every(i=>selected.has(i)))for(const i of t)order.add(i);
  else lower.push(t);
 }
 const map=[...order],start=data.body.vertices.length;
 const original=map.length;
 while(map.length<head.vertices.length)map.push(start+map.length-original);
 const tris=head.triangles.map(t=>t.map(i=>map[i]));
 const boundary=new Set(lower.flat().filter(i=>order.has(i)));
 if(original!==4717||boundary.size!==68)throw Error('Check child shoulder boundary');
 const fixed=head.vertices.flatMap((p,i)=>p[1]>=1360?[i]:[]);
 const pinned=new Set(fixed.map(i=>map[i]));
 const onHead=t=>t.every(i=>pinned.has(i));
 const key=(points,faces)=>digest(JSON.stringify([fixed.map(i=>points(i)),faces.filter(onHead)]));
 const proof={page:report.page,features:digest(JSON.stringify(details)),fixedVertices:fixed.length,fixedFaces:tris.filter(onHead).length,geometry:key(i=>head.vertices[i],tris),boundary:boundary.size};
 // Portrait 03 ends inside a blue shoulder support. Keep every point
 // from the base of the visible neck up. Fit only the support vertices
 // to the newly posed child shoulders. Its 68 boundary indices already
 // belong to the original donor, so no cut edge or duplicate shell.
 const near=Array.from(head.vertices,()=>[]);
 for(const [a,b,c] of head.triangles){
  near[a].push(b);near[b].push(c);near[c].push(a);
 }
 function attach(body){
  const vertices=body.vertices.slice(),areas=body.areas.slice();
  const shift=head.vertices.map((p,i)=>i<original
   ?p.map((x,j)=>(body.vertices[map[i]][j]-x)*smooth((1360-p[1])/96))
   :[0,0,0]);
  const transition=[];
  for(const [i,p] of head.vertices.entries())if(p[1]<1360&&!boundary.has(map[i]))transition.push(i);
  for(let pass=0;pass<15;pass++)for(const i of transition){
   const w=i<original?.32:1;
   shift[i]=shift[i].map((v,k)=>v+w*(near[i].reduce((s,j)=>s+shift[j][k],0)/near[i].length-v));
  }
  for(const [i,p] of head.vertices.entries()){
   const id=map[i];
   if(i>=original)areas[id]='core';
   vertices[id]=p.map((x,k)=>round(x+shift[i][k]));
  }
  return {...body,vertices,areas,triangles:lower.concat(tris),eyes:head.eyes};
 }
 function verify(body){
  if(key(i=>body.vertices[map[i]],body.triangles)!==proof.geometry)throw Error('Moved daughter portrait');
 }
 return {details,proof,attach,verify};
}

// The camera sees the boot outsole at the floor. Leave room for the
// tread below the child's foot and reserve the toe box in profile.
function place(p,area){
 let [x,y,z]=p;
 const a=Math.abs(x),s=Math.sign(x);
 if(area.endsWith('leg')){
  const width=curve([[120,.035],[245,.13],[475,.24],[770,.158],[840,.1],[900,0]],y);
  const axis=curve([[120,127.5],[475,106.5],[844,103]],y);
  x-=width*(x-s*axis);
  // The outer calf tapers toward the jeans hem. Leave the ankle
  // and knee axes stationary while reducing posterior volume.
  const calf=bell((y-366)/99);
  x-=s*calf*smooth((a-140)/23)*6;
  z+=calf*smooth((-z-22)/46)*8;
  z-=smooth((z-43)/33)*bell((y-586)/163)*8;
  const foot=smooth((200-y)/105);
  const toe=smooth((z+58)/200);
  // Fit the heel between both rear counters. Preserve the near
  // toe span and turn the forefoot slightly out toward each boot.
  x+=s*foot*(toe*14.75+.25);
  x-=foot*(x-s*(130+34*toe))*(.11+.066*toe);
  z+=foot*(1+10*toe);
  y+=14*foot;
 }
 if(area.endsWith('arm')){
  const upper=smooth((y-825)/130)*smooth((1390-y)/125);
  const axis=curve([[820,213],[1055,209],[1340,154]],y);
  x-=(x-s*axis)*.158*upper;
  const sleeve=bell((y-1233)/143);
  x-=s*5*upper*sleeve*smooth((a-168)/32);
  z+=sleeve*smooth((-z+16)/38)*smooth((1360-y)/56)*9;
 }
 return [x,y,z];
}
function buildForm(body,weights){
 const v=body.vertices.map((p,i)=>p[1]<1360?place(p,body.areas[i]):p);
 const near=v.map(()=>[]);
 for(const [a,b,c] of body.triangles){near[a].push(b);near[b].push(c);near[c].push(a)}
 for(const [i,side] of pair.entries()){
  const s=i===0?1:-1;
  for(const [name,offset] of Object.entries({thumb:[-16,6,3],index:[1,2,3],middle:[0,2,0],ring:[0,1,-1],pinky:[0,0,-2]})){
   const delta=offset.map((a,j)=>j?a:a*s);
   for(let k=1;k<=3;k++)for(const [id,w] of weights[name+'_0'+k+'_'+side[0]]){
    if(id>=13380)continue;
    for(let axis=0;axis<3;axis++)v[id][axis]+=w*delta[axis];
   }
   body.digits[side+'-'+name]=body.digits[side+'-'+name].map(p=>p.map((x,j)=>round(x+delta[j])));
  }
 }
 const ease=v.map(([x,y,z],i)=>{
  const a=Math.abs(x);
  if(body.areas[i].endsWith('arm'))return .46*bell((y-761)/23)*bell((a-193)/28)*bell((z-96)/29);
  if(y<82)return .55*smooth((z-60)/39);
  return .52*bell(a/19)*bell((y-835)/29)*bell((z+62)/27);
 });
 let points=v;
 for(let k=0;k<6;k++)points=points.map((p,i)=>ease[i]<.01?p:
  p.map((x,j)=>x+ease[i]*(near[i].reduce((s,n)=>s+points[n][j],0)/near[i].length-x)));
 const model=refineSkin({...body,vertices:points},([,y],i)=>body.areas[i].endsWith('arm')&&y<867?.68:y<83?.7:null);
 model.vertices=model.vertices.map(p=>p.map(round));
 return model;
}

// Register the two rear paintings against the already fitted landmarks.
// The less reliable far hand gets half the weight of the near hand.
// The sheets disagree in the vertical direction. Preserve the observed
// crown and floor here instead of absorbing that residual in a new pose.
function registerRear(views,marks,joints){
 for(const [id,s] of [['rear-1',1],['rear-2',-1]]){
  const initial=views[id],near=s===1?'right':'left';
  let best=Infinity;
  for(let a=128;a<=158;a++)for(let x=initial.center-18;x<=initial.center+18;x++){
   const v=camera(initial,[a*s,round(x),50,1359]);
   const rows=residuals(v,marks[id],joints);
   const avg=fn=>{
    const selected=rows.filter(r=>fn(r.name));
    return selected.reduce((sum,r)=>sum+r.error,0)/selected.length;
   };
   const score=3*avg(n=>!n.includes('hand-'))+1.4*avg(n=>n.startsWith(near+'-hand-'))+
    .85*avg(n=>n.includes('hand-')&&!n.startsWith(near));
   if(score<best){best=score;views[id]=v}
  }
 }
}

export function prepareDaughterStance(donor,site){
 const data=prepareDaughter(donor);
 const cam=daughterCameras(data),target=daughterStanceTargets(data,cam.measured);
 const solved=python([bodyFit,donor,'child','measured'],target);
 const portrait=portraitSource(donor,site,data);
 const baseline=portrait.attach(data.body);
 const weights=JSON.parse(readFileSync(join(donor,'weights.game_engine.json'))).weights;
 const skin=buildForm(portrait.attach(solved),weights);
 portrait.verify(baseline);portrait.verify(skin);
 const joints=recorded(target,skin);
 registerRear(cam.views,cam.marks,joints);
 return {...cam,data,baseline,skin,baseJoints:recorded(data.joints,data.body),joints,portrait};
}
