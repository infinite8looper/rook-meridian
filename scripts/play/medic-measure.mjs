// Slate medic. Measured on her six local 512 px cells. Degrees for
// both yaw and roll. Retain the original automatic marks for overlays.
import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {locate} from './reference-tailor.mjs';

export const medicArt=fileURLToPath(new URL('../../docs/art-reference/hearth/medic-01',import.meta.url));
export const eyeHeight=1631;
export const frames=[
 // yaw, px per fitting mm, centre, eye row, roll
 [0,1.668,259.3,187.4,-.12],[34.1,1.682,243,185.7,.33],
 [90,1.665,216.5,187.8,0],[180,1.682,262.4,187,0],
 [-90,1.664,296.1,186,0],[-34.8,1.65,269.9,182.3,-1.67]
];
// Visible iris only. The detectors placed the chin inside the lit face
// and followed an invisible second eye behind both profile silhouettes.
export const picks={
 1:[[431,243],[81,242]],4:[[432,236],[80,235]],5:[[425,224],[89,223]],
 6:[[400,195],[111,192]],168:[[398,185],[114,183]],9:[[403,160],[108,159]],
 151:[[398,133],[114,131]],10:[[392,109],[120,107]],
 0:[[421,282],[90,282]],13:[[417,294],[94,293]],17:[[417,309],[94,308]],
 152:[[388,360],[124,360]],175:[[403,354],[108,354]],199:[[410,343],[100,342]],
 61:[[384,294],null],291:[null,[128,294]],468:[[377.5,188],null],473:[null,[134,186]]
};

export function registerMedic({views,detections}){
 const held=new Set(['face-2','face-6']),joints={};
 for(const [i,[yaw,scale,center,row,roll]] of frames.entries()){
  const a=yaw*Math.PI/180,r=roll*Math.PI/180,level=eyeHeight+(row-256)/scale;
  Object.assign(views['face-'+(1+i)],{scale,center,level,sin:Math.sin(a),cos:Math.cos(a),
   rollSin:Math.sin(r),rollCos:Math.cos(r),camera:[yaw,center,level/1000,.512/scale,roll]});
 }
 for(const [key,[r,l]] of Object.entries(picks)){
  const marks={'face-1':detections['face-1'].face[key]};
  if(r)marks['face-3']=r;
  if(l)marks['face-5']=l;
  for(const id of held)marks[id]=detections[id].face[key];
  const point=locate(views,'Medic '+key,marks,held);
  if(key==='468'||key==='473'){
   point.apex=point.xyz;
   point.xyz=point.xyz.map((x,k)=>k===2?x-16:x);
  }
  joints['face-'+key]=point;
 }
 return joints;
}
export const prepareMedic=donor=>prepareCast(medicArt,donor,registerMedic);
