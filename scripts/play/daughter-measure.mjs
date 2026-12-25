import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {locate,project} from './reference-tailor.mjs';

export const daughterArt=fileURLToPath(new URL('../../docs/art-reference/hearth/daughter-01/',import.meta.url));
// Body 1 in her own 724 px standing sheet. The pupils sit on row 80
// between the first dense curls at 14 and the boot floor at 710.
export const eyeHeight=(710-80)*1743/(710-14);

// Paired marks in the unscaled 512 px face cells. In profile only the
// visible eye, mouth corner and ear are observations. The bottom of the
// chin, lip line and bridge follow the actual contour rather than the
// detector's predictions through the far cheek.
export const daughterMarks={
 1:[[272,258],[433,250],[87,244]],4:[[272,249],[435,243],[84,236]],
 5:[[272,234],[423,225],[94,218]],6:[[271,217],[410,210],[105,203]],
 168:[[270,199],[402,194],[114,186]],9:[[270,175],[404,170],[112,162]],
 151:[[269,154],[403,151],[114,144]],10:[[268,133],[398,132],[117,125]],
 0:[[274,287],[421,279],[97,270]],13:[[274,298],[415,291],[103,282]],
 17:[[275,313],[416,305],[100,295]],152:[[274,360],[387,355],[129,345]],
 175:[[274,352],[406,343],[110,333]],199:[[275,343],[410,333],[107,323]],
 61:[[239,301],[393,296]],291:[[310,299],null,[129,286]],
 468:[[223,206],[380,201]],473:[[317,204],null,[143,193]],
 33:[[201,209],[363,202]],263:[[340,206],null,[164,194]],
 133:[[247,212],[387,205]],362:[[294,211],null,[135,198]],
 rightEar:[[171,287],[257,288]],leftEar:[[375,281],null,[259,279]]
};

function camera(v,yaw,center,scale,row,roll){
 const a=yaw*Math.PI/180,b=roll*Math.PI/180;
 const level=eyeHeight+(row-256)/scale;
 return {...v,sin:Math.sin(a),cos:Math.cos(a),rollSin:Math.sin(b),rollCos:Math.cos(b),
  center,scale,level,camera:[yaw,center,level/1000,512/scale/1000,roll]};
}

const obliques=['face-2','face-6'];
function register(v,obs,points,row,scale,roll){
 // Use only the two visible irises and bridge. Retain the nose tip,
 // chin and mouth as checks on this registration.
 const direction=Math.sign(v.camera[0]);
 let best=Infinity,result;
 for(let k=42;k<=90;k++){
  const guess=camera(v,direction*k/2,256,scale,row,roll);
  const keys=[468,473,168];
  const target=i=>obs.face[i];
  const pos=i=>points['face-'+i].xyz;
  const shift=keys.reduce((s,i)=>s+target(i)[0]-project(guess,pos(i))[0],0)/keys.length;
  const actual=camera(v,direction*k/2,256+shift,scale,row,roll);
  let cost=0;
  for(const i of keys){
   const p=project(actual,pos(i)),q=target(i);
   cost+=(p[0]-q[0])**2+(p[1]-q[1])**2;
  }
  if(cost<best){best=cost;result=actual}
 }
 return result;
}

export function calibrateDaughter({meta,views,detections}){
 if(meta.role!=='daughter'||meta.sex!=='child'||meta.height!==1342||meta.revision!==1)throw Error('Expected daughter-01');
 // Estimate each scale from crown, pupil row and lower jaw. The back
 // has no detected face, so use its crown and nape band independently.
 for(const [n,settings] of [[1,[0,272,1.122,206,-1.74]],[3,[90,245,1.128,201,0]],
  [5,[-90,270,1.107,194,0]],[4,[180,257,1.119,202,0]]]){
  const key='face-'+n;
  views[key]=camera(views[key],...settings);
 }
 // Confirmed false hole through the right sclera. Preserve actual
 // openings in the curls. A separate false background island at the
 // far right of body-5 was already excluded by standingContours.
 const front=detections['face-1'];
 const hole=front.contours.find(loop=>loop.every(([x,y])=>x>=232&&x<=235&&y>=202&&y<=209));
 if(!hole)throw Error('Check daughter sclera segmentation');
 front.contours=front.contours.filter(loop=>loop!==hole);
 for(const [id,far] of [['face-3',[263,362,291,473]],['face-5',[33,133,61,468]]]){
  for(const i of far)detections[id].face[i]=null;
 }
 const points={};
 for(const [id,row] of Object.entries(daughterMarks)){
  const marks={};
  for(const [j,v] of ['face-1','face-3','face-5'].entries()){
   if(!row[j])continue;
   marks[v]=row[j];
   if(detections[v].face[id])detections[v].face[id]=row[j].slice();
  }
  points['face-'+id]=locate(views,'Face '+id,marks);
 }
 for(const key of obliques){
  const atRight=key==='face-2';
  views[key]=register(views[key],detections[key],points,atRight?204:198,atRight?1.124:1.106,atRight?-.9:-1.12);
 }
 for(const [id,p] of Object.entries(points)){
  const i=Number(id.slice(5));
  if(!Number.isFinite(i))continue;
  for(const key of obliques)p.marks[key]=detections[key].face[i];
  points[id]=locate(views,p.name,p.marks,new Set(obliques));
 }
 // Iris picks sit on the cornea. Store the eye centres separately for
 // the donor's orbit fit and preserve the original surface measurements.
 for(const i of [468,473]){
  const p=points['face-'+i];
  p.centre=[p.xyz[0],p.xyz[1],p.xyz[2]-15];
 }
 return points;
}
export function prepareDaughter(donor){
 return prepareCast(daughterArt,donor,calibrateDaughter);
}
