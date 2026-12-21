// Keep the first 26 s lens for the second key. It never sees these
// annotations, so neither body nor camera is refit during measurement.
import {readFileSync} from 'node:fs';
import {project} from './apron-fit.mjs';
export const transfer=JSON.parse(readFileSync(new URL('../../docs/reference/hearth-apron/transfer.json',import.meta.url)));
export function strideFit(cam,fits){
 const rows={},projected={};
 for(const [role,{origin,head,limbs}] of Object.entries(fits)){
  const point=p=>project(cam,p.map((x,i)=>x+origin[i]));
  projected[role+'Head']=point(head);
  for(const limb of limbs){
   const name=role+(limb.side>0?'Near':'Far');
   for(const bone of ['shoulder','elbow','wrist','pelvis','knee','ankle']){
    const id=bone==='pelvis'?'Hip':bone[0].toUpperCase()+bone.slice(1);
    projected[name+id]=point(limb[bone]);
   }
  }
 }
 for(const [key,goal] of Object.entries(transfer.marks)){
  const seen=projected[key],error=Math.hypot(...seen.map((v,i)=>v-goal[i]));
  rows[key]={seen,goal,error};
 }
 const rms=Math.sqrt(Object.values(rows).reduce((sum,r)=>sum+r.error**2,0)/Object.keys(rows).length);
 return {at:transfer.at,rms,rows};
}
