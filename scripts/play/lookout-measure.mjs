// Lantern lookout. Coordinates are local to the 512-square portrait cells.
// The first six numbers per row are yaw, scale (px/mm), optical axis,
// eye reference row, roll (degrees) and eye height in fitting millimetres.
import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {locate} from './reference-tailor.mjs';

export const lookoutArt=fileURLToPath(new URL('../../docs/art-reference/hearth/lookout-01',import.meta.url));
const frames=[
 [0,1.526,274.8,191.6,-.24,1615],[34.5,1.456,251.8,186.9,-.46,1615],
 [90,1.407,247.4,182.5,.2,1615],[180,1.49,258.2,191,0,1615],
 [-90,1.413,273.1,181.1,-.25,1615],[-35.4,1.439,268.5,184.8,-1.84,1615]
];
// The profiles hallucinate a far eye and tuck the point of the chin
// inside the jaw. Replace the visible profile picks, omit the far side.
export const picks={
 1:[[423,233],[95,231]],4:[[422,224],[97,223]],5:[[416,215],[103,214]],
 6:[[399,192],[120,190]],168:[[393,181],[126,180]],
 9:[[394,163],[123,161]],151:[[391,143],[126,140]],10:[[383,124],[134,122]],
 0:[[405,261],[111,258]],13:[[399,271],[116,267]],17:[[400,284],[115,282]],
 152:[[375,326],[139,324]],175:[[386,323],[130,321]],199:[[391,312],[122,310]],
 61:[[381,274],null],291:[null,[137,270]],468:[[377,183],null],473:[null,[148,180]]
};
export function registerLookout({views,detections}){
 for(const [i,[yaw,scale,center,row,roll,eye]] of frames.entries()){
  const v=views['face-'+(i+1)];
  const angle=yaw*Math.PI/180,r=roll*Math.PI/180;
  const level=eye+(row-256)/scale;
  Object.assign(v,{scale,center,level,sin:Math.sin(angle),cos:Math.cos(angle),
   rollSin:Math.sin(r),rollCos:Math.cos(r),camera:[yaw,center,level/1000,512/scale/1000,roll]});
 }
 const points={};
 for(const [index,[r,l]] of Object.entries(picks)){
  const marks={'face-1':detections['face-1'].face[index]};
  if(r)marks['face-3']=r;
  if(l)marks['face-5']=l;
  for(const id of ['face-2','face-6'])marks[id]=detections[id].face[index];
  const point=locate(views,'Lookout '+index,marks,new Set(['face-2','face-6']));
  if(index==='468'||index==='473'){
   point.apex=point.xyz;
   point.xyz=point.xyz.map((x,j)=>j===2?x-16:x);
  }
  points['face-'+index]=point;
 }
 return points;
}
export function prepareLookout(donor){
 return prepareCast(lookoutArt,donor,registerLookout);
}
