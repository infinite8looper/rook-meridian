import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {locate,project} from './reference-tailor.mjs';

export const guardArt=fileURLToPath(new URL('../../docs/art-reference/hearth/guard-01/',import.meta.url));
// Body-1 rows 10 (helmet), 62.5 (eyes) and 709 (soles), in the
// common 1743 fitting frame. Native face cell yaw, centre, px/mm,
// eye-line row and optical roll. Midpoints differ between profiles.
const cameras=[
 [0,271.5,1.65,198,-.29],[37,238.3,1.643,197.3,.66],
 [90,225,1.638,202,0],[180,269,1.648,202,0],
 [-90,304,1.64,203,0],[-30,282.3,1.652,196.5,-1.55]
];
// Profile edges are visible contours. The solver's chin detections
// lie on the stubble at y366 and 370, well above the painted edge.
const centreline={
 10:[271,114,419,130,112,128],151:[271,136,421,140,110,140],
 9:[271,161,431,164,102,164],168:[271,186,430,189,100,189],
 6:[271,200,427,202,103,202],5:[271,228,447,231,83,232],
 4:[271,246,461,253,68,253],1:[271,256,461,258,68,258],
 2:[271,268,438,272,89,273],0:[271,288,444,293,83,294],
 13:[271,305,437,309,90,311],17:[271,321,439,325,86,325],
 199:[271,335,431,339,94,338],175:[271,359,434,364,89,365],
 152:[271,385,396,388,132,388]
};
const paired=[
 [468,221,197,3,397,202,305,197,150,198],
 [473,321,197,5,129,202,386,199,239,195],
 [33,198,201,3,375,204,280,201,null,null],
 [263,345,200,5,153,204,null,null,266,197],
 [61,225,310,3,403,310,317,310,null,null],
 [291,316,310,5,119,310,null,null,230,306]
];
export function guardMarks({views,detections}){
 for(const [i,[yaw,center,scale,row,roll]] of cameras.entries()){
  const v=views['face-'+(i+1)],r=Math.PI/180,level=1619+(row-256)/scale;
  Object.assign(v,{center,level,scale,sin:Math.sin(yaw*r),cos:Math.cos(yaw*r),rollSin:Math.sin(roll*r),rollCos:Math.cos(roll*r),
   camera:[yaw,center,level/1000,.512/scale,roll]});
  const d=detections[v.name];
  d.contours=[d.contours.reduce((a,b)=>a.length>b.length?a:b)];
 }
 const result={};
 function pick(i,marks){return result['face-'+i]=locate(views,'Guard '+i,marks)}
 for(const [i,[x,y,a,b,c,d]] of Object.entries(centreline))pick(i,{'face-1':[x,y],'face-3':[a,b],'face-5':[c,d]});
 for(const [i,x,y,id,a,b,u,v,w,h] of paired){
  const p=pick(i,{'face-1':[x,y],['face-'+id]:[a,b]});
  p.check={};
  for(const [k,m,n] of [['face-2',u,v],['face-6',w,h]])if(m!==null){
   const [px,py]=project(views[k],p.xyz);
   p.check[k]={mark:[m,n],error:Math.hypot(px-m,py-n)};
  }
  if(i===468||i===473){
   p.pupil=p.xyz;
   p.xyz=[p.xyz[0],1619,p.xyz[2]-16];
  }
 }
 return result;
}
export const prepareGuard=donor=>prepareCast(guardArt,donor,guardMarks);
