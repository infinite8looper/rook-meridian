// Mair Bell, Lantern. The crown, eyes and soles in body-1 are at
// rows 11, 66 and 715. Convert once into the common 1743 mm fitting
// space. The exported mesh is scaled down to her own 1660 mm stature.
import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {locate,project} from './reference-tailor.mjs';

export const mairArt=fileURLToPath(new URL('../../docs/art-reference/hearth/mair-01/',import.meta.url));
const eyePlane=1607;
const cameras=[
 [0,270.5,1.54,205.3,-.65],[33,245.2,1.51,201,-.25],
 [90,231.6,1.49,186,0],[180,269,1.535,203,0],
 [-90,275,1.49,189,0],[-36,274.5,1.51,190.1,-2.4]
];
// Pick the profile edges on the paintings. The predictor misses
// the projecting chin and the underside of the nose in both profiles.
const edges={
 10:[391,121,113,128],151:[398,143,107,149],9:[402,164,104,171],
 168:[401,184,107,189],6:[408,196,99,201],5:[424,220,82,226],
 4:[430,232,76,238],1:[426,240,80,246],2:[410,247,97,253],
 0:[412,268,94,276],13:[407,276,100,283],17:[409,285,97,292],
 199:[408,314,98,323],175:[404,327,102,337],152:[386,334,121,343]
};
const side=[[468,3,376,186],[473,5,131,189],[33,3,360,190],[263,5,149,194],
 [61,3,382,277],[291,5,124,285]];
export function measureMair({meta,views,detections}){
 if(meta.role!=='mair'||meta.revision!==1)throw Error('Expected Mair Bell 01');
 for(const [i,[yaw,center,scale,row,roll]] of cameras.entries()){
  const v=views['face-'+(i+1)],r=Math.PI/180;
  const level=eyePlane+(row-v.height/2)/scale;
  Object.assign(v,{center,level,scale,sin:Math.sin(yaw*r),cos:Math.cos(yaw*r),
   rollSin:Math.sin(roll*r),rollCos:Math.cos(roll*r),camera:[yaw,center,level/1000,v.height/scale/1000,roll]});
 }
 const pins={};
 function anchor(id,extra){
  const p=locate(views,'Mair Bell '+id,{'face-1':detections['face-1'].face[id],...extra});
  p.checks={};
  for(const key of ['face-2','face-6']){
   const [x,y]=detections[key].face[id],[u,v]=project(views[key],p.xyz);
   p.checks[key]=Math.hypot(x-u,y-v);
  }
  if(id===468||id===473){
   p.visible=p.xyz;
   p.xyz=[p.visible[0],p.visible[1],p.visible[2]-14];
  }
  pins['face-'+id]=p;
 }
 for(const [id,[a,b,c,d]] of Object.entries(edges))anchor(+id,{'face-3':[a,b],'face-5':[c,d]});
 for(const [id,index,x,y] of side)anchor(id,{['face-'+index]:[x,y]});
 return pins;
}
export const prepareMair=donor=>prepareCast(mairArt,donor,measureMair);
