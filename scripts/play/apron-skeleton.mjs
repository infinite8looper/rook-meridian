// The 08 actors use their own standing landmarks and 3x3 + translation
// skin matrices. Other visible actors in this shot still use arrivalActor's
// rigid segments. Both paths feed the same independent, frame-by-frame audit.
import {auditSkeleton,boneTolerance} from './skeleton-audit.mjs';

const sides=['left','right'];
const edges=[['shoulder','elbow'],['elbow','wrist'],['hip','knee'],['knee','ankle']];
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const rigid=(m,[x,y,z])=>[0,1,2].map(i=>m.pos[i]+(x*m.basis[0][i]+y*m.basis[1][i]+z*m.basis[2][i])*m.scale);
const posed=(T,[x,y,z])=>[0,3,6].map(i=>x*T[i]+y*T[i+1]+z*T[i+2]+T[i/3+9]);

function restRig(name,scale,standing,fps){
 const rest={},links=[];
 for(const side of sides){
  const key=name=>side+'-'+name;
  if(standing){
   for(const bone of new Set(edges.flat()))rest[key(bone)]=Array.from(standing[key(bone)]);
  }else{
   // Signed lengths in the renderer's bind frame. The rig defines a
   // 245 mm forearm with a further 50 mm to the palm centre.
   for(const [bone,y]of Object.entries({shoulder:0,elbow:-.295,wrist:-.54,palm:-.59,hip:0,knee:-.405,ankle:-.81}))
    rest[key(bone)]=[0,y*scale,0];
   links.push([key('wrist'),key('palm')]);
  }
  for(const edge of edges)links.push(edge.map(key));
 }
 if(name==='rook'){
  const bind=[0,.034,.068,.091];
  for(let i=0;i<4;i++){
   rest['thumb'+i]=[bind[i],0,0];
   if(i)links.push(['thumb'+(i-1),'thumb'+i]);
  }
 }
 return {name,fps,rest,edges:links,frames:[]};
}

export function apronAudit(run,team,fps){
 const actors=run('hearthArrivalCast(21,hearthStretcherPose(21))'),build=run('arrivalBuilds');
 const traces=actors.map(a=>restRig(a.role,(a.scale??1)*(build[a.role]?.stature??1),team?.rest[a.role],fps));
 const gaps={};
 function sample(frame,scene){
  const parts=new Map(scene.meshes.map(m=>[m.key,m]));
  for(const trace of traces){
   const {name,rest}=trace,fit=team?.fits[name],joints={};
   const check=(label,p,q)=>{
    const gap=distance(p,q);
    if(!(gap<=boneTolerance))throw Error(name+' frame '+frame+' '+label+' detached by '+gap+' m');
    gaps[name]=Math.max(gaps[name]??0,gap);
   };
   for(const [index,side]of sides.entries()){
    const sign=index?1:-1,id=bone=>side+'-'+bone;
    const part=key=>parts.get('arrival '+key+' '+name+sign);
    const arm=part('forearm');
    if(fit){
     const limb=fit.limbs[index];
     function joint(bone,transform,neighbor){
      const local=posed(transform,rest[id(bone)]);
      if(neighbor)check(id(bone),local,posed(neighbor,rest[id(bone)]));
      joints[id(bone)]=add(local,fit.origin);
     }
     joint('shoulder',limb.upper,fit.torso);
     joint('elbow',limb.upper,limb.lower);
     joint('wrist',limb.lower);
     joint('hip',limb.thigh,fit.hip);
     joint('knee',limb.thigh,limb.shin);
     joint('ankle',limb.shin,limb.shoe);
    }else{
     const upper=part('sleeve'),thigh=part('thigh'),shin=part('shin');
     joints[id('shoulder')]=upper.pos;
     joints[id('elbow')]=arm.pos;
     joints[id('wrist')]=rigid(arm,[0,-.245,0]);
     joints[id('palm')]=rigid(arm,[0,-.295,0]);
     joints[id('hip')]=thigh.pos;
     joints[id('knee')]=shin.pos;
     joints[id('ankle')]=part('boot').pos;
     check(id('elbow'),rigid(upper,[0,-.295,0]),arm.pos);
     check(id('knee'),rigid(thigh,[0,-.405,0]),shin.pos);
     check(id('ankle'),rigid(shin,[0,-.405,0]),part('boot').pos);
    }
    if(fit||arm.dynamic&&(name==='porter'||name==='orderly')){
     const {cuff}=arm.build();
     check(id('cuff'),joints[id('wrist')],rigid(arm,cuff));
    }
    if(name==='rook'&&index===0){
     let previous=rigid(arm,[.028,-.265,.014]);
     for(let i=0;i<3;i++){
      const digit=parts.get('Rook thumb '+i);
      check('thumb'+i,previous,digit.pos);
      joints['thumb'+i]=digit.pos;
      previous=rigid({...digit,scale:digit.scale[1]},[0,-1,0]);
     }
     joints.thumb3=previous;
    }
   }
   trace.frames.push({frame,joints});
  }
 }
 return {sample,result:()=>traces.map(trace=>({...auditSkeleton(trace),maxGap:gaps[trace.name]}))};
}

// A key may fall between sweep samples and film workers can render out of
// order. Check each actual captured pose independently before export.
export function checkApronFrame(run,team,scene){
 const audit=apronAudit(run,team,60);
 audit.sample(0,scene);
 audit.result();
 return scene;
}
