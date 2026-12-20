import {refineSkin} from './cast-subdivide.mjs';
import {fatherSkin} from './father-skin.mjs';

const {abs,exp,min,max,sign,sin,cos,hypot}=Math;
const smooth=(v,a,b)=>{const t=min(1,max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
const bell=t=>exp(-t*t);
const add=(p,q)=>p.map((v,i)=>v+q[i]);
const sub=(p,q)=>p.map((v,i)=>v-q[i]);
const dot=(p,q)=>p.reduce((s,x,i)=>s+x*q[i],0);
const mix=(x,y,t)=>x+t*(y-x);
const names=['thumb','index','middle','ring','pinky'];

// These angles register the coat and pelvis, not the turned head in
// either rear painting. Retain the measured ground line in each cell.
export function fatherCameras(views){
 const poses=[
  [0,214,703,16],[36,204,704,18],[90,150,703,17],[180,157.5,702,13],
  [-90,166,702,18],[-30,159,703,17],[140,225,1380,26],[-143,307,1380,29]
 ];
 for(const [i,[angle,x,sole,top]] of poses.entries()){
  const view=views[i<6?'body-'+(i+1):'rear-'+(i-5)];
  const a=angle*Math.PI/180,scale=(sole-top)/1743,level=(sole-view.height/2)/scale;
  Object.assign(view,{center:x,scale,level,sin:sin(a),cos:cos(a),
   camera:[angle,x,level/1000,view.height/scale/1000,0]});
 }
}

function palm([x,y,z]){
 const s=sign(x);
 const wrist=smooth(y,1120,880);
 const elbow=bell((y-1110)/164)*smooth(y,868,1000);
 const shoulder=smooth(y,1155,1386);
 return [x+s*(-(s>0?7:1)*elbow-(s>0?10:3)*shoulder-(s>0?1:4)*wrist),
  y-9*shoulder+4*wrist,z-10*elbow-6*shoulder-(s>0?9:6)*wrist];
}

function torso([x,y,z]){
 const shoulder=smooth(y,1320,1418)*smooth(abs(x),50,160);
 const chest=bell((y-1240)/192);
 const belly=bell((y-959)/171);
 return [x*(1-.025*chest),y-10*shoulder,z-15*chest-14*belly];
}

function leg(p){
 const [x,y,z]=p,s=sign(x),a=abs(x);
 const boot=smooth(y,290,112),calf=bell((y-351)/142);
 const pivot=141,heel=-26,angle=boot*(s>0?.158:.152);
 const u=(a-pivot)*cos(angle)+(z-heel)*sin(angle);
 const v=(z-heel)*cos(angle)-(a-pivot)*sin(angle);
 const foot=[s*(pivot+u-(s>0?10:8)*boot-.09*(a-pivot)*calf),
  y+10*smooth(y,178,58),heel+v+8*calf+3*boot];
 const hip=smooth(y,540,883);
 return torso(p).map((q,i)=>mix(foot[i],q,hip));
}

// The fitted thumb starts on top of the index web. Oppose it toward
// the inside of the palm. Keep bone lengths when fitting the rays.
function articulate(data,weights){
 const shifts=[],digits={};
 for(const [id,chain] of Object.entries(data.body.digits)){
  const [side,name]=id.split('-'),start=1+4*names.indexOf(name),s=side==='right'?1:-1;
  const newChain=[chain[0]];
  const obs=chain.map((_,k)=>data.joints[side+'-hand-'+(start+k)].xyz);
  const targets=chain.map((p,i)=>{
   if(name==='thumb')return add(p,[s*[0,-29,-34,-36][i],0,[0,2,10,10][i]]);
   return p.map((u,j)=>mix(u,obs[i][j]-obs[0][j]+chain[0][j],.36));
  });
  for(let i=0;i<3;i++){
   const ray=sub(targets[i+1],targets[i]),axis=sub(chain[i+1],chain[i]);
   newChain.push(add(newChain[i],ray.map(q=>q*hypot(...axis)/hypot(...ray))));
   const begin=sub(newChain[i],chain[i]),end=sub(newChain[i+1],chain[i+1]);
   for(const [idx,w] of weights[name+'_0'+(i+1)+'_'+side[0]]){
    const p=data.body.vertices[idx];
    if(!p||w<=0)continue;
    const q=shifts[idx]??=[0,0,0];
    const t=max(0,min(1,dot(sub(p,chain[i]),axis)/dot(axis,axis)));
    for(let j=0;j<3;j++)q[j]+=w*mix(begin[j],end[j],t);
   }
  }
  digits[id]=newChain.map(palm);
 }
 return {digits,shifts};
}

function relax(mesh){
 const active=new Map();
 for(const [i,[x,y,z]] of mesh.vertices.entries()){
  const axilla=bell((abs(x)-140)/12)*bell((y-1305)/23)*bell((z+40)/29);
  const web=bell((abs(x)-(x>0?212:206))/12)*bell((y-798)/16)*bell((z-(x>0?117:110))/13);
  const weight=max(axilla,web);
  if(weight>.02)active.set(i,{weight,adjacent:new Set()});
 }
 for(const f of mesh.triangles)for(const i of f)if(active.has(i))
  for(const j of f)if(i!==j)active.get(i).adjacent.add(j);
 for(let n=0;n<10;n++){
  const prev=mesh.vertices.slice();
  for(const [i,{weight,adjacent}] of active){
   const avg=[0,0,0];
   for(const j of adjacent)for(let k=0;k<3;k++)avg[k]+=prev[j][k]/adjacent.size;
   mesh.vertices[i]=avg.map((v,k)=>mix(prev[i][k],v,.69*weight));
  }
 }
}

export function fatherStance(data,weights,skin=fatherSkin(data)[0]){
 if(data.role!=='father'||data.meta.revision!==1)throw Error('Expected the arrivals father');
 const {digits,shifts}=articulate(data,weights);
 const influence=new Float64Array(data.body.vertices.length);
 for(const s of ['l','r'])for(const key of ['upperarm','lowerarm','hand']){
  for(const [i,w] of weights[key+'_'+s])if(i<influence.length)influence[i]+=w;
 }
 const vertices=skin.vertices.map((p,i)=>{
  const [x,y]=p;
  // The portrait cut includes the tips of the shoulders. Protect its neck.
  if(y>=1495||y>1456&&abs(x)<65)return p;
  if(y<955&&skin.areas[i].endsWith('arm')){
   const a=palm(shifts[i]?add(p,shifts[i]):p);
   const wrist=bell((y-856)/32);
   a[0]+=.2*wrist*(x-sign(x)*(x>0?246:239));
   a[2]+=.06*wrist*(p[2]-70);
   return a;
  }
  if(y<910)return leg(p);
  const w=influence[i]??smooth(abs(x),93,164);
  const v=palm(p),q=torso(p);
  const slope=smooth(abs(x),68,205)*smooth(y,1265,1445)*smooth(y,1495,1472);
  const t=smooth(y,1456,1370);
  const offsets=[0,-44*slope,0];
  return p.map((u,k)=>mix(u,mix(q[k],v[k],w),t)+offsets[k]);
 });
 for(const [id,joint] of Object.entries(data.joints)){
  const [side,bone,k]=id.split('-');
  if(side==='face')continue;
  if(bone==='hand'&&+k>0)joint.rest=digits[side+'-'+names[Math.floor((k-1)/4)]][(k-1)%4];
  else joint.rest=(['hand','wrist','elbow','shoulder'].includes(bone)?palm:leg)(joint.xyz);
 }
 for(const side of ['left','right']){
  const a=data.joints[side+'-wrist'],b=data.joints[side+'-hand-0'];
  a.rest=b.rest=a.rest.map((v,i)=>mix(v,b.rest[i],.55));
 }
 fatherCameras(data.views);
 const fit={...skin,vertices,digits};
 relax(fit);
 return refineSkin(fit,([,y])=>y<1410?.72*smooth(y,1410,1370):null);
}
