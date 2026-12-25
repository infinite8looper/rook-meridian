import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {measureClerk} from './clerk-measure.mjs';
import {clerkHead,clerkBell as g,clerkEase as s} from './clerk-head.mjs';
import {refineSkin} from './cast-subdivide.mjs';
import {stanceMarks} from './cast-stance-audit.mjs';

const diff=(a,b)=>a.map((x,i)=>x-b[i]);
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const dot=(a,b)=>a.reduce((q,x,i)=>q+x*b[i],0);
const blend=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x));
const turns=obj=>Object.fromEntries(Object.entries(obj).filter(([k])=>!k.startsWith('face-')));
const digits=['thumb','index','middle','ring','pinky'];

export function clerkCameras(views){
 // Fit the coat centre and both limbs. A single rigid head cannot
 // follow the much larger turn in the rear paintings.
 const frames=[[0,257,8,708],[40,232,8,708],[90,194.8,8,708],[180,155,8,708],
  [-90,137.6,8,708],[-33,117,8,708],[135,279,25,1380],[-144,267,26,1379]];
 frames.forEach(([yaw,center,top,floor],i)=>{
  const v=views[i<6?'body-'+(i+1):'rear-'+(i-5)],angle=yaw*Math.PI/180;
  const scale=(floor-top)/1743,level=(floor-v.height/2)/scale;
  Object.assign(v,{center,level,scale,sin:Math.sin(angle),cos:Math.cos(angle),
   camera:[yaw,center,level/1000,v.height/scale/1000,0]});
 });
}

// Profile wrists are at x216 and x114, relative to body axes x198
// and x135. Keep enough extension in the left forearm to agree.
function palm([x,y,z]){
 return x>0?[x-6.12,y+2.9,z+.19]:[x+.06,y+3.9,z+10.1];
}
function sleeve(p){
 const [x,y,z]=p,side=Math.sign(x),a=Math.abs(x);
 const arm=s((y-1125)/249),shoulder=g((y-1373)/110);
 const shifted=[x-side*((a-192)*arm*.34+5.9*shoulder),y-4.6*shoulder,
  z-.16*arm*(z+32)-17.4*shoulder+(x>0?-13:6)*g((y-1140)/110)];
 return blend(shifted,palm(p),s((1090-y)/195));
}
function core([x,y,z]){
 const chest=g((y-1297)/157),stomach=g((y-1050)/173);
 return [x*(1-.063*stomach-.057*chest),y,z*(1-.154*chest-.144*stomach)-24.6*chest-10.4*stomach];
}
function leg([x,y,z]){
 const a=Math.abs(x),side=Math.sign(x),instep=s((284-y)/118);
 const calf=g((y-399)/127),thigh=g((y-715)/139);
 const across=a-150,depth=z+68;
 return [side*(a+instep*(-1.9-.056*across+.029*depth)-calf*(.184*(a-137)+1.3)-thigh*(a-105)*.144),
  y+9.16*s((123-y)/87),z+instep*(13.3-.029*across-.038*depth)+calf*(26.2-.193*depth)-thigh*(16+.081*z)];
}

// Change bone directions in local space, preserving each measured
// length. Transport the change through the donor's phalanx weights.
function fingers({body,joints},weights,fit){
 const shifts=[],chains={};
 for(const [key,chain] of Object.entries(body.digits)){
  const [side,name]=key.split('-'),sign=side==='right'?1:-1;
  const marks=chain.map((_,i)=>joints[side+'-hand-'+(digits.indexOf(name)*4+1+i)]);
  const path=[name==='thumb'?add(chain[0],[-sign*11.2,-4.4,4.7]):chain[0]];
  for(let i=0;i<3;i++){
   const axis=diff(chain[i+1],chain[i]);
   const observed=diff(marks[i+1].xyz,marks[i].xyz);
   const wish=name==='thumb'?[sign*[-18.5,-8.4,1.9][i],axis[1],[24,5.2,-8.9][i]]:blend(axis,observed,.27);
   const bone=wish.map(c=>c*Math.hypot(...axis)/Math.hypot(...wish));
   path.push(add(path[i],bone));
   if(!fit)continue;
   const from=diff(path[i],chain[i]),to=diff(path[i+1],chain[i+1]);
   for(const [j,w] of weights[name+'_0'+(i+1)+'_'+side[0]]){
    if(!body.vertices[j]||!w)continue;
    const t=Math.max(0,Math.min(1,dot(diff(body.vertices[j],chain[i]),axis)/dot(axis,axis)));
    const d=blend(from,to,t),shift=shifts[j]??=[0,0,0];
    for(let k=0;k<3;k++)shift[k]+=d[k]*w;
   }
  }
  chains[key]=fit?path.map(palm):chain;
  marks.forEach((m,i)=>m.rest=chains[key][i]);
 }
 return {chains,shifts};
}

// Traverse the original portrait faces first. This gives a stable
// correspondence for every split edge in the cut, while the shoulder
// ring still shares indices with the rest of the donor surface.
function joinHead(body,portrait,points,chains){
 const upper=[],lower=[],original=new Set(),edges=new Set();
 for(const t of body.triangles){
  if(t.some(i=>body.vertices[i][1]<1360)){lower.push(t);continue}
  upper.push(t);
  t.forEach((i,k)=>{
   original.add(i);
   const j=t[(k+1)%3];
   edges.add(Math.min(i,j)*points.length+Math.max(i,j));
  });
 }
 const skin=refineSkin({...body,vertices:points,triangles:upper.concat(lower)},()=>.89);
 const map=Array.from(original);
 for(let i=0;i<edges.size;i++)map.push(points.length+i);
 const {vertices,areas}=skin;
 for(const [i,p] of portrait.vertices.entries()){
  if(i===map.length){
   map.push(vertices.push(p)-1);areas.push('core');continue;
  }
  const central=s((94-Math.abs(p[0]))/33),w=s((p[1]-1439+central*63)/(36+central*52));
  const k=map[i];
  if(w>0)vertices[k]=w===1?p:blend(vertices[k],p,w);
 }
 // Shoulder caps rise inside the original portrait crop. Lower them
 // beyond the neck only, after both subdivision passes. Keep the
 // lower neck within 59 mm of centre and every point above 1523 fixed.
 if(points!==body.vertices)for(const [i,p] of vertices.entries()){
  const [x,y,z]=p;
  if(Math.abs(x)<=59||y>1523||y<1290)continue;
  const lift=s((Math.abs(x)-59)/84)*s((y-1290)/196)*s((1523-y)/20);
  const delta=lift*(37+8*s((Math.abs(x)-119)/69));
  vertices[i]=[x,y-delta,z-5*lift];
 }
 const triangles=portrait.triangles.map(t=>t.map(i=>map[i])).concat(skin.triangles.slice(4*upper.length));
 return {...skin,vertices:vertices.map(p=>p.map(x=>+x.toFixed(3))),triangles,eyes:portrait.eyes,digits:chains};
}

function standing(data,portrait,weights,fit){
 const {body,joints}=data,{chains,shifts}=fingers(data,weights,fit);
 if(!fit)return joinHead(body,portrait,body.vertices,chains);
 const arm=new Float64Array(body.vertices.length);
 for(const side of ['l','r'])for(const bone of ['upperarm','lowerarm','hand']){
  for(const [i,w] of weights[bone+'_'+side])if(i<arm.length)arm[i]+=w;
 }
 const points=body.vertices.map((p,i)=>{
  const [x,y,z]=p,a=Math.abs(x);
  if(y<999&&body.areas[i].endsWith('arm'))return sleeve(shifts[i]?add(p,shifts[i]):p);
  if(y<840)return leg(p);
  const q=blend(core(p),sleeve(p),arm[i]);
  q[1]-=13*s((a-36)/105)*s((y-1229)/150);
  q[2]-=9.4*g((y-1280)/109)*s((z-68)/27);
  if(y<981)return blend(leg(p),q,s((y-840)/141));
  return q;
 });
 for(const [key,j] of Object.entries(joints)){
  const [side,bone,k]=key.split('-');
  if(side==='face'||bone==='hand'&&+k>0)continue;
  // The painted ankles are inside boots. Centre the rig anchors
  // between the medial and lateral malleoli of the standing mesh.
  if(bone==='ankle'){
   j.rest=leg([Math.sign(j.xyz[0])*148,j.xyz[1],-79]);continue;
  }
  if(['hip','knee'].includes(bone))j.rest=leg(j.xyz);
  else if(bone==='wrist'||bone==='hand')j.rest=palm(j.xyz);
  else j.rest=blend(j.xyz,sleeve(j.xyz),.46);
 }
 for(const side of ['left','right']){
  const a=joints[side+'-wrist'],b=joints[side+'-hand-0'];
  a.rest=b.rest=blend(a.rest,b.rest,.27);
 }
 return joinHead(body,portrait,points,chains);
}

export function prepareClerkStance(donor){
 const bytes=readFileSync(join(donor,'weights.game_engine.json'));
 if(digest(bytes)!=='9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473')throw Error('Unexpected bone weights');
 const weights=JSON.parse(bytes).weights,data=measureClerk(donor),portrait=clerkHead(data)[0];
 const baseline=standing(data,portrait,weights,false),baseJoints=structuredClone(data.joints);
 const skin=standing(data,portrait,weights,true),original=structuredClone(turns(data.views));
 clerkCameras(data.views);
 const marks=stanceMarks(data.detections);
 return {data,baseline,baseJoints,skin,joints:data.joints,views:turns(data.views),original,marks};
}
