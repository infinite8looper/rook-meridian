// Same lens, material and lighting for the archived studies, the actual
// decoded wardrobe and the portrait adjustment before the actor moves.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,basename} from 'node:path';
import {game} from '../game-vm.mjs';
import {directory,roster} from './cast-desk.mjs';
import {sourceSurface} from './motor-surface.mjs';
import {fitPortrait} from './motor-portrait.mjs';
import {png} from './cast-png.mjs';

const [root,wardrobe,out]=process.argv.slice(2);
if(!out)throw Error('Supply the Reviews root, close-up costume and output directory');
mkdirSync(out,{recursive:true});
const cast=game()('motorCast'),groom=JSON.parse(readFileSync('docs/reference/motor-pool/groom.json'));
const w=768,h=768,scale=2.3,level=1604;
const angles=[0,40,90,-40,-90];
const summary={};

// Select whole meshes in the study. In the export the batches share
// one vertex array. Do not merge duplicate positions or smooth seams.
function decoded(actor){
 const {xyz,mesh:{castIndex}}=actor,vertices=[],triangles=[];
 for(let j=0;j<xyz.length;j+=3)vertices.push([xyz[j]*1000,xyz[j+1]*1000,xyz[j+2]*1000]);
 for(let j=0;j<castIndex.length;j+=3){
  const a=castIndex[j],b=castIndex[j+1],c=castIndex[j+2];
  if(Math.max(vertices[a][1],vertices[b][1],vertices[c][1])>1420)triangles.push([a,b,c]);
 }
 return [{kind:'clay',vertices,triangles}];
}
// Match the cast desk lens and white light. Preserve every triangle
// corner so we can switch the normal field without changing positions.
function draw(model,angle,restore){
 const s=Math.sin(angle*Math.PI/180),c=Math.cos(angle*Math.PI/180);
 const pixels=new Uint8ClampedArray(4*w*h),depth=new Float64Array(w*h);
 for(const {vertices,triangles} of model){
  const p=Float32Array.from(vertices.flat()),n=new Float32Array(p.length);
  for(const [i,j,k] of triangles){
   const a=3*i,b=3*j,d=3*k;
   const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
   const u=p[d]-p[a],v=p[d+1]-p[a+1],r=p[d+2]-p[a+2];
   for(const t of [a,b,d]){
    n[t]+=y*r-z*v;n[t+1]+=z*u-x*r;n[t+2]+=x*v-y*u;
   }
  }
  restore?.(p,n);
  const points=vertices.map(([x,y,z],i)=>{
   const q=1/(8000-x*s-z*c),k=8000*scale*q,j=i*3;
   const len=Math.hypot(n[j],n[j+1],n[j+2])||1;
   const left=(n[j]*c-n[j+2]*s)/len,front=(n[j]*s+n[j+2]*c)/len,up=n[j+1]/len;
   const key=Math.max(0,.46*left+.62*up+.635*front);
   const rim=Math.max(0,-.85*left+.32*up-.36*front);
   return [w/2+(z*s-x*c)*k,h/2+(level-y)*k,q,q*(.42+.73*key+.54*rim**3)];
  });
  for(const [i,j,k] of triangles){
   const a=points[i],b=points[j],d=points[k];
   const dx=b[0]-a[0],dy=b[1]-a[1],ex=d[0]-a[0],ey=d[1]-a[1];
   const det=dx*ey-dy*ex;
   if(det<1e-8)continue;
   const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],d[0])-.5));
   const x1=Math.min(w,Math.floor(Math.max(a[0],b[0],d[0])-.5)+1);
   const y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],d[1])-.5));
   const y1=Math.min(h,Math.floor(Math.max(a[1],b[1],d[1])-.5)+1);
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const px=x+.5-a[0],py=y+.5-a[1];
    const u=(px*ey-py*ex)/det,v=(py*dx-px*dy)/det,r=1-u-v;
    if(Math.min(u,v,r)<-1e-8)continue;
    const z=r*a[2]+u*b[2]+v*d[2],at=y*w+x;
    if(z<=depth[at])continue;
    depth[at]=z;
    const light=(r*a[3]+u*b[3]+v*d[3])/z;
    pixels[4*at]=Math.round(200*light);pixels[4*at+1]=Math.round(194*light);
    pixels[4*at+2]=Math.round(185*light);pixels[4*at+3]=255;
   }
  }
 }
 return pixels;
}
function compare(original,current,file){
 const picture=new Uint8Array(original.length);
 let source=0,added=0,lost=0,gray=0,common=0;
 // Stop above the shirt. Plates, shoulders and the shape of the
 // turned collar are intentionally different in the seated wardrobe.
 const limit=Math.floor(h/2+(level-1515)*scale);
 for(let i=0;i<w*h;i++){
  const j=i*4,a=original[j+3],b=current[j+3];
  if(i<w*limit){
   if(a)source++;
   if(a&&!b)lost++;
   if(!a&&b)added++;
   if(a&&b){gray+=Math.abs(original[j]-current[j]);common++}
  }
  if(!a&&!b)continue;
  const v=Math.round(.62*original[j]);
  picture.set(a&&b?[v,v,v,255]:a?[255,132,68,255]:[61,217,255,255],j);
 }
 writeFileSync(file,png(picture,w,h));
 return {rows:limit,source,added,lost,meanCommonShadeDelta:+(gray/common).toFixed(3)};
}

for(const role of ['kade','rook']){
 const row=roster().find(r=>r.id===role);
 const {loadMotorStudy}=await import('./'+role+'-motor-export.mjs');
 const {model}=loadMotorStudy(join(root,directory(row)));
 const original=model.filter(m=>m.vertices.some(p=>p[1]>1420))
  .map(({vertices,triangles})=>({kind:'clay',vertices,triangles}));
 const actor=cast.install(role,readFileSync(join(wardrobe,basename(cast.path(role)))));
 if(row.study!==actor.mesh.study||!actor.meta.fine)throw Error('Expected the matching close-up '+role);
 const baked=decoded(actor);
 const restore=sourceSurface(join(wardrobe,basename(cast.path(role))));
 if(role==='rook'&&!restore)throw Error('Rebuild the close-up lighting topology');
 fitPortrait(actor,groom[role]);
 const fitted=decoded(actor);
 for(const angle of angles){
  const id=role+'-'+angle;
  const source=draw(original,angle);
  writeFileSync(join(out,id+'-source.png'),png(source,w,h));
  summary[id]={};
  for(const [part,model] of Object.entries(restore?{baked,restored:baked,fitted}:{baked,fitted})){
   const image=draw(model,angle,part==='baked'?null:restore);
   writeFileSync(join(out,id+'-'+part+'.png'),png(image,w,h));
   summary[id][part]=compare(source,image,join(out,id+'-'+part+'-diff.png'));
  }
  console.log(id,summary[id]);
 }
}
writeFileSync(join(out,'metrics.json'),JSON.stringify(summary,null,2));
const template=readFileSync(new URL('./motor-neutral.html.in',import.meta.url),'utf8');
writeFileSync(join(out,'index.html'),template.replace('METRICS_JSON',JSON.stringify(summary)));
