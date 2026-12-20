import {collarIslands,collarFinish} from './medic-standing-trim.mjs';
import {medicFinish,medicHelpers} from './medic-pigment.mjs';
import {project} from './reference-tailor.mjs';
import {bell,clamp} from './medic-lower.mjs';
import {wrist,neck} from './medic-shirt.mjs';
import {lining} from './medic-shirt-review.mjs';
import {lowerLining} from './medic-lower-details.mjs';
import {medicSwatches,dyeMedicShirt} from './medic-shirt-pigment.mjs';
import {lowerSwatches,dyeMedicLower} from './medic-lower-pigment.mjs';
import {medicHandMaps,registerHands,finishMedicHands,finishMedicNeck} from './medic-hand-pigment.mjs';

// Keep the measured 05 and 06 fabrics and the 07 wrist and neckline
// functions in the exported page, including their module-local helpers.
const helpers=`const wrist=(x,z)=>{const {abs}=Math;return (${wrist})(x,z)};
const neck=(x,z)=>{const clamp=x=>Math.min(1,Math.max(0,x)),bell=${bell};return (${neck})(x,z)};
const dyeMedicLower=(()=>{
 const {min,max}=Math,range=8000,clamp=${clamp},bell=${bell};
 ${project}
 return ${dyeMedicLower};
})();
const reverse=m=>({...m,name:m.name+' inside',kind:'lining',triangles:m.triangles.map(([a,b,c])=>[a,c,b])});
const lowerLining=${lowerLining};`;

// Split material groups at display time only. The original standing
// surface remains connected at the neck and both wrists in the export.
export function medicDisplay([body,...parts]){
 const index=new Set(body.handFaces),hands=[],rest=[];
 body.triangles.forEach((t,i)=>(index.has(i)?hands:rest).push(t));
 const upper=parts.filter(m=>m.layer==='jacket');
 const lower=parts.filter(m=>m.layer==='trousers'||m.layer==='boots');
 const pieces=[{...body,triangles:rest},{...body,kind:'hand',triangles:hands},
  ...parts,...lining(upper),...lowerLining(lower)];
 const groups=pieces.map(m=>{
  const a=[Infinity,Infinity,Infinity],b=[-Infinity,-Infinity,-Infinity];
  for(const p of m.vertices)for(let j=0;j<3;j++){
   a[j]=Math.min(a[j],p[j]);b[j]=Math.max(b[j],p[j]);
  }
  const box=Array.from({length:8},(_,i)=>a.map((v,j)=>i&(1<<j)?b[j]:v));
  return {m,box,patch:m.layer==='jacket'&&/^(Back square|Badge |Cross )/.test(m.name)};
 });
 return (enabled,show,w,h,drag=false)=>{
  const draw=[];
  for(const [i,{m,box,patch}] of groups.entries()){
   if(!enabled(m.control||m.layer)||patch&&!enabled('patches')||drag&&m.fibre&&i%5)continue;
   const p=box.map(show);
   if(p.every(q=>q[0]<0)||p.every(q=>q[0]>w)||p.every(q=>q[1]<0)||p.every(q=>q[1]>h))continue;
   draw.push(m);
  }
  return draw;
 };
}

export function finishMedicStanding(parts,pixels,ids,xyz,depth,w,h,sheets,views,on,S,C,ppm,body,stats){
 const jacket=parts.some(m=>m.layer==='jacket');
 const textured=on&&sheets.face&&sheets.rear&&sheets.body;
 const head=new Uint8Array(depth.length),hands=new Uint8Array(depth.length);
 let portrait=false,palms=false;
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const m=parts[ids[i]],k=i*4,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  let covered=false;
  if(m.kind==='hand'||m.kind==='nail'){
   if(y<=wrist(x,z)+(jacket?15:0)){
    hands[i]=1;palms=true;
    if(stats){stats.hand++;if(m.kind==='nail')stats.nails.add(m.bed.key)}
   }else covered=true;
  }else if(m.kind==='skin'){
   if(y>=1472){
    head[i]=1;portrait=true;
    if(stats&&y<1547)stats.throat++;
   }else covered=true;
  }else if(m.layer==='base'||m.layer==='hair'){
   head[i]=1;portrait=true;
  }else if(stats&&Object.hasOwn(stats,m.layer))stats[m.layer]++;
  if(covered){
   pixels[k]=65;pixels[k+1]=154;pixels[k+2]=218;pixels[k+3]=255;
   if(stats)stats.blue++;
  }
 }
 if(!textured)return;
 if(jacket)dyeMedicShirt(parts,pixels,ids,xyz,depth,w,h,sheets,views);
 if(parts.some(m=>m.layer==='trousers'||m.layer==='boots'))
  dyeMedicLower(parts,pixels,ids,xyz,depth,w,h,sheets,views);
 if(portrait){
  medicFinish(parts,pixels,ids,xyz,head,w,h,sheets,views,true,S,C);
  if(jacket)finishMedicNeck(parts,pixels,ids,xyz,head,w,h,sheets,views);
 }
 if(jacket)collarFinish(parts,pixels,ids,xyz,depth,sheets,views);
 if(palms){
  sheets.handFrame=registerHands(body,parts.filter(m=>m.kind==='nail'));
  finishMedicHands(parts,pixels,ids,xyz,hands,w,h,sheets,views);
  // Release the baked 07 cuff falloff when inspecting hands alone.
  if(!jacket)for(let i=0;i<hands.length;i++)if(hands[i]&&xyz[3*i+1]>843){
   const d=xyz[3*i+1]-wrist(xyz[3*i],xyz[3*i+2]);
   const gain=1-.355*Math.exp(-((d/8.8)**2))-.166*Math.exp(-((d/22)**2));
   for(let c=0;c<3;c++)pixels[4*i+c]/=gain;
  }
 }
}
export const standingHelpers=[...medicHelpers,medicFinish,helpers,lining,
 medicSwatches,dyeMedicShirt,lowerSwatches,
 medicHandMaps,registerHands,finishMedicHands,finishMedicNeck,collarIslands,collarFinish,medicDisplay];
