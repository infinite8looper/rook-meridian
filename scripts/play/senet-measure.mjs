// Mara Senet, revision 1. Coordinates are local to the unmodified sheet
// cells. The first measurement is the top of the hair, not the skull.
import {locate,project} from './reference-tailor.mjs';
import {prepareCast} from './cast-measure.mjs';
import {fileURLToPath} from 'node:url';

export const senetArt=fileURLToPath(new URL('../../docs/art-reference/hearth/senet-01/',import.meta.url));

// yaw, horizontal centre, scale, row of the eyes, roll. In fitting space
// the front standing eye row is 92 px, the crown 15 and the sole 860.
// Use the same vertical datum across the independent head sheets.
// Centre the angled cameras on the pair of irises. Their landmarks
// check the surface but are excluded from the triangulation rays.
const portraits=[
 [0,276.2,1.336,213.9,-1.12],[35.5,267.5,1.318,208,.1],
 [90,253,1.34,200,0],[180,262,1.35,208,0],
 [-90,277,1.34,197.5,0],[-35,259.4,1.335,201,-1.1]
];
const figures=[
 [0,176,860,15],[36,138,861,18],[90,110,859,14],
 [180,146,859,16],[-90,144,859,16],[-32,162,860,16],
 [137,274,1399,18],[-137,272,1399,20]
];

function setFrame(v,yaw,center,scale,level,roll=0){
 const d=Math.PI/180;
 Object.assign(v,{center,scale,level,sin:Math.sin(yaw*d),cos:Math.cos(yaw*d),
  rollSin:Math.sin(roll*d),rollCos:Math.cos(roll*d),
  camera:[yaw,center,level/1000,v.height/scale/1000,roll]});
}

// Distinct locations at the bridge, lobule of the nose, lip seam,
// vermilion and underside of the chin. The right profile has zero face
// landmarks. The left detector places the chin well above its contour.
// Pick both profiles directly instead of reflecting a guessed far side.
// Each entry is [right u,v, left u,v] in 512 px cells.
const profilePicks={
 1:[438,249,92,250],4:[440,244,90,244],5:[431,230,100,230],
 6:[414,209,115,207],168:[414,201,116,197],9:[418,182,110,178],
 151:[414,153,114,153],10:[406,128,123,126],
 0:[426,280,103,279],13:[419,290,110,290],17:[420,303,109,304],
 152:[391,343,136,342],175:[400,341,125,340],199:[410,335,116,333]
};
const oneSide=[
 // landmark, visible profile, u,v. Eye depth refers to the surface.
 [61,3,400,292],[291,5,134,291],
 [468,3,397,200],[473,5,140,197],
 [33,3,376,202],[263,5,161,198]
];

export function measureSenet({meta,views,detections}){
 if(meta.role!=='senet'||meta.revision!==1)throw Error('Expected Senet reference revision 1');
 for(const [i,[yaw,x,s,row,roll]] of portraits.entries()){
  const v=views['face-'+(i+1)];
  setFrame(v,yaw,x,s,1580+(row-256)/s,roll);
  v.subject=detections[v.name].contours.at(-1);
  if(i!==3){
   v.ear=[i>3?-68:68,1558,12];
   v.jaw=[0,1508,114];
   v.gaze=[v.sin*31,1580,103];
   v.collar=[0,1442,0];
  }
  v.fitNote=[
   'Front measurements. Trace skin under the loose curls independently.',
   'Check view. No face points from this angle drove the shape.',
   'Manually measured profile. No face detected on this side.',
   'Rear. Check the tied curls, nape and collar.',
   'Manually measured profile. The detector underestimates the chin.',
   'Check view. No face points from this angle drove the shape.'
  ][i];
 }
 for(const [i,[yaw,x,sole,top]] of figures.entries()){
  const v=views[i<6?'body-'+(i+1):'rear-'+(i-5)],s=(sole-top)/1743;
  setFrame(v,yaw,x,s,(sole-v.height/2)/s);
 }
 const result={};
 const add=(index,profile)=>{
  const marks={'face-1':detections['face-1'].face[index],...profile};
  const p=locate(views,'Senet '+index,marks);
  p.checks={};
  for(const id of ['face-2','face-6']){
   const a=detections[id].face[index],b=project(views[id],p.xyz);
   p.checks[id]=Math.hypot(a[0]-b[0],a[1]-b[1]);
  }
  // The two iris centres lie on the visible surface. Register the
  // anatomical centres behind them, retaining the original rays and
  // their reprojection errors for measurement and review.
  if(index===468||index===473){
   p.visible=p.xyz;
   p.xyz=[p.visible[0],p.visible[1],p.visible[2]-13.1];
  }
  result['face-'+index]=p;
 };
 for(const [index,[x,y,u,v]] of Object.entries(profilePicks))
  add(Number(index),{'face-3':[x,y],'face-5':[u,v]});
 for(const [index,side,u,v] of oneSide)add(index,{['face-'+side]:[u,v]});
 return result;
}

export function prepareSenet(donor){
 return prepareCast(senetArt,donor,measureSenet);
}
