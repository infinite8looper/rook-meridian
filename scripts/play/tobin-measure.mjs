// Tobin's first six portraits use 512 px cells. The back portrait and
// both obliques are excluded from the feature rays. The latter check
// the solved features under their own independently registered cameras.
import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {locate,project} from './reference-tailor.mjs';

export const tobinArt=fileURLToPath(new URL('../../docs/art-reference/hearth/tobin-01/',import.meta.url));
const portraits=[
 // yaw, optical centre, pixels per mm, pupil row, roll
 [0,257.3,1.488,195.9,-.76],[37,239.3,1.472,194,-.84],
 [90,227.05,1.497,191.46,.91],[180,261,1.491,194,0],
 [-90,286.84,1.494,192.47,.91],[-35.5,269.2,1.477,190,-1.45]
];
const bodies=[
 // The body sheet is a single row with unequal margins within the cells.
 // Use the sole, not the contact shadow, as the vertical datum.
 [0,233,711,10],[40,236,711,9],[90,199,711,9],[180,169,711,10],
 [-90,134,711,9],[-36,123,711,10],[137,263,1347,25],[-137,280,1347,25]
];
// Right and left profile picks. The detected profile irises miss the
// near eye and the two inferred chins stop short of the grey stubble.
// Use the visible corner of the mouth and the underside of the nose.
const landmarks={
 10:[394,128,120,124],151:[404,151,111,147],9:[410,174,105,170],
 168:[403,195,115,191],6:[412,208,108,204],5:[428,242,91,238],
 4:[432,256,86,252],1:[430,264,88,260],2:[401,272,115,268],
 0:[397,296,117,291],13:[393,300,121,296],17:[394,308,118,303],
 199:[394,344,119,339],175:[390,355,125,351],152:[371,363,143,358]
};
const sides=[
 // The far corner, iris and ear are hidden on the opposite side.
 [468,3,375.3,193.6],[473,5,147,190.5],
 [33,3,360.5,200],[263,5,164,195],[61,3,367,299.5],[291,5,155,293]
];
function camera(v,yaw,center,scale,level,roll=0){
 const a=yaw*Math.PI/180,r=roll*Math.PI/180;
 Object.assign(v,{center,scale,level,sin:Math.sin(a),cos:Math.cos(a),
  rollSin:Math.sin(r),rollCos:Math.cos(r),camera:[yaw,center,level/1000,v.height/scale/1000,roll]});
}

export function measureTobin({meta,views,detections}){
 if(meta.role!=='tobin'||meta.revision!==1)throw Error('Expected Tobin reference revision 1');
 for(const [i,[yaw,x,s,row,roll]] of portraits.entries()){
  const v=views['face-'+(i+1)];
  camera(v,yaw,x,s,1604+(row-256)/s,roll);
  if(i!==3){
   v.gaze=[v.sin*31,1604,98];
   v.jaw=[0,1525,106];
   v.ear=[i>3?-79:79,1588,-8];
   v.collar=[0,1453,0];
  }
  v.fitNote=[
   'Use the eyelids, narrow mouth and crease under the chin to check the front.',
   'Right oblique check. These landmarks did not shape the face.',
   'Right profile. Compare the bridge of the nose, the upper lip and the lobule.',
   'Check the back of both ears and the nape.',
   'Left profile. Check the lower jaw against the throat.',
   'Left oblique check. These landmarks did not shape the face.'
  ][i];
 }
 for(const [i,[yaw,x,sole,top]] of bodies.entries()){
  const v=views[i<6?'body-'+(i+1):'rear-'+(i-5)],s=(sole-top)/1743;
  camera(v,yaw,x,s,(sole-v.height/2)/s);
 }
 const joints={};
 function add(index,profiles){
  const marks={'face-1':detections['face-1'].face[index],...profiles};
  const point=locate(views,'Tobin '+index,marks);
  point.checks={};
  for(const id of ['face-2','face-6']){
   const [x,y]=project(views[id],point.xyz),[u,v]=detections[id].face[index];
   point.checks[id]=Math.hypot(x-u,y-v);
  }
  if(index===468||index===473){
   point.visible=point.xyz;
   // Profile iris appears a little behind the projecting corneal pole.
   point.xyz=[point.visible[0],point.visible[1],point.visible[2]-13.35];
  }
  joints['face-'+index]=point;
 }
 for(const [id,[x,y,u,v]] of Object.entries(landmarks))add(+id,{'face-3':[x,y],'face-5':[u,v]});
 for(const [id,side,x,y] of sides)add(id,{['face-'+side]:[x,y]});
 return joints;
}

export function prepareTobin(donor){
 return prepareCast(tobinArt,donor,measureTobin);
}
