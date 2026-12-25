import {doctorSkin} from './doctor-skin.mjs';
import {crossings} from './cast-crossings.mjs';
import {project} from './reference-tailor.mjs';
import {standingResiduals} from './rook-skeleton.mjs';

const digits=['thumb','index','middle','ring','pinky'];
const clip=x=>Math.max(0,Math.min(1,x)),ease=t=>clip(t)**2*(3-2*clip(t));
const round=x=>+x.toFixed(3),rounded=p=>p.map(round);
const sub=(a,b)=>a.map((x,i)=>x-b[i]),plus=(a,b)=>a.map((x,i)=>x+b[i]);
const mult=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

// The portrait crop contains the outer shoulder caps. Keep the actual neck,
// nape and face fixed as the deltoids narrow into the two sleeve outlines.
// At 1390 the measured mesh extends 11–17 px beyond each shoulder.
// At 1270 the two profiles have 21–22 px behind and −9 to −13 ahead.
export function doctorTorso([x,y,z]){
 const a=Math.abs(x);
 const shoulder=ease((y-1080)/318)*ease((a-124)/102)*ease((1470-y)/48);
 const core=ease((y-810)/270)*ease((1415-y)/60)*ease((189-a)/95);
 const chest=ease((z+25)/115);
 const upper=23+8*Math.exp(-(((y-1270)/70)**2));
 return [x-Math.sign(x)*36*shoulder,y-9*shoulder,z-core*(10+(upper-10)*chest)];
}

// In the front sheet each distal thumb rests on the thigh side of the
// index finger. Both profiles give the forward sweep. Aim the segments in
// those directions and restore all three individual lengths per digit.
function displacements(key,chain){
 const [side,digit]=key.split('-'),s=side==='right'?1:-1;
 const aim={
  thumb:s>0?[[-19,-1,5],[-23,-1,8],[-23,0,8]]:[[-17,-1,3],[-21,-1,6],[-22,0,8]],
  index:[[2,-3,1],[3,-4,2],[4,-5,2]],
  middle:[[2,0,2],[2,0,3],[3,1,3]],
  ring:[[0,1,-1],[0,2,-1],[1,2,-1]],
  pinky:[[0,1,-1],[0,2,-1],[1,2,-2]]
 }[digit];
 const target=[[0,0,0],...aim.map(([x,y,z])=>[s*x,y,z])],offsets=[[0,0,0]];
 for(let k=1;k<4;k++){
  const init=sub(chain[k],chain[k-1]),next=plus(init,sub(target[k],target[k-1]));
  const step=mult(next,Math.hypot(...init)/Math.hypot(...next));
  offsets.push(plus(offsets[k-1],sub(step,init)));
 }
 return offsets;
}

function shapeHands(skin,weights,baseCount){
 const shifted=skin.vertices.map(doctorTorso),fingers={};
 for(const [key,chain] of Object.entries(skin.digits)){
  const offsets=displacements(key,chain);
  fingers[key]=chain.map((p,k)=>plus(p,offsets[k]));
  const [side,digit]=key.split('-');
  for(let k=0;k<3;k++){
   const axis=sub(chain[k+1],chain[k]);
   for(const [i,w] of weights[digit+'_0'+(k+1)+'_'+side[0]]){
    // Donor helper indices overlap the new face vertices after subdivision.
    if(i>=baseCount)continue;
    const t=clip(dot(sub(skin.vertices[i],chain[k]),axis)/dot(axis,axis));
    shifted[i]=plus(shifted[i],mult(mix(offsets[k],offsets[k+1],t),w));
   }
  }
 }
 return {...skin,vertices:shifted.map(rounded),digits:fingers};
}

// Ease the thumb webs, underarms and toe folds only where rounded
// triangles actually cut one another. Keep the correction local to one ring.
function relax(body){
 const adj=body.vertices.map(()=>new Set()),initial=body.vertices,touched=new Set();
 for(const t of body.triangles)for(const a of t)for(const b of t)if(a!==b)adj[a].add(b);
 for(let pass=0;pass<=10;pass++){
  const update=new Map();
  const {hits}=crossings(body,({lo})=>lo[1]<1415,null,(a,b)=>{
   for(const i of a.t.concat(b.t))if(body.vertices[i][1]<1400)update.set(i,.43);
  });
  if(!hits.length)return {passes:pass,moved:touched.size,
   maxMove:round(Math.max(0,...Array.from(touched,i=>Math.hypot(...sub(initial[i],body.vertices[i])))))};
  for(const i of [...update.keys()])for(const j of adj[i])if(!update.has(j)&&body.vertices[j][1]<1400)update.set(j,.15);
  const next=body.vertices.slice();
  for(const [i,rate] of update){
   const avg=mult([...adj[i]].reduce((a,j)=>plus(a,body.vertices[j]),[0,0,0]),1/adj[i].size);
   next[i]=rounded(mix(body.vertices[i],avg,rate));
   touched.add(i);
  }
  body.vertices=next;
 }
 throw Error('Doctor stance still intersects');
}

export function doctorStandingMarks(view,obs,joints,body){
 const points=standingResiduals(view,obs.body,joints,project),fingers=[],tips=[];
 for(const [side,hand] of Object.entries(obs.hands)){
  if(view.name===(side==='right'?'body-5':'body-3'))continue;
  for(const [i,digit] of digits.entries()){
   for(const [k,p] of body.digits[side+'-'+digit].entries()){
    const mark=hand[4*i+k+1];
    if(!mark)continue;
    const [x,y]=project(view,p),dx=x-mark[0],dy=y-mark[1];
    const row={name:side+' '+digit+' '+k,point:[x,y],mark,dx,dy,error:Math.hypot(dx,dy)};
    fingers.push(row);
    if(k===3)tips.push(row);
   }
  }
 }
 return {points,fingers,tips};
}

// Keep scale and cardinal yaw. Search oblique yaw and horizontal framing
// jointly. Score proximal and distal landmarks as two independent groups.
// Rear-1 hides the left hand against the thigh, rear-2 hides the right.
// Their detector estimates count less during calibration, fully in audits.
function register(view,obs,joints,body){
 const rear=view.name.startsWith('rear'),hidden=view.name==='rear-1'?'left':'right';
 const yaw0=view.camera[0],limit=rear?12:Math.abs(yaw0)===40?10:0;
 function camera(yaw,dx,dy){
  const center=view.center+dx,level=view.level+dy/view.scale;
  return {...view,center,level,sin:Math.sin(yaw*Math.PI/180),cos:Math.cos(yaw*Math.PI/180),
   camera:[yaw,center,level/1000,view.camera[3]]};
 }
 let best=Infinity,chosen;
 for(let step=-limit*2;step<=limit*2;step++){
  const yaw=yaw0+step*.5;
  const {points,fingers}=doctorStandingMarks(camera(yaw,0,0),obs,joints,body);
  const trust=r=>rear&&r.name.startsWith(hidden) ? .35 : 1;
  // The rear paintings disagree with the main turn on cuff height.
  // Keep proximal landmarks dominant when choosing the rear cameras.
  const handWeight=rear ? .35 : 1;
  const total=fingers.reduce((x,r)=>x+trust(r),0);
  const rows=[...points.map(p=>[p,1/points.length]),...fingers.map(p=>[p,handWeight*trust(p)/total])];
  // Estimate small translations at the optical centre. Reproject in
  // perspective for the report. Constrain vertical drift at the boot soles.
  function offset(axis,limit,penalty){
   let min=Infinity,shift=0;
   for(let delta=-limit;delta<=limit;delta+=.25){
    const loss=rows.reduce((s,[p,v])=>s+v*Math.hypot(p[axis]+delta,rear?6:3),0)+penalty*delta*delta;
    if(loss<min){min=loss;shift=delta}
   }
   return [shift,min];
  }
  const [dx,x]=offset('dx',20,.008),[dy,y]=offset('dy',rear?7:2,rear ? .018 : .045);
  const cost=x+y+.028*step*step/4;
  if(cost<best){best=cost;chosen=camera(yaw,dx,dy)}
 }
 // Both rear calves fall towards the inside of the boots. Shifting the
 // registered image by +8 / −10 px minimises silhouette spill but pulls
 // the hands off their cuffs. Use half the observed correction.
 if(rear){
  const shift=view.name==='rear-1'?4:-5;
  chosen.center+=shift;
  chosen.camera[1]=chosen.center;
 }
 return chosen;
}

export function doctorStance(data,weights){
 if(data.meta.role!=='doctor'||data.meta.revision!==1)throw Error('Expected doctor-01');
 const [skin]=doctorSkin(data,true);
 const body=shapeHands(skin,weights,data.body.vertices.length);
 const relaxation=relax(body);
 const joints=structuredClone(data.joints),views={};
 for(const [id,joint] of Object.entries(joints)){
  if(/-(shoulder|elbow|wrist|hip|knee|ankle)$/.test(id))joint.rest=doctorTorso(joint.xyz);
  const match=id.match(/^(left|right)-hand-(\d+)$/);
  if(match&&+match[2]>0){
   const n=+match[2]-1;
   joint.rest=body.digits[match[1]+'-'+digits[Math.floor(n/4)]][n%4];
  }
 }
 for(const [id,v] of Object.entries(data.views))if(!id.startsWith('face'))views[id]=register(v,data.detections[id],joints,body);
 return {body,views,joints,relaxation,original:{...skin,vertices:skin.vertices.map(rounded)}};
}
