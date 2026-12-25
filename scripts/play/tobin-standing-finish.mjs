import {readFileSync} from 'node:fs';
import {tobinHandFrames,finishTobinPortrait,finishTobinHands} from './tobin-hands.mjs';
import {tobinRoll,tobinNeck} from './tobin-shirt.mjs';
import {tobinPanel,tobinCloth,panelSampler,tobinWeave,finishTobinShirt} from './tobin-denim.mjs';
import {tobinWorkwear,tobinLowerColour,finishTobinLower} from './tobin-lower-pigment.mjs';
import {tobinHide,tobinPatina,finishTobinLeather} from './tobin-leather.mjs';
import {handPatches,handMaps,armSample,skinGrain} from './tobin-hands-pigment.mjs';
import {helpers} from './review-tobin.mjs';
import {tobinFinish} from './tobin-pigment.mjs';

// Use the same frozen functions as 08. Keep their math helpers local
// and leave all material readers outside the browser.
function handSource(){
 const code=readFileSync(new URL('./tobin-hands.mjs',import.meta.url),'utf8')
  .replace(/^import .*;$/gm,'').replace(/^export /gm,'');
 return `const {tobinHandFrames,finishTobinPortrait,finishTobinHands,tobinRoll,tobinNeck}=(()=>{
  const handPatches=${JSON.stringify(handPatches)};
  ${handMaps}
  ${armSample}
  ${skinGrain}
  ${code}
  const smooth=step;
  ${tobinRoll}
  ${tobinNeck}
  return {tobinHandFrames,finishTobinPortrait,finishTobinHands,tobinRoll,tobinNeck};
 })();`;
}

export const standingHelpers=[...helpers,tobinFinish,tobinPanel,panelSampler,tobinCloth,tobinWeave,
 finishTobinShirt,tobinWorkwear,tobinLowerColour,finishTobinLower,tobinHide,tobinPatina,
 finishTobinLeather,handSource(),tobinDisplay];

export function tobinDisplay(model){
 const prepared=model.map(m=>{
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const p of m.vertices)for(let k=0;k<3;k++){
   lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k]);
  }
  const bounds=Array.from({length:8},(_,n)=>lo.map((x,j)=>n&(1<<j)?hi[j]:x));
  const tool=m.layer==='apron'&&m.name.startsWith('Calipers');
  const key=tool?'tools':m.layer==='lower'?(m.kind.startsWith('boot')?'boots':'trousers'):m.control||m.layer;
  return {m,key,bounds,tool};
 });
 return (enabled,show,w,h,drag=false)=>{
  const meshes=[];
  for(const [i,{m,key,bounds,tool}] of prepared.entries()){
   if(!enabled(key)||tool&&!enabled('apron'))continue;
   if(drag&&m.fibre&&i%5)continue;
   // The complete crown casts a contact shadow even just outside a crop.
   if(m.kind==='roots'){meshes.push(m);continue}
   const corners=bounds.map(show);
   if(corners.every(p=>p[0]<0)||corners.every(p=>p[0]>w)||
      corners.every(p=>p[1]<0)||corners.every(p=>p[1]>h))continue;
   meshes.push(m);
  }
  return meshes;
 };
}

// Skin starts in neutral grey for the portrait and arm light models.
// Leave the covered zones blue even with individual layers removed.
export function finishTobinStanding(meshes,p,ids,xyz,depth,w,h,sheets,views,on,S,C,ppm,skin,stats){
 // If local browser image access fails, the neutral form is still usable.
 on=on&&sheets.body&&sheets.face&&sheets.rear;
 const grey=on?p.slice():p;
 if(on){
  const frames=sheets.frames??=tobinHandFrames(skin);
  const record=stats?(i,area,key)=>{
   if(area==='arm')stats.hand++;
   else stats.throat++;
   if(key)stats.nails.add(key);
  }:undefined;
  finishTobinShirt(meshes,p,ids,xyz,depth,w,h,sheets,views,true);
  finishTobinLower(meshes,p,ids,xyz,depth,w,h,sheets,views,true);
  finishTobinLeather(meshes,p,ids,xyz,depth,w,h,sheets,views,true);
  finishTobinPortrait(meshes,p,ids,xyz,depth,w,h,sheets,views,true,S,C);
  finishTobinHands(meshes,p,ids,xyz,depth,w,h,sheets,views,true,frames,ppm,record);
 }
 const shirt=meshes.some(m=>m.layer==='shirt');
 for(let i=0;i<depth.length;i++){
  if(!depth[i]||meshes[ids[i]].kind!=='skin')continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],a=Math.abs(x);
  if(on){
   if(y>=1480||y>1345&&a<100&&(shirt||y>=tobinNeck(x,z)))continue;
   // The sloping back of the shoulder peeks over the collar at
   // oblique angles. The 03 pass already shades this exposed sliver.
   if(shirt&&y>1430&&a<112&&Math.abs(z)<44){
    if(stats)stats.collar++;
    continue;
   }
   if(y>646&&y<1140&&a>(y<940?184.5:165)&&(shirt||y<=tobinRoll(x,z)))continue;
  }
  const j=4*i;
  // The upper body is shaded by the portrait pass so read construction
  // lighting from the original buffer for covered shoulder samples.
  const light=grey[j]/128;
  p[j]=116*light;p[j+1]=173*light;p[j+2]=208*light;
  if(stats)stats.blue++;
 }
}
