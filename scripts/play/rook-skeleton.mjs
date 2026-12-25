// Only detected body and hand points enter this solve. No garment,
// pocket, boot or cuff vertices may determine the skeleton.
import {locate} from './reference-tailor.mjs';

// Used by the review page too. These are checks on the fixed pose,
// never inputs to the fit. Keep low-confidence and hidden joints out.
export function standingResiduals(view,body,joints,project){
 const rows=[];
 for(const [offset,side] of ['left','right'].entries()){
  if(view.name===(offset?'body-5':'body-3'))continue;
  for(const [name,index] of Object.entries({shoulder:11,elbow:13,wrist:15,hip:23,knee:25,ankle:27})){
   const mark=body[index+offset];
   if(!mark||!(mark[2]>.65))continue;
   const joint=joints[side+'-'+name];
   const [x,y]=project(view,joint.rest??joint.xyz);
   const dx=x-mark[0],dy=y-mark[1];
   rows.push({name:side+' '+name,mark:mark.slice(0,2),point:[x,y],dx,dy,error:Math.hypot(dx,dy)});
  }
 }
 return rows.sort((a,b)=>b.error-a.error);
}

export function skeleton(views,detections){
 const joints={};
 for(const [side,offset] of [['left',0],['right',1]]){
  const read=(name,fn)=>{
   const marks={};
   for(const [key,row] of Object.entries(detections.views)){
    if(!key.startsWith('body-'))continue;
    if(row.cell.some((c,i)=>c!==views[key].cell[i]))throw Error('Stale detection crop '+key);
    if(key===(offset?'body-5':'body-3'))continue;
    const p=fn(row);
    if(p&&(p[2]??1)>.65)marks[key]=p.slice(0,2);
   }
   joints[side+'-'+name]=locate(views,side+' '+name,marks);
  };
  for(const [name,index] of Object.entries({shoulder:11,elbow:13,wrist:15,hip:23,knee:25,ankle:27}))
   read(name,r=>r.body[index+offset]);
  for(let j=0;j<=20;j++)read('hand-'+j,r=>r.hands[side]?.[j]);
 }
 return joints;
}

// The far eye and lip corner in a profile are generated predictions.
// Do not let them pull an observed surface through to the other side.
export function facePoints(views,detections){
 const points={};
 for(const index of [1,4,5,6,168,9,151,10,0,13,17,152,175,199,61,291,468,473]){
  const marks={};
  for(const id of ['face-1','face-2','face-3','face-5','face-6']){
   if((id==='face-5'&&[61,468].includes(index))||(id==='face-3'&&[291,473].includes(index)))continue;
   const p=detections.views[id].face[index];
   if(p)marks[id]=p;
  }
  points['face-'+index]=locate(views,'Face '+index,marks,new Set(['face-6']));
 }
 return points;
}
