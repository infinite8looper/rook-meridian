import {rig} from '../beckford-fit-van.mjs';
import {auditSkeleton,boneTolerance} from '../skeleton-audit.mjs';
import {fps,last,sample} from './motion.mjs';
import {hinge} from './speech.mjs';
import {transform} from './props.mjs';

const sides=['left','right'],metres=p=>p.map(x=>x*.001);
const distance=(p,q)=>Math.hypot(...p.map((x,i)=>x-q[i]));

function chains(name,rest){
 const edges=[['belt','neck'],['neck','hinge'],['hinge','chin'],['left-hip','right-hip']];
 for(const side of sides){
  const add=(a,b)=>edges.push([side+'-'+a,side+'-'+b]);
  edges.push(['belt',side+'-hip']);
  if(rest[side+'-clavicle']){
   edges.push(['neck',side+'-clavicle']);
   add('clavicle','shoulder');
  }else edges.push(['neck',side+'-shoulder']);
  add('shoulder','elbow');add('elbow','wrist');add('hip','knee');add('knee','ankle');
  if(distance(rest[side+'-wrist'],rest[side+'-hand-0'])>boneTolerance)add('wrist','hand-0');
  for(let digit=1;digit<21;digit+=4){
   add('hand-0','hand-'+digit);
   for(let j=0;j<3;j++)add('hand-'+(digit+j),'hand-'+(digit+j+1));
  }
 }
 if(name==='van')edges.push(['hinge','incisor'],['incisor','chin']);
 return {name,rest,edges,fps,frames:[]};
}
function reference(input,neck){
 return {...input,neck,belt:[0,.93,0],hinge:[-.001,1.593,.006],chin:input['face-152'],incisor:[.00208,1.546,.111744]};
}
function aligned(a,b,which){
 const delta=distance(a,b);
 if(!Number.isFinite(delta)||delta>boneTolerance)throw Error(which+' joint mismatch '+delta);
 return delta;
}
export function vanTrace(V,study,start,end){
 const source=Object.fromEntries(Object.entries(study.joints).map(([k,v])=>[k,metres(v.rest??v.xyz)]));
 const rest=reference(source,start.van.neck),record=chains('van',rest);
 let gap=0,drift=0;
 for(let frame=0;frame<=last;frame++){
  const fit=sample(V,start,end,frame),{frames,joints}=rig(V.basis,study,fit.van);
  const {torso,skull}=frames;
  joints.belt=torso(rest.belt);
  joints.neck=skull(rest.neck);
  joints.hinge=skull(rest.hinge);
  for(const k of ['chin','incisor'])joints[k]=skull(metres(hinge(rest[k].map(x=>x*1000),fit.van.jaw)));
  gap=Math.max(gap,aligned(torso(rest.neck),joints.neck,'neck'));
  const prop=transform(fit.turn);
  for(const side of sides){
   const s=side+'-',b=frames[side];
   for(const k of ['hip','knee','ankle'])joints[s+k]=torso(rest[s+k]);
   for(const [k,parent] of [['shoulder',torso],['elbow',b.upper],['wrist',b.lower]])
    gap=Math.max(gap,aligned(parent(rest[s+k]),joints[s+k],s+k));
   // The stone grip is fixed. Lamp fingers rearticulate at all
   // three joints, so use surface checks for that changing grip.
   if(side==='right'&&end.van.right.curl)continue;
   for(let n=0;n<=20;n++){
    const key=s+'hand-'+n;
    const bind=frame===0?joints[key]:record.frames[0].joints[key];
    const expected=(side==='left'?prop.yaw:prop.tilt)(bind);
    drift=Math.max(drift,aligned(expected,joints[key],key+' to prop'));
   }
  }
  record.frames.push({frame,joints});
 }
 return {record,gap,drift};
}

// Inspect the pilot rig's actual post-IK transforms before GPU conversion
// or CPU skin blending. The two film endpoints use the same matrices.
export function pilotTrace(V,draw,actor,model,start,end){
 const {role}=actor,raw=model.meta.joints;
 const rest=reference(raw,start[role].neck),calibration=[];
 for(const {side,w,e,s} of model.bones){
  rest[(side<0?'left':'right')+'-clavicle']=[.021*side,s[1]-.022,s[2]+.072];
  const key=(side<0?'left':'right')+'-wrist';
  calibration.push({key,offsetMM:w.map((v,i)=>(v-raw[key][i])*1000),
    rawLengthMM:distance(e,raw[key])*1000,bindLengthMM:distance(e,w)*1000});
  rest[key]=w;
 }
 const record=chains(role,rest);
 const device={castRig:true,mesh(){}};
 let gap=0;
 for(let frame=0;frame<=last;frame++){
  const fit=sample(V,start,end,frame);
  draw({...actor,look:fit.turn.stone},0,device);
  const matrix=model.frames;
  const point=(i,p)=>[0,4,8].map(j=>V.dot(matrix[i].slice(j,j+3),p)+matrix[i][j+3]);
  const joints={belt:point(65,rest.belt),neck:point(1,rest.neck),
   hinge:point(1,rest.hinge),chin:point(1,rest.chin)};
  gap=Math.max(gap,aligned(point(65,rest.neck),joints.neck,role+' neck'));
  for(const [i,side] of sides.entries()){
   const j=i?8:2,twist=i?101:68,s=side+'-';
   const at=(k,slot)=>point(slot,rest[s+k]);
   for(const [k,n] of [['shoulder',j],['elbow',twist],['wrist',j+2],['hip',j+3],['knee',j+4],['ankle',j+5]])
    joints[s+k]=at(k,n);
   for(let k=0;k<=20;k++)joints[s+'hand-'+k]=at('hand-'+k,j+2);
   joints[s+'clavicle']=at('clavicle',65);
   for(const [key,slot] of [['clavicle',j+1],['shoulder',j+1],['elbow',j],['knee',j+3],['ankle',j+4]])
    gap=Math.max(gap,aligned(at(key,slot),joints[s+key],role+' '+s+key));
   for(let k=0;k<=32;k++)for(const key of ['elbow','wrist'])
    gap=Math.max(gap,aligned(at(key,twist+k),joints[s+key],role+' '+s+key));
  }
  record.frames.push({frame,joints});
 }
 return {record,gap,calibration};
}
export function summarize({record,gap,drift,calibration}){
 const {name,maxError,segments,paths,frameCount}=auditSkeleton(record);
 const peak=segments.reduce((a,b)=>a.maxSpeed>b.maxSpeed?a:b);
 return {name,maxError,gap,drift,calibration,segments:segments.length,frameCount,
  fastest:[peak.a,peak.b,peak.maxSpeed],elbows:paths.filter(p=>p.b.endsWith('-elbow'))};
}
