import {crossings} from './cast-crossings.mjs';
import {project} from './reference-tailor.mjs';
import {mairKeep} from './mair-facing.mjs';

const round=n=>+n.toFixed(3);
export function mairHandTips(fit,id,side){
 const result=[];
 for(let j=4;j<=20;j+=4){
  const key=side+'-hand-'+j,mark=fit.marks[id][key];
  if(!mark)continue;
  const [x,y]=project(fit.views[id],fit.joints[key].rest);
  result.push({j,mark:mark.map(round),joint:[round(x),round(y)],px:round(Math.hypot(x-mark[0],y-mark[1]))});
 }
 return result;
}

export function mairHandContact(fit,rig){
 const vertices=[],triangles=[],labels=[],hits={};
 const parts=[fit.skin,...rig.upper.filter(mairKeep),...rig.lower];
 const first=parts.length;
 parts.push(...rig.nails,...rig.facing);
 for(const [k,p] of parts.entries()){
  // Keep both ends of every triangle that could touch a new mesh.
  // Clipping a face to the test volume would lose long edge crossings.
  const map=new Map(),weld=new Map();
  const get=i=>{
   if(!map.has(i)){
    const pt=p.vertices[i].map(round),key=pt.join();
    if(!weld.has(key)){
     labels.push(k);
     weld.set(key,vertices.push(pt)-1);
    }
    map.set(i,weld.get(key));
   }
   return map.get(i);
  };
  for(const t of p.triangles){
   if(k<first){
    const v=t.map(i=>p.vertices[i]);
    const distant=(i,a,b)=>v.every(q=>q[i]<a)||v.every(q=>q[i]>b);
    if((distant(1,697,805)||distant(2,-15,110))&&
      (distant(1,1300,1521)||distant(0,-85,85)||distant(2,-90,170)))continue;
   }
   triangles.push(t.map(get));
  }
 }
 const owner=a=>labels[a.t[0]];
 const result=crossings({vertices,triangles},()=>true,(a,b)=>Math.max(owner(a),owner(b))>=first,(a,b,p)=>{
  const key=[owner(a),owner(b)].sort((i,j)=>i-j).map(j=>parts[j].name).join(' / ');
  const record=hits[key]??={count:0,first:p.map(round)};
  record.count++;
 });
 const cuffs={};
 for(const s of [1,-1]){
  const pts=fit.skin.vertices.filter(([x,y],i)=>s*x>200&&y>806&&y<995&&fit.skin.areas[i].endsWith('arm'));
  const cuff=rig.upper.find(p=>p.kind==='cuffBuff'&&p.vertices[0][0]*s>0);
  let gap=Infinity;
  for(const a of pts)for(const b of cuff.vertices)gap=Math.min(gap,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]));
  cuffs[s>0?'right':'left']={samples:pts.length,nearestVertexMm:round(gap)};
 }
 return {checked:result.count,crossings:result.hits.length,hits,cuffs};
}

export function mairInspect(stats){
 return (meshes,pixels,ids,xyz,depth,w,h)=>{
  Object.assign(stats,{hand:0,nails:{},neck:0,shirt:0,blue:0,edge:0});
  for(let i=0;i<ids.length;i++){
   if(!depth[i])continue;
   const part=meshes[ids[i]];
   if(part.kind==='mairNail')stats.nails[part.bed.id]=(stats.nails[part.bed.id]||0)+1;
   if(part.kind==='hand'){
    stats.hand++;
    if(i%w===0||i%w===w-1||i>=w*(h-1))stats.edge++;
   }
   if(part.kind==='form')stats.blue++;
   if(part.kind==='skin'&&xyz[3*i+1]<1495)stats.neck++;
   if(part.kind==='buffLinen')stats.shirt++;
  }
 };
}
