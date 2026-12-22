import {castTrace} from './cast-bone-audit.mjs';
import {boneTolerance} from './skeleton-audit.mjs';

// The fitted sleeve yokes carry the collarbone, not the forearm. Check
// both ends of each rotating yoke and the pelvis above the seated legs.
export function boothSkeleton(model,name){
 const body=castTrace(model,name,24);
 const {rest,edges}=body.trace;
 for(const {side,s}of model.bones){
  const id=side<0?'left-':'right-';
  rest[id+'sternum']=[.021*side,s[1]-.022,s[2]+.072];
  edges.push([id+'sternum',id+'shoulder']);
 }
 let maxSocketGap=0,headStart,maxHeadTurnDeg=0;
 function sample(frame){
  body.sample(frame);
  const {joints}=body.trace.frames.at(-1);
  // The supports stay still throughout this take. Confirm that we actually
  // evaluated the response instead of sampling a frozen pose 25 times.
  const gaze=[2,6,10].map(i=>model.frames[1][i]);
  headStart??=gaze;
  const chord=Math.hypot(...gaze.map((x,i)=>x-headStart[i]));
  maxHeadTurnDeg=Math.max(maxHeadTurnDeg,360/Math.PI*Math.asin(Math.min(1,chord/2)));
  const at=(index,p)=>{
   const m=model.frames[index];
   return [0,4,8].map(i=>m[i]*p[0]+m[i+1]*p[1]+m[i+2]*p[2]+m[i+3]);
  };
  for(const {side}of model.bones){
   const id=side<0?'left-':'right-',yoke=side<0?3:9;
   joints[id+'sternum']=at(65,rest[id+'sternum']);
   for(const [part,index]of [['sternum',yoke],['shoulder',yoke],['hip',49]]){
    const key=id+part,socket=at(index,rest[key]);
    const gap=Math.hypot(...socket.map((v,i)=>v-joints[key][i]));
    if(!(gap<=boneTolerance))throw Error(name+' frame '+frame+' '+key+' left its socket by '+gap+' m');
    maxSocketGap=Math.max(maxSocketGap,gap);
   }
  }
 }
 return {sample,trace:body.trace,result:()=>({...body.result(),maxSocketGap,maxHeadTurnDeg})};
}
