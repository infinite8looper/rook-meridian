// Port watch, 01 portrait cells. Observations are local pixels. The
// chin strap, helmet brim and webbing are not anatomical landmarks.
import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {locate} from './reference-tailor.mjs';
export const watchArt=fileURLToPath(new URL('../../docs/art-reference/hearth/port-watch-01',import.meta.url));
const frames=[
 [0,1.836,261.6,195.5,0],[35.6,1.792,239,198,.92],
 [90,1.77,211,196,.14],[180,1.798,257,197,0],
 [-90,1.758,302,195,-.18],[-36.8,1.797,304,194,-1.7]
];
// The far corner, far eye and helmet-covered brow are unreliable in
// strict profile. Include just the observable side of each pair.
const profiles={
 1:[[442,249],[72,248]],4:[[440,240],[76,237]],5:[[430,230],[83,227]],
 6:[[414,211],[99,208]],168:[[409,193],[103,190]],9:[[413,169],[102,166]],
 151:[[408,143],[107,141]],0:[[434,290],[80,285]],13:[[437,301],[76,297]],
 17:[[433,317],[79,314]],152:[[399,378],[116,377]],175:[[416,375],[99,374]],
 199:[[421,355],[94,355]],61:[[399,303],null],291:[null,[113,299]],
 468:[[388,196],null],473:[null,[128,195]]
};
export function registerWatch({views,detections}){
 for(const [i,[yaw,scale,center,row,roll]] of frames.entries()){
  const a=yaw*Math.PI/180,r=roll*Math.PI/180,level=1608+(row-256)/scale;
  Object.assign(views['face-'+(i+1)],{level,center,scale,sin:Math.sin(a),cos:Math.cos(a),
   rollSin:Math.sin(r),rollCos:Math.cos(r),camera:[yaw,center,level/1000,.512/scale,roll]});
 }
 const points={};
 for(const [k,[right,left]] of Object.entries(profiles)){
  const marks={'face-1':detections['face-1'].face[k],'face-2':detections['face-2'].face[k],
   'face-6':detections['face-6'].face[k]};
  if(right)marks['face-3']=right;
  if(left)marks['face-5']=left;
  const point=locate(views,'Watch '+k,marks,new Set(['face-2','face-6']));
  if(k==='468'||k==='473'){
   point.apex=point.xyz;
   point.xyz=point.xyz.map((q,i)=>i===2?q-16:q);
  }
  points['face-'+k]=point;
 }
 return points;
}
export const prepareWatch=donor=>prepareCast(watchArt,donor,registerWatch);
