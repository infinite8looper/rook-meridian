// Measurements in the unmodified 512px portrait cells. The front
// standing eyes sit at y=80.8 between a crown at 14 and soles at 867.
import {fileURLToPath} from 'node:url';
import {locate} from './reference-tailor.mjs';
import {prepareCast} from './cast-measure.mjs';

export const doctorArt=fileURLToPath(new URL('../../docs/art-reference/hearth/doctor-01/',import.meta.url));
const eyeHeight=(867-80.8)*1743/853;
const cameras=[
 // yaw, centre, scale, eye row, roll. Register obliques by the iris pair and bridge.
 [0,266.5,1.485,191.8,-1.17],[27,265.9,1.467,188,-.44],
 [90,231,1.508,185.7,0],[180,270,1.47,192,0],
 [-90,292,1.51,185.7,0],[-24,258.3,1.473,184.5,-1.65]
];

// MediaPipe puts the right chin at y=333 and the left at y=336.
// Both painted edges are near 342. Keep the original observations in
// detections and triangulate only from the front and visible profiles.
const depths={
  1:[433,240,90,241],4:[439,232,85,232],5:[432,218,91,218],
  6:[415,195,109,195],168:[405,185,117,185],9:[403,160,115,160],
  151:[398,140,122,140],10:[391,119,128,119],
  0:[422,271,101,271],13:[414,280,107,280],17:[417,292,104,292],
  152:[387,341,126,342],175:[407,338,112,340],199:[417,326,104,326]
};
const sideMarks=[
 [468,3,382.5,185],[473,5,146.5,185],
 [33,3,359,189],[263,5,171,188],[61,3,389,281],[291,5,143,281]
];
export function measureDoctor({meta,views,detections}){
 if(meta.role!=='doctor'||meta.revision!==1)throw Error('Expected Arrivals doctor revision 1');
 for(const [index,[yaw,center,scale,row,roll]] of cameras.entries()){
  const id='face-'+(index+1),v=views[id],rad=Math.PI/180,level=eyeHeight+(row-256)/scale;
  Object.assign(v,{level,center,scale,sin:Math.sin(yaw*rad),cos:Math.cos(yaw*rad),
   rollSin:Math.sin(roll*rad),rollCos:Math.cos(roll*rad),
   subject:detections[id].contours.at(-1),camera:[yaw,center,level/1000,512/scale/1000,roll],
   fitNote:['Front and eye registration','Shape check after camera registration','Measured right profile',
    'Low bun and nape','Measured left profile','Shape check after camera registration'][index]});
 }
 const joints={};
 function pick(k,extra){
  const p=locate(views,'Doctor '+k,{'face-1':detections['face-1'].face[k],...extra});
  // The eye's forward pole is 16 units in front of the centre. An
  // oblique view of its painted iris only approximates the pole.
  if(k===468||k===473){
   p.visible=p.xyz;
   p.xyz=[p.visible[0],p.visible[1],p.visible[2]-16];
  }
  joints['face-'+k]=p;
 }
 for(const [k,[r,h,l,v]] of Object.entries(depths))pick(+k,{'face-3':[r,h],'face-5':[l,v]});
 for(const [k,side,x,y] of sideMarks)pick(k,{['face-'+side]:[x,y]});
 return joints;
}
export const prepareDoctor=donor=>prepareCast(doctorArt,donor,measureDoctor);
