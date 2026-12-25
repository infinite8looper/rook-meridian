// Run on an unserved, freshly exported portrait. Read evaluated geometry
// from its JSON block and check the embedded shaders before comparing it.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {portraitAudit} from './cast-portrait-audit.mjs';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {crossings} from './cast-crossings.mjs';
import {depthField,radialField} from './cast-strands.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {lookoutArt} from './lookout-measure.mjs';
import {lookoutColors,lookoutFinish,lookoutHelpers,lookoutMaps} from './lookout-pigment.mjs';
import {skull,radii} from './lookout-hair.mjs';

const details=[
 ['Eyes and brows',1,'gaze',178,144,191,83],
 ['Nose and lips',1,'jaw',205,224,142,123],
 ['Cheek and ear',2,'ear',129,142,177,141],
 ['Right eyelids',3,'gaze',282,115,161,133],
 ['Nape',4,'full',126,201,254,140],
 ['Part and temple',5,'ear',112,18,221,185],
 ['Left ear',5,'ear',200,137,144,146],
 ['Jaw and cheek',6,'jaw',100,200,202,150]
];
const round=n=>+n.toFixed(4);
export function lookoutStructure(model){
 const head=model[0];
 const radius=radialField(head,skull,radii),front=depthField(head);
 const roots={},controls={};
 let low=Infinity,high=-Infinity;
 for(const m of model){
  const name=m.control||m.layer;
  controls[name]=(controls[name]||0)+1;
  for(const p of m.vertices){
   if(!p.every(Number.isFinite))throw Error('Invalid vertex in '+m.name);
   low=Math.min(low,p[1]);high=Math.max(high,p[1]);
  }
  if(!m.fibre)continue;
  // Test centre of the first triangular section in the same direction
  // that generated the root. These are signed depth checks only.
  const p=[0,1,2].map(j=>m.vertices.slice(0,3).reduce((s,v)=>s+v[j],0)/3);
  const group=m.name.startsWith('Sweep')?'sweep':m.kind;
  const n=p.map((v,j)=>(v-skull[j])/radii[j]);
  const d=group==='wave'?(radius(n)-1)*Math.hypot(...n.map((v,j)=>v*radii[j])):front(p[0],p[1])-p[2];
  if(!Number.isFinite(d))throw Error('Invalid root depth '+m.name);
  const s=roots[group]??={count:0,external:0,min:Infinity,max:-Infinity};
  s.count++;
  if(d<=0)s.external++;
  s.min=Math.min(round(d),s.min);s.max=Math.max(round(d),s.max);
 }
 const {count,hits}=crossings(head,()=>true,()=>true);
 return {controls,range:[low,high],roots,head:{triangles:count,strictCrossings:hits.length}};
}

function markSummary(joints,id){
 const list=Object.values(joints).filter(j=>j.marks[id]);
 if(!list.length)return null;
 const values=list.map(j=>j.residual[id]);
 return {count:list.length,used:list.filter(j=>j.used.includes(id)).length,
  meanPx:round(values.reduce((a,b)=>a+b)/values.length),maxPx:round(Math.max(...values))};
}

// The normal coverage test intentionally ignores the neck opening.
// Keep the reference cameras and the rotation around the optical axis
// separate. A fixed inner rectangle applies only to the latter.
export function lookoutFrame({model,views},sheets,cam,scale,turn=false){
 const w=512*scale,h=386*scale,{sin:S,cos:C}=cam;
 const show=p=>{
  const [x,y]=project(cam,p);
  return [x*scale,y*scale,p[0]*S+p[2]*C];
 };
 const eyes=[0,0],hair=[0,0],face=[0,0],area=scale*scale;
 let border=0,gaps=0;
 const raw=shadeConstruction(model,show,lookoutColors,w,h,S,C,(meshes,pixels,ids,xyz,depth,W,H)=>{
  for(let i=0;i<depth.length;i++){
   const x=i%W,y=Math.floor(i/W);
   if(!depth[i]){
    if(turn&&x>=204*scale&&x<308*scale&&y>=100*scale&&y<305*scale)gaps++;
    continue;
   }
   const m=meshes[ids[i]];
   if(x===0||x===W-1||!y)border++;
   if(m.kind==='eye')eyes[m.center[0]>0?0:1]+=1/area;
   if(m.kind==='skin')face[y<210*scale?0:1]+=1/area;
   if(m.kind==='wave'||m.kind==='roots')hair[m.kind==='wave'?0:1]+=1/area;
  }
  lookoutFinish(meshes,pixels,ids,xyz,depth,W,H,sheets,views,true,S,C);
 });
 return {raw,w,h,stats:{eyes,hair,face,border,...(turn?{gaps}:{}),rgba:digest(Buffer.from(raw))}};
}
export function lookoutChecks(site,frame){
 const html=readFileSync(join(site,'index.html'),'utf8');
 const data=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const {views,joints,model}=data;
 const sheets=readShirtArt(site,['face']);
 const maps=sheets.lookout=lookoutMaps(sheets.face,views);
 const swatches=Object.fromEntries(Object.entries(maps).map(([name,x])=>
  [name,Array.isArray(x)?x.map(m=>m.count):x.count]));
 const structure=lookoutStructure(model),cameras={},rotations={};
 for(const [id,view] of Object.entries(views)){
  const shot=lookoutFrame(data,sheets,view,2);
  // The triangulated points constrain a solve. Check the actual front
  // poles of the two rounded eye meshes as a separate measurement.
  const globeErrorPx=model.filter(m=>m.kind==='eye').map(m=>{
   const obs=joints[m.center[0]>0?'face-468':'face-473'].marks[id];
   if(!obs)return null;
   const [u,v]=project(view,m.vertices[0]);
   return round(Math.hypot(u-obs[0],v-obs[1]));
  });
  cameras[id]={settings:view.camera,landmarks:markSummary(joints,id),globeErrorPx,...shot.stats};
  frame?.(id,shot);
 }
 for(let yaw=0;yaw<360;yaw+=15){
  const angle=yaw*Math.PI/180;
  const v={...views['face-1'],center:256,rollCos:1,rollSin:0,cos:Math.cos(angle),sin:Math.sin(angle)};
  const shot=lookoutFrame(data,sheets,v,1,true);
  rotations[yaw]=shot.stats;
  frame?.(yaw,shot);
 }
 return {geometry:digest(JSON.stringify(model)),structure,swatches,cameras,rotations};
}
export function auditLookout(site,baseline){
 const report=portraitAudit(site,baseline,true,{actor:'lookout',title:'Lantern lookout',
  finish:lookoutFinish,helpers:lookoutHelpers,details});
 const sources={};
 for(const f of ['body.png','face.png','rear.png','reference.json','detections.json']){
  sources[f]=digest(readFileSync(join(lookoutArt,f)));
  if(f.endsWith('.png')&&digest(readFileSync(join(site,f)))!==sources[f])throw Error('Source changed '+f);
 }
 const comparison=digest(readFileSync(join(site,'check.html')));
 return {...report,comparison,sources,...lookoutChecks(site)};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [site,baseline,out]=process.argv.slice(2);
 if(!out||existsSync(out))throw Error('Expected NEW_SITE BASELINE NEW_JSON');
 writeFileSync(out,JSON.stringify(auditLookout(site,baseline),null,2)+'\n',{flag:'wx'});
}
