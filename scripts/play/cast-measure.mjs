// All people use the same measurement space while fitting. Rescale the
// finished actor to their own stature at export, including joint locations.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {referenceSet} from './reference-set.mjs';
import {skeleton,facePoints} from './rook-skeleton.mjs';

// A gray strip against the crop boundary can become a second large
// foreground island. Keep the original detection on disk. Select the
// subject using the shoulder/hip axis and retain holes between limbs.
export function standingContours(contours,center,height){
 const boxes=contours.map(points=>{
  const x=points.map(p=>p[0]),y=points.map(p=>p[1]);
  return {left:Math.min(...x),right:Math.max(...x),span:Math.max(...y)-Math.min(...y)};
 });
 const trunk=boxes.find(b=>b.left<=center&&b.right>=center&&b.span>.84*height);
 if(!trunk)return contours;
 return contours.filter((_,i)=>boxes[i].left<=trunk.right+3&&boxes[i].right>=trunk.left-3);
}

export function prepareCast(art,donor,calibrate){
 const meta=JSON.parse(readFileSync(join(art,'reference.json')));
 const observations=JSON.parse(readFileSync(join(art,'detections.json')));
 const {role,images}=referenceSet(art),views={},detections=observations.views;
 for(const image of images){
  if(image.hash!==observations.sources[image.name])throw Error('Stale '+image.name+' detections');
  for(const [i,cell] of image.cells.entries()){
   const name=image.name+'-'+(i+1),obs=detections[name],yaw=meta.views[image.name][i];
   if(!obs||obs.cell.some((a,k)=>cell[k]!==a))throw Error('Check crop '+name);
   const [,,width,height]=cell,a=yaw*Math.PI/180,sin=Math.sin(a),cos=Math.cos(a);
   let center,level,scale;
   if(obs.body?.length===33){
    const axis=[11,12,23,24].reduce((t,i)=>t+obs.body[i][0],0)/4;
    obs.contours=standingContours(obs.contours,axis,height);
   }
   const poly=obs.contours.flat(),ys=poly.map(p=>p[1]);
   const top=Math.min(...ys),bottom=Math.max(...ys);
   if(image.name==='face'){
    const p=obs.face,back=i===3;
    const f=detections['face-1'].face;
    if(back||!p?.length){
     scale=(f[152][1]-(f[468][1]+f[473][1])/2)/96;
     center=width/2;
     level=1743-(height/2-top)/scale;
     if(!back){
      // A strict profile can defeat the front-facing landmark model.
      // Use the observed nose tip in the middle band for the camera.
      // Leave the missing landmarks empty in the actual fit.
      const points=poly.filter(([,y])=>y>height*.36&&y<height*.56);
      if(!points.length)throw Error('Check nose contour '+name);
      const peak=points.sort((a,b)=>(b[0]-a[0])*sin)[0];
      scale*=.925;
      center=peak[0]-133*scale*sin;
      level=1574+(peak[1]-height/2)/scale;
     }
    }else{
     const eye=p[sin<0?473:468];
     scale=(p[152][1]-eye[1])/96;
     level=1608+(eye[1]-height/2)/scale;
     // The sagittal midpoint at the bridge of the nose provides
     // a common optical datum for both profile directions.
     center=p[168][0]-111*sin*scale;
    }
   }else{
    const p=obs.body;
    if(p.length!==33)throw Error('Check pose '+name);
    scale=(bottom-top)/1743;
    level=(bottom-height/2)/scale;
    center=(p[23][0]+p[24][0]+p[11][0]+p[12][0])/4+sin*scale*10;
   }
   if(!Number.isFinite(scale)||scale<=0)throw Error('Check framing '+name);
   views[name]={name,cell,width,height,scale,center,level,sin,cos,rollSin:0,rollCos:1,
    camera:[yaw,center,level/1000,height/scale/1000]};
  }
 }
 // A cropped coat or apron must never set the actor's stature.
 // Full-length turns in one sheet share floor and crown levels.
 const turns=Object.values(views).filter(v=>v.name.startsWith('body-'));
 const median=fn=>turns.map(fn).sort((a,b)=>a-b)[3];
 const scale=median(v=>v.scale),level=median(v=>v.level);
 for(const v of turns)if(Math.abs(v.scale/scale-1)>.022||Math.abs(v.level-level)>38){
  v.scale=scale;v.level=level;
  v.camera=[v.camera[0],v.center,level/1000,v.height/scale/1000];
 }
 // Register the individual cameras before triangulation. A callback can
 // also supply measured depth where a profile detection was missing.
 const face=calibrate?calibrate({meta,views,detections}):facePoints(views,observations);
 const joints={...skeleton(views,observations),...face};
 for(const side of ['left','right']){
  const y=k=>joints[side+'-'+k].xyz[1];
  if(y('ankle')<50||y('ankle')>210||y('hip')<790||y('wrist')<730||
     !(y('ankle')<y('knee')&&y('knee')<y('hip')&&y('wrist')<y('elbow')&&y('elbow')<y('shoulder')))
   throw Error('Check '+role+' '+side+' neutral landmarks and segmentation');
 }
 const body=JSON.parse(execFileSync(process.env.ROOK_PYTHON||'python3',
  [fileURLToPath(new URL('../fit-rook-body.py',import.meta.url)),donor,meta.sex,...(calibrate?['measured']:[])],
  {input:JSON.stringify(joints),maxBuffer:5e6}));
 return {meta,role,body,joints,views,detections};
}
