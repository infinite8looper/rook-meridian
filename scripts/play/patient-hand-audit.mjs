import {crossings} from './cast-crossings.mjs';
import {garmentTopology,panelGap} from './patient-shirt-audit.mjs';
import {project} from './reference-tailor.mjs';
import {digest} from './reference-set.mjs';

const round=t=>+t.toFixed(3);
const sub=(p,q)=>p.map((x,j)=>x-q[j]);
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
const unit=p=>p.map(x=>x/Math.hypot(...p));
const norm=(p,q)=>Math.hypot(...sub(p,q));
const mean=arr=>round(arr.reduce((a,b)=>a+b,0)/arr.length);
const names=['thumb','index','middle','ring','pinky'];

export function nailChecks(skin,nails,upper,lower){
 const report={},vertices=[],triangles=[],source=[];
 const cloth=[...upper,...lower].filter(m=>m.vertices.some(([,y])=>y>664&&y<775));
 const arm=skin.triangles.filter(t=>t.some(i=>skin.areas[i].endsWith('arm')&&skin.vertices[i][1]<798));
 for(const m of [{...skin,triangles:arm},...nails,...cloth]){
  const base=vertices.length;
  for(const p of m.vertices){source.push(m);vertices.push(p)}
  for(const t of m.triangles)triangles.push(t.map(i=>i+base));
 }
 // A nearby finger can overlap the bed in projection. Restrict accepted
 // crossings to a connected neighbourhood of the actual donor anchors.
 const adj=skin.vertices.map(()=>[]);
 for(const t of arm)for(const i of t)adj[i].push(t);
 const local={};
 for(const m of nails){
  const {ids,key,v,w,h,origin}=m.bed;
  const reach=new Set(ids);
  for(let pass=0;pass<5;pass++)for(const i of [...reach])for(const t of adj[i])for(const j of t)reach.add(j);
  local[key]=reach;
  const [last,tip]=skin.digits[key].slice(-2);
  const d=unit(sub(tip,last));
  let best=-Infinity,index=-1;
  for(const i of reach){
   const p=skin.vertices[i],e=dot(sub(p,tip),d);
   if(norm(p,tip)<10&&e>best){best=e;index=i}
  }
  if(index===-1)throw Error('No fingertip '+key);
  const shape=garmentTopology(m);
  report[key]={ids,shape,bedMm:[round(w*2),round(h*2)],chainCosine:round(dot(v,d)),bedToTipMm:round(norm(origin,tip)),
   tipIndex:index,tipMm:skin.vertices[index],axialOffsetMm:round(best),bedCrossings:0};
 }
 const find=t=>source[t.t[0]],nail=t=>find(t).kind==='nail';
 const failures={self:0,otherNail:0,clothing:0,remoteSkin:0};
 const test=crossings({vertices,triangles},t=>t.lo[1]<775&&t.hi[1]>663,(a,b)=>nail(a)||nail(b),(a,b)=>{
  const [p,q]=nail(a)?[a,b]:[b,a],m=find(p),key=m.bed.key;
  if(nail(q)){failures[m===find(q)?'self':'otherNail']++;return}
  if(find(q).kind!=='body'){failures.clothing++;return}
  if(!q.t.every(i=>local[key].has(i))){failures.remoteSkin++;return}
  report[key].bedCrossings++;
 });
 const minGap={mm:10};
 const bounds=pts=>{
  const columns=pts[0].map((_,i)=>pts.map(p=>p[i]));
  return {lo:columns.map(c=>Math.min(...c)),hi:columns.map(c=>Math.max(...c)),pts};
 };
 const overlap=(a,b)=>a.hi.every((v,k)=>v+minGap.mm>=b.lo[k]&&b.hi[k]+minGap.mm>=a.lo[k]);
 const faces=cloth.flatMap(m=>m.triangles.map(t=>({name:m.name,...bounds(t.map(i=>m.vertices[i]))})));
 for(const m of nails){
  const volume=bounds(m.vertices);
  const near=faces.filter(b=>overlap(volume,b));
  for(const t of m.triangles){
   const a=bounds(t.map(i=>m.vertices[i]));
   for(const b of near)if(overlap(a,b)){
    const gap=panelGap(a.pts,b.pts);
    if(gap<minGap.mm){minGap.mm=gap;minGap.parts=[m.name,b.name]}
   }
  }
 }
 minGap.capped=minGap.mm===10;
 minGap.mm=round(minGap.mm);
 return {geometry:digest(JSON.stringify(nails)),report,failures,minGap,tested:test.count};
}

export function handMeasurements(fit,nailAudit){
 const results={},summary={};
 for(const [id,view] of Object.entries(fit.views)){
  const marks=fit.marks[id],hands=results[id]={};
  for(const side of ['right','left']){
   if(id==='body-3'&&side==='left'||id==='body-5'&&side==='right')continue;
   const joints=[],tips=[];
   for(let j=0;j<21;j++){
    const label=side+'-hand-'+j,obs=marks[label];
    if(!obs)continue;
    const coord=fit.joints[label].rest,p=project(view,coord);
    const err=norm(obs,p);
    joints.push([j,...obs,...p.map(round),round(err)]);
    if(j>0&&j%4===0){
     const name=side+'-'+names[j/4-1];
     if(norm(coord,fit.skin.digits[name].at(-1))>1e-5)throw Error('Changed tip '+label);
     const point=project(view,nailAudit.report[name].tipMm);
     tips.push([j,...obs,...point.map(round),round(norm(point,obs)),round(err)]);
    }
   }
   if(!joints.length){hands[side]={partial:true,joints,tips};continue}
   hands[side]={joints,tips,handMean:mean(joints.map(row=>row[5])),surfaceMean:mean(tips.map(row=>row[5])),
    tipMean:mean(tips.map(row=>row[6]))};
  }
 }
 for(const prefix of ['body','rear']){
  const groups=Object.entries(results).filter(([id])=>id.startsWith(prefix)).flatMap(([,v])=>Object.values(v));
  const tips=groups.flatMap(row=>row.tips);
  summary[prefix]={hands:groups.filter(m=>m.tips.length).length,partial:groups.filter(m=>m.partial).length,
   tips:tips.length,tipMean:mean(tips.map(row=>row[6])),surfaceMean:mean(tips.map(row=>row[5])),
   worstSurface:Math.max(...tips.map(row=>row[5]))};
 }
 return {results,summary};
}
