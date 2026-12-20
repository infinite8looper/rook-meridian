import {crossings} from './cast-crossings.mjs';
import {project} from './reference-tailor.mjs';

const round=n=>+n.toFixed(3);
export function fitterHandTips(fit,id,side){
 const result=[];
 for(let j=4;j<=20;j+=4){
  const key=side+'-hand-'+j,mark=fit.marks[id][key];
  if(!mark)continue;
  const [x,y]=project(fit.views[id],fit.joints[key].rest);
  result.push({j,mark:mark.map(round),joint:[round(x),round(y)],px:round(Math.hypot(x-mark[0],y-mark[1]))});
 }
 return result;
}

export function fitterHandContact(fit,rig){
 const vertices=[],triangles=[],hits={};
 const parts=[fit.skin,...rig.upper.filter(m=>!m.inner),...rig.lower.filter(m=>!m.inner)];
 const first=parts.length;
 const lips=new Map(),ownerId=new Map();
 const neck=first+rig.nails.length+rig.cuffs.length;
 parts.push(...rig.nails,...rig.cuffs,...rig.turns.filter(m=>!m.inner));
 const bounds=parts.slice(first).map(m=>[0,1,2].map(j=>{
  const axis=m.vertices.map(p=>p[j]);
  return [Math.min(...axis)-.001,Math.max(...axis)+.001];
 }));
 for(const [k,p] of parts.entries()){
  // Keep both ends of every triangle that could touch a new mesh.
  // Clipping a face to the test volume would lose long edge crossings.
  const map=new Map(),weld=new Map();
  const get=i=>{
   if(!map.has(i)){
    const pt=p.vertices[i].map(round),key=pt.join();
    if(!weld.has(key)){
     if(p.kind==='innerDrill'&&lips.has(key)){
      weld.set(key,lips.get(key));map.set(i,weld.get(key));return weld.get(key);
     }
     if(p.name.endsWith('cuff turn'))lips.set(key,vertices.length);
     weld.set(key,vertices.push(pt)-1);
    }
    map.set(i,weld.get(key));
   }
   return map.get(i);
  };
  for(const t of p.triangles){
   if(k<first){
    const [a,b,c]=t.map(i=>p.vertices[i]);
    if(!bounds.some(box=>{
     for(let j=0;j<3;j++)if(Math.max(a[j],b[j],c[j])<box[j][0]||Math.min(a[j],b[j],c[j])>box[j][1])return false;
     return true;
    }))continue;
   }
   const tri=t.map(get);
   triangles.push(tri);ownerId.set(tri,k);
  }
 }
 const owner=a=>ownerId.get(a.t),sewn={};
 const result=crossings({vertices,triangles},()=>true,(a,b)=>Math.max(owner(a),owner(b))>=first,(a,b,p)=>{
  const key=[owner(a),owner(b)].sort((i,j)=>i-j).map(j=>parts[j].name).join(' / ');
  const low=Math.min(owner(a),owner(b)),high=Math.max(owner(a),owner(b));
  if(high>=neck&&low<first&&low>0&&/ (neckline stay|neck stand)$/.test(parts[low].name)){
   sewn[key]=(sewn[key]??0)+1;return;
  }
  const record=hits[key]??={count:0,first:p.map(round)};
  record.count++;
 });
 const cuffs={};
 for(const s of [1,-1]){
  const pts=fit.skin.vertices.filter(([x,y],i)=>s*x>200&&y>806&&y<995&&fit.skin.areas[i].endsWith('arm'));
  const cuff=rig.cuffs.find(p=>p.kind==='innerDrill'&&p.vertices[0][0]*s>0);
  let gap=Infinity;
  for(const a of pts)for(const b of cuff.vertices)gap=Math.min(gap,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]));
  cuffs[s>0?'right':'left']={samples:pts.length,nearestVertexMm:round(gap),gapBeforeMm:[Math.min(...cuff.clearance),Math.max(...cuff.clearance)]};
 }
 const crossingsTotal=Object.values(hits).reduce((n,h)=>n+h.count,0);
 return {checked:result.count,crossings:crossingsTotal,hits,sewn,cuffs};
}

export function fitterInspect(stats){
 return (meshes,pixels,ids,xyz,depth,w,h)=>{
  Object.assign(stats,{hand:0,nails:{},neck:0,shirt:0,blue:0,edge:0});
  for(let i=0;i<ids.length;i++){
   if(!depth[i])continue;
   const part=meshes[ids[i]];
   if(part.kind==='fitterNail')stats.nails[part.bed.id]=(stats.nails[part.bed.id]||0)+1;
   if(part.kind==='hand'){
    stats.hand++;
    if(i%w===0||i%w===w-1||i>=w*(h-1))stats.edge++;
   }
   if(part.kind==='form')stats.blue++;
   if(part.kind==='skin'&&xyz[3*i+1]<1495)stats.neck++;
   if(part.kind==='cotton'||part.kind==='rib')stats.shirt++;
  }
 };
}
