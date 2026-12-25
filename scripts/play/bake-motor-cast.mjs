// Downsample each registered, fully dressed neutral in its own space.
// Keep material boundaries distinct. Identical labelled vertices on either
// side of a triangle boundary always collapse to the same point.
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {oralCavity,lipMargins} from './motor-mouth.mjs';
import {motorOcclusion} from './motor-occlusion.mjs';
import {bakeSupport,fitKadeThumb} from './bake-motor-support.mjs';
import {roster,directory} from './cast-desk.mjs';
import {deckRoles} from './deck-motor-export.mjs';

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

// Keep selected locks from root to tip. Simplify the rest separately
// as an undercoat so finer strands have continuous coverage below.
function strandMask(part,stride){
 const parent=Int32Array.from(part.vertices.keys());
 function root(i){while(i!==parent[i]){parent[i]=parent[parent[i]];i=parent[i]}return i}
 for(const [a,b,c] of part.triangles){
  parent[root(b)]=root(a);parent[root(c)]=root(a);
 }
 const roots=new Map();
 return parent.map((_,i)=>{
  const k=root(i);
  if(!roots.has(k))roots.set(k,roots.size);
  return (roots.get(k)+stride.offset)%stride.step===0?1:0;
 });
}

// Keep linked vertices and normals in one mesh. A WebGL 1 draw only
// sees a window of up to 65536 vertices. Store indices relative to its
// start so the game can use short indices without an extension.
function drawWindows(indices){
 const batches=[],idx=Buffer.alloc(2*indices.length);
 let first=0,lo=Infinity,hi=-1;
 function flush(end){
  for(let j=first;j<end;j++)idx.writeUInt16LE(indices[j]-lo,2*j);
  batches.push([lo,end-first]);
  first=end;lo=Infinity;hi=-1;
 }
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2];
  if(Math.max(hi,a,b,c)-Math.min(lo,a,b,c)>65535)flush(i);
  lo=Math.min(lo,a,b,c);hi=Math.max(hi,a,b,c);
  if(hi-lo>65535)throw Error('Triangle exceeds an index window at '+i);
 }
 flush(indices.length);
 return {idx,batches:batches.length>1?batches:undefined};
}

// The head was subdivided one more time than the opaque liner. Both
// sides of the collar need the same edge chain before skinning. Only
// split a boundary edge if the other surface has both matching ends
// and a single intermediate vertex. Keep separate pigments and UVs.
// A triangle flattened by quantization can leave a similar T-junction
// on one island. In that case require exact collinearity and reuse
// the middle point instead of fabricating a new face over the seam.
function pairSkinEdges(points,faces,labels){
 const head=labels.indexOf('head'),liner=labels.indexOf('liner');
 const edges=new Map(),key=(a,b)=>a<b?a*points.length+b:b*points.length+a;
 for(let i=0;i<faces.length;i+=3){
  const layer=points[faces[i]][7];
  if(layer!==head&&layer!==liner)continue;
  for(let j=0;j<3;j++){
   const a=faces[i+j],b=faces[i+(j+1)%3];
   if(points[a][1]<14000||points[a][1]>16000||points[b][1]<14000||points[b][1]>16000)continue;
   const edge=key(a,b);
   edges.set(edge,edges.has(edge)?null:{a,b,j,i,layer});
  }
 }
 const pos=i=>points[i].slice(0,3).join(','),links=new Map();
 for(const e of edges.values())if(e?.layer===head){
  for(const [a,b] of [[e.a,e.b],[e.b,e.a]]){
   if(!links.has(pos(a)))links.set(pos(a),new Set());
   links.get(pos(a)).add(b);
  }
 }
 const splits=[];
 for(const e of edges.values())if(e){
  const left=links.get(pos(e.a)),right=links.get(pos(e.b));
  if(!left||!right)continue;
  const shared=[...left].filter(m=>right.has(m));
  if(shared.length!==1)continue;
  const a=points[e.a],b=points[e.b],p=points[shared[0]];
  if(e.layer===liner){
   if(Math.hypot(...[0,1,2].map(k=>p[k]-(a[k]+b[k])/2))>3)continue;
  }else{
   const x=p[0]-a[0],y=p[1]-a[1],z=p[2]-a[2],u=p[0]-b[0],v=p[1]-b[1],w=p[2]-b[2];
   if(y*w!==z*v||z*u!==x*w||x*v!==y*u||x*u+y*v+z*w>=0)continue;
  }
  splits.push({...e,mid:shared[0]});
 }
 const split=new Set();
 for(const {a,b,i,j,mid,layer} of splits){
  if(split.has(i))throw Error('Ambiguous collar triangle');
  split.add(i);
  const c=faces[i+(j+2)%3],m=layer===liner?points.length:mid;
  if(layer===liner){
   const rgb=[3,4,5].map(k=>(points[a][k]/points[a][6]+points[b][k]/points[b][6])*.5);
   points.push([...points[mid].slice(0,3),...rgb,1,liner,0]);
  }
  faces[i]=a;faces[i+1]=m;faces[i+2]=c;
  faces.push(m,b,c);
 }
}

const [root,output,...roles]=process.argv.slice(2);
if(!root||!output)throw Error('Pass the Reviews root and destination directory');
mkdirSync(output,{recursive:true});
for(const role of roles.length?roles:['rook','kade','clerk','fitter']){
 // Nell stands in the fitted porter's body. The two field actors carry their
 // own file revision, while the study hash still names the reviewed source.
 const source08=roster().find(r=>r.id===(role==='nell'?'porter':role)),packed={senet:8,nell:2}[role];
 const row=packed?{...source08,id:role,revision:packed}:source08;
 const name=['rook','kade'].includes(role)?role:'crew';
 const mod=await import('./'+name+'-motor-export.mjs');
 const sample=mod.exportRook||mod.exportKade||mod.exportCrew;
 const labels=[],points=[],maps=[],faces=[],seen=new Set();
 const far=name==='crew',closeup=!far&&process.env.MOTOR_CLOSEUP==='1',lookout=role==='lookout',ground=role==='senet'||role==='nell',deck=deckRoles.includes(role),silent=lookout||deck;
 let source=0;
 // Keep the lining, turned rim, markings and fasteners separate even
 // when several layers occupy the same simplification cell.
 const parts=new Map(),strands=new WeakMap(),sequence={locks:0,wisps:0};
 let regions;
 function emit(label,p,rgb,part,face){
  // The pigment atlas already contains the short beard. Simplifying
  // submillimetre stubble as a hair mass leaves spikes on the cheeks.
  if(role==='clerk'&&label==='wisps'&&Math.max(p[1],p[4],p[7])<1622)return;
  if(label==='hand'&&!far&&!regions){
   regions=fingerRegions(part,part.digits,-1,role==='rook'?[810,768]:[820,790],2.8*(role==='rook'?1.14:1.22));
   if(role==='rook'||process.env.KADE_TURNED_CUFF==='1'){
    // Separate both the planted fingers and the pointing index before
    // decimation. The knuckles overlap in the neutral study.
    const right=fingerRegions(part,part.digits,1,role==='rook'?[810,775]:[816,781],2.8*(role==='rook'?1.14:1.22));
    for(let i=0;i<right.vertex.length;i++)if(right.vertex[i]>=0){
     regions.vertex[i]=right.vertex[i];regions.digits[i]=right.digits[i];
    }
   }
  }
  const plate=role==='kade'&&label==='pauldron';
  if(plate&&part.finish!=='ceramic')label='pauldron-'+part.finish;
  let k=labels.indexOf(label);
  if(k===-1){k=labels.push(label)-1;maps.push(new Map())}
  const hair=!far&&(label==='locks'||label==='wisps');
  if(hair){
   if(!strands.has(part)){
    const stride={offset:sequence[label]++,step:closeup?1:role==='rook'?4:7};
    strands.set(part,strandMask(part,stride));
   }
   if(label==='wisps'&&!strands.get(part)[face[0]]){source++;return}
  }
  const exact=lookout?part.exact:(ground||deck)&&part?true:label.startsWith('mouth')||label==='band'&&role==='rook'&&process.env.ROOK_LISTENING_FIST==='1'||!far&&((hair&&strands.get(part)[face[0]])||plate||/^(jacket|sleeve|equipment|shirt|hair|ear|eye|mouth|stud)$/.test(label));
  if(exact&&!parts.has(part))parts.set(part,new Map());
  const map=exact?parts.get(part):maps[k],ids=[];
  source++;
  for(let i=0;i<9;i+=3){
   const x=p[i],y=p[i+1],z=p[i+2];
   // Paired wrist edges share the same neutral coordinates on both
   // sides of the material seam. Never average that ring into a cuff.
   // Keep the lip folds separate before splitting the mouth. Retain
   // the measured lids and brow ridge in the same close portrait.
   const step=lookout?part.spacing(x,y,z):
    // The deck party walks four to nine metres from the camera.
    deck?(/locks/.test(label)?1:/helmet|nail|hardware|brows/.test(label)?2.4:/eyes|mouth/.test(label)?1.6:label==='skin'?(z>50&&y>1490?1.8:4):label==='hand'?3:/coat|sleeve/.test(label)?5.5:9):
    // The trench cameras stand two to five metres away. Keep the collar
    // folds, webbing and individual curls that read at that distance.
    ground&&/hair|locks|wisps/.test(label)?.9:ground&&/brows|nail/.test(label)?.8:ground&&label==='hand'?1.9:
    ground&&label==='cap'?4:ground&&/coat|collar|sleeve|equipment/.test(label)?3.6:ground&&/boots|trousers|leg/.test(label)?6.2:
    ground&&label==='skin'&&!(z>62&&y>1490)?2.4:
    far&&label==='skin'&&y>1490&&y<1670&&z>62&&Math.abs(x)<66?(Math.abs(x)<34&&z>83&&y>1530&&y<1615?.22:.62):
    !far&&label==='head'&&y>1500&&y<1650&&z>60&&Math.abs(x)<64?.25:
    role==='kade'&&label==='hand'&&process.env.KADE_TURNED_CUFF==='1'&&x>180&&y>902?.1:
    role==='kade'&&label==='arm'?.26:
    role==='rook'&&(label==='arm'||label==='hand')&&y>825&&y<910?.1:(far?2.1:role==='kade'?1.22:1.14)*(/eye|mouth|stud|brow/.test(label)?1.2:
    /hand|nail/.test(label)?2.8:/ear/.test(label)?2.4:
    /head|neck|skin/.test(label)&&y>1410?2:
    /wisps/.test(label)?4.5:/hair|locks|cap/.test(label)?5.2:
    /boots|trousers|leg/.test(label)?14:8);
   const key=Math.round(x/step)+2048*(Math.round(y/step)+4096*Math.round(z/step));
   const id=label==='hand'&&regions?face[i/3]:-1;
   const digit=id>=0?regions.digits[id]:0;
   // Preserve source connectivity on the hands, throat and face.
   // Adjacent folds can land inside one simplification cell.
   const surface=closeup&&(label==='hand'||label==='head'||label==='neck'||label==='liner'&&y>1310);
   const cell=surface?'skin'+face[i/3]:exact?face[i/3]+':'+rgb.slice(i,i+3).join(','):id>=0&&regions.vertex[id]>=0?'hand'+regions.vertex[id]:key;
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
 const {joints,digits,eyes,shading}=await sample(join(root,directory(source08)),(label,...data)=>{
  // The silent lookout keeps her painted lining. Speaking parts use the
  // oral rig instead, since the neutral insert would hide their teeth.
  if(silent||label!=='mouth')emit(label,...data);
 },far?role:{detail:true,workSleeve:role!=='rook'||process.env.ROOK_TURNED_CUFF!=='1'});
 if(!silent)oralCavity(role,joints,emit);
 const compact=new Map(),counts={};
 // Order by material to keep pieces that share vertices close in the
 // buffer. Support vertices must remain addressable by the wrist patch.
 if(!far||ground||deck){
  const groups=labels.map(()=>[]);
  for(let i=0;i<faces.length;i+=3)groups[points[faces[i]][7]].push(faces[i],faces[i+1],faces[i+2]);
  faces.length=0;
  for(const group of groups)for(const i of group)faces.push(i);
 }
 // The normal 100 micron grid collapses thin strands and the stud
 // into lines. Localise small, self-contained pieces about the eyes
 // to retain five micron resolution with the same 16-bit layout.
 const fine=lookout?labels.map(label=>/^(cap|hair|wisps|eyes|brows)$/.test(label)):
  closeup?labels.map(label=>/^(locks|wisps|hair|ear|stud|eye)$/.test(label)):undefined;
 if(fine)for(const p of points)for(let k=0;k<3;k++){
  const mm=p[k]/p[6];
  p[k]=Math.round(fine[p[7]]?(mm-(k===1?1600:0))*200:10*mm);
 }
 if(fine){
  // Test the exact coordinates the reader gets. Do not compact before
  // this pass or dropped facets can leave unreferenced vertices.
  let n=0;
  for(let i=0;i<faces.length;i+=3){
   const a=points[faces[i]],b=points[faces[i+1]],c=points[faces[i+2]];
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
   if(y*w===z*v&&z*u===x*w&&x*v===y*u)continue;
   faces[n++]=faces[i];faces[n++]=faces[i+1];faces[n++]=faces[i+2];
  }
  faces.length=n;
  if(role==='kade')pairSkinEdges(points,faces,labels);
 }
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
   verts.writeInt16LE(fine?p[j]:Math.round(10*p[j]/p[6]),offset+2*j);
   verts[offset+6+j]=Math.max(0,Math.min(255,Math.round(p[3+j]/p[6])));
  }
  verts[offset+9]=p[7];fingers[i]=p[8];
 }
 const lips=deck?undefined:lipMargins(role,verts,labels,indices,joints);
 const {idx,batches}=drawWindows(indices);
 function encode(support,patch=Buffer.alloc(0)){
  const header=Buffer.from(JSON.stringify({role,study:row.study,revision:row.revision,source,labels,joints,digits,eyes,
   vertices:compact.size,triangles:indices.length/3,batches,support,lips,fine},(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v),'ascii');
  const prefix=Buffer.alloc(8+header.length);prefix.write('RMC1');prefix.writeUInt32LE(header.length,4);header.copy(prefix,8);
  return Buffer.concat([prefix,verts,idx,patch]);
 }
 let bytes=encode();
 if(!far){
  if(role==='kade'&&process.env.KADE_TURNED_CUFF==='1'){
   fitKadeThumb(bytes,fingers,verts,labels.indexOf('hand'));
   bytes=encode();
  }
  const {support,patch}=bakeSupport(role,bytes,fingers);
  bytes=encode(support,patch);
  motorOcclusion(role,bytes);
 }
 writeFileSync(join(output,role+'-'+row.revision+'.bin'),bytes);
 // Keep the original lighting topology off the distribution path.
 // Resolve the new IDs only after compacting and removing zero-area faces.
 if(shading){
  const map=maps[labels.indexOf('head')];
  const remap=id=>{
   const index=compact.get(map.get('skin'+id));
   if(index===undefined)throw Error('Missing portrait vertex '+id);
   return index;
  };
  writeFileSync(join(output,role+'-'+row.revision+'.surface.json'),JSON.stringify({
   sha256:createHash('sha256').update(bytes).digest('hex'),
   surface:shading.surface.map(remap),parents:shading.parents.map(remap)
  }));
 }
 console.log(role,source,indices.length/3,compact.size,bytes.length,counts);
}
