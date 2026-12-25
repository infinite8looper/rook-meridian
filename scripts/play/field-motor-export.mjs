// Pack Mara Senet 07 and Nell Ives for the Golden Anchor ground scenes.
// Nell has her own face and hair on the reviewed porter 08 body, in the
// charcoal drill and umber trousers of the dig crew.
// Every colour comes from the standing study's own material passes.
import {readStanding} from './senet-standing-audit.mjs';
import {senetDisplay,finishStanding} from './review-senet-standing.mjs';
import {shirtMaterials} from './senet-shirt-audit.mjs';
import {loadStanding} from './porter-standing-audit.mjs';
import {porterStandingFinish} from './porter-standing.mjs';
import {nellFace,nellHair} from './nell-portrait.mjs';

function senetGroup({kind,layer,control,name}){
 if(layer==='base')return {skin:'skin',palm:'hand',nail:'nail',eye:'eyes',throat:'mouth'}[kind];
 if(layer==='hair')return {brows:'brows',mass:'cap',hair:'hair',ends:'wisps',coils:'locks'}[control];
 // The collar shows its lining. Keep that facing sheet on its own label, or
 // the packing grid welds it to the cloth outside and cancels the normals.
 if(layer==='shirt')return kind!=='lining'?'coat':/collar/i.test(name)?'collar':'lining';
 if(layer==='harness')return 'equipment';
 if(layer==='trousers'||layer==='boots')return layer;
}
function nellGroup({kind,layer,control}){
 if(kind==='form')return null;
 if(layer==='base')return {skin:'skin',mouth:'mouth',eye:'eyes'}[kind];
 if(layer==='hands')return kind;
 if(layer==='hair')return {brows:'brows',mass:'cap',locks:'locks'}[control];
 if(kind==='lining'||kind==='underside'||kind==='badge'||kind==='cross')return 'lining';
 return layer;
}
// Trousers, shirt and trim keep their sampled folds and stitching. Only
// the dye changes, so a worn seam stays lighter than the cloth beside it.
const dyes={coat:[74,66,57],olive:[52,48,43],side:[56,51,45],trousers:[92,83,73]};
function dye(rgb,target,middle){
 const light=(.3*rgb[0]+.59*rgb[1]+.11*rgb[2])/middle;
 return target.map(v=>Math.min(255,v*light));
}

// Strands are drawn from two metres and beyond. Follow the original centreline
// with fewer rings and enough width to read as a lock instead of a fibre.
export function thicken(m,rings,scale,least){
 const n=m.vertices.length/3;
 if(!m.fibre||!Number.isInteger(n))throw Error('Expected a fibre '+m.name);
 const count=Math.min(n,rings),vertices=[],triangles=[];
 for(let i=0;i<count;i++){
  const k=Math.round(i*(n-1)/(count-1)),t=i/(count-1);
  const ring=m.vertices.slice(3*k,3*k+3),c=[0,1,2].map(d=>(ring[0][d]+ring[1][d]+ring[2][d])/3);
  for(const p of ring){
   const d=p.map((v,j)=>v-c[j]),length=Math.hypot(...d)||1;
   const size=Math.max(length*scale,least*(1-.75*t**3));
   vertices.push(c.map((v,j)=>v+d[j]*size/length));
  }
  if(i)for(let j=0;j<3;j++){const a=3*i+j,b=3*i+(j+1)%3;triangles.push([a-3,b-3,a],[a,b-3,b])}
 }
 return {...m,vertices,triangles};
}
// The field shirt is plain washed canvas. Its study pigment also carries the
// raking light of the review desk, which reads as wood grain under the lamps.
// Keep the seams and a little wear. The live lamps model the folds.
function canvas(rgb,middle){
 const light=(.3*rgb[0]+.59*rgb[1]+.11*rgb[2])/middle;
 const calm=Math.max(.66,1+.42*(light-1));
 return [139,95,44].map(v=>Math.min(255,v*calm));
}

// Cut the shirt just below the armpits. Each sleeve is then a separate tube,
// even where a loose panel hangs farther out than the wrist beside it.
export function sleeves(m,cut){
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
 const count={},stride=senet?{hair:3,ends:9,coils:2}:{hair:Infinity,ends:Infinity};
 meshes=meshes.filter(m=>{
  const every=m.layer==='hair'&&stride[m.control];
  if(!every)return true;
  count[m.control]=(count[m.control]||0)+1;
  return Number.isFinite(every)&&count[m.control]%every===0;
 }).filter(m=>{
  // The loose curls over her cheek need the portrait's soft edge. At this
  // distance they read as cracks in the skin, so leave the face clear.
  if(!senet||m.layer!=='hair'||!['ends','hair','coils'].includes(m.control))return true;
  return !m.vertices.some(([x,y,z])=>y<1562&&z>2||Math.abs(x)<58&&y<1648&&z>70);
 }).map(m=>senet&&m.layer==='hair'&&stride[m.control]?thicken(m,16,2.6,.85):m);
 if(!senet){
  const skin=meshes.find(m=>m.layer==='base'&&m.kind==='skin');
  meshes=[...meshes,...nellHair(skin)];
 }
 const {parts,pixels:p}=sample(study,meshes,finish,group);
 const cut=senet?1180:1240,coats=parts.filter(p=>p.label==='coat').map(p=>p.m);
 const onArm=sleeves(coats.reduce((a,b)=>b.triangles.length>a.triangles.length?b:a),cut);
 // Typical brightness of the sampled pigment, before any dye.
 const tone=pick=>{
  const all=[];
  for(const {m,label,base} of parts)if(pick(label,m)&&!m.strips)for(let i=0;i<m.vertices.length;i+=7){const q=4*(base+i);all.push(.3*p[q]+.59*p[q+1]+.11*p[q+2])}
  return all.sort((a,b)=>a-b)[all.length>>1]||1;
 };
 const shirtTone=tone((l,m)=>l==='coat'&&!['brass','rim','shadow'].includes(m.kind));
 const hairTone=Object.fromEntries(['cap','locks','brows'].map(k=>[k,tone(l=>l===k)]));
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
    if(senet&&(label==='coat'||label==='collar')&&!['brass','rim','shadow'].includes(m.kind))return canvas(color,shirtTone);
    if(!senet&&label==='skin'&&points[j][1]>1400)return color.map((v,k)=>Math.min(255,v*[1.13,1.06,1.01][k]));
    if(!senet&&(label==='cap'||label==='locks'||label==='brows'))return dye(color,label==='cap'?[43,27,19]:label==='brows'?[52,34,25]:[72,45,30],hairTone[label]);
    return tint?dye(color,tint,middle):color;
   });
   const x=Math.abs(points[0][0]+points[1][0]+points[2][0])/3;
   // The runtime blends the shoulder over the sewn cloth. This label only
   // marks which side of the painted armhole each panel belongs to.
   const seam=152-14*Math.min(1,Math.max(0,(top-1290)/110));
   const middlePoint=[0,1,2].map(k=>(points[0][k]+points[1][k]+points[2][k])/3);
   const name=leg&&top<669?leg(t[0]):label!=='coat'?label:
    (top<cut?onArm(middlePoint)??x>seam:x>seam)?'sleeve':'coat';
   // Keep each strand's own rings. The packing grid would cut it into dashes.
   emit(name,(senet?label==='collar'?points.map(([x,y,z])=>{const d=Math.hypot(x,z-8)||1;return [x-1.6*x/d,y,z-1.6*(z-8)/d]}):points:points.map(nellFace)).flat(),rgb,/^(hair|locks|wisps)$/.test(name)?m:undefined,t);
  }
 }
 const joints={};
 for(const [key,j] of Object.entries(study.joints)){
  const q=j.surface??j.pupil??j.rest??j.xyz;joints[key]=senet||!key.startsWith('face-')?q:nellFace(q);
 }
 return {joints};
}
