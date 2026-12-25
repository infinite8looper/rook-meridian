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
import {medicArt} from './medic-measure.mjs';
import {medicColors,medicFinish,medicHelpers,medicMaps} from './medic-pigment.mjs';
import {skull,radii} from './medic-hair.mjs';

const details=[
 ['Freckles and eyes',1,'gaze',148,125,219,124],
 ['Lips and chin',1,'jaw',166,220,186,151],
 ['Right helix',2,'ear',98,131,154,152],
 ['Nose and lashes',3,'gaze',292,137,174,137],
 ['Bun',4,'full',110,116,296,239],
 ['Braid crossing',5,'full',169,0,267,177],
 ['Left helix',5,'ear',247,146,139,149],
 ['Left cheek',6,'jaw',114,207,223,151]
];
const round=n=>+n.toFixed(4);
export function medicStructure(model){
 const head=model[0];
 const radius=radialField(head,skull,radii),front=depthField(head);
 const bundles=new Map(model.filter(m=>m.kind==='weave').map(m=>[m.name,m]));
 const rooted={};
 for(const m of bundles.values()){
  const anchor=model.find(p=>p.kind===m.anchor);
  const offset=anchor.vertices.length;
  const joined={vertices:anchor.vertices.concat(m.vertices),triangles:anchor.triangles.concat(m.triangles.map(t=>t.map(k=>k+offset)))};
  rooted[m.name]=crossings(joined,()=>true,(a,b)=>(a.t[0]<offset)!==(b.t[0]<offset)).hits.length;
 }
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
  const group=m.onBundle?'filament':m.kind;
  if(m.onBundle&&!bundles.has(m.onBundle))throw Error('Missing braid '+m.name);
  const s=roots[group]??={count:0,vertices:0,external:0,min:Infinity,max:-Infinity};
  s.count++;
  // Front and radial checks follow the root placement in the build.
  // Braid filaments start at 72% of a specific 14-sided section.
  for(const p of m.vertices.slice(0,3)){
   let d;
   if(m.onBundle){
    const mesh=bundles.get(m.onBundle),a=m.mount*14;
    const ring=mesh.vertices.slice(a,a+14);
    const centre=p.map((_,k)=>ring.reduce((t,q)=>t+q[k],0)/14);
    const distance=q=>Math.hypot(...q.map((v,k)=>v-centre[k]));
    d=Math.min(...ring.map(distance))*Math.cos(Math.PI/14)-distance(p);
   }else if(m.control==='brows')d=front(p[0],p[1])-p[2];
   else{
    const n=p.map((v,j)=>(v-skull[j])/radii[j]);
    d=(radius(n)-1)*Math.hypot(...n.map((v,j)=>v*radii[j]));
   }
   if(!Number.isFinite(d))throw Error('Invalid root depth '+m.name);
   if(d<=0)s.external++;
   s.vertices++;
   s.min=Math.min(round(d),s.min);s.max=Math.max(round(d),s.max);
  }
 }
 const {count,hits}=crossings(head,()=>true,()=>true);
 return {controls,rooted,range:[low,high],roots,head:{triangles:count,strictCrossings:hits.length}};
}

function markSummary(joints,id){
 const list=Object.values(joints).filter(j=>j.marks[id]);
 if(!list.length)return null;
 const values=list.map(j=>j.residual[id]);
 return {count:list.length,used:list.filter(j=>j.used.includes(id)).length,
  meanPx:round(values.reduce((a,b)=>a+b)/values.length),maxPx:round(Math.max(...values))};
}

// The turn coverage test intentionally ignores the neck opening.
// Keep the reference cameras and the rotation around the optical axis
// separate. A fixed inner rectangle applies only to the latter.
export function medicFrame({model,views},sheets,cam,scale,turn=false){
 const w=512*scale,h=386*scale,{sin:S,cos:C}=cam;
 const show=p=>{
  const [x,y]=project(cam,p);
  return [x*scale,y*scale,p[0]*S+p[2]*C];
 };
 const eyes=[0,0],hair=[0,0],face=[0,0],area=scale*scale;
 let border=0,gaps=0;
 const raw=shadeConstruction(model,show,medicColors,w,h,S,C,(meshes,pixels,ids,xyz,depth,W,H)=>{
  for(let i=0;i<depth.length;i++){
   const x=i%W,y=Math.floor(i/W);
   if(!depth[i]){
    if(turn&&x>=213*scale&&x<299*scale&&y>=103*scale&&y<304*scale)gaps++;
    continue;
   }
   const m=meshes[ids[i]];
   if(x===0||x===W-1||!y)border++;
   if(m.kind==='eye')eyes[m.center[0]>0?0:1]+=1/area;
   if(m.kind==='skin')face[y<210*scale?0:1]+=1/area;
   if(m.layer==='hair'&&m.control!=='brows')hair[m.control==='mass'?1:0]+=1/area;
  }
  medicFinish(meshes,pixels,ids,xyz,depth,W,H,sheets,views,true,S,C);
 });
 return {raw,w,h,stats:{eyes,hair,face,border,...(turn?{gaps}:{}),rgba:digest(Buffer.from(raw))}};
}
// Check the physical surface after fitting, not just the target residuals.
// Use matching donor indices and each study's own registered cameras.
export function medicBare({views,detections,model}){
 const [head,right,left]=model;
 const out={};
 for(const n of [1,2,3,5,6]){
  const id='face-'+n,v=views[id],obs=detections[id];
  const show=p=>[...project(v,p),p[0]*v.sin+p[2]*v.cos];
  const row=out[id]={};
  if(n===3||n===5){
   const image=shadeConstruction([head,right,left],show,{...medicColors,body:'#858585'},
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

export function medicMasks(maps){
 const overlaps={};
 for(const [k,indices] of Object.entries({front:[1],mouth:[1],neck:[1],cheek:[3,5],ears:[3,5],nose:[3,5],
  neckSide:[3,5],nape:[4],iris:[1],brows:[1],angleCheek:[2,6],rim:[1],backRim:[4]})){
  for(const [j,n] of indices.entries()){
   const m=Array.isArray(maps[k])?maps[k][j]:maps[k];
   const others=[maps.scalp[n-1]];
   if(n===1)others.push(maps.iris,maps.brows,maps.mouth);
   overlaps[k+n]=m.distance.reduce((sum,d,i)=>sum+(!d&&others.some(o=>o!==m&&!o.distance[i])),0);
  }
 }
 return overlaps;
}
export function medicChecks(site,frame){
 const html=readFileSync(join(site,'index.html'),'utf8');
 const data=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const {views,joints,model}=data;
 const sheets=readShirtArt(site,['face']);
 const maps=sheets.medic=medicMaps(sheets.face,views);
 const swatches=Object.fromEntries(Object.entries(maps).map(([name,x])=>
  [name,Array.isArray(x)?x.map(m=>m.count):x.count]));
 const structure=medicStructure(model),cameras={},rotations={};
 for(const [id,view] of Object.entries(views)){
  const shot=medicFrame(data,sheets,view,2);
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
  const shot=medicFrame(data,sheets,v,1,true);
  rotations[yaw]=shot.stats;
  frame?.(yaw,shot);
 }
 return {geometry:digest(JSON.stringify(model)),structure,swatches,cameras,rotations,
  materialConflicts:medicMasks(maps),bare:medicBare(data)};
}
export function auditMedic(site,baseline){
 const report=portraitAudit(site,baseline,true,{actor:'medic',title:'Slate medic',
  finish:medicFinish,helpers:medicHelpers,details});
 const sources={};
 for(const f of ['body.png','face.png','rear.png','reference.json','detections.json']){
  sources[f]=digest(readFileSync(join(medicArt,f)));
  if(f.endsWith('.png')&&digest(readFileSync(join(site,f)))!==sources[f])throw Error('Source changed '+f);
 }
 const path=join(site,'check.html');
 const page=readFileSync(path,'utf8').replace('No loose locks','Without loose strands');
 writeFileSync(path,page);
 const comparison=digest(readFileSync(join(site,'check.html')));
 const prior=JSON.parse(readFileSync(join(baseline,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 return {...report,comparison,sources,galleryBare:medicBare(prior),...medicChecks(site)};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [site,baseline,out]=process.argv.slice(2);
 if(!out||existsSync(out))throw Error('Expected NEW_SITE BASELINE NEW_JSON');
 writeFileSync(out,JSON.stringify(auditMedic(site,baseline),null,2)+'\n',{flag:'wx'});
}
