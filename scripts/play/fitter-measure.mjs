import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {locate,project} from './reference-tailor.mjs';

export const fitterArt=fileURLToPath(new URL('../../docs/art-reference/hearth/fitter-01/',import.meta.url));
// Native cell coordinates. Body-1 eye centres near row 54, crown at 8
// and soles at 715 put the eyes at 1629 in the shared fitting frame.
// yaw, optical centre x, pixels per mm, eye row, roll
const frame=[
 [0,265.85,1.63,182.5,.32],[33.5,239.8,1.616,182.1,.62],
 [90,216,1.602,181.5,0],[180,265,1.626,183,0],
 [-90,307.5,1.602,183,0],[-34,272.9,1.625,183,-.8]
];
// Frontal x, y and both observed profiles x,y. In particular the
// predicted profile chin in face-3 falls thirty-eight pixels too high.
// Do not pair the far lip corner, iris or ear through an opaque face.
const edge={
 10:[266,87,374,87,148,87],151:[266,113,386,112,136,114],
 9:[266,148,405,148,116,148],168:[266,172,401,174,119,175],
 6:[266,184,404,183,117,185],5:[266,207,420,206,103,208],
 4:[266,227,435,227,88,228],1:[266,238,434,236,88,237],
 2:[266,250,419,249,105,249],0:[266,275,430,276,92,276],
 13:[266,289,426,288,97,288],17:[266,302,430,301,91,300],
 199:[266,319,420,316,99,316],175:[266,342,422,341,97,341],
 152:[266,370,395,364,127,365]
};
const features=[
 [468,217,181,3,384,181,289,181,138,183],
 [473,317,182,5,148,184,374,183,221,182],
 [61,220,293,3,399,293,303,293,null,null],
 [291,312,294,5,132,293,null,null,210,294],
 [33,191,187,3,357,187,255,185,null,null],
 [263,343,187,5,169,187,null,null,251,187]
];

export function fitterMarks({views,detections}){
 for(const [i,[yaw,center,scale,row,roll]] of frame.entries()){
  const v=views['face-'+(i+1)],level=1629+(row-256)/scale,r=Math.PI/180;
  Object.assign(v,{center,scale,level,sin:Math.sin(yaw*r),cos:Math.cos(yaw*r),
   rollSin:Math.sin(roll*r),rollCos:Math.cos(roll*r),camera:[yaw,center,level/1000,.512/scale,roll]});
  // Suppress the detector's little holes in the pupils and flyaways.
  const o=detections[v.name];
  o.contours=[o.contours.reduce((a,b)=>a.length>b.length?a:b)];
 }
 const result={};
 function record(id,marks){
  const p=locate(views,'Fitter '+id,marks);
  result['face-'+id]=p;
  return p;
 }
 for(const [id,[x,y,a,b,c,d]] of Object.entries(edge))record(id,{'face-1':[x,y],'face-3':[a,b],'face-5':[c,d]});
 for(const [id,x,y,n,a,b,u,v,w,h] of features){
  const p=record(id,{'face-1':[x,y],['face-'+n]:[a,b]});
  p.check={};
  for(const [key,i,j] of [['face-2',u,v],['face-6',w,h]])if(i!==null){
   const [px,py]=project(views[key],p.xyz);
   p.check[key]={mark:[i,j],error:Math.hypot(px-i,py-j)};
  }
  // The common solver takes the rotation centre, behind the measured
  // pupil on the front of the globe. Preserve that surface mark.
  if(id===468||id===473){
   p.pupil=p.xyz;
   p.xyz=[p.xyz[0],1629,p.xyz[2]-16.3];
  }
 }
 return result;
}
export const prepareFitter=donor=>prepareCast(fitterArt,donor,fitterMarks);
