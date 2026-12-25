import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {roundPart} from './kez-skin.mjs';
import {kezExpression} from './kez-expression.mjs';
import {project} from './reference-tailor.mjs';
import {auditBody} from './cast-stance-audit.mjs';
export {residuals,modes,selectMode,spill} from './cast-stance-audit.mjs';

const round=x=>+x.toFixed(3);
// Use 04 itself, including all curl strands and both globes. Check
// the body-side cut through the neck before placing the frozen head.
export function head04(fit,site){
 const proof=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/kez-portrait-04.json',import.meta.url)));
 const page=readFileSync(join(site,'index.html'),'utf8');
 if(digest(page)!==proof.page)throw Error('Expected the exact Kez Portrait 04 page');
 const {model}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 const key=m=>digest(JSON.stringify([m.vertices,m.triangles]));
 const expected=key(model[0]);
 for(const mesh of [fit.baseline,fit.skin]){
  const {areas,digits,...skin}=mesh;
  const cap=roundPart(trimPanel(skin,(_,y)=>y-1464));
  const [result]=kezExpression([cap]);
  if(key(result)!==expected)throw Error('Kez neck or head changed');
 }
 return {model,proof:{page:proof.page,geometry:expected,triangles:proof.triangles,cutMm:1464}};
}

// Independent visual picks on the high-resolution rear cells. The
// wrist is usually inside the cuff, so this comparison is approximate.
// Use the distal envelope, not a guess about which fingertip is visible.
function rearCheck(v,skin,joints){
 const right=v.name==='rear-1',arm=right?'rarm':'larm';
 const cuff=right?[424,707]:[115,707];
 const wrist=joints[right?'right-wrist':'left-wrist'];
 const centre=project(v,wrist.rest??wrist.xyz);
 let bottom=-Infinity;
 for(const [i,p] of skin.vertices.entries()){
  if(skin.areas[i]===arm&&p[1]<850)bottom=Math.max(bottom,project(v,p)[1]);
 }
 return {cuff,projectedWrist:centre.map(round),paintedBottom:813,
  projectedBottom:round(bottom),bottomError:round(bottom-813)};
}

export function auditStance(fit,head){
 return auditBody(fit,head,{actor:'Kez',revision:5,rearCheck,cut:1464});
}
