import {auditSkeleton,boneTolerance} from './skeleton-audit.mjs';

// Read actual joint centres after posing, not the target coordinates
// supplied to the IK solver. The actor root is a rigid yaw and translation.
function transform(m,[x,y,z]){
 return [0,4,8].map(i=>m[i+3]+m[i]*x+m[i+1]*y+m[i+2]*z);
}
export function castTrace(model,name,fps){
 const trace={name,fps,rest:{},edges:[],frames:[]};
 for(const {side,s,e,w,h,k,a} of model.bones){
  const id=side<0?'left':'right';
  for(const [key,p] of Object.entries({shoulder:s,elbow:e,wrist:w,hip:h,knee:k,ankle:a})){
   trace.rest[id+'-'+key]=Array.from(p);
  }
  for(const chain of [['shoulder','elbow','wrist'],['hip','knee','ankle']]){
   for(let i=1;i<chain.length;i++)trace.edges.push([id+'-'+chain[i-1],id+'-'+chain[i]]);
  }
 }
 let maxGap=0;
 function sample(frame){
  const joints={},mat=model.frames;
  for(const {side,s,e,w,h,k,a} of model.bones){
   const id=side<0?'left':'right',j=side<0?2:8;
   function joint(label,point,index,other=[]){
    const key=id+'-'+label,position=transform(mat[index],point);
    joints[key]=position;
    for(const neighbor of other){
     const q=transform(mat[neighbor],point);
     const distance=Math.hypot(...q.map((v,i)=>v-position[i]));
     if(!Number.isFinite(distance)||distance>boneTolerance)
      throw Error(name+' frame '+frame+' '+key+' detached by '+distance+' m at matrix '+neighbor);
     maxGap=Math.max(maxGap,distance);
    }
   }
   // A fitted forearm twists around the same two endpoints. The old
   // forearm slot may instead drive the ceramic shoulder guard.
   const forearm=model.press?Array.from({length:33},(_,i)=>(j===2?68:101)+i):[j+1];
   joint('shoulder',s,j);
   joint('elbow',e,j,forearm);
   joint('wrist',w,j+2,forearm);
   joint('hip',h,j+3);
   joint('knee',k,j+3,[j+4]);
   joint('ankle',a,j+5,[j+4]);
  }
  trace.frames.push({frame,joints});
 }
 return {trace,sample,result:()=>({...auditSkeleton(trace),maxGap})};
}

// The fitted sleeve yokes carry the collarbone, not the forearm. Check
// both ends of each rotating yoke and the pelvis above the seated legs.
export function anchoredCastTrace(model,name,fps){
 const body=castTrace(model,name,fps);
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
  // Capture gaze direction even if the supporting limbs stay still.
  const gaze=[2,6,10].map(i=>model.frames[1][i]);
  headStart??=gaze;
  const chord=Math.hypot(...gaze.map((x,i)=>x-headStart[i]));
  maxHeadTurnDeg=Math.max(maxHeadTurnDeg,360/Math.PI*Math.asin(Math.min(1,chord/2)));
  const at=(index,p)=>{
   const m=model.frames[index];
   return [0,4,8].map(i=>m[i]*p[0]+m[i+1]*p[1]+m[i+2]*p[2]+m[i+3]);
  };
  for(const {side}of model.bones){
   const id=side<0?'left-':'right-',yoke=model.press?(side<0?3:9):65;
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
