// Downsample each registered, fully dressed neutral in its own space.
// Keep material boundaries distinct. Identical labelled vertices on either
// side of a triangle boundary always collapse to the same point.
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {bakeSupport} from './bake-motor-support.mjs';
import {roster,directory} from './cast-desk.mjs';

// Split the source hand through the thumb web first, then the finger
// webs. Preserve those regions while clustering. Adjacent pads can be
// closer than one simplification cell without sharing any skin.
function fingerRegions(part,digits,side,cuts,step){
 const {vertices,triangles}=part;
 const marks=['thumb','index','middle','ring','pinky'].map(name=>digits[(side>0?'right-':'left-')+name]);
 const out=new Uint8Array(vertices.length);
 for(const [level,height] of cuts.entries()){
  const parent=new Int32Array(vertices.length).fill(-1);
  for(let i=0;i<vertices.length;i++){
   const [x,y]=vertices[i];
   if(x*side>151&&y>680&&y<height)parent[i]=i;
  }
  function root(i){while(i!==parent[i]){parent[i]=parent[parent[i]];i=parent[i]}return i}
  for(const t of triangles)for(let j=0;j<3;j++){
   const a=t[j],b=t[(j+1)%3];
   if(parent[a]>=0&&parent[b]>=0)parent[root(a)]=root(b);
  }
  const regions=new Map();
  for(let i=0;i<parent.length;i++)if(parent[i]>=0){
   const k=root(i);
   if(!regions.has(k))regions.set(k,[]);
   regions.get(k).push(i);
  }
  const tips=new Map();
  for(const [k,ids] of regions){
   if(ids.length<6)continue;
   const low=ids.reduce((y,id)=>Math.min(y,vertices[id][1]),Infinity);
   const ends=ids.filter(i=>vertices[i][1]<low+6);
   const center=[0,1,2].map(axis=>ends.reduce((t,i)=>t+vertices[i][axis],0)/ends.length);
   const error=marks.map(chain=>Math.hypot(...chain[3].map((n,i)=>n-center[i])));
   const best=Math.min(...error);
   if(best<13)tips.set(k,error.indexOf(best)+1);
  }
  if(level&&new Set(tips.values()).size!==5)throw Error('Unseparated source fingers');
  for(let i=0;i<vertices.length;i++)if(parent[i]>=0){
   const id=tips.get(root(i));
   if(id&&(level||id===1))out[i]=id;
  }
 }
 const cells=vertices.map(([x,y,z],k)=>x*side>151&&y>680&&y<825?
  Math.round(x/step)+2048*(Math.round(y/step)+4096*Math.round(z/step))+out[k]*2**40:null);
 const ids=Int32Array.from(cells,(k,i)=>k===null?-1:i);
 function root(i){while(ids[i]!==i)i=ids[i];return i}
 for(const t of triangles)for(let e=0;e<3;e++){
  const a=t[e],b=t[(e+1)%3];
  if(cells[a]!==null&&cells[a]===cells[b])ids[root(a)]=root(b);
 }
 return {digits:out,vertex:ids.map((v,i)=>v<0?-1:root(i))};
}

const [root,output,...roles]=process.argv.slice(2);
if(!root||!output)throw Error('Pass the Reviews root and destination directory');
mkdirSync(output,{recursive:true});
for(const role of roles.length?roles:['rook','kade','clerk','fitter']){
 const row=roster().find(r=>r.id===role);
 const name=['rook','kade'].includes(role)?role:'crew';
 const mod=await import('./'+name+'-motor-export.mjs');
 const sample=mod.exportRook||mod.exportKade||mod.exportCrew;
 const labels=[],points=[],maps=[],faces=[],seen=new Set();
 const far=name==='crew';
 let source=0;
 // Keep the lining, turned rim, markings and fasteners separate even
 // when several layers occupy the same simplification cell.
 const parts=new Map();
 let regions;
 function emit(label,p,rgb,part,face){
  if(label==='hand'&&!far&&!regions)
   regions=fingerRegions(part,part.digits,role==='rook'?1:-1,role==='rook'?[810,775]:[820,790],2.8*(role==='rook'?1.14:1.22));
  const plate=role==='kade'&&label==='pauldron';
  if(plate&&part.finish!=='ceramic')label='pauldron-'+part.finish;
  let k=labels.indexOf(label);
  if(k===-1){k=labels.push(label)-1;maps.push(new Map())}
  const harness=role==='kade'&&label==='equipment'&&/chest |saddle |over shoulder/.test(part.name);
  const collar=role==='rook'&&(label==='jacket'||label==='shirt')&&
   /collar| turn$| underside$|rolled edge|fold seam|topstitch|[Zz]ip|[Bb]utton|placket/.test(part.name);
  const trim=plate||harness||collar;
  if(trim&&!parts.has(part))parts.set(part,new Map());
  const map=trim?parts.get(part):maps[k],ids=[];
  source++;
  for(let i=0;i<9;i+=3){
   const x=p[i],y=p[i+1],z=p[i+2];
   // Paired wrist edges share the same neutral coordinates on both
   // sides of the material seam. Never average that ring into a cuff.
   const step=collar?8.3 : harness?7.8 :
    plate?(part.finish==='ceramic'?1.5:part.finish==='lining'?10:2.65):
    role==='rook'&&(label==='arm'||label==='hand')&&y>825&&y<910?.1:(far?2.1:role==='kade'?1.22:1.14)*(/eye|mouth|stud|brow/.test(label)?1.2:
    /hand|nail/.test(label)?2.8:/ear/.test(label)?2.4:
    /head|neck|skin/.test(label)&&y>1410?2:
    /wisps/.test(label)?4.5:/hair|locks|cap/.test(label)?5.2:
    /boots|trousers|leg/.test(label)?14:8);
   const key=Math.round(x/step)+2048*(Math.round(y/step)+4096*Math.round(z/step));
   const id=label==='hand'&&regions?face[i/3]:-1;
   const digit=id>=0?regions.digits[id]:0;
   const cell=id>=0&&regions.vertex[id]>=0?'hand'+regions.vertex[id]:key;
   let ix=map.get(cell);
   if(ix===undefined){ix=points.length;map.set(cell,ix);points.push([0,0,0,0,0,0,0,k,digit])}
   const v=points[ix];
   for(let j=0;j<3;j++){v[j]+=p[i+j];v[j+3]+=rgb[i+j]}
   v[6]++;ids.push(ix);
  }
  const [a,b,c]=ids;
  if(a===b||b===c||c===a)return;
  const key=ids.slice().sort((a,b)=>a-b).join(',');
  if(!seen.has(key)){seen.add(key);faces.push(a,b,c)}
 }
 const {joints,digits,eyes}=await sample(join(root,directory(row)),emit,role==='rook'?{detail:true}:role);
 const compact=new Map(),counts={};
 const indices=faces.map(i=>{
  if(!compact.has(i))compact.set(i,compact.size);
  return compact.get(i);
 });
 const verts=Buffer.alloc(compact.size*10),fingers=new Uint8Array(compact.size);
 for(const [index,i] of compact){
  const p=points[index],offset=i*10,label=labels[p[7]];
  counts[label]=(counts[label]||0)+1;
  for(let j=0;j<3;j++){
   if(!Number.isFinite(p[j]+p[3+j]))throw Error('Invalid '+label);
   verts.writeInt16LE(Math.round(10*p[j]/p[6]),offset+2*j);
   verts[offset+6+j]=Math.max(0,Math.min(255,Math.round(p[3+j]/p[6])));
  }
  verts[offset+9]=p[7];fingers[i]=p[8];
 }
 if(compact.size>65535)throw Error('Cast exceeds the WebGL 1 index limit for '+role);
 const size=2,idx=Buffer.alloc(size*indices.length);
 indices.forEach((v,i)=>idx.writeUIntLE(v,i*size,size));
 function encode(support,patch=Buffer.alloc(0)){
  const header=Buffer.from(JSON.stringify({role,study:row.study,revision:row.revision,source,labels,joints,digits,eyes,
   vertices:compact.size,triangles:indices.length/3,support},(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v),'ascii');
  const prefix=Buffer.alloc(8+header.length);prefix.write('RMC1');prefix.writeUInt32LE(header.length,4);header.copy(prefix,8);
  return Buffer.concat([prefix,verts,idx,patch]);
 }
 let bytes=encode();
 if(!far){
  const {support,patch}=bakeSupport(role,bytes,fingers);
  bytes=encode(support,patch);
 }
 writeFileSync(join(output,role+'-'+row.revision+'.bin'),bytes);
 console.log(role,source,indices.length/3,compact.size,bytes.length,counts);
}
