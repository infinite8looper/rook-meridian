// Observations on the arrivals father's 01 sheets, in native cell pixels.
// Place a common eye plane using the crown, sole and face rows on body-1.
// The front and both profiles set the shape. The obliques check it.
import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {locate,project} from './reference-tailor.mjs';

export const fatherArt=fileURLToPath(new URL('../../docs/art-reference/hearth/father-01/',import.meta.url));
const eyeHeight=1616;
const portraits=[
 // yaw, optical axis, pixels/mm, pupil row, roll
 [0,258.5,1.513,193.8,-.92],[33,249.85,1.495,193.6,.42],
 [90,218.7,1.51,185.6,.2],[180,261.5,1.526,193.8,0],
 [-90,291.3,1.512,185.9,-.2],[-30,275.1,1.504,193.2,-1.67]
];
const standing=[
 [0,214,703,16],[38,204,704,18],[90,152,703,17],
 [180,158,702,13],[-90,172,702,18],[-37,165,703,17],
 [132,258,1384,27],[-132,290,1385,30]
];

// Rows through the radix, nose, philtrum, lips and symphysis in each
// profile. The bottom of the chin is below both inferred mesh tips.
const ridge={
 10:[376,120,132,120],151:[389,140,120,140],9:[397,160,110,160],
 168:[393,180,116,180],6:[404,192,107,192],5:[429,220,81,220],
 4:[434,230,76,231],1:[431,238,78,239],2:[414,250,95,251],
 0:[419,272,91,272],13:[415,280,95,281],17:[419,293,92,294],
 199:[416,330,93,331],175:[410,343,98,345],152:[386,350,116,352]
};
const unilateral=[
 [468,3,370.6,184.3],[473,5,141.2,185.1],
 [33,3,354,186],[263,5,155,187],[61,3,386,282],[291,5,124,283]
];

function frame(view,yaw,center,scale,level,roll=0){
 const a=yaw*Math.PI/180,b=roll*Math.PI/180;
 Object.assign(view,{center,scale,level,sin:Math.sin(a),cos:Math.cos(a),
  rollSin:Math.sin(b),rollCos:Math.cos(b),camera:[yaw,center,level/1000,view.height/scale/1000,roll]});
}

export function measureFather({views,meta,detections}){
 if(meta.role!=='father'||meta.revision!==1)throw Error('Expected the arrivals father 01 paintings');
 for(const [i,[yaw,x,s,row,roll]] of portraits.entries()){
  const v=views['face-'+(1+i)];
  frame(v,yaw,x,s,eyeHeight+(row-v.height/2)/s,roll);
 }
 for(const [i,[yaw,x,sole,crown]] of standing.entries()){
  const v=views[i<6?'body-'+(i+1):'rear-'+(i-5)],scale=(sole-crown)/meta.height;
  frame(v,yaw,x,scale,(sole-v.height/2)/scale);
 }
 const joints={};
 function add(id,profile){
  const front=detections['face-1'].face[id];
  const joint=locate(views,'Arrivals father '+id,{'face-1':front,...profile});
  joint.checks={};
  for(const key of ['face-2','face-6']){
   const [u,v]=project(views[key],joint.xyz),[x,y]=detections[key].face[id];
   joint.checks[key]=Math.hypot(x-u,y-v);
  }
  if(id===468||id===473){
   // The visible sliver is on the iris. The globe centre sits behind it.
   joint.visible=joint.xyz;
   joint.xyz=[joint.xyz[0],joint.xyz[1],joint.xyz[2]-13.6];
  }
  joints['face-'+id]=joint;
 }
 for(const [id,[x,y,u,v]] of Object.entries(ridge))add(+id,{'face-3':[x,y],'face-5':[u,v]});
 for(const [id,side,x,y] of unilateral)add(id,{['face-'+side]:[x,y]});
 return joints;
}
export function prepareFather(donor){
 return prepareCast(fatherArt,donor,measureFather);
}
