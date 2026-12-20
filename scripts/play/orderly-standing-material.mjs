import {orderlyTrimMaps,orderlyTrim} from './orderly-standing-trim.mjs';
import {orderlyFinish,orderlyHelpers} from './orderly-pigment.mjs';
import {wrist} from './orderly-shirt.mjs';
import {lining} from './orderly-shirt-review.mjs';
import {lowerLining} from './orderly-lower-details.mjs';
import {orderlySwatches,dyeOrderlyShirt} from './orderly-shirt-pigment.mjs';
import {lowerSwatches,dyeOrderlyLower} from './orderly-lower-pigment.mjs';
import {orderlyHandMaps,registerHands,finishOrderlyHands,finishOrderlyNeck} from './orderly-hand-pigment.mjs';

// Keep the measured 05 and 06 fabrics and the 07 wrist and neckline
// functions in the exported page, including their module-local helpers.
const helpers=`const {abs}=Math;
const wrist=${wrist};
const reverse=m=>({...m,name:m.name+' inside',kind:'lining',triangles:m.triangles.map(([a,b,c])=>[a,c,b])});
const lowerLining=${lowerLining};`;

// Split material groups at display time only. The original standing
// surface remains connected at the neck and both wrists in the export.
export function orderlyDisplay([body,...parts]){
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
  return {m,box,patch:m.layer==='jacket'&&/^(Chest|Back) (square|cross |border |hem )/.test(m.name)};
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

export function finishOrderlyStanding(parts,pixels,ids,xyz,depth,w,h,sheets,views,on,S,C,ppm,body,stats){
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
   if(y>=1478){
    head[i]=1;portrait=true;
    if(stats&&y<1530)stats.throat++;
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
 if(jacket)dyeOrderlyShirt(parts,pixels,ids,xyz,depth,w,h,sheets,views);
 if(parts.some(m=>m.layer==='trousers'||m.layer==='boots'))
  dyeOrderlyLower(parts,pixels,ids,xyz,depth,w,h,sheets,views);
 if(portrait){
  orderlyFinish(parts,pixels,ids,xyz,head,w,h,sheets,views,true,S,C);
  if(jacket)finishOrderlyNeck(parts,pixels,ids,xyz,head,w,h,sheets,views);
 }
 if(jacket||portrait)orderlyTrim(parts,pixels,ids,xyz,depth,sheets,views);
 if(palms){
  sheets.handFrame=registerHands(body,parts.filter(m=>m.kind==='nail'));
  finishOrderlyHands(parts,pixels,ids,xyz,hands,w,h,sheets,views);
  // Release the baked 07 cuff falloff when inspecting hands alone.
  if(!jacket)for(let i=0;i<hands.length;i++)if(hands[i]&&xyz[3*i+1]>855){
   const d=xyz[3*i+1]-wrist(xyz[3*i],xyz[3*i+2]);
   const gain=1-.275*Math.exp(-((d/10.5)**2))-.102*Math.exp(-((d/23)**2));
   for(let c=0;c<3;c++)pixels[4*i+c]/=gain;
  }
 }
}
export const standingHelpers=[...orderlyHelpers,orderlyFinish,helpers,lining,
 orderlySwatches,dyeOrderlyShirt,lowerSwatches,dyeOrderlyLower,
 orderlyHandMaps,registerHands,finishOrderlyHands,finishOrderlyNeck,orderlyTrimMaps,orderlyTrim,orderlyDisplay];
