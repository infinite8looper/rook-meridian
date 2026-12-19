// Pixel measurements specific to the three Olin Marr sheets, revision 1.
// Do not change the source detections or re-solve the donor on every camera edit.
const portraits=[
 // yaw, horizontal offset, px/mm, row of eyes (y=1614), roll
 [0,272,1.605,191,-.25],
 [32,230.8,1.6,189.5,-.35],
 [90,211,1.58,188,0],
 [180,264.7,1.63,198,0],
 [-90,295,1.57,189,0],
 [-32,269,1.616,191,-1.3]
];
const figures=[
 // Face and body cameras are independent. Floor and crown use the standing sheet.
 [0,223,711,10],[37,172,710,16],[90,147,708,10],
 [180,172.5,712,10],[-90,197,708,11],[-33,185,713,10],
 [132,276,1384,30],[-134,261,1384,32]
];

function frame(v,yaw,center,scale,level,roll=0){
 const radians=Math.PI/180;
 Object.assign(v,{center,level,scale,sin:Math.sin(yaw*radians),cos:Math.cos(yaw*radians),
  rollSin:Math.sin(roll*radians),rollCos:Math.cos(roll*radians),
  camera:[yaw,center,level/1000,v.height/scale/1000,roll]});
}

export function marrMasks(detections){
 // The segmenter cut holes in the curls and leather and separated a sleeve
 // from each of two portraits. Trace only the shoulder transition there.
 const shoulders={
  'face-1':[[156,389],[113,416],[59,433],[59,440],[26,450],[0,466],[0,512],[512,512],[512,446],[495,441],[474,431],[423,403],[388,381]],
  'face-6':[[149,414],[108,435],[77,450],[76,456],[39,466],[13,479],[0,490],[0,512],[512,512],[512,478],[469,450],[438,430],[419,413],[386,381]]
 };
 for(const [id,obs] of Object.entries(detections)){
  if(obs.originalContours)continue;
  const loops=obs.contours,body=loops.at(-1);
  if(shoulders[id]){
   const enter=body.findIndex(([,y])=>y>=380),end=body.findLastIndex(([,y])=>y>=380);
   if(enter<0||body[enter][0]>=256||body[end][0]<=256)throw Error('Check shoulder crop '+id);
   obs.contours=[[...body.slice(0,enter),...shoulders[id],...body.slice(end+1)]];
  }else if(['body-4','face-2'].includes(id)){
   obs.contours=[body];
  }else if(id==='rear-2'){
   // Join the gap between the boots to the outside by extending its
   // vertical edges to the floor. Remove a pinhole in the toe cap.
   const gap=loops[1],a=gap.findIndex(([,y])=>y>1379),b=gap.findLastIndex(([,y])=>y>1379);
   obs.contours=[body,[...gap.slice(0,a),[307,1392],[248,1394],...gap.slice(b+1)],loops[2]];
  }
  if(obs.contours!==loops)obs.originalContours=loops;
 }
}
export function marrCameras({views,detections}){
 marrMasks(detections);
 for(const [i,[yaw,x,s,row,roll]] of portraits.entries()){
  const v=views['face-'+(i+1)];
  frame(v,yaw,x,s,1614+(row-256)/s,roll);
  if(i!==3){
   v.ear=[i>3?-70:70,1590,17];
   v.jaw=[0,1541,99];
  }
  v.fitNote=i===3?'Rear portrait. The face is hidden.':
   Math.abs(yaw)===90?'Profile. Far-side predictions are excluded from the landmark audit.':
   'Registered to the painting. Turn to inspect the same head from another angle.';
 }
 for(const [i,[yaw,x,floor,crown]] of figures.entries()){
  const v=views[i<6?'body-'+(i+1):'rear-'+(i-5)],s=(floor-crown)/1743;
  frame(v,yaw,x,s,(floor-v.height/2)/s);
  if(i>=6)v.fitNote='The painting turns the head and shoulders differently. The model keeps a neutral stance.';
 }
 return views;
}
