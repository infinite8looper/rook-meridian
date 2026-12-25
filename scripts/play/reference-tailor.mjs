// Measurements are local to a sheet cell. World space is in millimetres.
// No vertex, texture or silhouette from the game actor is an input.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {referenceSet} from './reference-set.mjs';
import {fitCameras,referenceViews,silhouetteOverlap,solveSurface} from './solve-neutral.mjs';
import {coarse,fine} from './studio-volume.mjs';
import {measureProfile} from './tailor-features.mjs';
import {measureHands,preserveDigits} from './tailor-hands.mjs';
import {measureArms} from './tailor-arms.mjs';
import {fitStance} from './tailor-stance.mjs';
import {standingRig} from './rook-facing.mjs';

const range=8000;
const heldOut=new Set(['rear-2','face-6']);
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
export function project(v,[x,y,z]){
 const k=range/(range-x*v.sin-z*v.cos);
 const a=(v.center-v.width/2+v.scale*(z*v.sin-x*v.cos))*k,b=(v.level-y)*v.scale*k;
 return [v.width/2+v.rollCos*a-v.rollSin*b,v.height/2+v.rollSin*a+v.rollCos*b];
}

// A pair of linear constraints for the ray through the clicked pixel.
// Undo optical roll before multiplying out the perspective denominator.
function ray(v,[x,y]){
 const u=x-v.width/2,w=y-v.height/2;
 const a=v.rollCos*u+v.rollSin*w,b=v.rollCos*w-v.rollSin*u;
 return [[a*v.sin/range-v.scale*v.cos,0,a*v.cos/range+v.scale*v.sin,a-v.center+v.width/2],
  [b*v.sin/range,-v.scale,b*v.cos/range,b-v.level*v.scale]];
}
function solve(equations){
 const cols=equations[0].length,n=cols-1;
 const matrix=Array.from({length:n},(_,i)=>Array.from({length:cols},(_,j)=>
  equations.reduce((s,q)=>s+q[i]*q[j],0)));
 for(let i=0;i<n;i++){
  const d=matrix[i][i];
  if(!(d>1e-8))throw Error('Need another independent camera angle');
  for(let j=i;j<cols;j++)matrix[i][j]/=d;
  for(let h=0;h<n;h++)if(h!==i){
   const amount=matrix[h][i];
   for(let j=i;j<cols;j++)matrix[h][j]-=amount*matrix[i][j];
  }
 }
 return matrix.map(r=>r[n]);
}
export function locate(views,name,marks,exclude=new Set()){
 const rows=Object.entries(marks);
 const used=rows.filter(([id])=>!exclude.has(id)).map(([id])=>id);
 if(used.length<2)throw Error('Need another independent camera angle');
 const equations=rows.flatMap(([id,point])=>{
  const v=views[id];
  if(!v||point.length!==2||!point.every(Number.isFinite)||point[0]<0||point[0]>=v.width||
   point[1]<0||point[1]>=v.height)throw Error('Bad mark for '+name);
  return exclude.has(id)?[]:ray(v,point).map(r=>r.map(x=>x/v.scale));
 });
 const xyz=solve(equations);
 const residual=Object.fromEntries(rows.map(([id,p])=>[id,dist(project(views[id],xyz),p)]));
 const errors=Object.values(residual);
 return {name,marks,used,xyz,residual,rms:Math.sqrt(mean(errors.map(v=>v*v))),max:Math.max(...errors)};
}

// Keep each picked interval on the intended part. An overlapping arm
// must never inflate a chest measurement to the whole silhouette width.
function interval(v,y,lo,hi){
 if(!Number.isInteger(y)||y<0||y>=v.height)throw Error('Invalid section row');
 const row=v.mask.subarray(y*v.width,(y+1)*v.width);
 const start=row.indexOf(1),end=row.lastIndexOf(1)+1;
 if(start<0)throw Error('Missing contour at '+v.name+' row '+y);
 if(lo==null&&hi==null)return {edges:[start,end],basis:['edge','edge']};
 if(!Number.isFinite(lo)||!Number.isFinite(hi))throw Error('Invalid span');
 const edges=[Math.abs(lo),Math.abs(hi)];
 if(!(edges[0]>=0&&edges[0]<edges[1]&&edges[1]<=v.width))throw Error('Invalid span');
 const basis=[lo,hi].map((n,i)=>{
  if(n<0)return 'estimated';
  const edge=i?end:start;
  if(Math.abs(edge-n)>2)return 'picked';
  edges[i]=edge;
  return 'edge';
 });
 return {edges,basis};
}

// Measure the outer surfaces only. No re-centring, mask warping or
// per-view fitting. Include the new portrait and hardware geometry.
function outside({meshes}){
 const xyz=[],indices=[];
 for(const m of meshes){
  if(m.kind==='proxy')continue;
  const base=xyz.length;
  for(const p of m.vertices)xyz.push(...p);
  for(const tri of m.triangles)for(const i of tri)indices.push(base+3*i);
 }
 return {points:Float64Array.from(xyz),index:Int32Array.from(indices)};
}

// Keep two calibrated views out of the contour solve. These are
// diagnostics on the same sheets, not new, independent artwork.
export function fitConstruction(views,model){
 const training=Object.values(views).filter(v=>!heldOut.has(v.name)).map(v=>({...v}));
 const raw=outside(model);
 const rows=solveSurface(raw,training,{volume:coarse,steps:5,log:()=>{}});
 const move=coarse.displacement(coarse.readGrid(rows));
 const warp=p=>{
  const q=[];
  move(...p,q);
  return q;
 };
 // The side contours constrain the middle of the face more tightly
 // than the coarse outline fit. Leave that symmetric region intact.
 const warpHead=p=>{
  const q=warp(p);
  const t=Math.max(0,Math.min(1,(p[2]-40)/33,(1660-p[1])/32));
  return q.map((x,i)=>x+(p[i]-x)*t);
 };
 const fitted={meshes:model.meshes.map(m=>({...m,vertices:m.vertices.map(m.name==='Head'?warpHead:warp)})),
  guides:model.guides.map(g=>g.map(warp))};
 refineStance(fitted,training);
 const adjust=refineArms(fitted,training);
 for(const [i,m] of model.meshes.entries())if(m.kind==='hand'){
  const hand=fitted.meshes[i];
  const place=preserveDigits(m.vertices,hand.vertices,m.digits);
  // Track the actual digit paths through both stages. A better silhouette
  // can otherwise hide the fact that the fingers moved off their marks.
  hand.digits=m.digits.map(d=>({...d,path:d.path.map(mark=>{
   const xyz=place(mark.xyz,adjust(warp(mark.xyz)));
   const residual=Object.fromEntries(Object.entries(mark.marks).map(([k,p])=>[k,dist(project(views[k],xyz),p)]));
   const values=Object.values(residual);
   return {...mark,xyz,residual,rms:Math.sqrt(mean(values.map(x=>x*x))),max:Math.max(...values)};
  })}));
 }
 const refined=outside(fitted);
 const validation=Object.fromEntries(Object.values(views).map(v=>[v.name,{
  sections:['body-1','body-3','body-5'].includes(v.name),
  fit:training.some(t=>t.name===v.name),
  traced:silhouetteOverlap(v,raw.points,raw.index),
  overlap:silhouetteOverlap(v,refined.points,refined.index)
 }]));
 return {fitted,validation};
}

function reflectObliques(targets,viewWeights,weight){
 for(const v of targets.slice()){
  if(Math.abs(v.cos)<.1||Math.abs(v.sin)<.1)continue;
  const mask=v.mask.slice();
  for(let row=0;row<v.height;row++)mask.subarray(v.width*row,v.width*(row+1)).reverse();
  const name='opposite-'+v.name;
  targets.push({...v,mask,name,sin:-v.sin,center:v.width-v.center,rollSin:-v.rollSin});
  viewWeights[name]=weight;
 }
}

// The back yoke is a matched pattern above the elbows. Below it,
// use direct observations only, as one sleeve is rolled up.
// Blend the two fields smoothly and protect the centre front.
function refineArms(model,training){
 const targets=training.filter(v=>!v.name.startsWith('face'));
 const surface=outside(model);
 const viewWeights={'body-1':2,'body-6':2,'rear-1':2};
 function field(band){
  const rows=solveSurface(surface,targets,{volume:fine,band,steps:4,viewWeights,log:()=>{}});
  return fine.displacement(fine.readGrid(rows));
 }
 const arms=field([700,1250]);
 reflectObliques(targets,viewWeights,.48);
 const shoulders=field([1180,1400]);
 function adjust(p){
  const t=Math.min(1,(p[1]-660)/60,(1430-p[1])/58,(Math.abs(p[0])-120)/64);
  if(t<=0)return p;
  const a=[],b=[],mix=Math.max(0,Math.min(1,(p[1]-1180)/70));
  arms(...p,a);shoulders(...p,b);
  for(let i=0;i<3;i++)p[i]+=(a[i]+mix*(b[i]-a[i])-p[i])*t*t*(3-2*t);
  return p;
 }
 for(const m of model.meshes)for(const p of m.vertices)adjust(p);
 return adjust;
}

function refineStance(model,training){
 const targets=training.filter(v=>!v.name.startsWith('face'));
 const viewWeights={'body-1':3};
 // Use the nearly symmetric stance to constrain the second side of the
 // calf, with less influence than the original images. Exclude the
 // hands, asymmetric sleeves, and entire upper body from this solve.
 reflectObliques(targets,viewWeights,.48);
 const rows=solveSurface(outside(model),targets,{volume:fine,band:[-20,655],steps:5,viewWeights,log:()=>{}});
 const move=fine.displacement(fine.readGrid(rows));
 for(const m of model.meshes)for(const p of m.vertices){
  if(p[1]>720)continue;
  const q=[];
  move(...p,q);
  p[0]=q[0];p[2]=q[2];
  p[1]+=Math.min(1,Math.max(0,p[1]/22))*(q[1]-p[1]);
 }
}

export function section(front,side,[row,a,b,c,d]){
 const f=interval(front,row,a,b),s=interval(side,row,c,d);
 // For axis-aligned orthogonal views the two centres and diameters
 // couple only through perspective. Alternate those two depths.
 if(Math.abs(front.cos-1)>1e-6||Math.abs(side.sin)<.99999||front.rollSin||side.rollSin)
  throw Error('Sections require a front and profile');
 let x=0,z=0,width,depth;
 for(let k=0;k<6;k++){
  const u=f.edges.map(t=>(front.center-t+(t-front.width/2)*z/range)/front.scale);
  x=mean(u);width=Math.abs(u[0]-u[1]);
  const v=s.edges.map(t=>(t-side.center-(t-side.width/2)*x*side.sin/range)/(side.scale*side.sin));
  z=mean(v);depth=Math.abs(v[0]-v[1]);
 }
 const y=front.level-(row-front.height/2)*(1-z/range)/front.scale;
 return {row,front:f,side:s,profile:side.name,center:[x,y,z],width,depth};
}

export function measure(folder){
 const art=referenceSet(folder);
 const input=JSON.parse(readFileSync(join(folder,'construction.json')));
 const rig=JSON.parse(readFileSync(join(folder,'reference.json'))).camera;
 standingRig(fitCameras(rig,true));
 const views=Object.fromEntries(referenceViews(art,rig,folder).map(v=>[v.name,v]));
 const marks=input.landmarks.map(([name,pixels])=>locate(views,name,pixels,heldOut));
 const pieces=input.pieces.map(([name,kind,ease,rows])=>{
  const side=views[/^Left (sleeve|cuff|palm)/.test(name)?'body-5':'body-3'];
  const rings=rows.map(row=>section(views['body-1'],side,row));
  if(rings.some((r,i)=>i&&r.center[1]>=rings[i-1].center[1]))throw Error('Crossed sections '+name);
  return {name,kind,ease,rings};
 });
 fitStance(pieces,views,project,input.footwear);
 measureHands(pieces,views,input.hands,locate,heldOut);
 measureArms(pieces,views,input.arms,project);
 const get=name=>marks.find(m=>m.name===name).xyz;
 const point=(a,b)=>dist(get(a),get(b));
 const dimensions={
  'Crown to sole':pieces.find(p=>p.kind==='hair').rings[0].center[1]-pieces.find(p=>p.kind==='boot').last.ground,
  'Pupil spacing':point('Right pupil','Left pupil'),
  'Zipper length':point('Zipper pull','Zipper foot'),
  'Pocket stud spacing':point('Right pocket stud','Left pocket stud'),
  'Cuff edge to wristband':point('Right cuff lower edge','Right band centre')
 };
 const profile=measureProfile(views,marks,input.profile);
 return {role:art.role,dimensions,marks,pieces,views,profile,jacket:input.jacket,
  sources:Object.fromEntries(art.images.map(im=>[im.name,im.hash]))};
}
