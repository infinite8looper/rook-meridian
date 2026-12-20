import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {measurePorter} from './porter-measure.mjs';
import {porterHead,porterBell as g,porterEase as s} from './porter-head.mjs';
import {refineSkin} from './cast-subdivide.mjs';
import {stanceMarks} from './cast-stance-audit.mjs';

const diff=(a,b)=>a.map((x,i)=>x-b[i]);
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const dot=(a,b)=>a.reduce((q,x,i)=>q+x*b[i],0);
const blend=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x));
const turns=obj=>Object.fromEntries(Object.entries(obj).filter(([k])=>!k.startsWith('face-')));
const digits=['thumb','index','middle','ring','pinky'];

export function porterCameras(views){
 // Fit the coat centre and both limbs. A single rigid head cannot
 // follow the much larger turn in the rear paintings.
 const frames=[[0,253,9,714],[41,235,10,714],[90,194,10,714],[180,168,9,714],
  [-90,132.5,11,713],[-32,135,9,714],[143,256,22,1376],[-145,286,22,1376]];
 frames.forEach(([yaw,center,top,floor],i)=>{
  const v=views[i<6?'body-'+(i+1):'rear-'+(i-5)],angle=yaw*Math.PI/180;
  const scale=(floor-top)/1743,level=(floor-v.height/2)/scale;
  Object.assign(v,{center,level,scale,sin:Math.sin(angle),cos:Math.cos(angle),
   camera:[yaw,center,level/1000,v.height/scale/1000,0]});
 });
}

// The wrist in the left profile lies at x118, about 40 mm forward of
// the axis. Bring its solve forward without widening the forearm.
function palm([x,y,z]){
 return x>0?[x-.9,y-.5,z-4.5]:[x+2.8,y-.4,z+15.8];
}
function sleeve(p){
 const [x,y,z]=p,side=Math.sign(x);
 const upper=s((y-1160)/194),mid=g((y-1147)/110);
 const a=Math.abs(x);
 const q=[x-side*(upper*(3.8+.33*(a-171))+mid*6.1),y+.6*upper,
  z+(x<0?18:-1.4)*upper+mid*(x>0?-3:21)];
 return blend(q,palm(p),s((1050-y)/123));
}
function core([x,y,z]){
 const upper=g((y-1288)/159),waist=g((y-1086)/135);
 return [x*(1-.021*upper-.068*waist),y,z*(1-.21*upper-.077*waist)-7*upper-6*waist];
}
function leg([x,y,z]){
 const side=Math.sign(x),a=Math.abs(x),sole=s((320-y)/152);
 const calf=g((y-388)/152),seat=g((y-831)/111);
 const angle=sole*.061;
 const u=a-135,v=z+48;
 return [side*(135+u*Math.cos(angle)+v*Math.sin(angle)-sole*(2.5+.078*u)-calf*(2.1+.177*u)-seat*s((a-78)/104)*12),
  y+12*s((112-y)/55),v*Math.cos(angle)-48-u*Math.sin(angle)+sole*(12-.086*v)+calf*(12-.195*v)-seat*(.065*z+8.5)];
}

// Change bone directions in local space, preserving each measured
// length. Transport the change through the donor's phalanx weights.
function fingers({body,joints},weights,fit){
 const shifts=[],chains={};
 for(const [key,chain] of Object.entries(body.digits)){
  const [side,name]=key.split('-'),sign=side==='right'?1:-1;
  const marks=chain.map((_,i)=>joints[side+'-hand-'+(digits.indexOf(name)*4+1+i)]);
  const path=[name==='thumb'?add(chain[0],[-sign*10,-2,3]):chain[0]];
  for(let i=0;i<3;i++){
   const axis=diff(chain[i+1],chain[i]);
   const observed=diff(marks[i+1].xyz,marks[i].xyz);
   const wish=name==='thumb'?[sign*[-18,-8,1.5][i],axis[1],[23,7,-10][i]]:blend(axis,observed,.16);
   if(sign===-1&&name==='middle')wish[2]+=1.2;
   if(sign===-1&&name==='ring')wish[2]-=.9;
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
 const skin=refineSkin({...body,vertices:points,triangles:upper.concat(lower)},()=>.92);
 const map=Array.from(original);
 for(let i=0;i<edges.size;i++)map.push(points.length+i);
 const {vertices,areas}=skin;
 for(const [i,p] of portrait.vertices.entries()){
  if(i===map.length){
   map.push(vertices.push(p)-1);areas.push('core');continue;
  }
  const central=s((97-Math.abs(p[0]))/35),w=s((p[1]-1424+central*41)/(51+central*14));
  const k=map[i];
  if(w>0)vertices[k]=w===1?p:blend(vertices[k],p,w);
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
  if(y<981&&body.areas[i].endsWith('arm'))return sleeve(shifts[i]?add(p,shifts[i]):p);
  if(y<854)return leg(p);
  const q=blend(core(p),sleeve(p),arm[i]);
  q[1]-=29*s((a-53)/97)*s((y-1235)/175);
  q[2]+=13*g((y-1360)/130)*s((-z-19)/62);
  q[2]-=6*g((y-1140)/180)*s((z-31)/32);
  q[0]-=Math.sign(x)*9*g((y-1310)/170)*s((a-166)/46);
  if(y<970)return blend(leg(p),q,s((y-854)/116));
  return q;
 });
 for(const [key,j] of Object.entries(joints)){
  const [side,bone,k]=key.split('-');
  if(side==='face'||bone==='hand'&&+k>0)continue;
  // The painted ankles are inside boots. Centre the rig anchors
  // between the medial and lateral malleoli of the standing mesh.
  if(bone==='ankle'){
   j.rest=leg([Math.sign(j.xyz[0])*138,j.xyz[1],-50]);continue;
  }
  j.rest=(['hip','knee'].includes(bone)?leg:sleeve)(j.xyz);
 }
 for(const side of ['left','right']){
  const a=joints[side+'-wrist'],b=joints[side+'-hand-0'];
  a.rest=b.rest=blend(a.rest,b.rest,.61);
 }
 // Relax only the two folded toe webs near |x| 154, z 83.
 const local=new Map();
 for(const [i,[x,y,z]] of points.entries())if(y<80&&Math.abs(Math.abs(x)-154)<16&&Math.abs(z-83)<22){
  local.set(i,new Set());
 }
 for(const t of body.triangles)for(const i of t)if(local.has(i))for(const j of t)if(i!==j)local.get(i).add(j);
 for(let count=0;count<4;count++){
  const old=points.slice();
  for(const [i,ns] of local){
   const avg=[0,0,0];
   for(const j of ns)for(let k=0;k<3;k++)avg[k]+=old[j][k]/ns.size;
   points[i]=blend(old[i],avg,.56);
  }
 }
 return joinHead(body,portrait,points,chains);
}

export function preparePorterStance(donor){
 const bytes=readFileSync(join(donor,'weights.game_engine.json'));
 if(digest(bytes)!=='9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473')throw Error('Unexpected bone weights');
 const weights=JSON.parse(bytes).weights,data=measurePorter(donor),portrait=porterHead(data)[0];
 const baseline=standing(data,portrait,weights,false),baseJoints=structuredClone(data.joints);
 const skin=standing(data,portrait,weights,true),original=structuredClone(turns(data.views));
 porterCameras(data.views);
 // Body 2 shows a relaxed far hand but all 21 detector slots are null.
 const lost=data.detections['body-2'].hands.left;
 if(lost.length!==21||lost.some(Boolean))throw Error('Recheck far left hand');
 data.detections['body-2'].hands.left=[];
 const marks=stanceMarks(data.detections);
 return {data,baseline,baseJoints,skin,joints:data.joints,views:turns(data.views),original,marks};
}
