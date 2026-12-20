import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {auditBody} from './cast-stance-audit.mjs';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {medicArt} from './medic-measure.mjs';
import {medicCut,neckPlane} from './medic-skin.mjs';
import {crown,landmarks,rounded,sides} from './medic-stance.mjs';

const hash=x=>digest(JSON.stringify(x));
const surface=mesh=>hash([mesh.vertices,mesh.triangles]);
const round=x=>+x.toFixed(3);
export function medicHead(fit,site){
 const page=readFileSync(join(site,'index.html'),'utf8');
 const archived=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/medic-portrait-03.json',import.meta.url)));
 if(digest(page)!==archived.page)throw Error('Expected the archived medic 03 portrait');
 for(const [file,proof] of Object.entries(archived.sources))
  if(digest(readFileSync(join(medicArt,file)))!==proof)throw Error('Changed '+file);
 const {model}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 // Three additional boundary samples in 03 coincide with a donor
 // vertex once exported to 0.001 mm. Collapse only those duplicates,
 // omitting the four triangles of zero area they leave on the cut.
 const vertices=[],triangles=[],index=new Map();
 const map=model[0].vertices.map(p=>{
  const key=p.join();
  if(index.has(key)&&p[1]!==neckPlane)throw Error('Duplicate above neck');
  if(!index.has(key))index.set(key,vertices.push(p)-1);
  return index.get(key);
 });
 for(const tri of model[0].triangles){
  const t=tri.map(i=>map[i]);
  if(new Set(t).size===3)triangles.push(t);
 }
 const cut=surface({vertices,triangles});
 const seam={coincident:model[0].vertices.length-vertices.length,collapsed:model[0].triangles.length-triangles.length};
 for(const mesh of [fit.skin,fit.baseline]){
  if(surface(rounded(medicCut(mesh)))!==cut)throw Error('Portrait boundary changed');
  if(hash(model[0].eyes)!==hash(mesh.eyes))throw Error('Eyes moved');
 }
 const geometry=hash(model);
 const highest=model.reduce((h,m)=>m.vertices.reduce((a,p)=>Math.max(a,p[1]),h),0);
 if(geometry!==archived.geometry||highest!==crown)throw Error('Head geometry changed');
 return {model,proof:{page:archived.page,study:archived.study,geometry,cut,seam,cutMm:neckPlane,crownMm:highest,
  nominalMm:fit.data.meta.height,scaleToNominal:fit.data.meta.height/crown,
  fibres:model.filter(m=>m.fibre).length,sources:archived.sources}};
}

function topology(mesh){
 const n=mesh.vertices.length,links=mesh.vertices.map(()=>new Set());
 for(const t of mesh.triangles)for(let i=0;i<3;i++){
  const a=t[i],b=t[(i+1)%3];
  if(a===b||links[a].has(b))throw Error('Degenerate or duplicated edge');
  links[a].add(b);
 }
 const connected=new Set([0]);
 let e=0;
 for(const i of connected)for(const j of links[i]){
  if(!links[j].has(i))throw Error('Boundary opening at '+i);
  connected.add(j);e++;
 }
 if(connected.size!==n)throw Error('Disconnected vertices');
 return {vertices:n,edges:e/2,triangles:mesh.triangles.length,euler:n-e/2+mesh.triangles.length};
}

function bounds(points){
 if(!points.length)throw Error('Empty measurement');
 return points[0].map((_,axis)=>{
  const x=points.map(p=>p[axis]);
  return [round(Math.min(...x)),round(Math.max(...x))];
 });
}
const region=(skin,tag,ceiling)=>skin.vertices.filter((p,i)=>p[1]<ceiling&&skin.areas[i]===tag);

// Probe both directions in Z through the rounded hand. A point is
// internal only with an odd crossing count in both directions.
// Distance along the ray is a diagnostic, not Euclidean clearance.
function probe([x,y,z],faces){
 let front=0,back=0,gap=Infinity;
 for(const [a,b,c] of faces){
  if(x<Math.min(a[0],b[0],c[0])||x>Math.max(a[0],b[0],c[0])||
     y<Math.min(a[1],b[1],c[1])||y>Math.max(a[1],b[1],c[1]))continue;
  const u=b[0]-a[0],v=b[1]-a[1],i=c[0]-a[0],j=c[1]-a[1],det=u*j-v*i;
  if(!det)continue;
  const p=((x-a[0])*j-(y-a[1])*i)/det,q=(u*(y-a[1])-v*(x-a[0]))/det;
  if(p<0||q<0||p+q>1)continue;
  const d=a[2]+p*(b[2]-a[2])+q*(c[2]-a[2])-z;
  if(d<0)back++;else front++;
  gap=Math.min(gap,Math.abs(d));
 }
 return {inside:front%2===1&&back%2===1,gap:round(gap)};
}
function fingerEvidence(mesh,joints){
 const out={};
 for(const side of sides){
  const faces=mesh.triangles.filter(t=>t.some(i=>mesh.areas[i]===side[0]+'arm'&&mesh.vertices[i][1]<1000))
   .map(t=>t.map(i=>mesh.vertices[i]));
  const check=p=>probe(p,faces);
  const wrist=joints[side+'-wrist'].rest;
  const hand=out[side]={wrist:check(wrist),fingers:{}};
  for(const [key,chain] of Object.entries(mesh.digits))if(key.startsWith(side)){
   const lengths=[],samples=[];
   for(const [i,p] of chain.entries()){
    samples.push(check(p));
    if(!i)continue;
    const d=chain[i-1].map((x,k)=>x-p[k]);
    lengths.push(round(Math.hypot(...d)));
    for(const t of [.25,.5,.75])samples.push(check(p.map((x,k)=>x+d[k]*t)));
   }
   hand.fingers[key.slice(side.length+1)]={lengthsMm:lengths,samples:samples.length,
    outside:samples.filter(s=>!s.inside).length,minZGapMm:Math.min(...samples.map(s=>s.gap))};
  }
 }
 return out;
}
function nearHand(v,mesh,joints){
 const [side,cuff,paintedBottom]=v.name==='rear-1'?['right',[435,665],781]:['left',[103,668],788];
 const projectedWrist=project(v,joints[side+'-wrist'].rest).map(round);
 const projectedBottom=bounds(region(mesh,side[0]+'arm',865).map(p=>project(v,p)))[1][1];
 return {side,cuff,projectedWrist,paintedBottom,projectedBottom,bottomError:round(projectedBottom-paintedBottom)};
}

export function auditMedicStance(fit,proof){
 const report=auditBody(fit,proof,{actor:'Slate medic',revision:4,cut:neckPlane,rearCheck:nearHand});
 const {skin,joints,views}=fit;
 report.surface.topology=topology(skin);
 report.surface.geometry=surface(skin);
 report.restMm=Object.fromEntries(Object.entries(joints).filter(([id])=>!id.startsWith('face-'))
  .map(([id,p])=>[id,p.rest.map(round)]));
 report.hands={initial:fingerEvidence(fit.baseline,fit.baseJoints),current:fingerEvidence(skin,joints)};
 report.feet={};
 for(const [i,side] of sides.entries()){
  const foot=region(skin,side[0]+'leg',137);
  const heel=foot.filter(p=>p[2]<-64),front=foot.filter(p=>p[2]>50);
  report.feet[side]={boundsMm:bounds(foot),heelGapMm:bounds(heel)[1][0],forefootGapMm:bounds(front)[1][0]};
  for(const [id,v] of Object.entries(views)){
   const row=report.views[id],marks=landmarks[id],painted=marks[2+i];
   const range=pts=>bounds(pts.map(p=>project(v,p)));
   const gap=pts=>painted===null?null:round(painted-range(pts)[1][1]);
   (row.feet??={})[side]={bounds:range(foot),painted,gap:gap(foot),heelGap:gap(heel),forefootGap:gap(front)};
   const pupil=marks[4+i];
   if(!pupil)continue;
   const [x,y,z]=skin.eyes[i];
   const pole=project(v,[x,y,z+16]).map(round);
   (row.headCheck??={})[side]={pupil,pole,offset:pole.map((q,k)=>round(q-pupil[k]))};
  }
 }
 return report;
}
