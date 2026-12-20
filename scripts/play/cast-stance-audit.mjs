import {crossings} from './cast-crossings.mjs';
import {project} from './reference-tailor.mjs';
import {intervals} from './cast-wardrobe.mjs';

const round=x=>+x.toFixed(3);
const mean=v=>round(v.reduce((a,b)=>a+b,0)/v.length);
export const modes=['initial','camerasOnly','stanceOnly','current'];
export function selectMode(fit,mode){
 if(!modes.includes(mode))throw Error('Unknown stance comparison');
 const old=mode==='initial'||mode==='camerasOnly';
 const views=mode==='initial'||mode==='stanceOnly'?fit.original:fit.views;
 return {views,skin:old?fit.baseline:fit.skin,joints:old?fit.baseJoints:fit.joints};
}

export function residuals(v,marks,joints){
 return Object.entries(marks).map(([name,observed])=>{
  const j=joints[name],point=project(v,j.rest??j.xyz);
  const [dx,dy]=point.map((q,i)=>q-observed[i]);
  return {name,observed,point,dx,dy,error:Math.hypot(dx,dy)};
 });
}
const digit=r=>r.name.includes('-hand-')&&!r.name.endsWith('-hand-0');
const pose=r=>!r.name.includes('-hand-');
const filters={pose,fingers:digit,tips:r=>/hand-(4|8|12|16|20)$/.test(r.name),
 shoulders:r=>r.name.endsWith('shoulder'),wrists:r=>r.name.endsWith('wrist'),
 thumbs:r=>/hand-[1-4]$/.test(r.name)};
function summary(rows){
 const peaks=rows.slice().sort((a,b)=>b.error-a.error);
 return {n:rows.length,mean:mean(rows.map(r=>r.error)),max:round(peaks[0].error)};
}

// Test strict triangle crossings on both rounded meshes. The distance
// check concerns sampled vertices, not a guarantee of garment clearance.
function surface(skin,cut){
 const bands={};
 const test=crossings(skin,({lo})=>lo[1]<cut,null,(a,b,p)=>{
  const key=(p[0]>0?'right':'left')+(p[1]<900?'Hand':'Upper');
  bands[key]=(bands[key]||0)+1;
 });
 const gap={};
 for(const side of ['l','r']){
  const region=area=>skin.vertices.filter((p,i)=>p[1]>=610&&p[1]<=850&&skin.areas[i]===side+area);
  const hands=region('arm'),thigh=region('leg');
  let best=Infinity;
  for(const a of hands)for(const b of thigh){
   const d=(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
   if(d<best)best=d;
  }
  gap[side]=round(Math.sqrt(best));
 }
 return {triangles:test.count,crossings:test.hits.length,bands,handThighVertexGapMm:gap};
}

export function auditBody(fit,head,{actor,revision,rearCheck,cut}){
 const report={actor,revision,head,units:'native cell pixels unless noted',
  surface:{initial:surface(fit.baseline,cut),current:surface(fit.skin,cut)},sheets:{},views:{}};
 for(const [id,v] of Object.entries(fit.views)){
  const describe=a=>[a.camera[0],round(a.center),+a.scale.toFixed(7),round(a.level)];
  report.views[id]={prior:describe(fit.original[id]),current:describe(v),pose:[],fingers:[]};
 }
 report.order=modes;
 for(const mode of modes){
  const {views,joints,skin}=selectMode(fit,mode);
  for(const sheet of ['body','rear']){
   const rows=[];
   for(const [id,v] of Object.entries(views))if(id.startsWith(sheet)){
    const out=report.views[id],errors=residuals(v,fit.marks[id],joints);
    for(const k of ['pose','fingers'])out[k].push(summary(errors.filter(filters[k])).mean);
    if(rearCheck&&sheet==='rear'&&(mode==='initial'||mode==='current')){
     (out.nearHand??={})[mode]=rearCheck(v,skin,joints);
    }
    if(mode==='current'&&sheet==='rear'){
     out.signedY={};
     for(const label of ['shoulder','elbow','wrist','hip','knee','ankle','fingers']){
      const sample=errors.filter(label==='fingers'?digit:r=>r.name.endsWith(label));
      out.signedY[label]=mean(sample.map(r=>r.dy));
     }
    }
    rows.push(...errors);
   }
   (report.sheets[sheet]??={})[mode]=Object.fromEntries(Object.entries(filters)
    .map(([k,filter])=>[k,summary(rows.filter(filter))]));
  }
 }
 return report;
}

// Compare a projected underlayer with the clothed segmentation. Count
// spill in fixed bands. A hidden finger can still fall inside the mask.
export function spill(v,contours,pixels){
 const counts={shoulders:0,wrists:0,feet:0};
 for(let y=0;y<v.height;y++){
  const r=(y+.5)/v.height;
  const key=r>=.17&&r<.30?'shoulders':r>=.49&&r<.62?'wrists':r>=.90?'feet':null;
  if(!key)continue;
  const spans=intervals(contours,y+.5);
  for(let x=0;x<v.width;x++){
   if(pixels[4*(y*v.width+x)+3]>=128&&!spans.some(([a,b])=>a<=x+.5&&b>x+.5))counts[key]++;
  }
 }
 return counts;
}

export function stanceMarks(detections){
 const bones=['shoulder','elbow','wrist','hip','knee','ankle'];
 const joints=[11,13,15,23,25,27],sides=['left','right'];
 const marks={};
 for(const [n,d] of Object.entries(detections)){
  if(!/^(body-[1-6]|rear-[12])$/.test(n))continue;
  const m=marks[n]={};
  for(const [i,side] of sides.entries()){
   if(n===(i?'body-5':'body-3'))continue;
   for(const [b,k] of joints.entries()){
    const p=d.body[k+i];
    if(p[2]>.65)m[side+'-'+bones[b]]=p.slice(0,2);
   }
   for(const [k,p] of (d.hands[side]||[]).entries())m[side+'-hand-'+k]=p.slice(0,2);
  }
 }
 return marks;
}
