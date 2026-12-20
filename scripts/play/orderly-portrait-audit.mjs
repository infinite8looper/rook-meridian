// Run on an unserved, freshly exported portrait. Read evaluated geometry
// from its JSON block and check the embedded shaders before comparing it.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {portraitAudit} from './cast-portrait-audit.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {crossings} from './cast-crossings.mjs';
import {depthField,radialField} from './cast-strands.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {orderlyArt} from './orderly-measure.mjs';
import {orderlyColors,orderlyFinish,orderlyHelpers,orderlyMaps} from './orderly-pigment.mjs';
import {skull,radii} from './orderly-hair.mjs';

const details=[
 ['Eyes and brows',1,'gaze',154,128,219,92],
 ['Lips and goatee',1,'jaw',170,225,185,166],
 ['Cheek and ear',2,'ear',78,149,175,151],
 ['Right eyelids',3,'gaze',311,128,116,97],
 ['Crown',4,'full',122,3,276,182],
 ['Temple',5,'ear',142,11,237,148],
 ['Left ear',5,'ear',244,130,132,177],
 ['Jaw and cheek',6,'jaw',87,202,227,184]
];
const round=n=>+n.toFixed(4);
export function orderlyStructure(model){
 const head=model[0];
 const radius=radialField(head,skull,radii),front=depthField(head);
 const sides=[1,-1].map(k=>depthField({vertices:head.vertices.map(([x,y,z])=>[z,y,k*x]),triangles:head.triangles}));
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
  const lateral=m.name.startsWith('Rasp ');
  const group=lateral?'cheek':m.kind;
  const s=roots[group]??={count:0,vertices:0,external:0,min:Infinity,max:-Infinity};
  s.count++;
  // Signed depth on each of three rounded root vertices. Direction
  // depends on whether the root was traced from scalp, side or front.
  for(const p of m.vertices.slice(0,3)){
   const n=p.map((v,j)=>(v-skull[j])/radii[j]);
   const d=group==='coil'||group==='silver'?(radius(n)-1)*Math.hypot(...n.map((v,j)=>v*radii[j])):
    lateral?sides[p[0]>0?0:1](p[2],p[1])-Math.abs(p[0]):front(p[0],p[1])-p[2];
   if(!Number.isFinite(d))throw Error('Invalid root depth '+m.name);
   if(d<=0)s.external++;
   s.vertices++;
   s.min=Math.min(round(d),s.min);s.max=Math.max(round(d),s.max);
  }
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
export function orderlyFrame({model,views},sheets,cam,scale,turn=false){
 const w=512*scale,h=386*scale,{sin:S,cos:C}=cam;
 const show=p=>{
  const [x,y]=project(cam,p);
  return [x*scale,y*scale,p[0]*S+p[2]*C];
 };
 const eyes=[0,0],hair=[0,0],face=[0,0],area=scale*scale;
 let border=0,gaps=0;
 const raw=shadeConstruction(model,show,orderlyColors,w,h,S,C,(meshes,pixels,ids,xyz,depth,W,H)=>{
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
   if(m.kind==='coil'||m.kind==='silver'||m.kind==='wool')hair[m.kind==='wool'?1:0]+=1/area;
  }
  orderlyFinish(meshes,pixels,ids,xyz,depth,W,H,sheets,views,true,S,C);
 });
 return {raw,w,h,stats:{eyes,hair,face,border,...(turn?{gaps}:{}),rgba:digest(Buffer.from(raw))}};
}
// Check the physical surface after fitting, not just the target residuals.
// Use matching donor indices and each study's own registered cameras.
export function orderlyBare({views,detections,model}){
 const [head,right,left]=model;
 const out={};
 for(const n of [1,2,3,5,6]){
  const id='face-'+n,v=views[id],obs=detections[id];
  const show=p=>[...project(v,p),p[0]*v.sin+p[2]*v.cos];
  const row=out[id]={};
  if(n===3||n===5){
   const image=shadeConstruction([head,right,left],show,{...orderlyColors,body:'#858585'},
    v.width,v.height,v.sin,v.cos);
   const misses=[];
   for(let y=145;y<=335;y++){
    const spans=intervals(obs.contours,y+.5);
    const r=n===3;
    let x=r?511:0;
    while(x>=0&&x<512&&!image[4*(y*512+x)+3])x+=r?-1:1;
    if(x<0||x>=512)throw Error('Missing profile '+id+' at '+y);
    misses.push(Math.abs(r?x+1-spans.at(-1)[1]:x-spans[0][0]));
   }
   row.profilePx=round(misses.reduce((a,b)=>a+b,0)/misses.length);
   row.tipPx=round(Math.max(...misses.slice(230-145,256-145)));
   row.worstPx=round(Math.max(...misses));
   continue;
  }
  const errors={};
  for(const [index,key] of [[294,1],[291,4],[164,5],[135,6],[136,168],[237,151],
   [455,0],[468,13],[496,17],[732,152],[5211,175],[5162,199],[578,61],[null,468],[null,473]]){
   const p=index===null?(key===468?right:left).vertices[0]:head.vertices[head.anchors?.[index]??index];
   const [x,y]=project(v,p),[a,b]=obs.face[key];
   errors[key]=round(Math.hypot(x-a,y-b));
  }
  const values=Object.values(errors);
  row.meanPx=round(values.reduce((a,b)=>a+b,0)/values.length);
  row.picksPx=errors;
 }
 return out;
}

export function orderlyMasks(maps){
 const overlaps={};
 for(const [k,indices] of Object.entries({front:[1],lip:[1],throat:[1],sides:[3,5],ears:[3,5],noseWing:[3,5],
  neck:[3,5],nape:[4],iris:[1],beard:[1],brow:[1]})){
  for(const [j,n] of indices.entries()){
   const m=Array.isArray(maps[k])?maps[k][j]:maps[k];
   const others=[maps.scalp[n-1]];
   if(n===1)others.push(maps.iris,maps.beard,maps.brow,maps.lip);
   overlaps[k+n]=m.distance.reduce((sum,d,i)=>sum+(!d&&others.some(o=>o!==m&&!o.distance[i])),0);
  }
 }
 return overlaps;
}
export function orderlyChecks(site,frame){
 const html=readFileSync(join(site,'index.html'),'utf8');
 const data=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const {views,joints,model}=data;
 const sheets=readShirtArt(site,['face']);
 const maps=sheets.orderly=orderlyMaps(sheets.face,views);
 const swatches=Object.fromEntries(Object.entries(maps).map(([name,x])=>
  [name,Array.isArray(x)?x.map(m=>m.count):x.count]));
 const structure=orderlyStructure(model),cameras={},rotations={};
 for(const [id,view] of Object.entries(views)){
  const shot=orderlyFrame(data,sheets,view,2);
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
  const shot=orderlyFrame(data,sheets,v,1,true);
  rotations[yaw]=shot.stats;
  frame?.(yaw,shot);
 }
 return {geometry:digest(JSON.stringify(model)),structure,swatches,cameras,rotations,
  materialConflicts:orderlyMasks(maps),bare:orderlyBare(data)};
}
export function auditOrderly(site,baseline){
 const report=portraitAudit(site,baseline,true,{actor:'orderly',title:'Arrivals orderly',
  finish:orderlyFinish,helpers:orderlyHelpers,details});
 const sources={};
 for(const f of ['body.png','face.png','rear.png','reference.json','detections.json']){
  sources[f]=digest(readFileSync(join(orderlyArt,f)));
  if(f.endsWith('.png')&&digest(readFileSync(join(site,f)))!==sources[f])throw Error('Source changed '+f);
 }
 const path=join(site,'check.html');
 const page=readFileSync(path,'utf8').replace('No loose locks','Without facial hair');
 writeFileSync(path,page);
 const comparison=digest(readFileSync(join(site,'check.html')));
 const prior=JSON.parse(readFileSync(join(baseline,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 return {...report,comparison,sources,galleryBare:orderlyBare(prior),...orderlyChecks(site)};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [site,baseline,out]=process.argv.slice(2);
 if(!out||existsSync(out))throw Error('Expected NEW_SITE BASELINE NEW_JSON');
 writeFileSync(out,JSON.stringify(auditOrderly(site,baseline),null,2)+'\n',{flag:'wx'});
}
