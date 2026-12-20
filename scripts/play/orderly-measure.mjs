// Hearth medical orderly. 512 px portrait cells, roll and yaw in degrees.
import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {locate} from './reference-tailor.mjs';

export const orderlyArt=fileURLToPath(new URL('../../docs/art-reference/hearth/orderly-01',import.meta.url));
export const eyeHeight=1638;
export const frames=[
 // yaw, scale, axis, pupil row, roll
 [0,1.746,263.8,184.2,.34],[35.7,1.754,235,184.3,.94],
 [90,1.747,202.8,187.5,0],[180,1.709,261,185,0],
 [-90,1.744,309.4,185.6,0],[-31.7,1.765,279.4,186.7,-.25]
];
// False detections through the skull in BOTH profiles. Use only a visible
// sliver of iris, trace the actual lower chin below the detector's pick.
export const picks={
 1:[[433,244],[80,242]],4:[[430,235],[82,234]],5:[[417,221],[95,220]],
 6:[[398,193],[115,191]],168:[[395,184],[118,182]],
 9:[[401,158],[111,157]],151:[[392,130],[119,128]],10:[[374,93],[137,92]],
 0:[[427,287],[85,285]],13:[[420,300],[92,297]],17:[[424,315],[87,313]],
 152:[[389,381],[116,379]],175:[[408,374],[101,372]],199:[[418,357],[93,356]],
 61:[[385,302],null],291:[null,[127,300]],468:[[374,188],null],473:[null,[141,186]]
};

export function registerOrderly({views,detections}){
 const held=new Set(['face-2','face-6']),solve={};
 for(const [i,[yaw,scale,center,row,roll]] of frames.entries()){
  const v=views['face-'+(i+1)],angle=yaw*Math.PI/180,r=roll*Math.PI/180;
  const level=eyeHeight+(row-256)/scale;
  Object.assign(v,{scale,center,level,sin:Math.sin(angle),cos:Math.cos(angle),
   rollSin:Math.sin(r),rollCos:Math.cos(r),camera:[yaw,center,level/1000,512/scale/1000,roll]});
 }
 for(const [key,[r,l]] of Object.entries(picks)){
  const marks={'face-1':detections['face-1'].face[key]};
  if(r)marks['face-3']=r;
  if(l)marks['face-5']=l;
  for(const id of held)marks[id]=detections[id].face[key];
  const p=locate(views,'Orderly '+key,marks,held);
  if(key==='468'||key==='473'){
   p.apex=p.xyz;
   p.xyz=p.xyz.map((x,k)=>k===2?x-16:x);
  }
  solve['face-'+key]=p;
 }
 return solve;
}
export function prepareOrderly(donor){return prepareCast(orderlyArt,donor,registerOrderly)}
