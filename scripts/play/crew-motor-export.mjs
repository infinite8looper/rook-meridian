// Offline bridge from the reviewed motor pool standings to the crew packer.
import {loadFitterStanding} from './fitter-standing-audit.mjs';
import {fitterStandingFinish} from './fitter-standing-finish.mjs';
import {loadStanding as loadClerkStanding} from './clerk-standing-audit.mjs';
import {clerkStandingFinish} from './clerk-standing.mjs';
import {clerkEase} from './clerk-head.mjs';
import {exportLookout} from './lookout-motor-export.mjs';
import {exportField} from './field-motor-export.mjs';
import {exportDeck,deckRoles} from './deck-motor-export.mjs';

function group({kind,layer,control,name}){
 if(kind==='form')return null; // Blue construction surface under the clothes.
 if(kind==='skin'||kind==='hand')return kind;
 if(kind==='nail'||kind==='fitterNail')return 'nail';
 if(kind==='eye')return 'eyes';
 if(kind==='mouth'||kind==='recess')return 'mouth';
 if(layer==='hair')return {mass:'cap',hair:'hair',ends:'wisps',brows:'brows'}[control];
 if(['lining','inner','liningDrill','underside'].includes(kind))return 'lining';
 if(layer==='boots'||layer==='trousers')return layer;
 if(layer==='lower'){
  if(kind==='wiping'||kind==='clothHem')return 'rag';
  return kind.startsWith('boot')?'boots':'trousers';
 }
 if(layer==='coat'){
  if(['antique','tooth','steel','alloy','metal','patina','snap'].includes(kind))return 'hardware';
  if(kind==='quilt'||kind==='drill')return 'coat';
  if(['innerDrill','guard','cuff'].includes(kind)||/sleeve|elbow|wrist|cuff/i.test(name))return 'sleeve';
  return 'trim';
 }
}

// Both actors have continuous jackets. Split labels at the painted armhole
// without moving, reversing or splitting any of the shared-edge triangles.
function jacket(kind,a,b,c){
 const x=Math.abs((a[0]+b[0]+c[0])/3),y=(a[1]+b[1]+c[1])/3;
 const seam=kind==='quilt'?183-37*clerkEase((y-973)/232)+35*clerkEase((y-1290)/104):
  177+19*clerkEase((1110-y)/85)+17*clerkEase((y-1373)/68);
 return x>seam?'sleeve':'coat';
}

// Run the actual standing material passes on an atlas of 3D samples. Each
// distinct material vertex is a texel. Eye rings use face-corner samples
// because the strips on either side of an edge have different base colours.
// Constant depth prevents contact shadows between unrelated atlas neighbours.
// Preserve the canonical front glints, leaving directional light to the game.
function sample(study,meshes,finish,classify=group){
 let count=0;
 const parts=[];
 for(const [id,m] of meshes.entries()){
  const label=classify(m);
  if(label===null)continue;
  if(!label||id>65535||m.nailFaces)throw Error('Unsupported crew mesh '+m.kind);
  const base=count;
  if(m.strips)count+=m.triangles.length*3;
  else count+=m.vertices.length;
  parts.push({id,m,label,base});
 }
 const w=1024,h=Math.ceil(count/w),n=w*h;
 const ids=new Uint16Array(n),depth=new Float32Array(n),xyz=new Float32Array(3*n),pixels=new Uint8ClampedArray(4*n);
 const color=k=>Number.parseInt(study.colors[k].slice(1),16);
 function put(i,id,p,rgb){
  if(depth[i])return;
  depth[i]=1/8000;
  ids[i]=id;
  xyz[3*i]=p[0];xyz[3*i+1]=p[1];xyz[3*i+2]=p[2];
  pixels[4*i]=rgb>>16;pixels[4*i+1]=(rgb>>8)&255;pixels[4*i+2]=rgb&255;pixels[4*i+3]=255;
 }
 for(const {id,m,base} of parts){
  const rgb=color(m.kind);
  for(let i=0;i<m.triangles.length;i++){
   const t=m.triangles[i];
   if(m.strips){
    const strip=m.strips[Math.floor((i+(m.stripOffset||0))/(2*m.segments))];
    for(let j=0;j<3;j++)put(base+3*i+j,id,m.vertices[t[j]],color(strip));
   }else{
    // The clerk's hands and face share a vertex pool with the covered form.
    for(let j=0;j<3;j++)put(base+t[j],id,m.vertices[t[j]],rgb);
   }
  }
 }
 finish(meshes,pixels,ids,xyz,depth,w,h,study.sheets,study.views,true,0,1,1,study.model[0],true);
 return {parts,pixels};
}

// Keep left and right inseams apart when a loose coverall crosses the
// sagittal plane. Flood from the boot openings before any simplification.
function legs(m){
 const root=Int32Array.from(m.vertices,(_,i)=>i);
 function find(i){while(root[i]!==i)i=root[i]=root[root[i]];return i}
 for(const t of m.triangles)for(let i=0;i<3;i++){
  const a=t[i],b=t[(i+1)%3];
  if(m.vertices[a][1]<669&&m.vertices[b][1]<669)root[find(a)]=find(b);
 }
 const sides=new Map();
 for(const [i,[x,y]] of m.vertices.entries())if(y<669)sides.set(find(i),(sides.get(find(i))||0)+x);
 return id=>sides.get(find(id))<0?'left-leg':'right-leg';
}

/** Native millimetres, +X anatomical right, +Y up, +Z forward. */
export function exportCrew(site,emit,role){
 if(role==='lookout')return exportLookout(site,emit,sample,legs);
 if(role==='senet'||role==='nell')return exportField(site,emit,role,sample,legs);
 if(deckRoles.includes(role))return exportDeck(site,emit,role,sample,legs);
 if(role!=='fitter'&&role!=='clerk')throw Error('Unknown motor pool role '+role);
 const fitter=role==='fitter';
 const study=(fitter?loadFitterStanding:loadClerkStanding)(site);
 // Keep the entire cast member in frame, at full detail and with 08 fittings.
 const meshes=study.display(()=>true,()=>[1,1],2,2);
 const {parts,pixels:p}=sample(study,meshes,fitter?fitterStandingFinish:clerkStandingFinish);
 for(const {m,label,base} of parts){
  // The runtime draws both sides. A second coincident, reversed copy
  // would cause z-fighting and cancel the smooth normals.
  if(label==='lining'&&(!fitter||/reverse/.test(m.name)||m.kind==='liningDrill'))continue;
  const leg=label==='trousers'?legs(m):null;
  for(let i=0;i<m.triangles.length;i++){
   const t=m.triangles[i],a=m.vertices[t[0]],b=m.vertices[t[1]],c=m.vertices[t[2]];
   const u=4*(base+(m.strips?3*i:t[0])),v=m.strips?u+4:4*(base+t[1]),w=m.strips?u+8:4*(base+t[2]);
   emit(leg&&Math.max(a[1],b[1],c[1])<669?leg(t[0]):label==='coat'?jacket(m.kind,a,b,c):label,
    [a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]],
    [p[u],p[u+1],p[u+2],p[v],p[v+1],p[v+2],p[w],p[w+1],p[w+2]]);
  }
 }
 // The standing page embeds the final fitted rest pose. Its sidecar retains
 // earlier reference measurements, before the stance and portrait fitting.
 const joints={};
 for(const [key,j] of Object.entries(study.joints))joints[key]=j.surface??j.pupil??j.rest??j.xyz;
 return {joints};
}
