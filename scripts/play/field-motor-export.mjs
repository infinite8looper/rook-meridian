// Pack Mara Senet 07 and Nell Ives for the Golden Anchor ground scenes.
// Nell wears the reviewed porter 08 figure in the dig crew's slate drill.
// Every colour comes from the standing study's own material passes.
import {readStanding} from './senet-standing-audit.mjs';
import {senetDisplay,finishStanding} from './review-senet-standing.mjs';
import {shirtMaterials} from './senet-shirt-audit.mjs';
import {loadStanding} from './porter-standing-audit.mjs';
import {porterStandingFinish} from './porter-standing.mjs';

function senetGroup({kind,layer,control,name}){
 if(layer==='base')return {skin:'skin',palm:'hand',nail:'nail',eye:'eyes',throat:'mouth'}[kind];
 if(layer==='hair')return {brows:'brows',mass:'cap',hair:'hair',ends:'wisps',coils:'locks'}[control];
 if(layer==='shirt')return kind==='lining'&&!/collar/i.test(name)?'lining':'coat';
 if(layer==='harness')return 'equipment';
 if(layer==='trousers'||layer==='boots')return layer;
}
function nellGroup({kind,layer,control}){
 if(kind==='form')return null;
 if(layer==='base')return {skin:'skin',mouth:'mouth',eye:'eyes'}[kind];
 if(layer==='hands')return kind;
 if(layer==='hair')return {brows:'brows',mass:'cap',hair:'hair',ends:'wisps'}[control];
 if(kind==='lining'||kind==='underside'||kind==='badge'||kind==='cross')return 'lining';
 return layer;
}
// Trousers, shirt and trim keep their sampled folds and stitching. Only
// the dye changes, so a worn seam stays lighter than the cloth beside it.
const dyes={coat:[104,103,101],olive:[70,70,70],side:[78,77,76],trousers:[92,83,73]};
function dye(rgb,target,middle){
 const light=(.3*rgb[0]+.59*rgb[1]+.11*rgb[2])/middle;
 return target.map(v=>Math.min(255,v*light));
}

// Cut the shirt just below the armpits. Each sleeve is then a separate tube,
// even where a loose panel hangs farther out than the wrist beside it.
function sleeves(m,cut){
 const root=Int32Array.from(m.vertices,(_,i)=>i),parts=new Map(),cells=new Map(),size=12;
 const find=i=>{while(root[i]!==i)i=root[i]=root[root[i]];return i};
 const low=m.triangles.filter(t=>t.every(k=>m.vertices[k][1]<cut));
 for(const t of low){root[find(t[1])]=find(t[0]);root[find(t[2])]=find(t[0])}
 for(const t of low)for(const i of t){
  const k=find(i),part=parts.get(k)||{n:0,x:0};part.n++;part.x+=m.vertices[i][0];parts.set(k,part);
 }
 const arm=i=>{const {x,n}=parts.get(find(i));return Math.abs(x/n)>140};
 const arms=new Set([...parts].filter(([k])=>arm(k)).map(([k])=>Math.sign(parts.get(k).x)));
 if(arms.size!==2)throw Error('Sleeves are still joined below '+cut);
 for(const i of new Set(low.flat())){
  const p=m.vertices[i],key=p.map(v=>Math.floor(v/size)).join();
  if(!cells.has(key))cells.set(key,[]);
  cells.get(key).push([p,arm(i)]);
 }
 // Trim follows the nearest cloth. It includes cuffs, side panels and seams.
 return p=>{
  const [x,y,z]=p.map(v=>Math.floor(v/size));let best=Infinity,sleeve=null;
  for(let r=1;r<5&&sleeve===null;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++)
   for(const [q,arm] of cells.get([x+i,y+j,z+k].join())||[]){
    const d=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;if(d<best){best=d;sleeve=arm}
   }
  return sleeve;
 };
}

export function exportField(site,emit,role,sample,legs){
 const senet=role==='senet';
 let study,meshes,finish,group;
 if(senet){
  const data=readStanding(site);
  const colors=Object.fromEntries(Object.entries(data.palette));
  study={...data,colors,sheets:shirtMaterials(['body','rear','face'])};
  meshes=senetDisplay(data.model)(()=>true,()=>[1,1],2,2,false);
  // The portrait pass takes the camera's sine and cosine last.
  finish=(...args)=>finishStanding(...args.slice(0,12));
  group=senetGroup;
 }else{
  study=loadStanding(site);
  meshes=study.display(()=>true,()=>[1,1],2,2);
  finish=porterStandingFinish;group=nellGroup;
 }
 // The swept foundation already carries the mass of the hair. Keep whole
 // strands at an even stride over it instead of thinning every one.
 const count={},stride=senet?{hair:6,ends:2,coils:1}:{hair:26,ends:9};
 meshes=meshes.filter(m=>{
  const every=m.layer==='hair'&&stride[m.control];
  if(!every)return true;
  count[m.control]=(count[m.control]||0)+1;
  return count[m.control]%every===0;
 }).filter(m=>{
  // The loose curls over her cheek need the portrait's soft edge. At this
  // distance they read as cracks in the skin, so leave the face clear.
  if(!senet||m.layer!=='hair'||!['ends','hair','coils'].includes(m.control))return true;
  return !m.vertices.some(([x,y,z])=>Math.abs(x)<70&&y<1560&&z>45);
 });
 const {parts,pixels:p}=sample(study,meshes,finish,group);
 const cut=senet?1180:1240,coats=parts.filter(p=>p.label==='coat').map(p=>p.m);
 const onArm=sleeves(coats.reduce((a,b)=>b.triangles.length>a.triangles.length?b:a),cut);
 for(const {m,label,base} of parts){
  if(label==='lining')continue;
  const leg=label==='trousers'?legs(m):null;
  const tint=!senet&&(label==='coat'?dyes[m.kind]||(['metal','teeth','copper','gunmetal','rust'].includes(m.kind)?null:dyes.coat):
   label==='trousers'&&m.kind!=='stud'?dyes.trousers:null);
  const middle=label==='trousers'?94:m.kind==='olive'||m.kind==='side'?88:151;
  for(let i=0;i<m.triangles.length;i++){
   const t=m.triangles[i],points=t.map(k=>m.vertices[k]);
   const top=Math.max(points[0][1],points[1][1],points[2][1]);
   // The blue construction body ends under the open collar. Its shoulders
   // would otherwise cross the moving cloth when an arm is raised.
   if(label==='skin'&&points.some(([x,y])=>y<1311||Math.abs(x)>88&&y<1452))continue;
   const rgb=t.flatMap((k,j)=>{
    const q=4*(base+(m.strips?3*i+j:k)),color=[p[q],p[q+1],p[q+2]];
    return tint?dye(color,tint,middle):color;
   });
   const x=Math.abs(points[0][0]+points[1][0]+points[2][0])/3;
   // The runtime blends the shoulder over the sewn cloth. This label only
   // marks which side of the painted armhole each panel belongs to.
   const seam=152-14*Math.min(1,Math.max(0,(top-1290)/110));
   const middlePoint=[0,1,2].map(k=>(points[0][k]+points[1][k]+points[2][k])/3);
   const name=leg&&top<669?leg(t[0]):label!=='coat'?label:
    (top<cut?onArm(middlePoint)??x>seam:x>seam)?'sleeve':'coat';
   emit(name,points.flat(),rgb);
  }
 }
 const joints={};
 for(const [key,j] of Object.entries(study.joints))joints[key]=j.surface??j.pupil??j.rest??j.xyz;
 return {joints};
}
