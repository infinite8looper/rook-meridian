import {fatherRow,opening} from './father-shirt.mjs';
import {crossings} from './cast-crossings.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {project} from './reference-tailor.mjs';
import {checkFatherCloth} from './father-cloth-audit.mjs';

const round=v=>+v.toFixed(3);

export function fatherTips(fit,id,side){
 const tips=[];
 for(const j of [4,8,12,16,20]){
  const key=side+'-hand-'+j,detected=fit.marks[id][key];
  if(!detected)continue;
  const joint=project(fit.views[id],fit.joints[key].rest);
  tips.push({j,detected:detected.map(round),joint:joint.map(round),
   px:round(Math.hypot(joint[0]-detected[0],joint[1]-detected[1]))});
 }
 return tips;
}

export function fatherContacts(fit,rig){
 const {upper,lower,nails}=rig,vertices=[],triangles=[];
 const [lo,hi]=[Math.min,Math.max].map(f=>f(...nails.flatMap(m=>m.vertices.map(p=>p[1]))));
 let end=0;
 for(const [index,m] of [...nails,fit.skin,...upper,...lower].entries()){
  if(m.name?.endsWith(' inside'))continue;
  const start=vertices.length;
  if(index===nails.length)end=start;
  const faces=m.triangles.filter(t=>t.some(i=>m.vertices[i][1]>=lo)&&t.some(i=>m.vertices[i][1]<=hi));
  if(!faces.length)continue;
  for(const p of m.vertices)vertices.push(p);
  for(const t of faces)triangles.push(t.map(i=>i+start));
 }
 const {hits,count}=crossings({vertices,triangles},()=>true,(a,b)=>a.t[0]<end||b.t[0]<end);
 const cloth=checkFatherCloth(fit.skin,upper);
 return {cloth,plates:{count:nails.length,y:[lo,hi],triangles:count,crossings:hits.length}};
}

// Count frontmost samples before resolving the 2x2 coverage of paired
// crops and turn frames. The underside views use a single sample.
export function fatherSamples(out,checkThroat=false){
 Object.assign(out,{blue:0,hand:0,neck:0,coat:0,shirt:0,nails:{},edge:0,gaps:0});
 return (m,p,ids,xyz,d,w,h)=>{
  for(let i=0;i<d.length;i++){
   const x=i%w,y=Math.floor(i/w);
   if(!d[i]){
    if(checkThroat&&Math.abs(x+.5-w/2)<35*2.96&&y>=52*2.96&&y<159*2.96)out.gaps++;
    continue;
   }
   const part=m[ids[i]];
   if(part.kind==='blue')out.blue++;
   if(part.kind==='neck')out.neck++;
   if(part.layer==='coat'||part.layer==='shirt')out[part.layer]++;
   if(part.kind==='hand')out.hand++;
   if(part.kind==='nail'){
    const key=part.bed.key;
    out.nails[key]=(out.nails[key]||0)+1;
   }
   if((part.kind==='hand'||part.kind==='nail')&&(x===0||x===w-1||y===h-1||y===0))out.edge++;
  }
 };
}

// Occlusion control on the full two-arm assembly at one sample/mm.
// Reconstruct the missing front strip of the waterproof and project it
// at the same angle. Allow one pixel at each edge for discretisation.
function waistSpan(y,S,C){
 const field=fatherRow(y,true),l=-opening(-1,y),r=opening(1,y);
 const u=[];
 for(let j=0;j<=16;j++){
  const x=l+(r-l)*j/16;
  let lo=22,hi=260;
  for(let k=0;k<14;k++){
   const z=(lo+hi)/2;
   if(field(x,z)>0)hi=z;else lo=z;
  }
  u.push(350+S*lo-C*x);
 }
 return [Math.min(...u)-1,Math.max(...u)+1];
}

export function fatherWaist(rig,model,angle){
 const a=angle*Math.PI/180,S=Math.sin(a),C=Math.cos(a);
 const at=([x,y,z])=>[350+z*S-x*C,950-y,x*S+z*C];
 const spans=new Map(),check={blue:0,shirt:0,unexpected:0,hand:0,denim:0,coat:0};
 shadeConstruction(model,at,rig.colors,700,270,S,C,(m,p,ids,xyz,d)=>{
  for(let i=0;i<d.length;i++)if(d[i]){
   const part=m[ids[i]];
   if(part.kind==='blue')check.blue++;
   else if(part.layer==='shirt'){
    check.shirt++;
    const y=Math.round(xyz[3*i+1]),u=i%700+.5;
    if(!spans.has(y))spans.set(y,waistSpan(y,S,C));
    const [l,r]=spans.get(y);
    if(u<l||u>r||C<=1e-8||xyz[3*i+2]<22)check.unexpected++;
   }
   else if(part.kind==='hand')check.hand++;
   else if(part.layer==='coat')check.coat++;
   else if(part.layer==='lower')check.denim++;
  }
 });
 return check;
}
