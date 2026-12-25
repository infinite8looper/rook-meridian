import {vanTrousers} from './van-esch-lower.mjs';
import {vanBoots} from './van-esch-lower-boots.mjs';
import {footwear} from './van-esch-lower-laces.mjs';
import {trouserDetails} from './van-esch-lower-details.mjs';

export function surveyClothing(skin){
 const parts=[vanTrousers(skin),...vanBoots()];
 trouserDetails(parts,parts[0]);
 footwear(parts,parts[1],1);
 footwear(parts,parts[2],-1);
 for(const m of parts)for(const p of m.vertices)for(let k=0;k<3;k++){
  if(!Number.isFinite(p[k]))throw Error('Invalid vertex on '+m.name);
  p[k]=+p[k].toFixed(4);
 }
 return parts;
}
