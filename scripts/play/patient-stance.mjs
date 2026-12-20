// One neutral shape in patient-03 millimetres. Right is +X, up +Y.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {preparePatient} from './patient-measure.mjs';
import {patientSkin,rounded} from './patient-skin.mjs';
import {stanceMarks} from './cast-stance-audit.mjs';
import {project} from './reference-tailor.mjs';
import {skeleton} from './rook-skeleton.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {refineSkin} from './cast-subdivide.mjs';

export const height=1726.679;
const sides=['left','right'];
const sign=s=>s==='right'?1:-1;
const clamp=x=>Math.min(1,Math.max(0,x));
const blend=(p,q,r)=>p.map((v,k)=>v+(q[k]-v)*r);
const bell=(x,o,w)=>Math.exp(-(((x-o)/w)**2));

// Hand-read top of hair and bottom of soles in the paintings. The
// ankle landmark belongs inside a boot and cannot set its floor.
export const limits=[[22,862],[21,862],[21,862],[21,861],[21,862],[21,863],[27,1382],[28,1382]];
function camera(v,yaw,center,top,sole){
 const radians=yaw*Math.PI/180,scale=(sole-top)/height,level=(sole-v.height/2)/scale;
 return {...v,center,scale,level,sin:Math.sin(radians),cos:Math.cos(radians),
  camera:[yaw,center,level/1000,v.height/scale/1000]};
}
function estimate(v,marks,joints,extents){
 const start=v.camera[0];
 let cost=Infinity,best;
 for(let yaw=start-24;yaw<=start+24;yaw+=.25){
  const c=camera(v,yaw,v.center,...extents);
  const rows=Object.entries(marks).map(([k,[x]])=>{
   const p=joints[k].xyz;
   const m=8000/(8000-p[0]*c.sin-p[2]*c.cos);
   const w=k.includes('hand-') ? .12 : /shoulder|elbow|wrist/.test(k) ? 1.4 : .6;
   return [project(c,p)[0]-x,m,w];
  });
  const dx=-rows.reduce((a,[d,m,w])=>a+w*m*d,0)/rows.reduce((a,[,m,w])=>a+w*m*m,0);
  const loss=rows.reduce((a,[d,m,w])=>a+w*(d+m*dx)**2,0);
  if(loss<cost){cost=loss;best=camera(v,yaw,v.center+dx,...extents)}
 }
 return best;
}
export function patientCameras(data){
 const marks=stanceMarks(data.detections);
 const ids=Object.keys(marks);
 const original=Object.fromEntries(ids.map(k=>[k,data.views[k]]));
 // Centres from the standing shirt placket, right and left head /
 // ankle axes and jacket centre seam, in each cell's own coordinates.
 const x=[174,134,127,151,155,140,259,280];
 const views=Object.fromEntries(ids.map((k,i)=>[k,camera(original[k],original[k].camera[0],x[i],...limits[i])]));
 let measured;
 for(let t=0;t<6;t++){
  measured=skeleton(views,{views:data.detections});
  for(const j of [1,5,6,7]){
   const id=ids[j];
   views[id]=estimate(original[id],marks[id],measured,limits[j]);
  }
 }
 // Final horizontal corrections at the two cuffs and rear shoulders.
 for(const [index,dx] of [[1,1.5],[5,1.25],[6,2],[7,-1.5]]){
  const id=ids[index],v=views[id];
  views[id]=camera(v,v.camera[0],v.center+dx,...limits[index]);
 }
 measured=skeleton(views,{views:data.detections});
 return {marks,original,views,measured};
}

function poseFor(data,measured){
 const joints=structuredClone(data.joints);
 // Cuffs hide the wrists. Constrain the forearm and hand to a shared
 // wrist centre between their detections, allowing small differences.
 for(const side of sides){
  const s=sign(side);
  const set=(name,[a,y,z],r)=>{
   const k=side+'-'+name;
   joints[k].xyz=blend([s*a,y,z],measured[k].xyz,r);
  };
  set('shoulder',[173,1361,-36],.14);
  set('elbow',[218,1076,-35],.32);
  set('wrist',[222,835,36],.2);
  set('hip',[106,857,3],.2);
  set('knee',[114,483,-27],.4);
  set('ankle',[121,116,-63],.1);
  joints[side+'-hand-0'].xyz=joints[side+'-wrist'].xyz;
  for(let k=1;k<=20;k++){
   const name='hand-'+k;
   const p=measured['left-'+name].xyz;
   const avg=blend([-p[0],p[1],p[2]],measured['right-'+name].xyz,.5);
   set(name,avg,.22);
  }
  // Near-side thumb must stay clear of the index under the cuff.
  for(const [k,p] of [[188,809,54],[174,782,69],[171,755,67],[169,734,64]].entries())
   set('hand-'+(k+1),p,.2);
 }
 return joints;
}
function relax(body,weights){
 const pts=body.vertices;
 for(const [bone,entries] of Object.entries(weights)){
  const s=bone.endsWith('_r')?1:-1;
  for(const [i,v] of entries){
   if(i>=pts.length)continue;
   const p=pts[i];
   if(bone.startsWith('thumb_')){
    p[0]-=s*16*v;
    p[2]-=4*v;
   }
   if(bone.startsWith('upperarm_'))p[0]+=s*17*bell(p[1],1290,47)*bell(Math.abs(p[0]),140,29)*v;
  }
 }
 for(const [name,d] of Object.entries(body.digits))if(name.endsWith('thumb'))
  for(const p of d){p[0]-=sign(name.split('-')[0])*16;p[2]-=4}
 const adj=pts.map(()=>[]);
 for(const [a,b,c] of body.triangles){
  adj[a].push(b);adj[b].push(c);adj[c].push(a);
 }
 for(let pass=0;pass<6;pass++){
  const prev=body.vertices;
  body.vertices=prev.map((p,i)=>{
   const [x,y,z]=p;
   const w=.53*Math.max(bell(y,1295,37)*bell(Math.abs(x),143,25),
    bell(y,761,34)*bell(Math.abs(x),191,22)*bell(z,67,20),
    bell(y,822,20)*bell(x,0,21)*bell(z,0,21));
   return w<.008?p:blend(p,p.map((_,j)=>adj[i].reduce((sum,k)=>sum+prev[k][j],0)/adj[i].length),w);
  });
 }
}
function adjust([x,y,z],area){
 const a=Math.abs(x),s=Math.sign(x);
 if(area.endsWith('arm')&&y<880){
  const f=clamp((855-y)/82);
  x+=s*2*f;
  z-=6*f;
  y+=.078*(842-y)*clamp((844-y)/45);
 }
 if(area.endsWith('leg')&&y<195){
  const f=clamp((195-y)/92);
  x+=s*.101*(z+63)*f;
  z-=(a-121)*.101*f;
  y+=7*f;
 }
 const lower=clamp((y-580)/295)*clamp((1414-y)/137);
 return [x,y,z-12*lower*clamp((201-a)/65)];
}
// Split triangles exactly on the archived portrait boundary, welding
// the same ring into both halves. This frees the shoulder vertices below
// it without shifting the long oblique edges at the base of the neck.
function joinNeck(m){
 const coords=m.vertices.slice(),areas=m.areas.slice(),faces=[];
 const ids=new Map(coords.map((p,i)=>[p.join(),i]));
 for(const s of [1,-1]){
  const panel=rounded(trimPanel(m,(_,y)=>s*(y-1460)));
  const map=panel.vertices.map(p=>{
   const k=p.join();
   if(!ids.has(k)){
    if(p[1]!==1460)throw Error('Unexpected neck boundary');
    ids.set(k,coords.push(p)-1);
    areas.push('core');
   }
   return ids.get(k);
  });
  for(const t of panel.triangles)faces.push(t.map(i=>map[i]));
 }
 return {...m,vertices:coords,triangles:faces,areas};
}
function fall([x,y,z]){
 const a=Math.abs(x);
 const drop=bell(y,1431,110)*clamp((1460-y)/24)*clamp((a-78)/72);
 return [x-Math.sign(x)*5*drop,y-32*drop,z];
}
function shape(body,data,weights){
 const pre=body.vertices.map(([x,y,z],i)=>{
  const a=Math.abs(x),s=Math.sign(x),area=body.areas[i];
  if(area.endsWith('leg')){
   const f=clamp((y-130)/150)*clamp((931-y)/160);
   const d=clamp((y-485)/282);
   x-=s*(a-115+d*16)*.158*f;
   x-=s*5*bell(y,771,89)*clamp((a-137)/32);
   z-=(z+28-d*40)*.11*f;
  }
  if(area.endsWith('arm')){
   const f=clamp((y-852)/112)*clamp((1415-y)/112);
   const axis=218-45*clamp((y-1080)/270);
   x-=s*(a-axis)*.108*f;
   z-=(z+35)*.082*f;
  }
  const original=data.body.vertices[i];
  return blend([x,y,z],original,clamp((original[1]-1320)/74));
 });
 body.vertices=pre;
 relax(body,weights);
 for(const [k,chain] of Object.entries(body.digits))body.digits[k]=chain.map(p=>adjust(p,'arm'));
 body.vertices=body.vertices.map((p,i)=>adjust(p,body.areas[i]));
 return body;
}
function withDigits(joints,body,original){
 const out=structuredClone(joints);
 for(const side of sides){
  out[side+'-hand-0'].xyz=out[side+'-wrist'].xyz;
  for(const [i,digit] of ['thumb','index','middle','ring','pinky'].entries())
   for(const [j,p] of body.digits[side+'-'+digit].entries())out[side+'-hand-'+(1+4*i+j)].xyz=p;
 }
 for(const [k,j] of Object.entries(out)){
  j.rest=j.xyz;j.xyz=original[k].xyz;
 }
 return out;
}
export function preparePatientStance(donor){
 const data=preparePatient(donor);
 const cameras=patientCameras(data);
 const pose=poseFor(data,cameras.measured);
 const script=fileURLToPath(new URL('../fit-rook-body.py',import.meta.url));
 const body=JSON.parse(execFileSync(process.env.ROOK_PYTHON||'python3',[script,donor,data.meta.sex,'measured'],
  {input:JSON.stringify(pose),maxBuffer:5e6}));
 const weights=readFileSync(join(donor,'weights.game_engine.json'));
 if(digest(weights)!=='9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473')throw Error('Unexpected donor');
 shape(body,data,JSON.parse(weights).weights);
 const [whole]=patientSkin({...data,body:rounded(body)});
 const continuous=joinNeck(whole);
 continuous.vertices=continuous.vertices.map(fall);
 const skin=rounded(refineSkin(continuous,([x,y],i)=>{
  if(!continuous.areas[i].endsWith('arm'))return null;
  if(y<864)return .61;
  if(y>1290&&Math.abs(x)>160)return .78;
  return null;
 }));
 return {...cameras,data,skin,baseline:patientSkin(data)[0],
  joints:withDigits(pose,body,data.joints),baseJoints:withDigits(data.joints,data.body,data.joints)};
}
