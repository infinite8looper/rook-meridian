import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {project,locate} from './reference-tailor.mjs';

export const clerkArt=fileURLToPath(new URL('../../docs/art-reference/hearth/clerk-01/',import.meta.url));
// Standing 1, local rows 8 (crown), 47 (pupils) and 708 (tread).
export const eyeLevel=1743*661/700;
export const picks={
 1:[[260,244],[435,239],[67,239]],4:[[260,230],[439,230],[64,230]],
 5:[[260,209],[429,208],[74,208]],6:[[260,184],[405,182],[99,182]],
 168:[[260,170],[401,171],[103,172]],9:[[260,145],[405,146],[99,146]],
 151:[[259,113],[395,112],[108,113]],10:[[258,62],[372,61],[132,61]],
 0:[[261,272],[433,272],[70,272]],13:[[261,286],[429,286],[74,286]],
 17:[[261,305],[430,305],[74,305]],199:[[261,322],[418,322],[84,322]],
 175:[[260,347],[418,346],[83,346]],152:[[260,366],[390,366],[111,365]],
 468:[[206,175],[378,176]],473:[[313,175],null,[129,176]],
 33:[[179,178],[352,177]],133:[[234,179],[379,180]],
 263:[[338,178],null,[155,177]],362:[[287,181],null,[128,180]],
 61:[[210,289],[391,289]],291:[[312,289],null,[111,289]],
 rightHelix:[[121,170],[200,167]],leftHelix:[[391,170],null,[303,165]],
 rightEar:[[129,207],[214,209]],leftEar:[[385,206],null,[293,205]],
 rightLobe:[[144,259],[231,259]],leftLobe:[[370,259],null,[276,257]]
};
const checks=new Set(['face-2','face-6']);
function camera(v,yaw,center,row,scale,tilt=0){
 const level=eyeLevel+(row-256)/scale,angle=yaw*Math.PI/180,roll=tilt*Math.PI/180;
 return {...v,center,scale,level,sin:Math.sin(angle),cos:Math.cos(angle),rollSin:Math.sin(roll),rollCos:Math.cos(roll),
  camera:[yaw,center,level/1000,.512/scale,tilt]};
}
function registerAngle(v,points,hand,iris,nose){
 // Estimate yaw against the left iris, right iris and sagittal tip. Keep
 // independent ear, jaw and mouth checks for both three-quarter views.
 const tilt=Math.atan2(iris[1][1]-iris[0][1],iris[1][0]-iris[0][0]);
 const y=(iris[0][1]+iris[1][1])/2-(.5*(iris[0][0]+iris[1][0])-256)*Math.sin(tilt);
 let min=Infinity,found;
 for(let angle=24;angle<50;angle+=.125){
  const build=x=>camera(v,angle*hand,x,y,1.755,tilt*180/Math.PI);
  const axis=build(256);
  const dx=[468,473,4].map((key,j)=>[...iris,nose][j][0]-project(axis,points['face-'+key].xyz)[0]);
  const shift=(dx[0]+dx[1]+dx[2])/3;
  const err=dx.reduce((q,d)=>q+(d-shift)**2,0);
  if(err<min){min=err;found=build(256+shift)}
 }
 return found;
}

export function registerClerk({meta,views,detections}){
 if(meta.role!=='clerk'||meta.revision!==1||meta.height!==1820||meta.sex!=='male')throw Error('Expected motor pool clerk 01');
 for(const [i,pose] of [[1,[0,259.6,175,1.764]],[3,[90,209,176,1.755]],[5,[-90,294,176,1.754]],[4,[180,257,177,1.762]]]){
  const id='face-'+i;
  views[id]=camera(views[id],...pose);
  if(i===3||i===5)detections[id].face=Array(478).fill(null);
 }
 const points={};
 for(const [k,marks] of Object.entries(picks)){
  const seen={};
  for(const [i,p] of marks.entries())if(p){
   const id='face-'+[1,3,5][i];
   seen[id]=p;
   if(Number.isInteger(+k))detections[id].face[k]=p.slice();
  }
  points['face-'+k]=locate(views,'Clerk '+k,seen);
 }
 views['face-2']=registerAngle(views['face-2'],points,1,[[293,173],[384,175]],[375,224]);
 views['face-6']=registerAngle(views['face-6'],points,-1,[[141,175],[235,174]],[151,227]);
 for(const [key,p] of Object.entries(points)){
  const i=Number(key.slice(5));
  for(const id of checks)if(i!==10&&detections[id].face[i])p.marks[id]=detections[id].face[i];
  const mark=points[key]=locate(views,p.name,p.marks,checks);
  if(i===468||i===473){
   mark.surface=mark.xyz.slice();
   mark.xyz[2]-=16;
  }
 }
 for(const [id,v] of Object.entries(views))if(id.startsWith('face')&&id!=='face-4'){
  v.ear=points[v.sin>=0?'face-rightEar':'face-leftEar'].xyz;
  v.gaze=points[v.sin>=0?'face-468':'face-473'].xyz;
  v.jaw=points['face-13'].xyz;
 }
 return points;
}
export const measureClerk=donor=>prepareCast(clerkArt,donor,registerClerk);
